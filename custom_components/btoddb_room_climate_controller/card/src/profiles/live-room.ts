import type { RoomClimateControlConfig } from "../types";
import { entityConfigured } from "../helpers";
import { getRoomsSync, roomMetaByKey } from "./store";
import type { RoomPresetConfig } from "./types";

/** Map a card config to its integration room key.

Prefers an explicit `profile_room_key`, then matches the configured manual-mode
entity against a room's manual-mode entity from the websocket store.
*/
export function resolveProfileRoomKey(config: RoomClimateControlConfig): string | undefined {
  const explicit = config.profile_room_key?.trim();
  if (explicit) return explicit;

  const manual = config.manual_mode?.trim();
  if (manual) {
    const byManual = getRoomsSync().find(
      (r) => r.entities.manual_mode === manual
    );
    if (byManual) return byManual.key;
  }

  // Legacy fall-back: input_boolean.<key>_climate_manual_mode naming.
  const m = config.manual_mode?.match(/^input_boolean\.([a-z0-9_]+)_climate_manual_mode$/);
  if (m && getRoomsSync().some((r) => r.key === m[1])) return m[1];
  return undefined;
}

/** Live room helpers from the card config (for copy-current-settings). */
export function buildLiveRoomFromConfig(
  config: RoomClimateControlConfig,
  roomKey: string
): RoomPresetConfig | undefined {
  const meta = roomMetaByKey(roomKey);
  if (!meta) return undefined;

  return {
    name: meta.label,
    roomKey,
    has_heating: meta.has_heating,
    has_fan: meta.has_fan,
    useCooling: config.use_ac,
    useHeating: meta.has_heating ? config.use_heater : undefined,
    fanOverride: config.ac_fan_only_override,
    managedCooling: config.ac_device_managed,
    // A combined room resolves the heater key to the shared A/C switch; the
    // profile side has no heating toggle there, so paste simply skips it.
    managedHeating: meta.has_heating ? config.heater_device_managed : undefined,
    cooling: config.target_cooling,
    heating: meta.has_heating ? config.target_heating : undefined,
    fans: config.fans.map((f) => ({
      slug: f.slug,
      label: f.label,
      // The live room has no stored preset scalars; the clipboard builder reads
      // the current on/temp/reverse/humidity straight from these entities' states.
      use: false,
      temp: null,
      reverse: false,
      reversible: f.reversible,
      useEntity: f.use,
      tempEntity: f.target,
      reverseEntity: f.reversible ? f.reverse : "",
      humidity: null,
      humidityEntity: f.humidity_target,
    })),
    vent: entityConfigured(config.vent_fan_entity)
      ? {
          use: false,
          temp: null,
          humidity: null,
          useEntity: config.use_vent_fan,
          tempEntity: config.target_vent_fan,
          humidityEntity: config.vent_humidity_target,
        }
      : undefined,
  };
}
