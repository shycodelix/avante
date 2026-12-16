/* ---------------------------------------------------------------------------
   Settings control (Ava part 12).

   The setting list and its values are data — `registry/settings.json` — not a
   row of `if` lines. One shared module reads that schema and every entry point
   (Telegram bot, Desktop OS chat, CLI, API, the Rust app) calls the same
   functions, so a setting added in the table is a setting every surface has.

   The rules this part keeps:
   - A change touches only the setting that was asked for; the rest of the state
     is returned unchanged.
   - A number is always within its range and on its step; an out-of-range value
     is clamped, not refused silently and not left wrong.
   - An unknown setting or an impossible value is one clean line, never a throw
     into the turn and never a quiet default.
   - The defaults are exactly the schema's defaults — a value the table does not
     know is a broken table, not a guess.

   Nothing here reads a file, so the browser surfaces can import it; the thin
   node loader that reads `registry/settings.json` is `loadSettingsSchema`.
   --------------------------------------------------------------------------- */

/** Where the table lives, relative to the repo root. */
export const SETTINGS_PATH = "registry/settings.json";

/** The kinds a setting can be. A table with any other kind is broken. */
export const SETTING_TYPES = Object.freeze(["enum", "bool", "number"]);

/** A table the module does not understand is a broken table, not a quiet default. */
export function assertSchema(schema) {
  if (!schema || !Array.isArray(schema.settings) || !schema.settings.length) {
    throw new Error("settings: the table has no settings");
  }
  const seen = new Set();
  for (const setting of schema.settings) {
    if (!setting.id) throw new Error("settings: a setting has no id");
    if (seen.has(setting.id)) throw new Error(`settings: two settings share the id ${setting.id}`);
    seen.add(setting.id);
    if (!SETTING_TYPES.includes(setting.type)) throw new Error(`settings: ${setting.id} has an unknown type ${setting.type}`);
    if (setting.type === "enum" && (!Array.isArray(setting.values) || !setting.values.length)) {
      throw new Error(`settings: enum ${setting.id} has no values`);
    }
    if (setting.type === "number") {
      if (!Number.isFinite(setting.min) || !Number.isFinite(setting.max) || setting.min > setting.max) {
        throw new Error(`settings: number ${setting.id} has no valid range`);
      }
      if (setting.step !== undefined && !(Number.isFinite(setting.step) && setting.step > 0)) {
        throw new Error(`settings: number ${setting.id} has a non-positive step`);
      }
    }
    if (!("default" in setting)) throw new Error(`settings: ${setting.id} has no default`);
  }
  return schema;
}

/** One setting by id, or null. */
export function settingById(schema, id) {
  return schema.settings.find((setting) => setting.id === String(id)) || null;
}

/** The default state: every setting at its table default, and nothing else. */
export function defaults(schema) {
  const state = {};
  for (const setting of schema.settings) state[setting.id] = setting.default;
  return state;
}

function snap(setting, value) {
  const min = setting.min;
  const max = setting.max;
  const step = setting.step || 0;
  let next = Math.min(max, Math.max(min, value));
  if (step > 0) next = min + Math.round((next - min) / step) * step;
  // Guard the rounding from stepping back outside the range.
  next = Math.min(max, Math.max(min, next));
  // Keep integers integral when the step and bounds are.
  return Number.isInteger(min) && Number.isInteger(step) && Number.isInteger(max) ? Math.round(next) : next;
}

/**
 * Coerce a raw input to a valid value for one setting, or say why it cannot be.
 * Enum: the value, or a synonym, matched without case. Bool: on/off, yes/no,
 * true/false, 1/0. Number: parsed, clamped to the range and snapped to the step.
 * Returns `{ ok, value }` or `{ ok: false, reason }` — one clean line, no throw.
 */
export function coerce(setting, raw) {
  if (!setting) return { ok: false, reason: "no such setting" };
  if (setting.type === "bool") {
    if (typeof raw === "boolean") return { ok: true, value: raw };
    const word = String(raw).trim().toLowerCase();
    if (["on", "yes", "true", "1", "enable", "enabled"].includes(word)) return { ok: true, value: true };
    if (["off", "no", "false", "0", "disable", "disabled"].includes(word)) return { ok: true, value: false };
    return { ok: false, reason: `${setting.label} is on or off, not "${raw}"` };
  }
  if (setting.type === "enum") {
    const word = String(raw).trim().toLowerCase();
    const direct = setting.values.find((value) => String(value).toLowerCase() === word);
    if (direct !== undefined) return { ok: true, value: direct };
    const synonym = setting.synonyms && setting.synonyms[word];
    if (synonym && setting.values.includes(synonym)) return { ok: true, value: synonym };
    return { ok: false, reason: `${setting.label} is one of ${setting.values.join(", ")}, not "${raw}"` };
  }
  // number
  const cleaned = typeof raw === "number" ? raw : String(raw).replace(/[^0-9.+-]/g, "");
  const number = typeof raw === "number" ? raw : /\d/.test(cleaned) ? Number(cleaned) : Number.NaN;
  if (!Number.isFinite(number)) return { ok: false, reason: `${setting.label} needs a number, not "${raw}"` };
  return { ok: true, value: snap(setting, number) };
}

/**
 * Apply one change. Returns a new state with only `id` changed, a `change`
 * record for the one-line report, or `{ ok: false, reason }` when the setting is
 * unknown or the value cannot be. A value that coerces to what is already there
 * reports `changed: false` and leaves the state untouched.
 */
export function applySetting(schema, state, id, raw) {
  const setting = settingById(schema, id);
  if (!setting) return { ok: false, reason: `no setting called "${id}"`, state };
  const got = coerce(setting, raw);
  if (!got.ok) return { ok: false, reason: got.reason, state };
  const from = id in state ? state[id] : setting.default;
  if (from === got.value) return { ok: true, changed: false, state, change: { id, label: setting.label, from, to: got.value } };
  const next = { ...state, [id]: got.value };
  return { ok: true, changed: true, state: next, change: { id, label: setting.label, from, to: got.value } };
}

/** The one-line report a surface shows: "Text size: normal → large". */
export function describeChange(change) {
  const show = (value) => (typeof value === "boolean" ? (value ? "on" : "off") : String(value));
  return `${change.label}: ${show(change.from)} → ${show(change.to)}`;
}

/** The settings list a surface renders, grouped in table order. */
export function renderSettings(schema, state) {
  const show = (setting, value) => {
    if (setting.type === "bool") return value ? "on" : "off";
    return `${value}${setting.unit || ""}`;
  };
  return schema.settings
    .map((setting) => `${setting.label}: ${show(setting, state[setting.id] ?? setting.default)}`)
    .join("\n");
}

const UP_WORDS = ["more", "higher", "larger", "bigger", "increase", "raise", "up"];
const DOWN_WORDS = ["less", "lower", "smaller", "decrease", "reduce", "down"];

/**
 * Read a plain message into one `{ id, value }` change, or null when none is
 * meant. It matches a setting by its id or label, then a value: a bool word, an
 * enum value or synonym, a number (with or without the unit), or a relative
 * "larger"/"less" that moves one step along an ordered enum or a number. Only
 * one change per message — the surface asks again for a second.
 */
export function parseSettingRequest(schema, text, state = null) {
  const lower = String(text || "").toLowerCase();
  if (!lower.trim()) return null;
  for (const setting of schema.settings) {
    const label = setting.label.toLowerCase();
    const idWord = setting.id.toLowerCase();
    const named = lower.includes(idWord) || lower.includes(label) || (label.includes(" ") && lower.includes(label.split(" ")[0]));
    if (!named) continue;

    const wantsUp = UP_WORDS.some((word) => lower.includes(word));
    const wantsDown = DOWN_WORDS.some((word) => lower.includes(word));

    if (setting.type === "bool") {
      if (/\b(off|no|false|disable|disabled|mute)\b/.test(lower)) return { id: setting.id, value: false };
      if (/\b(on|yes|true|enable|enabled|unmute)\b/.test(lower)) return { id: setting.id, value: true };
      continue;
    }

    if (setting.type === "enum") {
      for (const value of setting.values) if (lower.includes(String(value).toLowerCase())) return { id: setting.id, value };
      if (setting.synonyms) for (const [word, value] of Object.entries(setting.synonyms)) if (lower.includes(word)) return { id: setting.id, value };
      if ((wantsUp || wantsDown) && state) {
        const at = setting.values.indexOf(state[setting.id] ?? setting.default);
        const to = Math.min(setting.values.length - 1, Math.max(0, at + (wantsUp ? 1 : -1)));
        return { id: setting.id, value: setting.values[to] };
      }
      continue;
    }

    // number
    const match = lower.match(/-?\d+(?:\.\d+)?/);
    if (match) return { id: setting.id, value: Number(match[0]) };
    if ((wantsUp || wantsDown) && state) {
      const current = Number(state[setting.id] ?? setting.default);
      const step = setting.step || 1;
      return { id: setting.id, value: current + (wantsUp ? step : -step) };
    }
  }
  return null;
}
