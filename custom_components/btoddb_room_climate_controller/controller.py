"""Per-room reactive controller: gathers state, runs the engine, drives devices."""

from __future__ import annotations

import asyncio
import logging
import time
from dataclasses import replace
from datetime import datetime, timedelta
from functools import partial
from typing import TYPE_CHECKING

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import (
    Context,
    Event,
    EventStateChangedData,
    HomeAssistant,
    callback,
)
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_state_change_event
from homeassistant.util import dt as dt_util

from .const import (
    DEFAULT_HUMIDITY_HIGH_OFFSET,
    DEFAULT_HUMIDITY_MEDIUM_OFFSET,
    DEFAULT_HUMIDITY_TARGET,
    DEVICE_FAN,
    DEVICE_VENT,
    DOMAIN,
    FAN_ECHO_WINDOW_SECONDS,
    FAN_OVERRIDE_SECONDS,
    KEY_AC_DEVICE_MANAGED,
    KEY_AC_FAN_ONLY,
    KEY_HEATER_DEVICE_MANAGED,
    KEY_HEATER_FAN_ONLY,
    KEY_HIGH_OFFSET,
    KEY_MANUAL_MODE,
    KEY_MEDIUM_OFFSET,
    KEY_TARGET,
    KEY_USE,
    KEY_VENT_HUMIDITY_TARGET,
    LOGGER_CAPABILITIES,
    LOGGER_SENSOR,
    SETPOINT_ECHO_WINDOW_SECONDS,
    SIGNAL_FAN_OVERRIDE,
    SIGNAL_SETPOINT_HOLD,
    SIGNAL_VENT_OVERRIDE,
    VENT_ECHO_WINDOW_SECONDS,
    VENT_OVERRIDE_SECONDS,
)
from .engine import (
    SETPOINT_TOLERANCE,
    ClimateInfo,
    Command,
    Delay,
    EngineInputs,
    FanControl,
    FanInfo,
    FanSetDirection,
    FanSetPercentage,
    FanSetPreset,
    FanTurnOff,
    FanTurnOn,
    SetFanMode,
    SetHvacMode,
    SetTemperature,
    SwitchInfo,
    SwitchTurnOff,
    SwitchTurnOn,
    TurnOffClimate,
    VentFanControl,
    any_window_open,
    clamp_setpoint,
    compute_commands,
)
from .entity import (
    describe_climate_capabilities,
    describe_fan_capabilities,
    fan_direction_via_preset,
    fan_supports_direction,
)
from .models import (
    Room,
    fan_humidity_high_key,
    fan_humidity_medium_key,
    fan_humidity_target_key,
    fan_reverse_key,
    fan_slug,
    fan_target_key,
    fan_use_key,
    room_uid,
)
from .notify import async_send_hold_ended

if TYPE_CHECKING:
    from collections.abc import Callable

    from homeassistant.core import State

    from .hub import RoomClimateConfigEntry

_LOGGER = logging.getLogger(__name__)
_SENSOR_LOGGER = logging.getLogger(LOGGER_SENSOR)
_CAPABILITIES_LOGGER = logging.getLogger(LOGGER_CAPABILITIES)

_INVALID = (None, "", STATE_UNKNOWN, STATE_UNAVAILABLE, "none")


def _service_for(cmd: Command) -> tuple[str, str, dict]:  # noqa: PLR0911
    """Map a command to a (domain, service, data) service call."""
    if isinstance(cmd, SetHvacMode):
        return (
            "climate",
            "set_hvac_mode",
            {
                "entity_id": cmd.entity_id,
                "hvac_mode": cmd.hvac_mode,
            },
        )
    if isinstance(cmd, TurnOffClimate):
        return "climate", "turn_off", {"entity_id": cmd.entity_id}
    if isinstance(cmd, SetTemperature):
        return (
            "climate",
            "set_temperature",
            {
                "entity_id": cmd.entity_id,
                "temperature": cmd.temperature,
                "hvac_mode": cmd.hvac_mode,
            },
        )
    if isinstance(cmd, SetFanMode):
        return (
            "climate",
            "set_fan_mode",
            {
                "entity_id": cmd.entity_id,
                "fan_mode": cmd.fan_mode,
            },
        )
    if isinstance(cmd, FanTurnOn):
        return "fan", "turn_on", {"entity_id": cmd.entity_id}
    if isinstance(cmd, FanTurnOff):
        return "fan", "turn_off", {"entity_id": cmd.entity_id}
    if isinstance(cmd, FanSetPreset):
        return (
            "fan",
            "set_preset_mode",
            {
                "entity_id": cmd.entity_id,
                "preset_mode": cmd.preset_mode,
            },
        )
    if isinstance(cmd, FanSetPercentage):
        return (
            "fan",
            "set_percentage",
            {
                "entity_id": cmd.entity_id,
                "percentage": cmd.percentage,
            },
        )
    if isinstance(cmd, FanSetDirection):
        if cmd.via_preset:
            preset = "reverse" if cmd.direction == "reverse" else cmd.forward_preset
            return (
                "fan",
                "set_preset_mode",
                {"entity_id": cmd.entity_id, "preset_mode": preset},
            )
        return (
            "fan",
            "set_direction",
            {
                "entity_id": cmd.entity_id,
                "direction": cmd.direction,
            },
        )
    if isinstance(cmd, SwitchTurnOn):
        # SwitchTurnOn/Off are also used for switch- and light-domain vent
        # fans (CC-37); dispatch to the entity's own domain, not "switch".
        domain = cmd.entity_id.split(".")[0]
        return domain, "turn_on", {"entity_id": cmd.entity_id}
    if isinstance(cmd, SwitchTurnOff):
        domain = cmd.entity_id.split(".")[0]
        return domain, "turn_off", {"entity_id": cmd.entity_id}
    msg = f"Unknown command {cmd!r}"
    raise ValueError(msg)


def _device_label(room: Room, entity_id: str) -> str:
    """Map a command's entity_id back to the room's device role, for CC-L7."""
    labels = {
        room.ac_climate: "A/C",
        room.heater_climate: "Heater",
        room.ac_fan_entity: "A/C fan",
        room.heater_fan_entity: "Heater fan",
        room.ac_power_switch: "A/C power",
        room.heater_power_switch: "Heater power",
        room.vent_fan_entity: "Vent fan",
    }
    for eid in room.fan_entities:
        labels[eid] = f"Fan {eid.split('.')[-1]}"
    return labels.get(entity_id) or entity_id


def _describe_command(cmd: Command, room: Room) -> str:  # noqa: PLR0911
    """Render a resolved command as a short "<device> <action>" phrase (CC-L7)."""
    label = _device_label(room, cmd.entity_id)
    if isinstance(cmd, SetHvacMode):
        return f"{label} → {cmd.hvac_mode}"
    if isinstance(cmd, TurnOffClimate):
        return f"{label} off"
    if isinstance(cmd, SetTemperature):
        return f"{label} setpoint → {cmd.temperature}°F"
    if isinstance(cmd, SetFanMode):
        return f"{label} fan speed → {cmd.fan_mode}"
    if isinstance(cmd, FanTurnOn):
        return f"{label} on"
    if isinstance(cmd, FanTurnOff):
        return f"{label} off"
    if isinstance(cmd, FanSetPreset):
        return f"{label} speed → {cmd.preset_mode}"
    if isinstance(cmd, FanSetPercentage):
        return f"{label} speed → {cmd.percentage}%"
    if isinstance(cmd, FanSetDirection):
        return f"{label} direction → {cmd.direction}"
    if isinstance(cmd, SwitchTurnOn):
        return f"{label} on"
    if isinstance(cmd, SwitchTurnOff):
        return f"{label} off"
    return repr(cmd)


def _climate_context(
    name: str, target: float, medium: float, high: float, *, managed: bool
) -> str:
    """
    Render one climate device's target + thresholds for the CC-L7 context.

    CC-49: a device-managed device has no fan-speed tiers in play, so its
    med/high thresholds are replaced by a "device-managed" marker.
    """
    if managed:
        return f"{name} target {int(target)}°F device-managed"
    return f"{name} target {int(target)}°F (med {int(medium)}°F high {int(high)}°F)"


def _threshold_context(room: Room, inputs: EngineInputs) -> str:
    """Compact room-temp + per-device threshold summary (CC-L7)."""
    parts = [f"temp {int(inputs.room_temp)}°F"]
    if room.has_ac:
        parts.append(
            _climate_context(
                "cooling",
                inputs.target_cooling,
                inputs.cooling_medium,
                inputs.cooling_high,
                managed=inputs.ac_device_managed,
            )
        )
    if room.has_heater:
        parts.append(
            _climate_context(
                "heating",
                inputs.target_heating,
                inputs.heating_medium,
                inputs.heating_high,
                managed=inputs.heating_device_managed,
            )
        )
    if inputs.room_humidity is not None:
        parts.append(f"humidity {int(inputs.room_humidity)}%")
    for fan in inputs.fans:
        part = (
            f"fan {fan.info.entity_id.split('.')[-1]} target {int(fan.target)}°F "
            f"(med {int(fan.medium)}°F high {int(fan.high)}°F)"
        )
        if (
            fan.humidity_target is not None
            and fan.humidity_medium is not None
            and fan.humidity_high is not None
        ):
            part += (
                f" hum target {int(fan.humidity_target)}% "
                f"(med {int(fan.humidity_medium)}% high {int(fan.humidity_high)}%)"
            )
        if fan.held:
            part += " held"
        parts.append(part)
    if (vent := inputs.vent_fan) is not None:
        part = f"vent {vent.entity_id.split('.')[-1]} target {int(vent.target)}°F"
        if vent.humidity_target is not None:
            part += f" hum target {int(vent.humidity_target)}%"
        if vent.override is not None:
            part += f" override {'on' if vent.override else 'off'}"
        parts.append(part)
    return "; ".join(parts)


def _classify_vent_change(
    old_state: State | None,
    new_state: State | None,
    ctx: Context,
    own_cmd: tuple[str, bool, float] | None,
    now: float,
) -> str:
    """
    Classify a vent fan state change for the manual override (CC-38/CC-39).

    Checked in order: ``"ignored"`` (not a real on<->off transition),
    ``"own"`` (the controller's own command context), ``"user"`` (context
    carries a user), ``"automation"`` (context has a parent), ``"own"`` again
    for a context-less change to the commanded state within
    ``VENT_ECHO_WINDOW_SECONDS`` (a device echoing under a fresh context),
    otherwise ``"manual"`` — a physical wall-switch press. ``own_cmd`` is
    ``(context id, commanded on-state, monotonic time)``.
    """
    old = old_state.state if old_state else None
    new = new_state.state if new_state else None
    if (
        old not in (STATE_ON, STATE_OFF)
        or new not in (STATE_ON, STATE_OFF)
        or old == new
    ):
        return "ignored"
    if own_cmd is not None and ctx.id == own_cmd[0]:
        return "own"
    if ctx.user_id is not None:
        return "user"
    if ctx.parent_id is not None:
        return "automation"
    if own_cmd is not None:
        _cmd_id, cmd_on, cmd_at = own_cmd
        if (new == STATE_ON) == cmd_on and now - cmd_at <= VENT_ECHO_WINDOW_SECONDS:
            return "own"
    return "manual"


def _fan_change_is_relevant(old_state: State | None, new_state: State | None) -> bool:
    """
    Whether a standalone fan update is a real on/off or speed change (CC-47).

    Both sides must be real on/off states, and either the on/off state changed
    or, with both on, the ``percentage`` or ``preset_mode`` attribute changed.
    """
    old = old_state.state if old_state else None
    new = new_state.state if new_state else None
    if old not in (STATE_ON, STATE_OFF) or new not in (STATE_ON, STATE_OFF):
        return False
    if old != new:
        return True
    if new != STATE_ON:
        return False
    return any(
        old_state.attributes.get(attr) != new_state.attributes.get(attr)
        for attr in ("percentage", "preset_mode")
    )


def _classify_fan_change(
    old_state: State | None,
    new_state: State | None,
    ctx: Context,
    own_cmd: tuple[str, float] | None,
    now: float,
) -> str:
    """
    Classify a standalone fan state change for the manual override (CC-46/CC-47).

    ``"ignored"`` unless ``_fan_change_is_relevant``. Then, in order:
    ``"own"`` (the controller's own command context), ``"user"`` (context
    carries a user), ``"automation"`` (context has a parent), ``"own"`` again
    for any context-less change within ``FAN_ECHO_WINDOW_SECONDS`` of the
    controller's last command to the fan — whatever the resulting state, since
    a single evaluation sends a multi-step turn_on + speed/preset + direction
    sequence — otherwise ``"manual"``. ``own_cmd`` is ``(context id,
    monotonic time)``.
    """
    if not _fan_change_is_relevant(old_state, new_state):
        return "ignored"
    if own_cmd is not None and ctx.id == own_cmd[0]:
        return "own"
    if ctx.user_id is not None:
        return "user"
    if ctx.parent_id is not None:
        return "automation"
    if own_cmd is not None and now - own_cmd[1] <= FAN_ECHO_WINDOW_SECONDS:
        return "own"
    return "manual"


def _setpoint_of(state: State | None) -> float | None:
    """Return a climate state's target temperature, or None if unusable (CC-42)."""
    if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
        return None
    raw = state.attributes.get("temperature")
    if raw is None:
        return None
    try:
        return float(raw)
    except TypeError, ValueError:
        return None


def _classify_climate_change(
    old_state: State | None,
    new_state: State | None,
    ctx: Context,
    own_cmd: tuple[str, int | None, float] | None,
    now: float,
) -> str:
    """
    Classify a climate entity state change for the setpoint hold (CC-42).

    Checked in order: ``"ignored"`` (no usable setpoint on either side, or an
    unchanged one — HVAC-mode-, fan-mode- or current-temperature-only
    updates), ``"own"`` (the controller's own command context),
    ``"automation"`` (context has a parent), ``"own"`` again for a change
    within ``SETPOINT_ECHO_WINDOW_SECONDS`` of a command that either landed
    within ``SETPOINT_TOLERANCE`` of the commanded setpoint or followed a
    non-setpoint command (mode/off — a device switching mode may surface its
    stored per-mode setpoint in a later poll under a fresh context),
    otherwise ``"manual"``. There is deliberately no
    ``"user"`` outcome: a change made in the HA app is a manual change.
    ``own_cmd`` is ``(context id, commanded whole-°F setpoint or None for a
    non-setpoint command, monotonic time)``.
    """
    old = _setpoint_of(old_state)
    new = _setpoint_of(new_state)
    if old is None or new is None or old == new:
        return "ignored"
    if own_cmd is not None and ctx.id == own_cmd[0]:
        return "own"
    if ctx.parent_id is not None:
        return "automation"
    if own_cmd is not None:
        _cmd_id, cmd_setpoint, cmd_at = own_cmd
        if now - cmd_at <= SETPOINT_ECHO_WINDOW_SECONDS and (
            cmd_setpoint is None or abs(new - cmd_setpoint) < SETPOINT_TOLERANCE
        ):
            return "own"
    return "manual"


class RoomController:
    """Reacts to a room's live entities and commands the physical devices."""

    def __init__(
        self, hass: HomeAssistant, entry: RoomClimateConfigEntry, room: Room
    ) -> None:
        """Initialize the controller."""
        self.hass = hass
        self.entry = entry
        self.room = room
        self._unsub_state = None
        self._tracked: frozenset[str] = frozenset()
        self._task: asyncio.Task | None = None
        # (hvac_mode, whole-°F value) RCC last successfully commanded to each
        # climate entity (CC-19), keyed by entity_id. Mode-aware so a
        # decision-mode switch (Heat<->Cool) is never mistaken for a
        # converged setpoint just because the two modes' desired values
        # coincide (e.g. both default to 70 °F) — see
        # ``_setpoint_needs_send`` in engine.py. Cleared while manual mode is
        # active, since the user may change device setpoints by hand.
        self._last_commanded_setpoints: dict[str, tuple[str, int]] = {}
        # Vent fan manual override (CC-38..CC-40): in-memory only. A dedicated
        # listener on the physical vent entity classifies its changes; a
        # manual one forces the vent on/off until the timer expires.
        self._unsub_vent: Callable[[], None] | None = None
        self._vent_override: bool | None = None
        self._vent_override_until: datetime | None = None
        self._unsub_vent_timer: Callable[[], None] | None = None
        # (context id, commanded on-state, time.monotonic()) of the last vent
        # command this controller sent, so its echo is never taken as manual.
        self._vent_cmd: tuple[str, bool, float] | None = None
        # Standalone fan manual override (CC-46..CC-48): in-memory only. A
        # dedicated listener on the room's physical fans classifies their
        # changes; a manual one stops the controller driving that fan until
        # its timer expires.
        self._unsub_fan: Callable[[], None] | None = None
        # entity_id -> (context id, time.monotonic()) of the last command this
        # controller sent to each fan, so its echoes are never taken as manual.
        self._fan_cmd: dict[str, tuple[str, float]] = {}
        # entity_id -> override end.
        self._fan_overrides: dict[str, datetime] = {}
        self._unsub_fan_timers: dict[str, Callable[[], None]] = {}
        # Thermostat setpoint hold (CC-41..CC-44): in-memory only. A dedicated
        # listener on the room's climate entities classifies setpoint changes;
        # a manual one stops the controller driving that entity (and its
        # power switch) until the hold timer expires.
        room_climates = (
            room.ac_climate if room.has_ac else None,
            room.heater_climate if room.has_heater else None,
        )
        self._climate_entities: frozenset[str] = frozenset(
            eid for eid in room_climates if eid
        )
        self._unsub_climate: Callable[[], None] | None = None
        # entity_id -> (context id, commanded whole-°F setpoint or None for a
        # non-setpoint command, time.monotonic()) of the last command this
        # controller sent to each climate entity, so its echo is never taken
        # as a manual change.
        self._climate_cmd: dict[str, tuple[str, int | None, float]] = {}
        # entity_id -> (hold end, the device setpoint that started the hold).
        self._setpoint_holds: dict[str, tuple[datetime, float]] = {}
        self._unsub_hold_timers: dict[str, Callable[[], None]] = {}

    # -- lifecycle -----------------------------------------------------------
    @callback
    def async_start(self) -> None:
        """Subscribe and run an initial evaluation."""
        self._resubscribe()
        if self.room.has_vent_fan and self.room.vent_fan_entity:
            # CC-38: a separate listener, never part of _tracked_ids, so a vent
            # change never triggers the generic evaluation path.
            self._unsub_vent = async_track_state_change_event(
                self.hass, [self.room.vent_fan_entity], self._on_vent_change
            )
        if self.room.has_fan and self.room.fan_entities:
            # CC-46: likewise a separate listener on the physical fans, never
            # part of _tracked_ids.
            self._unsub_fan = async_track_state_change_event(
                self.hass, list(self.room.fan_entities), self._on_fan_change
            )
        if self._climate_entities and self.room.setpoint_hold_minutes > 0:
            # CC-41: likewise a separate listener, so a climate entity's own
            # state changes never trigger the generic evaluation path.
            self._unsub_climate = async_track_state_change_event(
                self.hass, sorted(self._climate_entities), self._on_climate_change
            )
        self.async_request_run(trigger="startup")
        self._log_capabilities()
        # Pick up our own entities that register a moment after setup.
        self.entry.async_on_unload(
            async_call_later(self.hass, 3, self._delayed_resubscribe)
        )
        self.entry.async_on_unload(self.async_stop)

    @callback
    def async_stop(self) -> None:
        """Cancel work and unsubscribe."""
        if self._task and not self._task.done():
            self._task.cancel()
        if self._unsub_state:
            self._unsub_state()
            self._unsub_state = None
        if self._unsub_vent:
            self._unsub_vent()
            self._unsub_vent = None
        if self._unsub_vent_timer:
            self._unsub_vent_timer()
            self._unsub_vent_timer = None
        if self._unsub_fan:
            self._unsub_fan()
            self._unsub_fan = None
        for unsub in self._unsub_fan_timers.values():
            unsub()
        self._unsub_fan_timers.clear()
        self._fan_overrides.clear()
        self._fan_cmd.clear()
        if self._unsub_climate:
            self._unsub_climate()
            self._unsub_climate = None
        for unsub in self._unsub_hold_timers.values():
            unsub()
        self._unsub_hold_timers.clear()
        self._setpoint_holds.clear()
        self._climate_cmd.clear()

    @callback
    def _delayed_resubscribe(self, _now: object) -> None:
        self._resubscribe()
        self.async_request_run(trigger="startup")
        self._log_capabilities()

    def _log_capabilities(self) -> None:
        """
        Dump each configured climate/fan entity's capabilities at INFO (CC-L10).

        Called at startup and again after the delayed resubscribe, since an
        entity registered by another integration may not have a state yet when
        the controller first starts.
        """
        room = self.room
        if room.has_ac:
            _CAPABILITIES_LOGGER.info(
                "[room=%s] A/C capabilities: %s",
                room.key,
                describe_climate_capabilities(self.hass, room.ac_climate),
            )
            if room.ac_fan_entity:
                _CAPABILITIES_LOGGER.info(
                    "[room=%s] A/C fan capabilities: %s",
                    room.key,
                    describe_fan_capabilities(self.hass, room.ac_fan_entity),
                )
        if room.has_heater and not room.combined:
            _CAPABILITIES_LOGGER.info(
                "[room=%s] Heater capabilities: %s",
                room.key,
                describe_climate_capabilities(self.hass, room.heater_climate),
            )
            if room.heater_fan_entity:
                _CAPABILITIES_LOGGER.info(
                    "[room=%s] Heater fan capabilities: %s",
                    room.key,
                    describe_fan_capabilities(self.hass, room.heater_fan_entity),
                )
        if room.has_fan:
            for eid in room.fan_entities:
                _CAPABILITIES_LOGGER.info(
                    "[room=%s] Fan %s capabilities: %s",
                    room.key,
                    eid,
                    describe_fan_capabilities(self.hass, eid),
                )
        # CC-36: a vent fan on the "fan" domain gets the same capability dump
        # as the other fan entities above; a "switch" or "light" domain vent
        # (like the A/C/heater power switches) has no capability dump to offer.
        if (
            room.has_vent_fan
            and room.vent_fan_entity
            and room.vent_fan_entity.split(".")[0] == "fan"
        ):
            _CAPABILITIES_LOGGER.info(
                "[room=%s] Vent fan capabilities: %s",
                room.key,
                describe_fan_capabilities(self.hass, room.vent_fan_entity),
            )

    # -- subscriptions -------------------------------------------------------
    @callback
    def _resubscribe(self) -> None:
        ids = self._tracked_ids()
        if ids == self._tracked:
            return
        self._tracked = ids
        if self._unsub_state:
            self._unsub_state()
            self._unsub_state = None
        if ids:
            self._unsub_state = async_track_state_change_event(
                self.hass, list(ids), self._on_change
            )

    def _tracked_ids(self) -> frozenset[str]:
        """Temp/humidity sensors plus whichever room live entities currently resolve."""
        ids: set[str] = set()
        if self.room.temperature_sensor:
            ids.add(self.room.temperature_sensor)
        if self.room.humidity_sensor:
            ids.add(self.room.humidity_sensor)
        ids.update(self.room.window_sensors)
        for device in self.room.devices:
            if device in (DEVICE_FAN, DEVICE_VENT):
                continue
            for key in (
                KEY_USE[device],
                KEY_TARGET[device],
                KEY_MEDIUM_OFFSET[device],
                KEY_HIGH_OFFSET[device],
            ):
                domain = "switch" if key.startswith("use_") else "number"
                if eid := self._resolve(key, domain):
                    ids.add(eid)
        if self.room.has_fan:
            ids.update(self._fan_tracked_ids())
        if self.room.has_vent_fan:
            ids.update(self._vent_tracked_ids())
        for key in (
            KEY_MANUAL_MODE,
            KEY_AC_FAN_ONLY,
            KEY_HEATER_FAN_ONLY,
            KEY_AC_DEVICE_MANAGED,
            KEY_HEATER_DEVICE_MANAGED,
        ):
            if eid := self._resolve(key, "switch"):
                ids.add(eid)
        return frozenset(ids)

    def _fan_tracked_ids(self) -> set[str]:
        """
        Standalone-fan live entities, including per-fan humidity (CC-37).

        The physical fan entities themselves are not tracked here: a dedicated
        listener (``_on_fan_change``) classifies their changes for the CC-46
        manual override instead.
        """
        fan_keys: list[tuple[str, str]] = [
            (KEY_MEDIUM_OFFSET["fan"], "number"),
            (KEY_HIGH_OFFSET["fan"], "number"),
        ]
        for fan_eid in self.room.fan_entities:
            slug = fan_slug(fan_eid)
            fan_keys += [
                (fan_use_key(slug), "switch"),
                (fan_target_key(slug), "number"),
                (fan_reverse_key(slug), "switch"),
            ]
            # The humidity numbers exist only when the room also reports
            # humidity (per-fan, CC-37).
            if self.room.humidity_sensor:
                fan_keys += [
                    (fan_humidity_target_key(slug), "number"),
                    (fan_humidity_medium_key(slug), "number"),
                    (fan_humidity_high_key(slug), "number"),
                ]
        return {eid for key, domain in fan_keys if (eid := self._resolve(key, domain))}

    def _vent_tracked_ids(self) -> set[str]:
        """
        Vent-fan live entities (CC-36/CC-37).

        The physical vent entity itself is not tracked by the generic
        evaluation listener: a dedicated listener (``_on_vent_change``)
        classifies its changes for the CC-38 manual override instead. A
        non-manual change is still corrected on the next natural evaluation.
        """
        ids: set[str] = set()
        vent_keys: list[tuple[str, str]] = [
            (KEY_USE[DEVICE_VENT], "switch"),
            (KEY_TARGET[DEVICE_VENT], "number"),
        ]
        if self.room.humidity_sensor:
            vent_keys.append((KEY_VENT_HUMIDITY_TARGET, "number"))
        ids.update(
            eid for key, domain in vent_keys if (eid := self._resolve(key, domain))
        )
        return ids

    @callback
    def _on_change(self, event: Event[EventStateChangedData]) -> None:
        data = event.data
        entity_id: str = data["entity_id"]
        old = data["old_state"]
        new = data["new_state"]
        old_val = old.state if old else None
        new_val = new.state if new else None
        changed = old_val != new_val
        trigger = f"{entity_id} changed"
        if changed and entity_id == self.room.temperature_sensor:
            _SENSOR_LOGGER.info(
                "[room=%s] Temperature changed: %s → %s°F",
                self.room.key,
                old_val,
                new_val,
            )
            trigger = f"temperature {old_val}→{new_val}°F"
        elif entity_id == self.room.humidity_sensor:
            if changed:
                _SENSOR_LOGGER.info(
                    "[room=%s] Humidity changed: %s → %s%%",
                    self.room.key,
                    old_val,
                    new_val,
                )
                trigger = f"humidity {old_val}→{new_val}%"
            if not (self.room.has_fan or self.room.has_vent_fan):
                # Humidity is inert without fans or a vent fan (CC-28/CC-36):
                # the evaluation could not change anything, and requesting one
                # would cancel a run already in flight.
                return
        elif changed and entity_id in self.room.window_sensors:
            state_label = "opened" if new_val == "on" else "closed"
            _SENSOR_LOGGER.info(
                "[room=%s] Window %s %s",
                self.room.key,
                entity_id,
                state_label,
            )
            trigger = f"window {entity_id} {state_label}"
        self._resubscribe()
        self.async_request_run(trigger=trigger)

    # -- vent fan manual override (CC-38..CC-40) -----------------------------
    @callback
    def _on_vent_change(self, event: Event[EventStateChangedData]) -> None:
        """Classify a vent fan change; a manual one starts an override (CC-38)."""
        data = event.data
        old = data["old_state"]
        new = data["new_state"]
        ctx = event.context
        kind = _classify_vent_change(old, new, ctx, self._vent_cmd, time.monotonic())
        if kind == "ignored":
            return
        if kind in ("own", "manual"):
            # The echo allowance is one-shot: once the echo has been seen (or
            # a real press superseded the command), a later change to the
            # commanded state must not be taken for the echo.
            self._vent_cmd = None
        outcome = "no override"
        if kind == "manual":
            # Same read (and dormant default) as _build_inputs (CC-40).
            if self._switch_state(KEY_MANUAL_MODE, default=True):
                outcome = "no override (manual mode)"
            else:
                self._start_vent_override(new.state == STATE_ON)
                until = dt_util.as_local(self._vent_override_until)
                outcome = (
                    f"override {'on' if self._vent_override else 'off'} "
                    f"until {until:%H:%M}"
                )
        _LOGGER.info(
            "[room=%s] Vent fan %s %s→%s: %s "
            "(context id=%s user_id=%s parent_id=%s) — %s",
            self.room.key,
            data["entity_id"],
            old.state,
            new.state,
            kind,
            ctx.id,
            ctx.user_id,
            ctx.parent_id,
            outcome,
        )

    @callback
    def _start_vent_override(self, on: bool) -> None:  # noqa: FBT001
        """Hold the vent fan on/off for VENT_OVERRIDE_SECONDS (CC-38)."""
        if self._unsub_vent_timer:
            self._unsub_vent_timer()
        self._vent_override = on
        self._vent_override_until = dt_util.utcnow() + timedelta(
            seconds=VENT_OVERRIDE_SECONDS
        )
        self._unsub_vent_timer = async_call_later(
            self.hass, VENT_OVERRIDE_SECONDS, self._vent_override_expired
        )
        self._publish_vent_override()
        self.async_request_run(trigger="vent fan override started")

    @callback
    def _vent_override_expired(self, _now: object) -> None:
        """End the override; normal rules decide at once (CC-38)."""
        self._unsub_vent_timer = None
        self._vent_override = None
        self._vent_override_until = None
        self._publish_vent_override()
        _LOGGER.info("[room=%s] Vent fan override expired", self.room.key)
        self._notify("vent_fan", "Vent fan override ended — resuming climate control.")
        self.async_request_run(trigger="vent fan override expired")

    @callback
    def _clear_vent_override(self, reason: str) -> None:
        """Drop an active override early, e.g. when Manual Mode turns on (CC-40)."""
        if self._vent_override is None:
            return
        if self._unsub_vent_timer:
            self._unsub_vent_timer()
            self._unsub_vent_timer = None
        self._vent_override = None
        self._vent_override_until = None
        self._publish_vent_override()
        _LOGGER.info("[room=%s] Vent fan override cleared: %s", self.room.key, reason)

    @callback
    def _publish_vent_override(self) -> None:
        """Push the override state to the room's status sensor (CC-40)."""
        if self._vent_override is None:
            state = "none"
        else:
            state = "on" if self._vent_override else "off"
        async_dispatcher_send(
            self.hass,
            f"{SIGNAL_VENT_OVERRIDE}_{self.entry.entry_id}_{self.room.key}",
            state,
            self._vent_override_until,
        )

    # -- standalone fan manual override (CC-46..CC-48) -----------------------
    @callback
    def _on_fan_change(self, event: Event[EventStateChangedData]) -> None:
        """Classify a standalone fan change; a manual one starts an override (CC-46)."""
        data = event.data
        entity_id: str = data["entity_id"]
        old = data["old_state"]
        new = data["new_state"]
        ctx = event.context
        kind = _classify_fan_change(
            old, new, ctx, self._fan_cmd.get(entity_id), time.monotonic()
        )
        if kind == "ignored":
            return
        outcome = "no override"
        level = logging.DEBUG
        if kind == "manual":
            level = logging.INFO
            # A manual change supersedes any (already expired) command record.
            # An "own" result deliberately keeps it: one evaluation's
            # multi-step command sequence echoes several times, and the
            # record ages out via the echo window instead (CC-47).
            self._fan_cmd.pop(entity_id, None)
            # Same read (and dormant default) as _build_inputs (CC-48).
            if self._switch_state(KEY_MANUAL_MODE, default=True):
                outcome = "no override (manual mode)"
            else:
                restarted = entity_id in self._fan_overrides
                self._start_fan_override(entity_id)
                until = dt_util.as_local(self._fan_overrides[entity_id])
                prefix = "override restarted" if restarted else "override"
                outcome = f"{prefix} until {until:%H:%M}"
        _LOGGER.log(
            level,
            "[room=%s] Fan %s %s→%s: %s (context id=%s user_id=%s parent_id=%s) — %s",
            self.room.key,
            entity_id,
            old.state,
            new.state,
            kind,
            ctx.id,
            ctx.user_id,
            ctx.parent_id,
            outcome,
        )

    @callback
    def _start_fan_override(self, entity_id: str) -> None:
        """Stop driving ``entity_id`` for FAN_OVERRIDE_SECONDS (CC-46)."""
        if unsub := self._unsub_fan_timers.pop(entity_id, None):
            unsub()
        self._fan_overrides[entity_id] = dt_util.utcnow() + timedelta(
            seconds=FAN_OVERRIDE_SECONDS
        )
        self._unsub_fan_timers[entity_id] = async_call_later(
            self.hass,
            FAN_OVERRIDE_SECONDS,
            partial(self._fan_override_expired, entity_id),
        )
        self._publish_fan_override(entity_id)
        self.async_request_run(trigger="fan override started")

    @callback
    def _fan_override_expired(self, entity_id: str, _now: object) -> None:
        """End a fan override; normal rules decide at once (CC-46/CC-44)."""
        self._unsub_fan_timers.pop(entity_id, None)
        self._fan_overrides.pop(entity_id, None)
        self._publish_fan_override(entity_id)
        _LOGGER.info("[room=%s] Fan override expired: %s", self.room.key, entity_id)
        state = self.hass.states.get(entity_id)
        name = (state.attributes.get("friendly_name") if state else None) or "Fan"
        self._notify(
            f"fan_{fan_slug(entity_id)}",
            f"{name} override ended — resuming climate control.",
        )
        self.async_request_run(trigger="fan override expired")

    @callback
    def _clear_fan_overrides(self, reason: str) -> None:
        """Drop every active fan override early, e.g. for Manual Mode (CC-48)."""
        for entity_id in list(self._fan_overrides):
            if unsub := self._unsub_fan_timers.pop(entity_id, None):
                unsub()
            del self._fan_overrides[entity_id]
            self._publish_fan_override(entity_id)
            _LOGGER.info(
                "[room=%s] Fan override cleared: %s: %s",
                self.room.key,
                entity_id,
                reason,
            )

    @callback
    def _publish_fan_override(self, entity_id: str) -> None:
        """Push a fan's override state to its status sensor (CC-48)."""
        until = self._fan_overrides.get(entity_id)
        async_dispatcher_send(
            self.hass,
            f"{SIGNAL_FAN_OVERRIDE}_{self.entry.entry_id}_{self.room.key}_"
            f"{fan_slug(entity_id)}",
            "active" if until else "none",
            until,
        )

    # -- thermostat setpoint hold (CC-41..CC-44) -----------------------------
    @callback
    def _on_climate_change(self, event: Event[EventStateChangedData]) -> None:
        """Classify a climate setpoint change; a manual one starts a hold (CC-41)."""
        data = event.data
        entity_id: str = data["entity_id"]
        old = data["old_state"]
        new = data["new_state"]
        ctx = event.context
        kind = _classify_climate_change(
            old, new, ctx, self._climate_cmd.get(entity_id), time.monotonic()
        )
        if kind == "ignored":
            # CC-L12: unavailable/unknown transitions and unchanged-target
            # updates (the most frequent climate changes) are not logged.
            return
        old_setpoint = _setpoint_of(old)
        new_setpoint = _setpoint_of(new)
        outcome = "no hold"
        level = logging.DEBUG
        if kind == "manual":
            level = logging.INFO
            # A real manual change supersedes the command record. An "own"
            # result deliberately keeps it: devices commonly emit a
            # context-tagged optimistic write and then a context-less poll
            # with a rounded value seconds later; the record ages out via the
            # echo window instead.
            self._climate_cmd.pop(entity_id, None)
            # Same read (and dormant default) as _build_inputs.
            if self._switch_state(KEY_MANUAL_MODE, default=True):
                outcome = "no hold (manual mode)"
            else:
                restarted = entity_id in self._setpoint_holds
                self._start_setpoint_hold(entity_id, new_setpoint)
                until = dt_util.as_local(self._setpoint_holds[entity_id][0])
                prefix = "hold restarted" if restarted else "hold"
                outcome = f"{prefix} until {until:%H:%M}"
        _LOGGER.log(
            level,
            "[room=%s] Climate %s setpoint %s→%s: %s (context id=%s parent_id=%s) — %s",
            self.room.key,
            entity_id,
            old_setpoint,
            new_setpoint,
            kind,
            ctx.id,
            ctx.parent_id,
            outcome,
        )

    @callback
    def _start_setpoint_hold(self, entity_id: str, setpoint: float) -> None:
        """Stop driving ``entity_id`` for the room's hold duration (CC-41)."""
        if unsub := self._unsub_hold_timers.pop(entity_id, None):
            unsub()
        minutes = self.room.setpoint_hold_minutes
        until = dt_util.utcnow() + timedelta(minutes=minutes)
        self._setpoint_holds[entity_id] = (until, setpoint)
        self._unsub_hold_timers[entity_id] = async_call_later(
            self.hass, minutes * 60, partial(self._setpoint_hold_expired, entity_id)
        )
        self._publish_setpoint_hold(entity_id)
        self.async_request_run(trigger="setpoint hold started")

    @callback
    def _setpoint_hold_expired(self, entity_id: str, _now: object) -> None:
        """End a hold; the controller re-asserts its setpoint at once (CC-41/CC-44)."""
        self._unsub_hold_timers.pop(entity_id, None)
        self._setpoint_holds.pop(entity_id, None)
        # CC-19: forget the commanded setpoint so the no-memory path compares
        # the device's (manually changed) setpoint and re-sends RCC's value.
        self._last_commanded_setpoints.pop(entity_id, None)
        self._publish_setpoint_hold(entity_id)
        _LOGGER.info("[room=%s] Setpoint hold expired: %s", self.room.key, entity_id)
        role = self._hold_role(entity_id)
        label = "A/C" if role == "ac" else "Heater"
        self._notify(role, f"{label} hold ended — resuming climate control.")
        self.async_request_run(trigger="setpoint hold expired")

    @callback
    def _clear_setpoint_holds(self, reason: str) -> None:
        """Drop every active hold early, e.g. when Manual Mode turns on (CC-43)."""
        for entity_id in list(self._setpoint_holds):
            if unsub := self._unsub_hold_timers.pop(entity_id, None):
                unsub()
            del self._setpoint_holds[entity_id]
            self._publish_setpoint_hold(entity_id)
            _LOGGER.info(
                "[room=%s] Setpoint hold cleared: %s: %s",
                self.room.key,
                entity_id,
                reason,
            )

    def _hold_role(self, entity_id: str) -> str:
        """Device role of a held climate entity ("ac" for a combined room)."""
        return "ac" if entity_id == self.room.ac_climate else "heater"

    @callback
    def _publish_setpoint_hold(self, entity_id: str) -> None:
        """Push a climate entity's hold state to its status sensor (CC-43)."""
        hold = self._setpoint_holds.get(entity_id)
        async_dispatcher_send(
            self.hass,
            f"{SIGNAL_SETPOINT_HOLD}_{self.entry.entry_id}_{self.room.key}_"
            f"{self._hold_role(entity_id)}",
            "active" if hold else "none",
            hold[0] if hold else None,
            hold[1] if hold else None,
        )

    @callback
    def _notify(self, device: str, message: str) -> None:
        """Send a hold-ended notification in the background (CC-44)."""
        if self.room.notify_on_hold_end:
            self.hass.async_create_task(
                async_send_hold_ended(self.hass, self.room, device, message)
            )

    def _resolve_command(self, cmd: Command) -> Command:
        """
        Resolve a command against the device's *live* state before it is sent.

        CC-35: clamp-only. The engine already computed the desired setpoint
        from the room target and the configured offset; this just clamps that
        raw value into the device's *live* min/max (CC-9's 1 °F margin;
        ``clamp_setpoint``), read fresh from the entity's current state
        (rather than clamping against the engine's build-time snapshot) so a
        mode-dependent range (e.g. an A/C reporting different limits off vs
        cool) is honored. Used by ``_run`` both at send time and when
        rendering the CC-L7 description, so the logged value always matches
        what is actually sent. ``_run`` resolves each command in order, after
        any preceding ``SetHvacMode`` in the same evaluation, so the live
        range read here reflects what the device will actually validate
        against. ``cmd.hvac_mode`` is no longer consulted here (kept on the
        dataclass only for the CC-L7 description) — a stale build-time
        snapshot mid mode-transition (e.g. a combined heat pump's fan_only
        reporting a degenerate min/max 0/2) is not re-derived; instead `_run`'s
        resolved-vs-memory skip (below) absorbs it without looping.
        """
        if isinstance(cmd, SetTemperature):
            state = self.hass.states.get(cmd.entity_id)
            attrs = state.attributes if state else {}
            temperature = clamp_setpoint(
                cmd.temperature, attrs.get("min_temp"), attrs.get("max_temp")
            )
            if temperature != cmd.temperature:
                return replace(cmd, temperature=temperature)
        return cmd

    # -- evaluation ----------------------------------------------------------
    @callback
    def async_request_run(self, trigger: str = "evaluation") -> None:
        """Restart the evaluation task (restart semantics, like the blueprint)."""
        if self._task and not self._task.done():
            self._task.cancel()
        self._task = self.hass.async_create_task(
            self._run(trigger), f"{DOMAIN} control {self.room.key}"
        )

    @callback
    def async_resume_control(self, source: str) -> bool:
        """
        End every setpoint hold, the vent override and fan overrides now (CC-45).

        Never notifies: resuming is a deliberate user action, like a Manual
        Mode clear. Returns whether anything was active.
        """
        held = list(self._setpoint_holds)
        had_vent = self._vent_override is not None
        fans = len(self._fan_overrides)
        reason = f"resume control ({source})"
        self._clear_setpoint_holds(reason)
        self._clear_vent_override(reason)
        self._clear_fan_overrides(reason)
        # CC-19: forget the commanded setpoint of each formerly held entity so
        # the no-memory path re-asserts RCC's value (as on hold expiry).
        for entity_id in held:
            self._last_commanded_setpoints.pop(entity_id, None)
        if held or had_vent or fans:
            _LOGGER.info(
                "[room=%s] Resume control (%s): cleared %d setpoint hold(s), "
                "vent override %s, %d fan override(s)",
                self.room.key,
                source,
                len(held),
                "yes" if had_vent else "no",
                fans,
            )
        else:
            _LOGGER.debug(
                "[room=%s] Resume control (%s): nothing to resume",
                self.room.key,
                source,
            )
        self.async_request_run(trigger="resume control")
        return bool(held or had_vent or fans)

    async def _run(self, trigger: str = "evaluation") -> None:
        try:
            inputs = self._build_inputs()
            if inputs is None:
                return
            commands = compute_commands(inputs)
            action_descriptions: list[str] = []
            for cmd in commands:
                if isinstance(cmd, Delay):
                    await asyncio.sleep(cmd.ms / 1000)
                    continue
                # Resolve against the device's *live* range, read now rather
                # than from the build-time snapshot: an A/C reports a
                # mode-dependent range (off vs cool), and any preceding
                # SetHvacMode has already switched it, so this reflects the
                # range the device will actually validate against (CC-35's
                # live clamp). Resolved once here and reused for both the
                # service call and the CC-L7 description, so the log always
                # matches what was actually sent.
                resolved_cmd = self._resolve_command(cmd)
                # CC-19: a mode-transition snapshot (e.g. fan_only -> cool) can
                # resolve the engine's desired setpoint against a degenerate
                # pre-transition range, so the *live-resolved* value can land
                # back on what memory already has even though the engine's
                # raw desired value didn't match. Drop it here rather than
                # re-sending a value the device was already just commanded.
                if isinstance(
                    resolved_cmd, SetTemperature
                ) and self._last_commanded_setpoints.get(resolved_cmd.entity_id) == (
                    resolved_cmd.hvac_mode,
                    resolved_cmd.temperature,
                ):
                    _LOGGER.debug(
                        "Room %s: skipping SetTemperature %s=%s°F "
                        "(resolved value matches last-commanded memory)",
                        self.room.key,
                        resolved_cmd.entity_id,
                        resolved_cmd.temperature,
                    )
                    continue
                action_descriptions.append(_describe_command(resolved_cmd, self.room))
                domain, service, data = _service_for(resolved_cmd)
                # Isolate each call: one device rejecting a command (e.g. a
                # transient out-of-range setpoint) must not abandon the
                # remaining commands for this room.
                try:
                    await self._call_service(resolved_cmd, domain, service, data)
                except asyncio.CancelledError:
                    raise
                except Exception:
                    _LOGGER.exception(
                        "Room %s: command failed: %s.%s %s",
                        self.room.key,
                        domain,
                        service,
                        data,
                    )
                else:
                    # CC-19: remember the (mode, live-clamped value) pair that
                    # was actually sent so the next evaluation's
                    # memory-vs-desired compare is self-consistent in steady
                    # state, and a mode switch is never mistaken for a match.
                    # Only on success — a failed call must retry next
                    # evaluation.
                    if isinstance(resolved_cmd, SetTemperature):
                        self._last_commanded_setpoints[resolved_cmd.entity_id] = (
                            resolved_cmd.hvac_mode,
                            resolved_cmd.temperature,
                        )
            if action_descriptions:
                _LOGGER.info(
                    "[room=%s] RCC commanded: %s (trigger: %s; %s)",
                    self.room.key,
                    ", ".join(action_descriptions),
                    trigger,
                    _threshold_context(self.room, inputs),
                )
        except asyncio.CancelledError:
            raise
        except Exception:
            _LOGGER.exception("Room %s: control evaluation failed", self.room.key)

    async def _call_service(
        self, cmd: Command, domain: str, service: str, data: dict
    ) -> None:
        """
        Send one command's service call (blocking) under its own context.

        CC-39: a vent fan command's context is recorded in ``_vent_cmd`` before
        the await, so its state-change echo is never mistaken for a manual
        press. On success the record's time is refreshed so the echo window
        runs from call completion — unless the echo already consumed it during
        the call. A failed vent call forgets it; a cancelled one keeps it,
        since the device may still act on it.

        CC-42: a climate command is recorded the same way in ``_climate_cmd``
        (with the commanded setpoint for ``SetTemperature``, else None), so its
        echo never starts a setpoint hold.

        CC-47: a standalone fan command is recorded the same way in
        ``_fan_cmd`` (context id and time only), so its echoes never start a
        fan override. That record is kept independently of the vent/climate
        records, so an entity configured both as the vent fan and as a
        standalone fan is covered by both.
        """
        ctx = Context()
        eid = cmd.entity_id
        is_fan = eid in self.room.fan_entities
        if is_fan:
            self._fan_cmd[eid] = (ctx.id, time.monotonic())
        try:
            await self._call_recorded(ctx, cmd, domain, service, data)
        except Exception:
            if is_fan:
                self._fan_cmd.pop(eid, None)
            raise
        if is_fan:
            record = self._fan_cmd.get(eid)
            if record is not None and record[0] == ctx.id:
                self._fan_cmd[eid] = (ctx.id, time.monotonic())

    async def _call_recorded(
        self, ctx: Context, cmd: Command, domain: str, service: str, data: dict
    ) -> None:
        """Make the call under ``ctx``, keeping the vent/climate records (CC-39/42)."""
        eid = cmd.entity_id
        if eid == self.room.vent_fan_entity:
            cmd_on = service == "turn_on"
            self._vent_cmd = (ctx.id, cmd_on, time.monotonic())
            try:
                await self.hass.services.async_call(
                    domain, service, data, blocking=True, context=ctx
                )
            except Exception:
                self._vent_cmd = None
                raise
            if self._vent_cmd is not None and self._vent_cmd[0] == ctx.id:
                self._vent_cmd = (ctx.id, cmd_on, time.monotonic())
            return
        if eid not in self._climate_entities:
            await self.hass.services.async_call(
                domain, service, data, blocking=True, context=ctx
            )
            return
        setpoint = cmd.temperature if isinstance(cmd, SetTemperature) else None
        self._climate_cmd[eid] = (ctx.id, setpoint, time.monotonic())
        try:
            await self.hass.services.async_call(
                domain, service, data, blocking=True, context=ctx
            )
        except Exception:
            self._climate_cmd.pop(eid, None)
            raise
        record = self._climate_cmd.get(eid)
        if record is not None and record[0] == ctx.id:
            self._climate_cmd[eid] = (ctx.id, setpoint, time.monotonic())

    def _build_inputs(self) -> EngineInputs | None:
        """Read all live + device state; None if manual mode or invalid temp."""
        room = self.room
        # Default to manual (dormant) when the state can't be read, so a lost or
        # not-yet-restored switch state never silently re-activates control.
        if self._switch_state(KEY_MANUAL_MODE, default=True):
            # CC-19: forget commanded setpoints while dormant — the user may
            # change device setpoints by hand during manual mode, so
            # re-activation must re-enforce rather than trust stale memory.
            self._last_commanded_setpoints.clear()
            # CC-40: Manual Mode ends any vent fan override.
            self._clear_vent_override("manual mode")
            # CC-48: ... and any standalone fan override.
            self._clear_fan_overrides("manual mode")
            # CC-43: Manual Mode likewise ends any setpoint hold.
            self._clear_setpoint_holds("manual mode")
            return None
        room_temp = self._temperature()
        if room_temp is None:
            return None

        target_cooling = self._number(KEY_TARGET["cooling"], 72.0)
        target_heating = self._number(KEY_TARGET["heating"], 68.0)
        cool_med = self._number(KEY_MEDIUM_OFFSET["cooling"], 3.0)
        cool_high = self._number(KEY_HIGH_OFFSET["cooling"], 6.0)
        heat_med = self._number(KEY_MEDIUM_OFFSET["heating"], 3.0)
        heat_high = self._number(KEY_HIGH_OFFSET["heating"], 6.0)

        fan_med = self._number(KEY_MEDIUM_OFFSET["fan"], 3.0)
        fan_high = self._number(KEY_HIGH_OFFSET["fan"], 6.0)
        # Room humidity reading, shared by every humidity-triggered device
        # (CC-28/CC-36); each fan/vent below resolves its own target/offsets
        # against it.
        room_humidity = None
        if room.humidity_sensor and (room.has_fan or room.has_vent_fan):
            room_humidity = self._humidity()

        fans: list[FanControl] = []
        for eid in room.fan_entities:
            info = self._fan_info(eid)
            if info is None:
                continue  # physical fan not available yet; controlled when it returns
            slug = fan_slug(eid)
            target = self._number(fan_target_key(slug), 72.0)
            # Per-fan humidity trigger (CC-37): each fan has its own target +
            # offsets, resolved into absolute %RH thresholds here, matching how
            # the temperature tiers are passed. Only present when the room
            # reports humidity at all.
            h_target = h_medium = h_high = None
            if room.humidity_sensor:
                h_target = self._number(
                    fan_humidity_target_key(slug), float(DEFAULT_HUMIDITY_TARGET)
                )
                h_medium = h_target + self._number(
                    fan_humidity_medium_key(slug),
                    float(DEFAULT_HUMIDITY_MEDIUM_OFFSET),
                )
                h_high = h_target + self._number(
                    fan_humidity_high_key(slug), float(DEFAULT_HUMIDITY_HIGH_OFFSET)
                )
            fans.append(
                FanControl(
                    info=info,
                    use=self._switch_state(fan_use_key(slug), default=False),
                    target=target,
                    medium=target + fan_med,
                    high=target + fan_high,
                    reverse=self._switch_state(fan_reverse_key(slug), default=False),
                    humidity_target=h_target,
                    humidity_medium=h_medium,
                    humidity_high=h_high,
                    # CC-46: a fan under a manual override gets no commands.
                    held=eid in self._fan_overrides,
                )
            )

        vent_fan = self._vent_fan_control(room)

        return EngineInputs(
            combined=room.combined,
            room_temp=room_temp,
            ac=self._climate_info(room.ac_climate) if room.has_ac else None,
            heater=(
                self._climate_info(room.heater_climate)
                if room.has_heater and not room.combined
                else None
            ),
            fans=tuple(fans),
            ac_fan=self._fan_info(room.ac_fan_entity),
            heater_fan=self._fan_info(room.heater_fan_entity),
            ac_power=self._switch_info(room.ac_power_switch),
            heater_power=self._switch_info(room.heater_power_switch),
            use_ac=self._switch_state(KEY_USE["cooling"], default=False),
            use_heater=self._switch_state(KEY_USE["heating"], default=False),
            ac_fan_only_override=self._switch_state(KEY_AC_FAN_ONLY, default=False),
            heater_fan_only_override=self._switch_state(
                KEY_HEATER_FAN_ONLY, default=False
            ),
            heater_setpoint_offset=room.heater_setpoint_offset,
            ac_setpoint_offset=room.ac_setpoint_offset,
            # CC-49: a combined room has only the A/C switch; the engine
            # applies it to both roles.
            ac_device_managed=self._switch_state(KEY_AC_DEVICE_MANAGED, default=False),
            heater_device_managed=self._switch_state(
                KEY_HEATER_DEVICE_MANAGED, default=False
            ),
            target_cooling=target_cooling,
            cooling_medium=target_cooling + cool_med,
            cooling_high=target_cooling + cool_high,
            target_heating=target_heating,
            heating_medium=target_heating - heat_med,
            heating_high=target_heating - heat_high,
            command_delay_ms=int(room.command_delay * 1000),
            power_on_delay_ms=int(room.power_on_delay * 1000),
            window_open=self._window_open(),
            room_humidity=room_humidity,
            vent_fan=vent_fan,
        )

    def _vent_fan_control(self, room: Room) -> VentFanControl | None:
        """
        Build the room's vent-fan control, or None when unavailable (CC-31).

        Mirrors the standalone-fan pattern (``info is None: continue``): a
        configured but not-yet-available vent entity is simply skipped for
        this evaluation rather than commanded against stale/default state.
        """
        if not (room.has_vent_fan and room.vent_fan_entity):
            return None
        state = self.hass.states.get(room.vent_fan_entity)
        if state is None or state.state in _INVALID:
            return None
        humidity_target = None
        if room.humidity_sensor:
            humidity_target = self._number(
                KEY_VENT_HUMIDITY_TARGET, float(DEFAULT_HUMIDITY_TARGET)
            )
        return VentFanControl(
            entity_id=room.vent_fan_entity,
            domain=room.vent_fan_entity.split(".")[0],
            is_on=state.state == STATE_ON,
            use=self._switch_state(KEY_USE[DEVICE_VENT], default=False),
            target=self._number(
                KEY_TARGET[DEVICE_VENT], float(room.limits[DEVICE_VENT]["min"])
            ),
            humidity_target=humidity_target,
            override=self._vent_override,
        )

    # -- state readers -------------------------------------------------------
    def _resolve(self, key: str, domain: str) -> str | None:
        return er.async_get(self.hass).async_get_entity_id(
            domain, DOMAIN, room_uid(self.entry.entry_id, self.room.key, key)
        )

    def _temperature(self) -> float | None:
        if not self.room.temperature_sensor:
            return None
        state = self.hass.states.get(self.room.temperature_sensor)
        if state is None or state.state in _INVALID:
            return None
        try:
            return float(state.state)
        except TypeError, ValueError:
            return None

    def _humidity(self) -> float | None:
        if not self.room.humidity_sensor:
            return None
        state = self.hass.states.get(self.room.humidity_sensor)
        if state is None or state.state in _INVALID:
            return None
        try:
            return float(state.state)
        except TypeError, ValueError:
            return None

    def _number(self, key: str, default: float) -> float:
        eid = self._resolve(key, "number")
        if eid and (state := self.hass.states.get(eid)) and state.state not in _INVALID:
            try:
                return float(state.state)
            except TypeError, ValueError:
                return default
        return default

    def _switch_state(self, key: str, *, default: bool) -> bool:
        eid = self._resolve(key, "switch")
        if eid and (state := self.hass.states.get(eid)):
            return state.state == STATE_ON
        return default

    def _window_open(self) -> bool:
        """
        Return True if ANY of the room's window sensors reads open (CC-20).

        Missing/unavailable/unknown sensors are treated as closed (CC-21); the
        aggregation + fail-safe live in the pure engine helper.
        """
        states = (self.hass.states.get(eid) for eid in self.room.window_sensors)
        return any_window_open(s.state if s else None for s in states)

    def _climate_info(self, entity_id: str | None) -> ClimateInfo | None:
        if not entity_id:
            return None
        state = self.hass.states.get(entity_id)
        if state is None:
            return None
        attrs = state.attributes
        features = int(attrs.get("supported_features") or 0)
        raw_setpoint = attrs.get("temperature")
        memory = self._last_commanded_setpoints.get(entity_id)
        return ClimateInfo(
            entity_id=entity_id,
            hvac_mode=attrs.get("hvac_mode") or state.state,
            fan_mode=attrs.get("fan_mode"),
            hvac_modes=tuple(attrs.get("hvac_modes") or ()),
            fan_modes=tuple(attrs.get("fan_modes") or ()),
            min_temp=attrs.get("min_temp"),
            max_temp=attrs.get("max_temp"),
            supports_set_temp=bool(features & 1),
            current_setpoint=float(raw_setpoint) if raw_setpoint is not None else None,
            last_commanded_setpoint=memory[1] if memory else None,
            last_commanded_hvac_mode=memory[0] if memory else None,
            held=entity_id in self._setpoint_holds,
        )

    def _fan_info(self, entity_id: str | None) -> FanInfo | None:
        if not entity_id:
            return None
        state = self.hass.states.get(entity_id)
        if state is None:
            return None
        attrs = state.attributes
        preset_modes = tuple(attrs.get("preset_modes") or ())
        via_preset = fan_direction_via_preset(self.hass, entity_id)
        if via_preset:
            forward_preset = next((p for p in preset_modes if p != "reverse"), "normal")
            direction = (
                "reverse" if attrs.get("preset_mode") == "reverse" else "forward"
            )
        else:
            forward_preset = "normal"
            direction = attrs.get("direction")
        return FanInfo(
            entity_id=entity_id,
            is_on=state.state == STATE_ON,
            preset_mode=attrs.get("preset_mode"),
            percentage=int(attrs.get("percentage") or 0),
            preset_modes=preset_modes,
            percentage_step=float(attrs.get("percentage_step") or 1.0),
            reversible=fan_supports_direction(self.hass, entity_id),
            direction=direction,
            direction_via_preset=via_preset,
            forward_preset=forward_preset,
        )

    def _switch_info(self, entity_id: str | None) -> SwitchInfo | None:
        if not entity_id:
            return None
        state = self.hass.states.get(entity_id)
        if state is None:
            return None
        return SwitchInfo(entity_id=entity_id, is_on=state.state == STATE_ON)
