/* ---------------------------------------------------------------------------
   test-ava-settings — settings control (Ava part 12).

   The four invariants this part keeps, each proved here:
   - INV1 one key only: a change touches the asked setting and nothing else.
   - INV2 in range, on step: a number is always within [min,max] and on its step.
   - INV3 one clean line: an unknown setting or an impossible value is a reason,
     never a throw and never a silent default.
   - INV4 defaults are the table's: every default comes from the schema.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SETTINGS_PATH,
  assertSchema,
  settingById,
  defaults,
  coerce,
  applySetting,
  describeChange,
  renderSettings,
  parseSettingRequest,
} from "../packages/avante-engine-sdk/src/settings.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const schema = assertSchema(JSON.parse(readFileSync(join(ROOT, SETTINGS_PATH), "utf8")));

test("the table is data, loads, and validates", () => {
  assert.ok(schema.settings.length >= 6, "theme, accent, text size, sounds, transparency, blur at least");
  for (const setting of schema.settings) assert.ok(setting.id && setting.label && setting.type);
});

test("INV4 — defaults are exactly the schema's defaults, and nothing else", () => {
  const state = defaults(schema);
  assert.deepEqual(Object.keys(state).sort(), schema.settings.map((s) => s.id).sort());
  for (const setting of schema.settings) assert.equal(state[setting.id], setting.default, `${setting.id} default`);
});

test("INV1 — a change touches only the setting asked for", () => {
  // Property: for every setting, applying a valid alternate value leaves every
  // other key byte-identical to the state before.
  const base = defaults(schema);
  const alt = {
    enum: (s) => s.values.find((v) => v !== s.default) ?? s.default,
    bool: (s) => !s.default,
    number: (s) => (s.default === s.max ? s.min : s.max),
  };
  for (const setting of schema.settings) {
    const result = applySetting(schema, base, setting.id, alt[setting.type](setting));
    assert.equal(result.ok, true, `${setting.id} applies`);
    assert.equal(result.changed, true, `${setting.id} changed`);
    for (const other of schema.settings) {
      if (other.id === setting.id) continue;
      assert.equal(result.state[other.id], base[other.id], `${other.id} untouched when ${setting.id} changes`);
    }
    assert.equal(base[setting.id], setting.default, "the input state was not mutated");
  }
});

test("INV2 — a number is always clamped into range and snapped to its step", () => {
  const numbers = schema.settings.filter((s) => s.type === "number");
  assert.ok(numbers.length, "there is a number setting to prove this on");
  for (const setting of numbers) {
    const span = setting.max - setting.min;
    // A spread of raw inputs: below, above, non-multiples, strings with a unit.
    const raws = [setting.min - 999, setting.max + 999, setting.min + setting.step / 3, setting.max - setting.step / 3];
    for (let i = 0; i <= 20; i++) raws.push(setting.min + (span * i) / 20 + 0.37);
    raws.push(`${setting.max}${setting.unit || ""}`, "   ", "12px", "-5");
    for (const raw of raws) {
      const got = coerce(setting, raw);
      if (!got.ok) continue; // a non-number ("   ") is a clean reason, INV3
      assert.ok(got.value >= setting.min && got.value <= setting.max, `${setting.id} in range for ${raw}: got ${got.value}`);
      if (setting.step) {
        const offset = Math.abs((got.value - setting.min) % setting.step);
        assert.ok(offset < 1e-9 || Math.abs(offset - setting.step) < 1e-9, `${setting.id} on step for ${raw}: got ${got.value}`);
      }
    }
  }
});

test("INV3 — an unknown setting or an impossible value is one clean line, never a throw", () => {
  const state = defaults(schema);
  const unknown = applySetting(schema, state, "wingspan", "wide");
  assert.equal(unknown.ok, false);
  assert.match(unknown.reason, /no setting called "wingspan"/);
  assert.equal(unknown.state, state, "the state is handed back untouched");

  const theme = settingById(schema, "theme");
  const bad = coerce(theme, "ultraviolet");
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /Theme is one of .*, not "ultraviolet"/);

  const sounds = coerce(settingById(schema, "sounds"), "maybe");
  assert.equal(sounds.ok, false);
  assert.match(sounds.reason, /on or off/);

  const num = coerce(settingById(schema, "blur"), "a lot");
  assert.equal(num.ok, false);
  assert.match(num.reason, /needs a number/);
});

test("a value already set reports no change and leaves the state alone", () => {
  const state = defaults(schema);
  const same = applySetting(schema, state, "theme", schema.settings[0].default === "system" ? "system" : state.theme);
  assert.equal(same.ok, true);
  assert.equal(same.changed, false);
  assert.equal(same.state, state);
});

test("enum synonyms and bool words coerce; the one-line report reads right", () => {
  assert.deepEqual(coerce(settingById(schema, "theme"), "night"), { ok: true, value: "dark" });
  assert.deepEqual(coerce(settingById(schema, "accent"), "purple"), { ok: true, value: "violet" });
  assert.deepEqual(coerce(settingById(schema, "sounds"), "off"), { ok: true, value: false });
  const change = applySetting(schema, defaults(schema), "textSize", "large").change;
  assert.equal(describeChange(change), "Text size: normal → large");
  assert.equal(describeChange({ label: "Sounds", from: true, to: false }), "Sounds: on → off");
});

test("a plain message maps to one change, including a relative step", () => {
  const state = defaults(schema);
  assert.deepEqual(parseSettingRequest(schema, "set theme to dark", state), { id: "theme", value: "dark" });
  assert.deepEqual(parseSettingRequest(schema, "turn sounds off", state), { id: "sounds", value: false });
  assert.deepEqual(parseSettingRequest(schema, "blur 20", state), { id: "blur", value: 20 });
  assert.deepEqual(parseSettingRequest(schema, "make the text larger", state), { id: "textSize", value: "large" });
  assert.deepEqual(parseSettingRequest(schema, "make the text bigger", { ...state, textSize: "xl" }), { id: "textSize", value: "xl" }, "clamps at the top");
  assert.deepEqual(parseSettingRequest(schema, "more transparency", state), { id: "transparency", value: 5 }, "relative number moves one step");
  assert.equal(parseSettingRequest(schema, "what's the weather", state), null, "a sentence about nothing settable is null");
});

test("the settings list renders every row with its unit", () => {
  const text = renderSettings(schema, defaults(schema));
  assert.match(text, /Theme: system/);
  assert.match(text, /Transparency: 0%/);
  assert.match(text, /Sounds: on/);
});

test("a broken table is refused, never a quiet default", () => {
  assert.throws(() => assertSchema({ settings: [] }), /no settings/);
  assert.throws(() => assertSchema({ settings: [{ id: "a", type: "enum", values: ["x"], default: "x" }, { id: "a", type: "bool", default: true }] }), /share the id a/);
  assert.throws(() => assertSchema({ settings: [{ id: "a", type: "colour", default: "x" }] }), /unknown type/);
  assert.throws(() => assertSchema({ settings: [{ id: "a", type: "number", min: 5, max: 1, default: 3 }] }), /no valid range/);
});
