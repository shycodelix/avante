#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-app-shell — Core 3's proof, headless.

   The shell mounts the same way in a browser window and a Tauri window:
   one `createAppShell` call, one settings store. The crash-safety claim is
   the point — a corrupted main row falls back to the backup the store wrote
   first, and a corrupted pair falls back to defaults — so this drives the
   store through all three states, plus the window model and menu dispatch.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  createAppShell, createSettingsStore, memoryStorage, SETTINGS_KEY, SETTINGS_BACKUP_KEY,
} from "../packages/avante-app/src/index.js";

test("a corrupted main settings row falls back to the backup, then to defaults", () => {
  const storage = memoryStorage();
  const first = createSettingsStore({ storage, defaults: { theme: "light", motion: "balanced" } });
  first.set({ theme: "dark" });
  const second = createSettingsStore({ storage, defaults: { theme: "light", motion: "balanced" } });
  assert.equal(second.getKey("theme"), "dark");
  second.set({ motion: "low" }); // backup now holds the dark row

  // Crash mid-write: the main row is truncated.
  storage.setItem(SETTINGS_KEY, '{"theme":"da');
  const recovered = createSettingsStore({ storage, defaults: { theme: "light", motion: "balanced" } });
  assert.equal(recovered.getKey("theme"), "dark", "the backup row survived");
  assert.equal(recovered.load(), "backup");

  storage.setItem(SETTINGS_KEY, "not json at all");
  storage.setItem(SETTINGS_BACKUP_KEY, "also broken");
  const fresh = createSettingsStore({ storage, defaults: { theme: "light", motion: "balanced" } });
  assert.equal(fresh.getKey("theme"), "light");
  assert.equal(fresh.load(), "defaults");
});

test("the same shell mounts over a Map, localStorage-shaped storage, and reports its windows", () => {
  const shell = createAppShell({
    storage: memoryStorage(),
    settings: { theme: "light" },
    menus: [{ id: "file", label: "File", children: [{ id: "quit", label: "Quit", shortcut: "⌘Q" }] }],
    windows: [{ id: "main", title: "Notes", bounds: { x: 13, y: 9, w: 641, h: 479 } }],
  });
  const main = shell.windows.get("main");
  assert.deepEqual(main.bounds, { x: 16, y: 8, w: 640, h: 480 }, "bounds snapped to the 8px grid");
  assert.equal(shell.menus.shortcutFor("quit"), "⌘Q");

  let closed = false;
  shell.menus.bind("quit", () => { closed = shell.windows.close("main"); });
  shell.menus.dispatch("quit");
  assert.equal(closed, true);
  assert.equal(shell.windows.get("main"), null);
  assert.throws(() => shell.menus.dispatch("nope"), /no action bound/);
});

test("the updater hook is honest until a feed is wired", async () => {
  const shell = createAppShell({ storage: memoryStorage(), currentVersion: "0.4.0" });
  assert.equal(await shell.updater.latest(), null);
  assert.equal(await shell.updater.available(), false);
  await assert.rejects(shell.updater.applyUpdate(), /no update channel/);

  const wired = createAppShell({
    storage: memoryStorage(),
    currentVersion: "0.4.0",
    feed: async () => ({ version: "0.5.0" }),
    apply: async () => "applied",
  });
  assert.equal(await wired.updater.latest(), "0.5.0");
  assert.equal(await wired.updater.available(), true);
  assert.equal(await wired.updater.applyUpdate(), "applied");
});

test("settings change notifications carry the changed keys, once", () => {
  const shell = createAppShell({ storage: memoryStorage(), settings: { theme: "light", motion: "balanced" } });
  const seen = [];
  shell.settings.subscribe((settings, changed) => seen.push(changed));
  shell.settings.set({ theme: "dark" });
  shell.settings.set({ theme: "dark" }); // no change, no notification
  assert.deepEqual(seen, [["theme"]]);
  assert.deepEqual(shell.snapshot().settings, { theme: "dark", motion: "balanced" });
});
