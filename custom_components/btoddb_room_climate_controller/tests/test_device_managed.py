"""
Tests for the device-managed mode wiring outside the engine (CC-49..CC-51, PR-15).

The engine rules themselves are covered in ``test_engine.py``; this file
covers the per-room switches (``switch.py``), the CC-L7 threshold context
(``controller.py``) and the profile preset: model round trip, profile switch
entity and ``apply.py`` writes. Everything imports directly — Home Assistant
is installed in this devcontainer.
"""

import asyncio
from unittest.mock import MagicMock, patch

from custom_components.btoddb_room_climate_controller import apply as apply_module
from custom_components.btoddb_room_climate_controller import switch
from custom_components.btoddb_room_climate_controller.const import (
    KEY_AC_DEVICE_MANAGED,
    KEY_HEATER_DEVICE_MANAGED,
    KEY_PROFILE_DEVICE_MANAGED,
)
from custom_components.btoddb_room_climate_controller.controller import (
    _threshold_context,
)
from custom_components.btoddb_room_climate_controller.engine import EngineInputs
from custom_components.btoddb_room_climate_controller.models import (
    DevicePreset,
    Profile,
    Room,
    profile_uid,
)


def _room(*, has_ac=False, has_heater=False, combined=False):
    return Room(
        room_id="sub1",
        key="office",
        label="Office",
        area_id=None,
        has_ac=has_ac,
        has_heater=has_heater,
        has_fan=False,
        combined=combined,
        ac_climate="climate.hp" if has_ac else None,
        heater_climate=(
            "climate.hp" if combined else "climate.heater" if has_heater else None
        ),
        fan_entities=(),
        ac_fan_entity=None,
        heater_fan_entity=None,
        ac_power_switch=None,
        heater_power_switch=None,
        temperature_sensor="sensor.office_temp",
        humidity_sensor=None,
        power_sensor=None,
        window_sensors=(),
        ac_fan_only=False,
        heater_fan_only=False,
        limits={
            "cooling": {"min": 60.0, "max": 90.0},
            "heating": {"min": 50.0, "max": 80.0},
            "fan": {"min": 60.0, "max": 90.0},
            "vent_fan": {"min": 60.0, "max": 86.0},
        },
        command_delay=1.0,
        power_on_delay=2.0,
        heater_setpoint_offset=2,
        ac_setpoint_offset=2,
    )


def _spec_keys(room):
    return {spec.key: spec for spec in switch._room_specs(room)}


def test_split_room_gets_a_switch_per_climate_device():
    """CC-49: A/C and heater each get their own device-managed switch."""
    specs = _spec_keys(_room(has_ac=True, has_heater=True))
    assert specs[KEY_AC_DEVICE_MANAGED].name == "A/C device-managed"
    assert specs[KEY_HEATER_DEVICE_MANAGED].name == "Heater device-managed"
    assert not specs[KEY_AC_DEVICE_MANAGED].default_on
    assert not specs[KEY_HEATER_DEVICE_MANAGED].default_on


def test_combined_room_gets_only_the_shared_switch():
    """CC-49: a heat pump is one device — only the A/C switch exists."""
    specs = _spec_keys(_room(has_ac=True, has_heater=True, combined=True))
    assert KEY_AC_DEVICE_MANAGED in specs
    assert KEY_HEATER_DEVICE_MANAGED not in specs


def test_switch_only_for_devices_the_room_has():
    assert KEY_AC_DEVICE_MANAGED not in _spec_keys(_room(has_heater=True))
    assert KEY_HEATER_DEVICE_MANAGED in _spec_keys(_room(has_heater=True))
    fan_only_room = _spec_keys(_room())
    assert KEY_AC_DEVICE_MANAGED not in fan_only_room
    assert KEY_HEATER_DEVICE_MANAGED not in fan_only_room


def _inputs(**overrides):
    defaults = {
        "combined": False,
        "room_temp": 70.0,
        "ac": None,
        "heater": None,
        "fans": (),
        "ac_fan": None,
        "heater_fan": None,
        "ac_power": None,
        "heater_power": None,
        "use_ac": True,
        "use_heater": True,
        "ac_fan_only_override": False,
        "heater_fan_only_override": False,
        "target_cooling": 74.0,
        "cooling_medium": 77.0,
        "cooling_high": 80.0,
        "target_heating": 68.0,
        "heating_medium": 65.0,
        "heating_high": 62.0,
        "command_delay_ms": 1000,
        "power_on_delay_ms": 2000,
    }
    defaults.update(overrides)
    return EngineInputs(**defaults)


def test_threshold_context_marks_device_managed_devices():
    """CC-L7: a managed device shows a marker instead of med/high thresholds."""
    room = _room(has_ac=True, has_heater=True)
    plain = _threshold_context(room, _inputs())
    assert "device-managed" not in plain
    assert "cooling target 74°F (med 77°F high 80°F)" in plain

    context = _threshold_context(room, _inputs(heater_device_managed=True))
    assert "cooling target 74°F (med 77°F high 80°F)" in context
    assert "heating target 68°F device-managed" in context


def test_threshold_context_combined_uses_the_shared_flag_for_both_roles():
    room = _room(has_ac=True, has_heater=True, combined=True)
    context = _threshold_context(room, _inputs(combined=True, ac_device_managed=True))
    assert "cooling target 74°F device-managed" in context
    assert "heating target 68°F device-managed" in context


# --- profile preset (PR-15) -------------------------------------------------
def test_preset_device_managed_round_trips_and_defaults_off():
    profile = Profile(
        id="01",
        name="Night",
        room="office",
        presets={
            "cooling": DevicePreset(use=True, temp=74.0, device_managed=True),
            "heating": DevicePreset(use=True, temp=68.0),
        },
    )
    restored = Profile.from_dict(profile.to_dict())
    assert restored.presets["cooling"].device_managed is True
    assert restored.presets["heating"].device_managed is False


def test_profile_stored_before_device_managed_loads_as_off():
    stored = {
        "id": "01",
        "name": "Night",
        "room": "office",
        "presets": {"cooling": {"use": True, "temp": 74.0, "humidity": None}},
    }
    assert Profile.from_dict(stored).presets["cooling"].device_managed is False


def test_new_profile_defaults_device_managed_off():
    room = _room(has_ac=True, has_heater=True)
    profile = Profile.with_defaults(profile_id="1", name="New", room=room)
    assert not profile.presets["cooling"].device_managed
    assert not profile.presets["heating"].device_managed


def _entry(room, profile, hass=None):
    runtime_data = MagicMock()
    runtime_data.hass = hass
    runtime_data.room_by_key = lambda _key: room
    runtime_data.get_profile = lambda _pid: profile
    entry = MagicMock()
    entry.runtime_data = runtime_data
    entry.entry_id = "entry1"
    return entry


def test_profile_switch_identity_and_edit():
    """PR-15: the profile switch mirrors and writes its device's preset."""
    room = _room(has_ac=True, has_heater=True)
    profile = Profile.with_defaults(profile_id="1", name="Night", room=room)
    profile.presets["heating"].device_managed = True
    entry = _entry(room, profile)

    heating = switch.ProfileDeviceManagedSwitch(entry, profile, "heating")
    cooling = switch.ProfileDeviceManagedSwitch(entry, profile, "cooling")
    assert heating.unique_id == profile_uid(
        "entry1", "01", KEY_PROFILE_DEVICE_MANAGED["heating"]
    )
    assert heating.name == "Heating device-managed"
    assert heating.is_on is True
    assert cooling.is_on is False

    cooling._attr_is_on = True
    cooling._apply_to_profile(profile)
    assert profile.presets["cooling"].device_managed is True
    assert profile.presets["heating"].device_managed is True


class _Services:
    def __init__(self):
        self.calls = []

    async def async_call(self, domain, service, data, blocking=True):  # noqa: ARG002
        self.calls.append((domain, service, data["entity_id"]))


def _apply(room, profile):
    hass = MagicMock()
    hass.services = _Services()
    with patch.object(
        apply_module,
        "resolve_room_entity",
        lambda _h, _e, _r, key, domain: f"{domain}.{key}",
    ):
        asyncio.run(
            apply_module.async_apply_profile(
                _entry(room, profile, hass), profile, force=True
            )
        )
    return hass.services.calls


def test_apply_writes_device_managed_before_use_and_target():
    """PR-15: each device's switch is written first, then its Use and target."""
    room = _room(has_ac=True, has_heater=True)
    profile = Profile.with_defaults(profile_id="1", name="Night", room=room)
    profile.presets["heating"].device_managed = True

    calls = _apply(room, profile)

    assert calls == [
        ("switch", "turn_off", "switch.ac_device_managed"),
        ("switch", "turn_off", "switch.use_ac"),
        ("number", "set_value", "number.target_cooling_temp"),
        ("switch", "turn_on", "switch.heater_device_managed"),
        ("switch", "turn_off", "switch.use_heater"),
        ("number", "set_value", "number.target_heating_temp"),
    ]


def test_apply_combined_room_writes_only_the_shared_switch():
    """PR-15: a heat pump's cooling preset governs; heating's is ignored."""
    room = _room(has_ac=True, has_heater=True, combined=True)
    profile = Profile.with_defaults(profile_id="1", name="Night", room=room)
    profile.presets["cooling"].device_managed = True
    profile.presets["heating"].device_managed = False

    calls = _apply(room, profile)

    managed = [c for c in calls if "device_managed" in c[2]]
    assert managed == [("switch", "turn_on", "switch.ac_device_managed")]
    assert calls[0] == managed[0]
