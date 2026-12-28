import type { EntityState, HomeAssistant, LovelaceCardConfig } from "./ha-types";

export function entityConfigured(entityId?: string): boolean {
  return Boolean(entityId && entityId.trim());
}

export function entityAvailable(hass: HomeAssistant, entityId?: string): boolean {
  if (!entityConfigured(entityId)) return false;
  const state = hass.states[entityId!];
  if (!state) return false;
  return state.state !== "unavailable" && state.state !== "unknown";
}

/** True when ANY of the room's window contacts reads "on" (open). Unconfigured,
missing, unavailable, and unknown all read as closed — matching the engine's
fail-safe (CC-21). */
export function windowOpen(hass: HomeAssistant, entityIds?: string[]): boolean {
  return (entityIds ?? []).some(
    (id) => entityConfigured(id) && hass.states[id]?.state === "on"
  );
}

export function formatSensorValue(
  hass: HomeAssistant,
  entityId?: string,
  fallback = "—"
): string {
  if (!entityConfigured(entityId) || !hass.states[entityId!]) return fallback;
  const state = hass.states[entityId!];
  if (state.state === "unavailable" || state.state === "unknown") return fallback;
  const unit = (state.attributes.unit_of_measurement as string) || "";
  const num = parseFloat(state.state);
  if (!Number.isNaN(num)) {
    return `${Number.isInteger(num) ? num : num.toFixed(1)}${unit ? ` ${unit}` : ""}`;
  }
  return hass.formatEntityState(state);
}

export function formatPowerNow(hass: HomeAssistant, entityId?: string): string {
  if (!entityConfigured(entityId) || !hass.states[entityId!]) return "—";
  const state = hass.states[entityId!].state;
  if (state === "unavailable" || state === "unknown") return "—";
  const watts = Math.round(parseFloat(state));
  return Number.isNaN(watts) ? "—" : `${watts} W now`;
}

export function getHvacMode(hass: HomeAssistant, entityId: string): string {
  const state = hass.states[entityId];
  if (!state) return "—";
  const mode = state.attributes.hvac_mode as string | undefined;
  const raw = mode || state.state;
  if (!raw) return "—";
  return raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Cooling/Heating row status (UX-37): the plain `getHvacMode` status, plus
`· hold until <h:mm AM/PM>` (browser-local time) while the device's setpoint
hold sensor (CC-41) reads "active" with a valid `until` timestamp. A missing,
unavailable, unknown, or "none" sensor reads as no hold; a "—" status stays "—".
While the device's device-managed switch (CC-49) is on, `· device-managed` is
appended first (UX-40), e.g. `Heat · device-managed · hold until 3:42 PM`. */
export function getClimateHoldMode(
  hass: HomeAssistant,
  entityId: string,
  holdEntityId?: string,
  managedEntityId?: string
): string {
  let base = getHvacMode(hass, entityId);
  if (base === "—") return base;
  if (entityConfigured(managedEntityId) && hass.states[managedEntityId!]?.state === "on") {
    base = `${base} · device-managed`;
  }
  if (!entityConfigured(holdEntityId)) return base;
  const hold = hass.states[holdEntityId!];
  if (!hold || hold.state !== "active") return base;
  const t = formatUntilTime(hold.attributes.until);
  if (t === undefined) return base;
  return `${base} · hold until ${t}`;
}

export function getFanMode(
  hass: HomeAssistant,
  entityId: string,
  fanReversible = false
): string {
  const state = hass.states[entityId];
  if (!state) return "—";
  if (state.state === "off") return "Off";
  // Direction suffix for reversible fans while running, e.g. "50% (Reverse)"
  // (UX-29). Native-DIRECTION fans expose a "direction" attribute; preset-mode
  // fans (e.g. Dreo) express direction via preset_mode="reverse".
  const direction = state.attributes.direction as string | undefined;
  const preset = state.attributes.preset_mode as string | undefined;
  let suffix = "";
  if (direction === "forward" || direction === "reverse") {
    suffix = direction === "reverse" ? " (Reverse)" : " (Forward)";
  } else if (fanReversible && preset != null) {
    suffix = preset === "reverse" ? " (Reverse)" : " (Forward)";
  }
  const pct = state.attributes.percentage as number | undefined;
  if (pct != null) return `${pct}%${suffix}`;
  if (!state.state) return "—";
  return state.state.replace(/\b\w/g, (c) => c.toUpperCase()) + suffix;
}

export function getTargetTemp(hass: HomeAssistant, helperId: string, fallback = 72): number {
  return getTargetTempValue(hass, helperId) ?? fallback;
}

export function getTargetTempValue(
  hass: HomeAssistant,
  helperId: string
): number | undefined {
  const state = hass.states[helperId];
  if (!state) return undefined;
  const val = parseFloat(state.state);
  return Number.isNaN(val) ? undefined : Math.round(val);
}

/** Read a number entity's min/max attributes, with unbounded fallbacks. */
export function getNumberLimits(
  hass: HomeAssistant,
  helperId: string
): { min: number; max: number } {
  const attrs = hass.states[helperId]?.attributes ?? {};
  const min = Number(attrs.min ?? attrs.native_min_value);
  const max = Number(attrs.max ?? attrs.native_max_value);
  return {
    min: Number.isFinite(min) ? min : -Infinity,
    max: Number.isFinite(max) ? max : Infinity,
  };
}

export type TargetTempDevice = "cooling" | "heating" | "fan" | "vent";

/** Compute the allowed target range for a device.

A room can now have several fans, but every fan shares one high offset and the
same min/max limits, and fans never constrain each other (no sibling coupling
like cooling↔heating). So each fan resolves independently by passing
`device: "fan"` with the shared `highOffset` and no `siblingTarget` — the "fan"
branch below is per-fan-agnostic. The vent fan (issue #77) has no offsets and no
sibling coupling — `device: "vent"` is a plain limits passthrough. */
export function getEffectiveTargetLimits(
  device: TargetTempDevice,
  limits: { min: number; max: number },
  siblingTarget?: number,
  highOffset?: number
): { min: number; max: number } {
  const effectiveLimits = { ...limits };

  if (highOffset !== undefined && Number.isFinite(highOffset)) {
    if (device === "cooling" || device === "fan") {
      effectiveLimits.max = Math.min(effectiveLimits.max, limits.max - highOffset);
    } else if (device === "heating") {
      effectiveLimits.min = Math.max(effectiveLimits.min, limits.min + highOffset);
    }
  }

  if (siblingTarget === undefined || !Number.isFinite(siblingTarget)) {
    return effectiveLimits;
  }
  if (device === "cooling") {
    return {
      ...effectiveLimits,
      min: Math.max(effectiveLimits.min, siblingTarget + 1),
    };
  }
  if (device === "heating") {
    return {
      ...effectiveLimits,
      max: Math.min(effectiveLimits.max, siblingTarget - 1),
    };
  }
  return effectiveLimits;
}

/** Compute the allowed humidity-target range for a humidity-triggered row
(mirrors CC-18's offset clamp for temp targets): the target can't be pushed so
high that target + highOffset exceeds 100%. */
export function getHumidityTargetLimits(
  limits: { min: number; max: number },
  highOffset?: number
): { min: number; max: number } {
  return {
    min: limits.min,
    max: Math.min(limits.max, 100 - (highOffset ?? 0)),
  };
}

/** On/off status for a switch/fan entity not represented by `getFanMode` or
`getHvacMode` (e.g. the vent fan's plain On/Off toggle, UX-34). */
export function getOnOffMode(hass: HomeAssistant, entityId: string): string {
  const state = hass.states[entityId];
  if (!state) return "Unavailable";
  if (state.state === "unavailable" || state.state === "unknown") return "Unavailable";
  return state.state === "on" ? "On" : "Off";
}

/** Append `· override until <h:mm AM/PM>` (browser-local time) to a device
row's status while its manual-override sensor reports an override in effect
(per `isHoldActive`: the vent override's on/off, CC-38, or a standalone fan
override's "active", CC-46) with a valid `until` timestamp. A missing/empty id,
a missing/unavailable/unknown sensor or a "none" state reads as no override,
and a status with no live device value ("Unavailable"/"Unknown"/"—") is
returned as-is. Shared by the vent row (UX-36) and the standalone fan rows
(UX-39). */
export function withOverrideSuffix(
  hass: HomeAssistant,
  base: string,
  overrideEntityId?: string
): string {
  if (base === "Unavailable" || base === "Unknown" || base === "—") return base;
  if (!isHoldActive(hass, overrideEntityId)) return base;
  const t = formatUntilTime(hass.states[overrideEntityId!].attributes.until);
  if (t === undefined) return base;
  return `${base} · override until ${t}`;
}

/** Vent fan status (UX-34): plain On/Off, extended by `withOverrideSuffix`
while the manual override (CC-38) is active (UX-36); an unavailable vent fan
stays "Unavailable". */
export function getVentFanMode(
  hass: HomeAssistant,
  entityId: string,
  overrideEntityId?: string
): string {
  return withOverrideSuffix(hass, getOnOffMode(hass, entityId), overrideEntityId);
}

/** Standalone fan status (UX-5, UX-29), extended by `withOverrideSuffix` while
the fan's manual override (CC-46) is active (UX-39); an unavailable fan gets no
suffix. */
export function getStandaloneFanMode(
  hass: HomeAssistant,
  entityId: string,
  fanReversible = false,
  overrideEntityId?: string
): string {
  return withOverrideSuffix(hass, getFanMode(hass, entityId, fanReversible), overrideEntityId);
}

/** Format a backend `until` ISO timestamp as browser-local `h:mm AM/PM` for the
override/hold status suffixes (UX-36, UX-37). Undefined when the value is
missing, empty, not a string, or unparseable. */
export function formatUntilTime(until: unknown): string | undefined {
  if (typeof until !== "string" || !until) return undefined;
  const end = new Date(until);
  if (Number.isNaN(end.getTime())) return undefined;
  return formatTime12h(`${end.getHours()}:${end.getMinutes()}`);
}

/** True while a hold/override sensor reports one in effect: a setpoint-hold
sensor (CC-41) or standalone fan override sensor (CC-46) reading "active", or a
vent fan override sensor (CC-38) reading "on"/"off". Missing/empty ids, missing entities, "none", unavailable, unknown,
and anything else read as no hold. Gates the row's Resume button (UX-38). */
export function isHoldActive(hass: HomeAssistant, sensorId?: string): boolean {
  if (!entityConfigured(sensorId)) return false;
  const state = hass.states[sensorId!]?.state;
  return state === "active" || state === "on" || state === "off";
}

/** Press a `button.*` entity, e.g. the room's "Resume control" button that
ends every active setpoint hold and vent/standalone fan override (CC-45,
UX-38). */
export function pressButton(hass: HomeAssistant, entityId: string): void {
  void hass.callService("button", "press", { entity_id: entityId });
}

/** Set a number value on `number.*` or legacy `input_number.*` (domain-aware). */
export function setInputNumber(
  hass: HomeAssistant,
  entityId: string,
  value: number
): void {
  const domain = entityId.split(".")[0];
  void hass.callService(domain, "set_value", {
    entity_id: entityId,
    value,
  });
}

/** Set a time on `time.*` or legacy `input_datetime.*` (domain-aware). */
export function setInputDateTimeTime(
  hass: HomeAssistant,
  entityId: string,
  time: string
): Promise<void> {
  const domain = entityId.split(".")[0];
  if (domain === "input_datetime") {
    return hass.callService("input_datetime", "set_datetime", {
      entity_id: entityId,
      time,
    });
  }
  return hass.callService("time", "set_value", {
    entity_id: entityId,
    time,
  });
}

/** Turn a toggle on/off on `switch.*` or legacy `input_boolean.*` (domain-aware). */
export function setToggle(
  hass: HomeAssistant,
  entityId: string,
  on: boolean
): void {
  const domain = entityId.split(".")[0];
  void hass.callService(domain, on ? "turn_on" : "turn_off", {
    entity_id: entityId,
  });
}

export function formatTimeState(state: string | undefined): string {
  if (!state || state === "unknown" || state === "unavailable") return "";
  const parts = state.split(":");
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
  }
  return state;
}

/** 24h HH:MM → 12-hour display for profile list summaries (e.g. 6:30 AM). */
export function formatTime12h(hhmm: string): string {
  if (!hhmm) return "";
  const parts = hhmm.split(":");
  if (parts.length < 2) return hhmm;
  const hour = parseInt(parts[0], 10);
  const minute = parts[1].padStart(2, "0").slice(0, 2);
  if (Number.isNaN(hour)) return hhmm;
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${minute} ${period}`;
}

export function fireMoreInfo(element: HTMLElement, entityId: string): void {
  element.dispatchEvent(
    new CustomEvent("hass-more-info", {
      bubbles: true,
      composed: true,
      detail: { entityId },
    })
  );
}

export function fireConfigChanged(
  element: HTMLElement,
  config: Record<string, unknown>
): void {
  element.dispatchEvent(
    new CustomEvent("config-changed", {
      bubbles: true,
      composed: true,
      detail: { config },
    })
  );
}

export async function createLovelaceCard(
  hass: HomeAssistant,
  config: LovelaceCardConfig
): Promise<HTMLElement | null> {
  if (!window.loadCardHelpers) return null;
  const helpers = await window.loadCardHelpers();
  const element = await helpers.createCardElement(config);
  if (element) element.hass = hass;
  return element;
}

type PlotlyGraphElement = HTMLElement & {
  setConfig: (config: Record<string, unknown>) => void;
  hass: HomeAssistant;
};

async function waitForCustomElement(tag: string, timeoutMs = 15000): Promise<boolean> {
  if (customElements.get(tag)) return true;
  try {
    await Promise.race([
      customElements.whenDefined(tag),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error(`Timed out waiting for ${tag}`)), timeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  }
}

/** plotly-graph must be mounted directly; createCardElement returns a config error card. */
export async function createPlotlyGraphCard(
  hass: HomeAssistant,
  config: Record<string, unknown>
): Promise<PlotlyGraphElement | null> {
  if (!(await waitForCustomElement("plotly-graph"))) return null;

  const { type: _type, ...plotlyConfig } = config;
  const element = document.createElement("plotly-graph") as PlotlyGraphElement;
  element.setConfig(plotlyConfig);
  element.hass = hass;
  return element;
}

export function getStateObj(
  hass: HomeAssistant,
  entityId: string
): EntityState | undefined {
  return hass.states[entityId];
}
