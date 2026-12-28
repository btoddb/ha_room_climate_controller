"""
Pure reactive-control engine (no Home Assistant imports).

``compute_commands(inputs)`` is a pure function of the current room/device state
that returns the ordered list of device commands to issue. The HA-coupled
``controller.py`` gathers state into :class:`EngineInputs`, calls this, and
executes the returned commands. Keeping it pure makes the control logic
unit-testable with plain ``python3``.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from math import ceil
from typing import TYPE_CHECKING, Final

from .fan_logic import cooling_speed, heating_speed, match_fan_mode

if TYPE_CHECKING:
    from collections.abc import Iterable

COOL = "cool"
HEAT = "heat"
FAN_ONLY = "fan_only"
OFF = "off"

FORWARD = "forward"
REVERSE = "reverse"

_OFF_LIKE = frozenset({"off", "unavailable", "unknown", "none", "", None})

# Hysteresis deadband (CC-27): the on/off decision is *not* a bare truncated
# threshold. Once a device is conditioning it keeps going until the room comes
# within HYSTERESIS_OFF of the target; once stopped it does not restart until
# the room passes the next whole degree past the target. The device's reported
# running mode (COOL/HEAT/fan on) is the hysteresis state — the engine stays
# stateless. Setpoints and fan-speed tiers still truncate (CC-5).
HYSTERESIS_OFF: Final = 0.2
HYSTERESIS_ON: Final = 1.0

# Humidity hysteresis (CC-30): a symmetric ±2 %RH band *around* the target,
# keyed on the device's reported on/off state like CC-27. A running device
# keeps running until humidity drops to HUMIDITY_HYSTERESIS_STOP_BELOW under
# the target; a stopped one restarts only at HUMIDITY_HYSTERESIS_START_ABOVE
# over it (target 55: on at >= 57, off at <= 53). Humidity sensors commonly
# report whole %RH and bounce by a few points, so a band that stops just above
# the target (the former +0.5) cycled a vent fan about once a minute.
HUMIDITY_HYSTERESIS_STOP_BELOW: Final = 2.0
HUMIDITY_HYSTERESIS_START_ABOVE: Final = 2.0

MAX_PERCENTAGE: Final = 100.0

# Setpoint dedup (CC-19). The controller remembers the whole-°F value it last
# commanded to each entity and passes it in as ``last_commanded_setpoint``;
# the engine itself stays stateless. SETPOINT_TOLERANCE bounds the one
# situation with no memory to trust: startup / no-memory fallback, where a
# device's reported echo within less than 1 °F of the desired value counts as
# converged (absorbs a °C-native device's own whole-°C grid rounding). Once
# memory is available it is trusted absolutely — see ``_setpoint_needs_send``.
SETPOINT_TOLERANCE: Final = 1.0


def _wants_cool(room: float, target: float, running: bool) -> bool:  # noqa: FBT001
    """Cooling-style hysteresis (CC-27): hold near target, restart a degree past it."""
    if running:
        return room > target + HYSTERESIS_OFF
    return room >= target + HYSTERESIS_ON


def _wants_fan_for_humidity(
    humidity: float,
    target: float,
    running: bool,  # noqa: FBT001
) -> bool:
    """
    Humidity hysteresis (CC-30): a symmetric band around the target.

    Running: keep running while ``humidity > target - STOP_BELOW``. Stopped:
    restart only once ``humidity >= target + START_ABOVE``.
    """
    if running:
        return humidity > target - HUMIDITY_HYSTERESIS_STOP_BELOW
    return humidity >= target + HUMIDITY_HYSTERESIS_START_ABOVE


def _wants_heat(room: float, target: float, running: bool) -> bool:  # noqa: FBT001
    """Heating hysteresis (CC-27): mirror of :func:`_wants_cool`."""
    if running:
        return room < target - HYSTERESIS_OFF
    return room <= target - HYSTERESIS_ON


def any_window_open(states: Iterable[str | None]) -> bool:
    """
    Return whether a room counts as "window open" given its sensor states (CC-20).

    A room with multiple window sensors is open if **any** one reads ``"on"``.
    Fail-safe (CC-21): a missing/``None``/``unavailable``/``unknown`` reading is
    treated as closed, so bad or absent sensor data never suppresses
    conditioning. A room with no sensors is therefore closed.
    """
    return any(state == "on" for state in states)


def clamp_setpoint(value: int, min_temp: float | None, max_temp: float | None) -> int:
    """
    Clamp a whole-°F setpoint into a device's accepted range, with a 1° margin.

    The margin absorbs °F/°C display rounding (CC-9): a device with a whole-°C
    limit reports it as a whole °F that can be up to 0.5° off, so the *raw*
    bound can convert back out of range — e.g. 18 °C reports as 64 °F, but
    64 °F = 17.78 °C < 18 °C and is rejected, while 65 °F = 18.33 °C is fine.
    Pulling each bound 1° inward guarantees the value survives the round-trip
    in either direction; the cost is at most 1 °F off the absolute extreme,
    which is immaterial because comfort is driven by fan speed.
    """
    if max_temp is not None:
        value = min(value, int(max_temp) - 1)
    if min_temp is not None:
        value = max(value, int(min_temp) + 1)
    return value


def _setpoint_needs_send(
    current_setpoint: float | None,
    desired_setpoint: int,
    last_commanded: int | None,
    decision_mode: str,
    last_commanded_mode: str | None,
) -> bool:
    """
    Whether a ``SetTemperature`` is needed for the current evaluation (CC-19).

    The engine stays stateless — ``last_commanded``/``last_commanded_mode``
    are memory the controller keeps of the whole-°F value and the HVAC mode
    it was commanded under, the last time it successfully commanded this
    entity, supplied as input each evaluation.

    Memory counts as present **only when its mode matches this evaluation's**
    ``decision_mode``. On a combined heat pump, Heat's and Cool's desired
    setpoints can coincidentally collide (e.g. both default to 70 °F —
    heating target 68 + 2 vs cooling target 72 - 2), so a bare value compare
    would wrongly treat a Heat→Cool (or Cool→Heat) mode switch as already
    converged and emit no ``SetTemperature`` at all — exactly the failure
    CC-35 exists to prevent on a device that keeps a separate internal
    setpoint per mode. When the modes differ, this unconditionally falls
    through to the no-memory path below: a decision-mode switch always
    re-evaluates the setpoint.

    With matching-mode memory available, it is trusted **absolutely**: send
    iff the desired value differs from it (``desired_setpoint !=
    last_commanded``); the reported ``current_setpoint`` is not consulted at
    all. A bounded "drift" re-send was tried and rejected: a device with a
    coarse enough native grid can echo a commanded value far enough off
    (e.g. it clamps internally) that any fixed threshold gets crossed on
    every evaluation, recreating the exact beep loop this dedup exists to
    prevent. A genuine device-side setpoint change (user remote, device
    revert) is therefore deliberately **not fought** — it persists until the
    desired value itself changes, manual mode toggles (which clears memory),
    or HA restarts (which also clears memory). Manual mode is the sanctioned
    way to override RCC's setpoint.

    Without matching-mode memory (fresh start, mode switch, or after manual
    mode cleared it): a device that has never reported a setpoint is sent
    once, unconditionally — memory then takes over on the next evaluation. A
    reporting device is treated as converged when its echo is less than
    ``SETPOINT_TOLERANCE`` (1 °F) from desired (absorbing a °C-native
    device's own whole-°C grid rounding); an echo exactly
    ``SETPOINT_TOLERANCE`` off is sent.
    """
    if last_commanded is not None and last_commanded_mode == decision_mode:
        return desired_setpoint != last_commanded
    if current_setpoint is None:
        return True
    return abs(current_setpoint - desired_setpoint) >= SETPOINT_TOLERANCE


# ---------------------------------------------------------------------------
# Inputs
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class ClimateInfo:
    """Current state + capabilities of a climate entity."""

    entity_id: str
    hvac_mode: str
    fan_mode: str | None
    hvac_modes: tuple[str, ...]
    fan_modes: tuple[str, ...]
    min_temp: float | None
    supports_set_temp: bool
    current_setpoint: float | None = None
    max_temp: float | None = None
    # Whole-°F value RCC last successfully commanded to this entity (CC-19),
    # kept by the controller across evaluations; None when never commanded or
    # the memory was cleared (e.g. while manual mode is active).
    last_commanded_setpoint: int | None = None
    # HVAC mode RCC commanded this entity under when it recorded
    # last_commanded_setpoint above (CC-19). Paired with the value above so a
    # decision-mode switch (Heat<->Cool) is never mistaken for a converged
    # setpoint just because the two modes' desired values coincide.
    last_commanded_hvac_mode: str | None = None
    # CC-41: True while a manual setpoint change put this entity on hold. The
    # engine then emits nothing for the climate entity itself or its power
    # switch; a split device's companion fan entity is still driven.
    held: bool = False

    @property
    def has_fan(self) -> bool:
        """Treat fan_only support or any fan_modes as fan-capable."""
        return "fan_only" in self.hvac_modes or bool(self.fan_modes)


@dataclass(frozen=True)
class FanInfo:
    """Current state of a fan entity."""

    entity_id: str
    is_on: bool
    preset_mode: str | None
    percentage: int
    preset_modes: tuple[str, ...]
    # Device speed-grid step (CC-6): HA snaps a commanded percentage up (ceil)
    # to the nearest of ``round(100 / percentage_step)`` discrete speeds, then
    # reports that snapped value back. 1.0 means continuous (no snapping).
    percentage_step: float = 1.0
    # Direction support (standalone ceiling fans, CC-22..CC-25). ``reversible``
    # mirrors the entity's DIRECTION capability or "reverse" preset presence;
    # ``direction`` is the reported "forward"/"reverse", or None when unknown.
    # ``direction_via_preset`` is True when direction is set via preset_mode
    # rather than fan.set_direction; ``forward_preset`` is the preset name to
    # use when the engine wants to restore forward direction on such fans.
    reversible: bool = False
    direction: str | None = None
    direction_via_preset: bool = False
    forward_preset: str = "normal"


@dataclass(frozen=True)
class FanControl:
    """A single standalone fan's live state plus its resolved control values."""

    info: FanInfo
    use: bool
    target: float
    medium: float  # target + this fan's medium offset (absolute threshold, °F)
    high: float  # target + this fan's high offset (absolute threshold, °F)
    reverse: bool
    # Per-fan humidity trigger (CC-28/CC-30/CC-37): this fan's own absolute
    # %RH thresholds. All None ⇒ the humidity trigger is inactive for this
    # fan (no humidity sensor, sensor unreadable, or this fan has none set).
    humidity_target: float | None = None
    humidity_medium: float | None = None  # absolute: target + medium offset
    humidity_high: float | None = None  # absolute: target + high offset
    # CC-46: True while a manual change of this fan put it under a manual
    # override. The engine then emits nothing at all for this fan — no on/off,
    # speed, preset or direction command.
    held: bool = False


@dataclass(frozen=True)
class VentFanControl:
    """
    A room's single vent-fan device (CC-36): on/off only, fan, switch, or light domain.

    Triggered by temperature OR humidity against its own targets, same
    hysteresis as a standalone fan, with no speed tiers/direction/delay.
    """

    entity_id: str
    domain: str  # "fan", "switch", or "light" — drives which commands are emitted
    is_on: bool
    use: bool
    target: float
    humidity_target: float | None = None
    # Forced on/off state from a manual wall-switch override (CC-38); None when
    # no override is active. When set it bypasses Use and both triggers.
    override: bool | None = None


@dataclass(frozen=True)
class SwitchInfo:
    """Current state of a power switch."""

    entity_id: str
    is_on: bool


@dataclass(frozen=True)
class EngineInputs:
    """Everything the decision needs — config, live values, and device state."""

    combined: bool
    room_temp: float
    # devices (None when the room lacks them)
    ac: ClimateInfo | None
    heater: ClimateInfo | None
    ac_fan: FanInfo | None
    heater_fan: FanInfo | None
    fans: tuple[FanControl, ...]
    ac_power: SwitchInfo | None
    heater_power: SwitchInfo | None
    # use toggles + overrides
    use_ac: bool
    use_heater: bool
    ac_fan_only_override: bool
    heater_fan_only_override: bool
    # setpoints / thresholds
    target_cooling: float
    cooling_medium: float
    cooling_high: float
    target_heating: float
    heating_medium: float
    heating_high: float
    command_delay_ms: int
    power_on_delay_ms: int
    # window sensor: True when the room's window is open. Suppresses active
    # cooling/heating (Cool/Heat) only — fan-only circulation is unaffected.
    window_open: bool = False
    # Room humidity reading, shared by every humidity-triggered device (each
    # fan/vent resolves its own target/offsets against this one reading).
    # None ⇒ no humidity sensor or it's unreadable.
    room_humidity: float | None = None
    # The room's single vent-fan device (CC-36); None when unconfigured or its
    # entity is unavailable.
    vent_fan: VentFanControl | None = None
    # CC-35: per-room °F offsets applied to the room target to derive the
    # device's own setpoint while conditioning (heater: +, A/C: -). Optional
    # in config, but always present here — the controller resolves an unset
    # config value to the default before building inputs.
    heater_setpoint_offset: int = 2
    ac_setpoint_offset: int = 2
    # CC-49: device-managed mode per climate role. When on, the engine only
    # keeps that device in its HVAC mode at the room target and lets the
    # device's own thermostat and fan logic do the rest. A combined heat pump
    # is governed by ``ac_device_managed`` alone (it has one shared toggle).
    ac_device_managed: bool = False
    heater_device_managed: bool = False

    # derived helpers ----------------------------------------------------
    @property
    def has_ac(self) -> bool:
        """Return True when an AC climate entity is configured."""
        return self.ac is not None

    @property
    def has_heater(self) -> bool:
        """Return True when a heater climate entity is configured."""
        return self.heater is not None

    @property
    def has_fan(self) -> bool:
        """Return True when the room has one or more standalone fans."""
        return bool(self.fans)

    @property
    def use_fan(self) -> bool:
        """Whether any standalone fan's Use toggle is on (CC-12 fan-only override)."""
        return any(f.use for f in self.fans)

    @property
    def heating_device_managed(self) -> bool:
        """Whether the device that heats this room is device-managed (CC-49)."""
        return self.ac_device_managed if self.combined else self.heater_device_managed

    @property
    def ac_setpoint_int(self) -> int:
        """Return the A/C climate setpoint: room target minus the A/C offset (CC-35)."""
        # The engine controls comfort via fan speed, so the climate's own target
        # only needs to sit comfortably below the room target to keep the
        # device's internal thermostat from stopping cooling early — it is
        # *not* driven to the device's extreme (that was CC-9/CC-33's earlier
        # design, superseded by CC-35). Truncated with int() (CC-5), uniformly
        # with heating's ``heater_setpoint_int``. The controller clamps the
        # raw value emitted here into the device's *live* range at send time
        # (see clamp_setpoint); this property's own clamp-gate use (in
        # ``_split_ac``/``_combined``) is against the *build-time* snapshot,
        # so gate and send-time resolution can briefly disagree mid a
        # mode-transition — the controller's resolved-vs-memory skip in
        # ``RoomController._run`` (controller.py) absorbs that without
        # looping.
        # CC-50: a device-managed device's own thermostat decides when to
        # stop, so its setpoint is the room target itself — no offset.
        if self.ac_device_managed:
            return int(self.target_cooling)
        return int(self.target_cooling - self.ac_setpoint_offset)

    @property
    def heater_setpoint_int(self) -> int:
        """Return the heater setpoint: room target plus the heater offset (CC-35)."""
        # The room-side on/off decision (CC-27 hysteresis against target_heating)
        # is the sole authority for starting/stopping heat; the climate's own
        # target only needs to overshoot the room target enough to keep the
        # device's internal thermostat from stopping heat early — it is *not*
        # driven to the device's extreme (that was CC-33's earlier design,
        # superseded by CC-35). Truncated with int() (CC-5): rounding it up
        # would be the unsafe direction, risking a value the device rejects as
        # out of range. Mirrors cooling's ``ac_setpoint_int``.
        # CC-50: no offset while device-managed (see ``ac_setpoint_int``).
        if self.heating_device_managed:
            return int(self.target_heating)
        return int(self.target_heating + self.heater_setpoint_offset)


# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class Command:
    """Base class for an emitted device command."""


@dataclass(frozen=True)
class Delay(Command):
    """Pause between commands (milliseconds)."""

    ms: int


@dataclass(frozen=True)
class SetHvacMode(Command):
    """Set the HVAC mode on a climate entity."""

    entity_id: str
    hvac_mode: str


@dataclass(frozen=True)
class TurnOffClimate(Command):
    """Turn off a climate entity."""

    entity_id: str


@dataclass(frozen=True)
class SetTemperature(Command):
    """Set the target temperature on a climate entity."""

    entity_id: str
    temperature: int
    hvac_mode: str


@dataclass(frozen=True)
class SetFanMode(Command):
    """Set the fan mode on a climate entity."""

    entity_id: str
    fan_mode: str


@dataclass(frozen=True)
class FanTurnOn(Command):
    """Turn on a fan entity."""

    entity_id: str


@dataclass(frozen=True)
class FanTurnOff(Command):
    """Turn off a fan entity."""

    entity_id: str


@dataclass(frozen=True)
class FanSetPreset(Command):
    """Set the preset mode on a fan entity."""

    entity_id: str
    preset_mode: str


@dataclass(frozen=True)
class FanSetPercentage(Command):
    """Set the speed percentage on a fan entity."""

    entity_id: str
    percentage: int


@dataclass(frozen=True)
class FanSetDirection(Command):
    """Set the spin direction ("forward"/"reverse") on a fan entity."""

    entity_id: str
    direction: str
    # When True the controller uses fan.set_preset_mode instead of
    # fan.set_direction (for fans that express direction as a preset, e.g. Dreo).
    via_preset: bool = False
    # Preset name to restore when direction="forward" on a via_preset fan.
    forward_preset: str = "normal"


@dataclass(frozen=True)
class SwitchTurnOn(Command):
    """Turn on a switch entity."""

    entity_id: str


@dataclass(frozen=True)
class SwitchTurnOff(Command):
    """Turn off a switch entity."""

    entity_id: str


@dataclass
class _Out:
    """Mutable command accumulator."""

    items: list[Command] = field(default_factory=list)

    def add(self, *cmds: Command) -> None:
        self.items.extend(cmds)


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
def compute_commands(inp: EngineInputs) -> list[Command]:
    """
    Return the ordered commands for the current state.

    Manual-mode gating is the controller's job; this assumes control is active.
    """
    out = _Out()
    if inp.combined and inp.ac is not None:
        _combined(inp, out)
    else:
        if inp.ac is not None:
            _split_ac(inp, out)
        if inp.heater is not None:
            _split_heater(inp, out)
    for fan in inp.fans:
        _standalone_fan(fan, inp, out)
    if inp.vent_fan is not None:
        _vent_fan(inp.vent_fan, inp, out)
    return out.items


# ---------------------------------------------------------------------------
# Combined heat-pump branch
# ---------------------------------------------------------------------------
def _combined(inp: EngineInputs, out: _Out) -> None:  # noqa: PLR0912
    ac = inp.ac
    assert ac is not None
    # CC-41: a held heat pump is left entirely alone (combined rooms have no
    # companion fan to keep driving).
    if ac.held:
        return
    needs_cool = (
        inp.use_ac
        and not inp.window_open
        and _wants_cool(inp.room_temp, inp.target_cooling, ac.hvac_mode == COOL)
    )
    needs_heat = (
        inp.use_heater
        and not inp.window_open
        and _wants_heat(inp.room_temp, inp.target_heating, ac.hvac_mode == HEAT)
    )
    uses_disabled = not inp.use_ac and not inp.use_heater
    # Fan-only between conditioning calls is opt-in: an idle heat pump goes Off
    # unless the fan-only override is on. A combined room has only the A/C
    # override (the heater's is hidden), so it covers idle heating too.
    use_fan_only = (
        inp.ac_fan_only_override
        and ac.has_fan
        and (
            (inp.use_ac and not needs_cool)
            or (inp.use_heater and not needs_heat)
            or (not inp.use_ac and (not inp.has_fan or inp.use_fan))
        )
    )

    managed = inp.ac_device_managed
    if managed:
        # CC-49: the device's own thermostat cycles it; pick the mode only.
        decision = _managed_combined_decision(inp, ac.hvac_mode)
    elif uses_disabled and not use_fan_only:
        decision = OFF
    elif needs_cool:
        decision = COOL
    elif needs_heat:
        decision = HEAT
    elif use_fan_only:
        decision = FAN_ONLY
    else:
        decision = OFF

    target = inp.heater_setpoint_int if decision == HEAT else inp.ac_setpoint_int
    current = ac.hvac_mode

    if inp.ac_power and decision in (COOL, HEAT, FAN_ONLY) and not inp.ac_power.is_on:
        out.add(SwitchTurnOn(inp.ac_power.entity_id), Delay(inp.power_on_delay_ms))
    if decision not in {OFF, current}:
        out.add(SetHvacMode(ac.entity_id, decision), Delay(inp.command_delay_ms))
    if decision == OFF and current not in _OFF_LIKE:
        out.add(
            SetHvacMode(ac.entity_id, OFF),
            Delay(inp.command_delay_ms),
            TurnOffClimate(ac.entity_id),
        )
    desired_setpoint = clamp_setpoint(target, ac.min_temp, ac.max_temp)
    # CC-32: setpoint is meaningless in fan-only, and devices report
    # mode-dependent (sometimes degenerate) ranges there — only send it while
    # actively conditioning.
    if (
        decision in (COOL, HEAT)
        and ac.supports_set_temp
        and _setpoint_needs_send(
            ac.current_setpoint,
            desired_setpoint,
            ac.last_commanded_setpoint,
            decision,
            ac.last_commanded_hvac_mode,
        )
    ):
        out.add(SetTemperature(ac.entity_id, target, decision))
    if inp.ac_power and decision == OFF and inp.ac_power.is_on:
        out.add(Delay(inp.command_delay_ms), SwitchTurnOff(inp.ac_power.entity_id))

    # CC-51: a device-managed heat pump picks its own fan speed.
    if ac.fan_modes and decision != OFF and not managed:
        label = _combined_speed_label(inp, decision)
        matched = match_fan_mode(ac.fan_modes, label)
        if matched and ac.fan_mode != matched:
            out.add(Delay(inp.command_delay_ms), SetFanMode(ac.entity_id, matched))


def _managed_combined_decision(inp: EngineInputs, current: str) -> str:
    """
    Pick a device-managed heat pump's HVAC mode (CC-49).

    Use toggles alone decide — the room temperature does not start or stop the
    device — except to choose between Cool and Heat when both Uses are on:
    the current mode is kept until the room crosses the *other* target by
    ``HYSTERESIS_ON``, and from any other mode the midpoint of the two targets
    decides. An open window (CC-20) still forces Off.
    """
    if inp.window_open or not (inp.use_ac or inp.use_heater):
        return OFF
    if not inp.use_heater:
        return COOL
    if not inp.use_ac:
        return HEAT
    if current == COOL:
        return HEAT if _wants_heat(inp.room_temp, inp.target_heating, False) else COOL  # noqa: FBT003
    if current == HEAT:
        return COOL if _wants_cool(inp.room_temp, inp.target_cooling, False) else HEAT  # noqa: FBT003
    midpoint = (inp.target_cooling + inp.target_heating) / 2
    return COOL if inp.room_temp >= midpoint else HEAT


def _combined_speed_label(inp: EngineInputs, decision: str) -> str:
    """Pick cooling vs heating tiers for the combined climate fan."""
    if decision == HEAT:
        return heating_speed(inp.room_temp, inp.heating_medium, inp.heating_high)[0]
    if decision == COOL:
        return cooling_speed(inp.room_temp, inp.cooling_medium, inp.cooling_high)[0]
    if decision == FAN_ONLY:
        if inp.use_heater and not inp.use_ac:
            return heating_speed(inp.room_temp, inp.heating_medium, inp.heating_high)[0]
        # use_ac, or neither use selected: fall back to cooling tiers.
        return cooling_speed(inp.room_temp, inp.cooling_medium, inp.cooling_high)[0]
    return "low"


# ---------------------------------------------------------------------------
# Split A/C branch
# ---------------------------------------------------------------------------
def _split_ac(inp: EngineInputs, out: _Out) -> None:
    ac = inp.ac
    assert ac is not None
    needs_cool = (
        inp.use_ac
        and not inp.window_open
        and _wants_cool(inp.room_temp, inp.target_cooling, ac.hvac_mode == COOL)
    )
    override_fan_only = (
        inp.ac_fan_only_override
        and ac.has_fan
        and (
            (inp.use_ac and not needs_cool)
            or (not inp.use_ac and (not inp.has_fan or inp.use_fan))
        )
    )
    decision = COOL if needs_cool else (FAN_ONLY if override_fan_only else OFF)
    managed = inp.ac_device_managed
    if managed:
        # CC-49: Use on → Cool whatever the room temperature (the device's own
        # thermostat cycles it); never Fan Only. CC-20 still applies.
        decision = COOL if inp.use_ac and not inp.window_open else OFF

    # CC-41: a held A/C (and its power switch) is left alone; the companion
    # fan below still follows the decision.
    if not ac.held:
        current = ac.hvac_mode
        if inp.ac_power and decision in (COOL, FAN_ONLY) and not inp.ac_power.is_on:
            out.add(SwitchTurnOn(inp.ac_power.entity_id), Delay(inp.power_on_delay_ms))
        if decision not in {OFF, current}:
            out.add(SetHvacMode(ac.entity_id, decision), Delay(inp.command_delay_ms))
        if decision == OFF and current not in _OFF_LIKE:
            out.add(
                SetHvacMode(ac.entity_id, OFF),
                Delay(inp.command_delay_ms),
                TurnOffClimate(ac.entity_id),
            )
        desired_setpoint = clamp_setpoint(inp.ac_setpoint_int, ac.min_temp, ac.max_temp)
        # CC-32: setpoint is meaningless in fan-only, and devices report
        # mode-dependent (sometimes degenerate) ranges there — only send it
        # while actively conditioning.
        if (
            decision == COOL
            and ac.supports_set_temp
            and _setpoint_needs_send(
                ac.current_setpoint,
                desired_setpoint,
                ac.last_commanded_setpoint,
                decision,
                ac.last_commanded_hvac_mode,
            )
        ):
            out.add(SetTemperature(ac.entity_id, inp.ac_setpoint_int, decision))
        if inp.ac_power and decision == OFF and inp.ac_power.is_on:
            out.add(SwitchTurnOff(inp.ac_power.entity_id))

    # CC-41: a held climate never gets SetFanMode either. CC-51: nor does a
    # device-managed one — it picks its own fan speed.
    has_fan_modes = bool(ac.fan_modes) and not ac.held and not managed
    if not (has_fan_modes or inp.ac_fan):
        return
    if decision in (COOL, FAN_ONLY):
        out.add(Delay(inp.command_delay_ms))
        label, percent = cooling_speed(
            inp.room_temp, inp.cooling_medium, inp.cooling_high
        )
        matched = match_fan_mode(ac.fan_modes, label)
        _emit_climate_fan(
            out, ac, has_fan_modes, matched, inp.ac_fan, label, percent, inp
        )
    elif decision == OFF and inp.ac_fan and inp.ac_fan.is_on:
        out.add(FanTurnOff(inp.ac_fan.entity_id))


# ---------------------------------------------------------------------------
# Split heater branch
# ---------------------------------------------------------------------------
def _split_heater(inp: EngineInputs, out: _Out) -> None:
    heater = inp.heater
    assert heater is not None
    needs_heat = (
        inp.use_heater
        and not inp.window_open
        and _wants_heat(inp.room_temp, inp.target_heating, heater.hvac_mode == HEAT)
    )
    # Fan-only between heat calls is opt-in: an idle heater goes Off unless
    # the fan-only override is on.
    override_fan_only = (
        inp.heater_fan_only_override
        and heater.has_fan
        and (
            (inp.use_heater and not needs_heat)
            or (not inp.use_heater and (not inp.has_fan or inp.use_fan))
        )
    )
    decision = HEAT if needs_heat else (FAN_ONLY if override_fan_only else OFF)
    managed = inp.heater_device_managed
    if managed:
        # CC-49: Use on → Heat whatever the room temperature (the device's own
        # thermostat cycles it); never Fan Only. CC-20 still applies.
        decision = HEAT if inp.use_heater and not inp.window_open else OFF
    current = heater.hvac_mode

    # CC-41: a held heater (and its power switch) is left alone; the companion
    # fan below still follows the decision.
    if not heater.held:
        if (
            inp.heater_power
            and decision in (HEAT, FAN_ONLY)
            and not inp.heater_power.is_on
        ):
            out.add(
                SwitchTurnOn(inp.heater_power.entity_id), Delay(inp.power_on_delay_ms)
            )
        if decision not in {OFF, current}:
            out.add(
                SetHvacMode(heater.entity_id, decision), Delay(inp.command_delay_ms)
            )
        if decision == OFF and current != OFF:
            out.add(
                SetHvacMode(heater.entity_id, OFF),
                Delay(inp.command_delay_ms),
                TurnOffClimate(heater.entity_id),
            )
        desired_setpoint = clamp_setpoint(
            inp.heater_setpoint_int, heater.min_temp, heater.max_temp
        )
        # CC-32: setpoint is meaningless in fan-only, and devices report
        # mode-dependent (sometimes degenerate) ranges there — only send it
        # while actively conditioning. The gate compares the snapshot-clamped
        # desired_setpoint against memory, while SetTemperature below carries
        # the raw (unclamped) int — the controller clamps again against the
        # *live* range at send time (clamp-only; see ``_resolve_command``) and
        # stores the resolved value (CC-19/CC-35), so a stale build-time
        # snapshot can briefly disagree with the live send-time clamp without
        # looping (the controller's resolved-vs-memory skip in ``_run``
        # absorbs that).
        if (
            decision == HEAT
            and heater.supports_set_temp
            and _setpoint_needs_send(
                heater.current_setpoint,
                desired_setpoint,
                heater.last_commanded_setpoint,
                decision,
                heater.last_commanded_hvac_mode,
            )
        ):
            out.add(SetTemperature(heater.entity_id, inp.heater_setpoint_int, decision))
        if inp.heater_power and decision == OFF and inp.heater_power.is_on:
            out.add(SwitchTurnOff(inp.heater_power.entity_id))

    # CC-41: a held climate never gets SetFanMode, nor the SetHvacMode(OFF)
    # fallback below. CC-51: a device-managed one never gets SetFanMode.
    has_fan_modes = bool(heater.fan_modes) and not heater.held and not managed
    if not (has_fan_modes or inp.heater_fan):
        return
    if decision in (HEAT, FAN_ONLY):
        out.add(Delay(inp.command_delay_ms))
        label, percent = heating_speed(
            inp.room_temp, inp.heating_medium, inp.heating_high
        )
        matched = match_fan_mode(heater.fan_modes, label)
        _emit_climate_fan(
            out, heater, has_fan_modes, matched, inp.heater_fan, label, percent, inp
        )
    elif decision == OFF and inp.heater_fan and inp.heater_fan.is_on:
        out.add(FanTurnOff(inp.heater_fan.entity_id))
    elif decision == OFF and has_fan_modes and current != OFF:
        out.add(SetHvacMode(heater.entity_id, OFF))


def _emit_climate_fan(  # noqa: PLR0913
    out: _Out,
    climate: ClimateInfo,
    has_fan_modes: bool,  # noqa: FBT001
    matched: str,
    companion: FanInfo | None,
    label: str,
    percent: int,
    inp: EngineInputs,
) -> None:
    """Set climate fan_mode if available, else drive a companion fan entity."""
    if has_fan_modes and matched:
        if climate.fan_mode != matched:
            out.add(SetFanMode(climate.entity_id, matched))
        return
    if companion is None:
        return
    if label in companion.preset_modes:
        if not companion.is_on:
            out.add(FanTurnOn(companion.entity_id), Delay(inp.command_delay_ms))
        if (companion.preset_mode or "").lower() != label:
            out.add(FanSetPreset(companion.entity_id, label))
    else:
        if not companion.is_on:
            out.add(FanTurnOn(companion.entity_id), Delay(inp.command_delay_ms))
        if not _same_fan_speed(
            companion.percentage, percent, companion.percentage_step
        ):
            out.add(FanSetPercentage(companion.entity_id, percent))


def _same_fan_speed(reported: int, target: int, step: float) -> bool:
    """
    Check if reported fan speed aligns with the commanded speed grid (CC-6).

    HA snaps a ``set_percentage`` call up (``ceil``) onto a fan's discrete
    speed grid and reports back the snapped value, which a stepped fan can
    never report as the raw tier percentage (10/50/100). Comparing by grid
    index instead of raw percentage makes the de-dup idempotent, so the fan
    isn't re-commanded on every evaluation.
    """
    if step <= 1.0 or step >= MAX_PERCENTAGE:
        return reported == target
    count = round(MAX_PERCENTAGE / step)
    desired = min(max(ceil(target / MAX_PERCENTAGE * count), 1), count)
    current = min(max(round(reported / MAX_PERCENTAGE * count), 0), count)
    return current == desired


# ---------------------------------------------------------------------------
# Standalone fan (shared by both branches)
# ---------------------------------------------------------------------------
def _standalone_fan(fan: FanControl, inp: EngineInputs, out: _Out) -> None:
    # CC-46: a fan under a manual override is left entirely alone — the user's
    # on/off, speed, preset and direction stand until the override ends.
    if fan.held:
        return
    info = fan.info
    # CC-13/CC-27: run when Use fan on and past the fan threshold (cooling-style
    # hysteresis keyed on the fan's own reported on/off state). CC-28/CC-29:
    # room humidity is an independent trigger, evaluated against this fan's
    # *own* target/offsets (CC-37) — the fan runs when *either* trigger wants
    # it on, and stops only when both decline. The humidity trigger is
    # inactive unless a reading and all three of this fan's thresholds
    # resolved.
    temp_wants = _wants_cool(inp.room_temp, fan.target, info.is_on)
    hum_active = (
        inp.room_humidity is not None
        and fan.humidity_target is not None
        and fan.humidity_medium is not None
        and fan.humidity_high is not None
    )
    hum_wants = hum_active and _wants_fan_for_humidity(
        inp.room_humidity, fan.humidity_target, info.is_on
    )
    needs_on = fan.use and (temp_wants or hum_wants)
    if not needs_on:
        if info.is_on:
            out.add(FanTurnOff(info.entity_id))
        return
    # CC-14: speed follows the cooling-style tiers against this fan's thresholds.
    # CC-29: with humidity active the faster of the two ladders wins.
    label, percent = cooling_speed(inp.room_temp, fan.medium, fan.high)
    if hum_active:
        h_label, h_percent = cooling_speed(
            inp.room_humidity, fan.humidity_medium, fan.humidity_high
        )
        if h_percent > percent:
            label, percent = h_label, h_percent
    if not info.is_on:
        out.add(FanTurnOn(info.entity_id), Delay(inp.command_delay_ms))
    if label in info.preset_modes:
        if (info.preset_mode or "").lower() != label:
            out.add(FanSetPreset(info.entity_id, label))
    elif not _same_fan_speed(info.percentage, percent, info.percentage_step):
        out.add(FanSetPercentage(info.entity_id, percent))
    # Direction (CC-22..CC-24): only reversible fans, only while running, and
    # only when the reported direction differs (unknown never matches).
    if info.reversible:
        desired = REVERSE if fan.reverse else FORWARD
        if info.direction != desired:
            out.add(
                FanSetDirection(
                    info.entity_id,
                    desired,
                    via_preset=info.direction_via_preset,
                    forward_preset=info.forward_preset,
                )
            )


# ---------------------------------------------------------------------------
# Vent fan (CC-36/CC-37/CC-38)
# ---------------------------------------------------------------------------
def _vent_fan(vent: VentFanControl, inp: EngineInputs, out: _Out) -> None:
    """
    Run the room's single vent fan: on/off only, no speed/direction/delay.

    Triggered by temperature OR humidity against the vent's own targets, same
    hysteresis as a standalone fan (CC-27/CC-30). Idempotent (CC-19): emits a
    command only on an actual state change. Window-open is never consulted
    (CC-20 suppresses Cool/Heat only). Domain-native dispatch: a "fan" entity
    gets FanTurnOn/Off; a "switch" or "light" entity gets SwitchTurnOn/Off,
    executed against the entity's own domain. An active manual override
    (CC-38) forces the state instead, bypassing Use and both triggers.
    """
    if vent.override is not None:
        needs_on = vent.override
    else:
        temp_wants = _wants_cool(inp.room_temp, vent.target, vent.is_on)
        hum_active = inp.room_humidity is not None and vent.humidity_target is not None
        hum_wants = hum_active and _wants_fan_for_humidity(
            inp.room_humidity, vent.humidity_target, vent.is_on
        )
        needs_on = vent.use and (temp_wants or hum_wants)
    if needs_on == vent.is_on:
        return
    if vent.domain == "fan":
        out.add(FanTurnOn(vent.entity_id) if needs_on else FanTurnOff(vent.entity_id))
    else:
        out.add(
            SwitchTurnOn(vent.entity_id) if needs_on else SwitchTurnOff(vent.entity_id)
        )
