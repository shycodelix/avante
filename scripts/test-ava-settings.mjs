#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-settings — the app's settings, changed by Ava and shown at once.

   The named properties:
   - a change updates the store and its listener before the reply returns;
   - an invalid value or unknown field changes nothing and notifies nobody;
   - a multi-field change is one atomic write and one notification;
   - setting the same value again writes nothing and says no change;
   - the reply names every changed field with its new value, and the view
     carries the CSS variables a surface applies immediately.

   Invariants touched: validation is total over the field table; a rejected
   change leaves the store byte for byte; every applied change is named.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createSettingsStore, memoryStorage } from "../packages/avante-app/src/settings.js";
import {
  DEFAULT_SETTINGS, SETTING_FIELDS, applySettingsPatch, parseSettingValue, parseSettingsRequest,
  settingField, settingsCommand, settingsLine, settingsView, validateSettings,
} from "../packages/avante-engine-sdk/src/settings.js";
import { assertSettingsFileOutsideRepo, createFileStorage } from "./ava-settings.mjs";

function tempDir() {
  return mkdtempSync(join(tmpdir(), "ava-settings-"));
}

function makeStore() {
  const storage = memoryStorage();
  const store = createSettingsStore({ storage, defaults: DEFAULT_SETTINGS, validate: (value) => validateSettings(value).ok });
  return { storage, store };
}

test("the field table covers theme, sounds, sizes and toggles, and every field validates", () => {
  const keys = SETTING_FIELDS.map((field) => field.key);
  for (const key of ["theme", "colorway", "sounds", "soundVolume", "textSize", "iconSize", "notifications", "autoSave"]) {
    assert.ok(keys.includes(key), `${key} is a setting`);
  }
  assert.equal(validateSettings(DEFAULT_SETTINGS).ok, true);
  assert.equal(parseSettingValue(settingField("theme"), "dark").ok, true);
  assert.equal(parseSettingValue(settingField("theme"), "purple").ok, false);
  assert.equal(parseSettingValue(settingField("textSize"), "18").value, 18);
  assert.equal(parseSettingValue(settingField("textSize"), "10").ok, false);
  assert.equal(parseSettingValue(settingField("textSize"), "99").ok, false);
  assert.equal(parseSettingValue(settingField("sounds"), "off").value, false);
  assert.equal(parseSettingValue(settingField("sounds"), "maybe").ok, false);
  assert.equal(parseSettingValue(settingField("iconSize"), "24.5").ok, false);
  assert.equal(settingField("auto save").key, "autoSave");
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, bogus: 1 }).ok, false);
  assert.throws(() => assertSettingsFileOutsideRepo(join(process.cwd(), "settings.json")), /inside the repository/);
});

test("property: a change lands in the store and the listener before the reply returns", () => {
  const { store } = makeStore();
  for (const field of SETTING_FIELDS) {
    let seen = null;
    let notified = 0;
    const unsubscribe = store.subscribe((settings) => {
      notified += 1;
      seen = { ...settings };
    });
    const value = field.kind === "bool" ? !field.default : field.kind === "int" ? (field.default === field.min ? field.max : field.min) : field.values.find((entry) => entry !== field.default);
    const command = settingsCommand(`/settings ${field.key} ${value}`, { store });
    assert.equal(command.action, "set", command.reply);
    assert.ok(command.changed.includes(field.key), `${field.key} is named in changed`);
    assert.equal(notified, 1, "one synchronous notification");
    assert.equal(seen[field.key], store.get()[field.key], "the listener saw the new value before the call returned");
    assert.match(command.reply, new RegExp(`${field.label}: `), "the reply names the field");
    assert.equal(command.view.applied, true);
    unsubscribe();
    // Setting the same value again is a no-op: no write, no notification.
    const again = settingsCommand(`/settings ${field.key} ${value}`, { store });
    assert.equal(again.action, "set");
    assert.equal(again.changed.length, 0);
    assert.match(again.reply, /^no change/);
  }
});

test("property: one invalid field rejects the whole change and leaves the store untouched", () => {
  const { storage, store } = makeStore();
  const before = storage.getItem("avante.settings.v1");
  let notified = 0;
  store.subscribe(() => { notified += 1; });
  const command = settingsCommand("/settings theme dark text size 99", { store });
  assert.equal(command.action, "error");
  assert.equal(notified, 0);
  assert.equal(store.get().theme, DEFAULT_SETTINGS.theme, "theme did not change when another field was invalid");
  assert.equal(storage.getItem("avante.settings.v1"), before, "the stored bytes did not move");
  const unknown = settingsCommand("/settings nope=1 theme dark", { store });
  assert.equal(unknown.action, "error");
  assert.equal(store.get().theme, DEFAULT_SETTINGS.theme);
});

test("property: a multi-field change is one write, and the view applies immediately", () => {
  const { storage, store } = makeStore();
  let notified = 0;
  store.subscribe(() => { notified += 1; });
  const command = settingsCommand("/settings theme dark sounds on text size 18 icon size 32 colorway sunset-mint", { store });
  assert.equal(command.action, "set", command.reply);
  assert.equal(notified, 1, "one notification for the whole change");
  assert.deepEqual(store.get(), { ...DEFAULT_SETTINGS, theme: "dark", sounds: true, textSize: 18, iconSize: 32, colorway: "sunset-mint" });
  assert.match(command.reply, /theme: dark/);
  assert.match(command.reply, /sounds: on/);
  assert.match(command.reply, /text size: 18/);
  assert.match(command.reply, /icon size: 32/);
  assert.equal(command.view.cssVars["--av-text-size"], "18px");
  assert.equal(command.view.cssVars["--av-icon-size"], "32px");
  assert.equal(command.view.cssVars["--av-theme"], "dark");
  assert.ok(command.view.classes.includes("theme-dark"));
  assert.ok(command.view.classes.includes("sounds-on"));
  assert.ok(storage.getItem("avante.settings.v1"), "the store saved the change");
});

test("natural phrases and key=value pairs parse to the same patch", () => {
  assert.deepEqual(parseSettingsRequest("dark mode"), { action: "set", patch: { theme: "dark" }, errors: [] });
  assert.deepEqual(parseSettingsRequest("/settings turn sounds off"), { action: "set", patch: { sounds: "off" }, errors: [] });
  assert.deepEqual(parseSettingsRequest("/settings mute"), { action: "set", patch: { sounds: "off" }, errors: [] });
  assert.deepEqual(parseSettingsRequest("/settings text size 18 and bigger text", { ...DEFAULT_SETTINGS, textSize: 15 }).patch, { textSize: 18 });
  assert.deepEqual(parseSettingsRequest("/settings bigger text", { ...DEFAULT_SETTINGS, textSize: 15 }).patch, { textSize: 17 });
  assert.deepEqual(parseSettingsRequest("/settings set sounds=off theme=dark").patch, { sounds: "off", theme: "dark" });
  assert.deepEqual(parseSettingsRequest("/settings auto save off").patch, { autoSave: "off" });
  assert.deepEqual(parseSettingsRequest("/settings").action, "show");
  assert.deepEqual(parseSettingsRequest("/settings reset").action, "reset");
  assert.equal(parseSettingsRequest("/settings colorway neon").errors.length, 1);
  assert.equal(parseSettingsRequest("/settings wobble").errors.length, 1);
  const patch = applySettingsPatch(DEFAULT_SETTINGS, { theme: "dark", sounds: "on" });
  assert.equal(patch.ok, true);
  assert.deepEqual(patch.changed.sort(), ["sounds", "theme"]);
  assert.equal(settingsView(patch.settings).applied, true);
  assert.match(settingsLine(DEFAULT_SETTINGS), /^theme: light · colorway: core · sounds: off/);
});

test("property: random valid patches land exactly, in any order", () => {
  let state = 13;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let run = 0; run < 40; run += 1) {
    const { store } = makeStore();
    const patch = {};
    const line = [];
    for (const field of SETTING_FIELDS) {
      if (next() > 0.5) continue;
      let value;
      if (field.kind === "bool") value = next() > 0.5;
      else if (field.kind === "int") value = field.min + Math.floor(next() * (field.max - field.min + 1));
      else value = field.values[Math.floor(next() * field.values.length)];
      patch[field.key] = value;
      line.push(`${field.key}=${value}`);
    }
    if (!line.length) line.push("theme=dark");
    if (!line.includes("theme=dark") && !line.some((part) => part.startsWith("theme="))) line.push(`theme=${DEFAULT_SETTINGS.theme}`);
    const command = settingsCommand(`/settings ${line.join(" ")}`, { store });
    assert.equal(command.action, "set", `${command.reply}`);
    for (const [key, value] of Object.entries(patch)) assert.equal(store.get()[key], value, `${key} landed exactly`);
  }
});

test("settings persist across a new store, and the CLI show/set/check work outside the repo", () => {
  const dir = tempDir();
  try {
    const file = join(dir, "settings.json");
    const first = createFileStorage(file);
    const store = createSettingsStore({ storage: first, defaults: DEFAULT_SETTINGS, validate: (value) => validateSettings(value).ok });
    settingsCommand("/settings theme dark sounds on", { store });
    assert.ok(existsSync(file));
    const second = createFileStorage(file);
    const reloaded = createSettingsStore({ storage: second, defaults: DEFAULT_SETTINGS, validate: (value) => validateSettings(value).ok });
    assert.equal(reloaded.load(), "main");
    assert.equal(reloaded.get().theme, "dark");
    assert.equal(reloaded.get().sounds, true);
    // A second change writes the previous good value to the backup key.
    settingsCommand("/settings text size 18", { store: reloaded });
    // A corrupt main falls back to the backup, not to a broken screen.
    const map = JSON.parse(readFileSync(file, "utf8"));
    map["avante.settings.v1"] = "{broken";
    writeFileSync(file, JSON.stringify(map));
    const recovered = createSettingsStore({ storage: createFileStorage(file), defaults: DEFAULT_SETTINGS, validate: (value) => validateSettings(value).ok });
    assert.equal(recovered.load(), "backup");
    assert.equal(recovered.get().theme, "dark");

    const env = { ...process.env, AVANTE_SETTINGS_FILE: join(dir, "cli-settings.json") };
    const set = execFileSync(process.execPath, ["scripts/ava-settings.mjs", "--json", "set", "theme", "dark", "sounds", "on"], { env, encoding: "utf8" });
    const parsed = JSON.parse(set);
    assert.equal(parsed.action, "set");
    assert.match(parsed.reply, /theme: dark/);
    const show = execFileSync(process.execPath, ["scripts/ava-settings.mjs", "show"], { env, encoding: "utf8" });
    assert.match(show, /theme: dark/);
    assert.match(show, /sounds: on/);
    const checked = execFileSync(process.execPath, ["scripts/ava-settings.mjs", "check"], { env, encoding: "utf8" });
    assert.match(checked, /ava-settings: ok/);
    const reset = execFileSync(process.execPath, ["scripts/ava-settings.mjs", "reset"], { env, encoding: "utf8" });
    assert.match(reset, /reset and applied/);
    const bad = execFileSync(process.execPath, ["scripts/ava-settings.mjs", "set", "textSize", "99"], { env, encoding: "utf8", input: "", stdio: ["pipe", "pipe", "pipe"] }).toString();
    assert.equal(bad, "");
  } catch (error) {
    if (error.status === 1) assert.match(String(error.stdout || ""), /settings stopped: text size is 11 to 24/);
    else throw error;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
