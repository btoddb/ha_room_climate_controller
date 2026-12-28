/** Typed websocket client for the room_climate integration. */
import type { HomeAssistant } from "../ha-types";

export interface WsPresetDevice {
  use: boolean;
  temp: number | null;
  use_entity: string | null;
  temp_entity: string | null;
  /** Present on the "vent_fan" preset (humidity-triggered device); absent on
  cooling/heating presets. */
  humidity?: number | null;
  humidity_entity?: string | null;
  /** Device-managed preset (PR-15). Present on cooling/heating presets whose
  device has its own device-managed switch (not heating in a combined room);
  older backends omit it. */
  device_managed?: boolean;
  device_managed_entity?: string | null;
}

/** One fan's full per-profile preset (use + temp + reverse), resolved to the
profile's Use switch, Target number, and Reverse switch entity ids. */
export interface WsFanPreset {
  slug: string;
  label: string;
  use: boolean;
  temp: number | null;
  reverse: boolean;
  reversible: boolean;
  use_entity: string | null;
  temp_entity: string | null;
  reverse_entity: string | null;
  /** This fan's own humidity target preset (CC-28 amendment: per-fan, not
  shared); null when the room has no humidity sensor. */
  humidity: number | null;
  humidity_entity: string | null;
}

export interface WsProfile {
  id: string;
  name: string;
  room: string;
  icon: string;
  enabled: boolean;
  time: string | null;
  has_heating: boolean;
  has_fan: boolean;
  fan_override: boolean | null;
  entities: {
    enabled: string | null;
    time: string | null;
    fan_override: string | null;
    presets: Record<string, WsPresetDevice>;
    fan_presets: WsFanPreset[];
  };
}

export interface WsRoomLive {
  use: string | null;
  target: string | null;
  medium_offset: string | null;
  high_offset: string | null;
  /** Only present on the "vent_fan" live entry; null when the room has no
  humidity sensor. */
  humidity_target?: string | null;
}

/** One fan's live room entities. Each fan owns its Use switch, Target number and
Reverse switch; `reversible` is detected per fan (CC-22). Each fan also owns its
own humidity target + medium/high offsets (CC-28 amendment); null without a
humidity sensor. */
export interface WsFanEntity {
  entity_id: string;
  slug: string;
  label: string;
  reversible: boolean;
  use: string | null;
  target: string | null;
  reverse: string | null;
  humidity_target: string | null;
  humidity_medium_offset: string | null;
  humidity_high_offset: string | null;
  /** This fan's manual-override sensor (state none/active, attribute `until`;
  CC-46). Older backends omit it, so readers must treat a missing value as
  none. */
  override?: string | null;
}

/** Shared fan-speed offset number entities — one pair per room, not per fan. */
export interface WsFanOffsets {
  medium_offset: string | null;
  high_offset: string | null;
}

export interface WsRoom {
  key: string;
  label: string;
  area_id: string | null;
  has_ac: boolean;
  has_heating: boolean;
  has_fan: boolean;
  /** Whether the room has a single on/off vent fan device (issue #77, CC-36). */
  has_vent_fan: boolean;
  combined: boolean;
  entities: {
    manual_mode: string | null;
    ac_fan_only_override: string | null;
    heater_fan_only_override: string | null;
    /** The A/C / heater device-managed switches (CC-49), or null when the
    device is absent. A combined room resolves both to its single shared
    switch. Older backends omit them, so readers must treat a missing value as
    off. */
    ac_device_managed?: string | null;
    heater_device_managed?: string | null;
    temperature: string | null;
    humidity: string | null;
    power: string | null;
    outdoor: string | null;
    time_range: string | null;
    ac_entity: string | null;
    heater_entity: string | null;
    /** All the room's fans; each carries its own use/target/reverse entities. */
    fans: WsFanEntity[];
    /** Shared medium/high offsets for the room's fans, or null when no fan. */
    fan_offsets: WsFanOffsets | null;
    /** The room's vent fan switch/fan/light entity, or null when absent. */
    vent_fan_entity: string | null;
    /** The vent fan's manual-override sensor (state none/on/off, attribute
    `until`; CC-38), or null when there's no vent fan. Older backends omit it,
    so readers must treat a missing value as none. */
    vent_fan_override: string | null;
    /** The A/C / heater setpoint-hold sensors (state active/none, attribute
    `until`; CC-41), or null when the device is absent. Older backends omit
    them, so readers must treat a missing value as no hold. */
    ac_setpoint_hold: string | null;
    heater_setpoint_hold: string | null;
    /** The room's "Resume control" button (CC-45, UX-38) that ends every
    active setpoint hold and vent/standalone fan override, or null when the
    room has no A/C, heater, standalone fan or vent fan. Older backends omit
    it. */
    resume_control: string | null;
    window_sensors: string[];
    /** "cooling"/"heating"/"vent_fan" — the "fan" key moved to `fans`. */
    live: Record<string, WsRoomLive>;
  };
}

export function wsListRooms(hass: HomeAssistant): Promise<{ rooms: WsRoom[] }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/rooms/list" });
}

export function wsListProfiles(hass: HomeAssistant): Promise<{ profiles: WsProfile[] }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/profiles/list" });
}

export function wsCreateProfile(
  hass: HomeAssistant,
  params: { name: string; room: string; time?: string; copy_room_settings?: boolean }
): Promise<{ profile: WsProfile }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/profiles/create", ...params });
}

export function wsDeleteProfile(
  hass: HomeAssistant,
  profile_id: string
): Promise<{ success: boolean }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/profiles/delete", profile_id });
}

export function wsRenameProfile(
  hass: HomeAssistant,
  profile_id: string,
  name: string
): Promise<{ profile: WsProfile }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/profiles/rename", profile_id, name });
}

export function wsSetRoom(
  hass: HomeAssistant,
  profile_id: string,
  room: string
): Promise<{ success: boolean }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/profiles/set_room", profile_id, room });
}

export function wsApplyProfile(
  hass: HomeAssistant,
  profile_id: string
): Promise<{ success: boolean }> {
  return hass.callWS!({ type: "btoddb_room_climate_controller/profiles/apply", profile_id });
}

/** Extract a human message from a callWS rejection ({ code, message }). */
export function wsErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) {
    const m = (err as { message?: unknown }).message;
    if (typeof m === "string") return m.trim();
  }
  return "";
}
