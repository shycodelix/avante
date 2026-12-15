/* ---------------------------------------------------------------------------
   Settings — Ava changes the app's settings and shows the result at once.

   One table of fields (theme, colorway, sounds, sizes, toggles), one command
   parser, one patch applier. The app's own crash-safe store
   (`packages/avante-app/src/settings.js`) is the persistence layer: a surface
   passes its store in, and every change goes through `store.set(next)`, which
   saves and notifies synchronously — so the reply and the screen agree at the
   moment the command returns.

   Nothing here reads a file or the DOM. A surface renders `settingsView()` to
   apply the values it was told about.

   Rules held here and proven in `scripts/test-ava-settings.mjs`:
     - every field has a type, a range or an enum and a default;
     - an invalid value or unknown field changes nothing;
     - a multi-field change is all-or-nothing and one notification;
     - the same value twice writes nothing and notifies nobody;
     - the reply names every changed field with its new value.
   --------------------------------------------------------------------------- */

import { COLORWAY_IDS, COLORWAYS } from "./ui-rune.js";

export const SETTING_FIELDS = Object.freeze([
  Object.freeze({ key: "theme", label: "theme", kind: "enum", values: Object.freeze(["light", "dark", "system"]), default: "light" }),
  Object.freeze({ key: "colorway", label: "colorway", kind: "enum", values: COLORWAY_IDS, default: "core" }),
  Object.freeze({ key: "sounds", label: "sounds", kind: "bool", default: false }),
  Object.freeze({ key: "soundVolume", label: "sound volume", kind: "int", min: 0, max: 100, default: 70 }),
  Object.freeze({ key: "textSize", label: "text size", kind: "int", min: 11, max: 24, default: 15 }),
  Object.freeze({ key: "iconSize", label: "icon size", kind: "int", min: 16, max: 48, default: 24 }),
  Object.freeze({ key: "notifications", label: "notifications", kind: "bool", default: true }),
  Object.freeze({ key: "autoSave", label: "auto save", kind: "bool", default: true }),
]);

export const DEFAULT_SETTINGS = Object.freeze(
  Object.fromEntries(SETTING_FIELDS.map((field) => [field.key, field.default])),
);

const FIELD_BY_KEY = new Map(SETTING_FIELDS.map((field) => [field.key.toLowerCase(), field]));
const FIELD_BY_LABEL = new Map(SETTING_FIELDS.map((field) => [field.label.toLowerCase(), field]));

export function settingField(name) {
  const text = String(name ?? "").trim().toLowerCase();
  return FIELD_BY_KEY.get(text) || FIELD_BY_LABEL.get(text) || FIELD_BY_LABEL.get(text.replace(/[_-]+/g, " ")) || null;
}

const TRUE_WORDS = new Set(["on", "true", "yes", "1", "enable", "enabled", "open"]);
const FALSE_WORDS = new Set(["off", "false", "no", "0", "disable", "disabled", "close"]);

/** Parse one value for one field. Returns `{ ok, value }` or `{ ok: false, error }`. */
export function parseSettingValue(field, raw) {
  if (!field) return { ok: false, error: "unknown setting" };
  if (field.kind === "bool") {
    if (typeof raw === "boolean") return { ok: true, value: raw };
    const word = String(raw ?? "").trim().toLowerCase();
    if (TRUE_WORDS.has(word)) return { ok: true, value: true };
    if (FALSE_WORDS.has(word)) return { ok: true, value: false };
    return { ok: false, error: `${field.label} takes on or off` };
  }
  if (field.kind === "int") {
    const text = String(raw ?? "").trim();
    if (!text) return { ok: false, error: `${field.label} needs a whole number` };
    const number = Number(text);
    if (!Number.isInteger(number)) return { ok: false, error: `${field.label} needs a whole number` };
    if (number < field.min || number > field.max) return { ok: false, error: `${field.label} is ${field.min} to ${field.max}` };
    return { ok: true, value: number };
  }
  const word = String(raw ?? "").trim().toLowerCase();
  if (field.kind === "enum") {
    if (!field.values.includes(word)) return { ok: false, error: `${field.label} is one of ${field.values.join(", ")}` };
    return { ok: true, value: word };
  }
  return { ok: false, error: `unknown field kind ${field.kind}` };
}

/** Validate a full settings object: every key known, every value in range. */
export function validateSettings(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, errors: ["settings must be an object"], settings: { ...DEFAULT_SETTINGS } };
  for (const key of Object.keys(input)) {
    if (!FIELD_BY_KEY.has(key.toLowerCase())) errors.push(`unknown setting ${key}`);
  }
  const settings = { ...DEFAULT_SETTINGS };
  for (const field of SETTING_FIELDS) {
    if (input[field.key] === undefined) continue;
    const parsed = parseSettingValue(field, input[field.key]);
    if (!parsed.ok) errors.push(parsed.error);
    else settings[field.key] = parsed.value;
  }
  return errors.length ? { ok: false, errors, settings } : { ok: true, errors: [], settings };
}

export function displaySetting(field, value) {
  if (field.kind === "bool") return value ? "on" : "off";
  return String(value);
}

/** One line with every setting, in field order. */
export function settingsLine(settings = DEFAULT_SETTINGS) {
  return SETTING_FIELDS.map((field) => `${field.label}: ${displaySetting(field, settings[field.key] ?? field.default)}`).join(" · ");
}

/** A patch to apply, or `{ ok:false, errors }`. Does not mutate `current`. */
export function applySettingsPatch(current = DEFAULT_SETTINGS, patch = {}) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return { ok: false, errors: ["that is not a settings change"], settings: { ...current }, changed: [] };
  const errors = [];
  const next = { ...DEFAULT_SETTINGS, ...current };
  const changed = [];
  for (const [name, raw] of Object.entries(patch)) {
    const field = settingField(name);
    if (!field) {
      errors.push(`unknown setting ${name}`);
      continue;
    }
    const parsed = parseSettingValue(field, raw);
    if (!parsed.ok) {
      errors.push(parsed.error);
      continue;
    }
    if (!Object.is(next[field.key], parsed.value)) changed.push(field.key);
    next[field.key] = parsed.value;
  }
  if (errors.length) return { ok: false, errors, settings: { ...DEFAULT_SETTINGS, ...current }, changed: [] };
  return { ok: true, errors: [], settings: next, changed };
}

function colourwayFrom(text) {
  const lower = String(text || "").trim().toLowerCase();
  if (FIELD_BY_KEY.has("colorway") && COLORWAYS[lower]) return lower;
  return COLORWAY_IDS.find((id) => lower.includes(id)) || null;
}

/**
 * Parse `/settings …` (or a plain phrase) into `{ action, patch }`.
 *
 * Accepts `theme dark`, `dark mode`, `sounds off`, `sound volume 40`,
 * `text size 18`, `bigger text`, `notifications on`, `colorway sunset-mint`,
 * and `key=value` pairs in any order. `current` is only read to resolve a
 * relative phrase like "bigger text".
 */
export function parseSettingsRequest(input, current = DEFAULT_SETTINGS) {
  const raw = String(input ?? "").trim();
  if (!raw) return { action: "show", patch: {}, errors: [] };
  const body = raw.replace(/^\/settings\b/i, "").trim();
  if (!body || /^(?:show|list|status|what are they)$/i.test(body)) return { action: "show", patch: {}, errors: [] };
  if (/^(?:reset|defaults?|clear)$/i.test(body)) return { action: "reset", patch: {}, errors: [] };

  const patch = {};
  const errors = [];
  let rest = body;

  // `key=value` pairs first, so they are never mistaken for prose.
  rest = rest.replace(/([A-Za-z][A-Za-z0-9 _-]*?)\s*=\s*("[^"]*"|'[^']*'|\S+)/g, (match, key, value) => {
    let name = String(key).trim();
    for (let i = 0; i < 3; i += 1) name = name.replace(/^(?:and|then|please|set|change|make|turn|switch)\s+/i, "").trim();
    const field = settingField(name);
    if (!field) {
      errors.push(`unknown setting ${name}`);
      return " ";
    }
    patch[field.key] = String(value).replace(/^["']|["']$/g, "");
    return " ";
  });

  const patterns = [
    { re: /\b(dark|light|system)\s+(?:mode|theme)\b/gi, run: (m) => { patch.theme = m[1].toLowerCase(); } },
    { re: /\btheme\s+(light|dark|system)\b/gi, run: (m) => { patch.theme = m[1].toLowerCase(); } },
    { re: /\b(?:colorway|colourway|color|colour|scheme)\s+(?:to\s+)?([a-z][a-z0-9-]+)\b/gi, run: (m) => {
      const id = colourwayFrom(m[1]);
      if (id) patch.colorway = id;
      else errors.push(`colorway is one of ${COLORWAY_IDS.join(", ")}`);
    } },
    { re: /\b(sounds?|sound volume|notifications?|auto ?save)\s+(on|off|true|false|yes|no|enable|disable|enabled|disabled)\b/gi, run: (m) => {
      const field = settingField(m[1]);
      if (field) patch[field.key] = m[2];
    } },
    { re: /\b(?:sound ?volume|volume)\s+(\d{1,3})\b/gi, run: (m) => { patch.soundVolume = Number(m[1]); } },
    { re: /\b(?:text|font) ?size\s+(\d{1,2})\b/gi, run: (m) => { patch.textSize = Number(m[1]); } },
    { re: /\bicon ?size\s+(\d{1,2})\b/gi, run: (m) => { patch.iconSize = Number(m[1]); } },
    { re: /\b(set|change|make)\s+(?:the\s+)?theme\s+(\S+)\b/gi, run: (m) => { patch.theme = m[2]; } },
  ];
  for (const { re, run } of patterns) {
    rest = rest.replace(re, (...args) => {
      run(args.slice(0, -2));
      return " ";
    });
  }
  rest = rest.replace(/\b(mute|silence)\b/gi, () => { patch.sounds = "off"; return " "; });
  rest = rest.replace(/\bunmute\b/gi, () => { patch.sounds = "on"; return " "; });
  rest = rest.replace(/\bbigger text\b/gi, () => {
    if (patch.textSize === undefined) patch.textSize = Math.min(24, Number(current.textSize ?? DEFAULT_SETTINGS.textSize) + 2);
    return " ";
  });
  rest = rest.replace(/\bsmaller text\b/gi, () => {
    if (patch.textSize === undefined) patch.textSize = Math.max(11, Number(current.textSize ?? DEFAULT_SETTINGS.textSize) - 2);
    return " ";
  });

  const leftovers = rest.replace(/\b(?:and|please|now|the|to|set|change|make|turn|switch|put|a|bit|by|for|me|my)\b/gi, " ").replace(/[,.;:!]+/g, " ").trim();
  if (leftovers && !errors.length) {
    const words = leftovers.split(/\s+/).filter(Boolean);
    if (words.length) errors.push(`did not understand "${words.join(" ")}"`);
  }
  if (!Object.keys(patch).length && !errors.length) errors.push("say what to change, for example /settings theme dark");
  return { action: "set", patch, errors };
}

/**
 * What a surface renders to show a settings change at once. Pure data: the
 * CSS variables, classes and the values the store now holds.
 */
export function settingsView(settings = DEFAULT_SETTINGS) {
  const safe = { ...DEFAULT_SETTINGS, ...settings };
  return {
    applied: true,
    theme: safe.theme,
    colorway: safe.colorway,
    sounds: safe.sounds,
    soundVolume: safe.soundVolume,
    textSize: safe.textSize,
    iconSize: safe.iconSize,
    notifications: safe.notifications,
    autoSave: safe.autoSave,
    classes: [`theme-${safe.theme}`, `colorway-${safe.colorway}`, safe.sounds ? "sounds-on" : "sounds-off"],
    cssVars: {
      "--av-theme": safe.theme,
      "--av-colorway": safe.colorway,
      "--av-text-size": `${safe.textSize}px`,
      "--av-icon-size": `${safe.iconSize}px`,
      "--av-sound-volume": String(Math.round(Number(safe.soundVolume) / 100 * 100) / 100),
    },
  };
}

function changedLine(settings, changed) {
  return changed
    .map((key) => {
      const field = FIELD_BY_KEY.get(String(key).toLowerCase()) || settingField(key);
      return `${field.label}: ${displaySetting(field, settings[field.key])}`;
    })
    .join(" · ");
}

/**
 * `/settings` in, one reply out, and the store updated synchronously.
 *
 * `store` is a `createSettingsStore()` from `@avante/app` (or any object with
 * synchronous `get()` and `set(patch)`). A change and its reply happen in one
 * call, so the surface shows the new value as the reply lands.
 */
export function settingsCommand(input, { store = null, defaults = DEFAULT_SETTINGS } = {}) {
  const raw = String(input ?? "").trim();
  if (!/^\/settings\b/i.test(raw)) {
    return { reply: "That was not a /settings command.", changed: [], settings: store ? store.get() : { ...defaults }, view: null };
  }
  const current = store ? { ...defaults, ...store.get() } : { ...defaults };
  const parsed = parseSettingsRequest(raw, current);
  if (parsed.action === "show") {
    return { reply: settingsLine(current), changed: [], settings: current, view: settingsView(current), action: "show" };
  }
  if (parsed.action === "reset") {
    const next = { ...DEFAULT_SETTINGS, ...defaults };
    const changed = SETTING_FIELDS.map((field) => field.key).filter((key) => !Object.is(current[key], next[key]));
    if (!changed.length) {
      return { reply: `no change: ${settingsLine(current)}`, changed: [], settings: current, view: settingsView(current), action: "reset" };
    }
    if (store && typeof store.set === "function") store.set(next);
    const settings = store ? { ...next, ...store.get() } : next;
    return { reply: `${changedLine(settings, changed)} — reset and applied`, changed, settings, view: settingsView(settings), action: "reset" };
  }
  if (parsed.errors.length) {
    return { reply: `settings stopped: ${parsed.errors.join("; ")}`, changed: [], settings: current, view: settingsView(current), action: "error" };
  }
  const applied = applySettingsPatch(current, parsed.patch);
  if (!applied.ok) {
    return { reply: `settings stopped: ${applied.errors.join("; ")}`, changed: [], settings: current, view: settingsView(current), action: "error" };
  }
  if (!applied.changed.length) {
    return { reply: `no change: ${settingsLine(current)}`, changed: [], settings: current, view: settingsView(current), action: "set" };
  }
  if (store && typeof store.set === "function") store.set(applied.settings);
  const settings = store ? { ...defaults, ...store.get() } : applied.settings;
  const changed = applied.changed;
  return { reply: `${changedLine(settings, changed)} — applied`, changed, settings, view: settingsView(settings), action: "set" };
}
