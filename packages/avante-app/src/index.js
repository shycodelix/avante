/* ---------------------------------------------------------------------------
   @avante/app — one app shell for the Desktop OS surfaces and clipfarm.

   Window frame, menus, a crash-safe settings store and an updater hook, as
   framework-agnostic models over injected storage and handlers. Tauri stays
   the desktop shell: this package never imports it, so the same shell mounts
   in a browser window (the example), a Tauri window (the desktop build) and
   a headless test over the same state store.

   ```js
   import { createAppShell, memoryStorage } from "@avante/app";

   const shell = createAppShell({
     storage: memoryStorage(),
     settings: { theme: "light", motion: "balanced" },
     menus: [{ id: "file", label: "File", children: [{ id: "quit", label: "Quit", shortcut: "⌘Q" }] }],
     windows: [{ id: "main", title: "Notes", bounds: { x: 8, y: 8, w: 640, h: 480 } }],
   });
   shell.settings.set({ theme: "dark" });
   shell.windows.open({ id: "main" });
   shell.menus.bind("quit", () => shell.windows.close("main"));
   shell.menus.dispatch("quit");
   ```
   --------------------------------------------------------------------------- */

export { createWindowManager, createMenus, createUpdater, WINDOW_STATES } from "./shell.js";
export { createSettingsStore, memoryStorage, SETTINGS_KEY, SETTINGS_BACKUP_KEY } from "./settings.js";

import { createWindowManager, createMenus, createUpdater } from "./shell.js";
import { createSettingsStore, memoryStorage } from "./settings.js";

/**
 * The whole shell in one call: windows, menus, settings and updater, sharing
 * the one settings store a host persists however it likes.
 *
 * `options`: `{ storage, settings (defaults), validate, menus, windows,
 * feed, apply, currentVersion, grid }`. Windows listed in `options.windows`
 * are opened on creation, so a restored layout is one array.
 */
export function createAppShell(options = {}) {
  const settings = createSettingsStore({
    storage: options.storage || memoryStorage(),
    defaults: options.settings || {},
    validate: options.validate || null,
  });

  const windows = createWindowManager({ grid: options.grid || 8 });
  for (const win of options.windows || []) windows.open(win);

  const menus = createMenus(options.menus || []);
  const updater = createUpdater({
    feed: options.feed || null,
    apply: options.apply || null,
    currentVersion: options.currentVersion || "0.0.0",
  });

  return {
    settings,
    windows,
    menus,
    updater,
    /** A plain snapshot of the shell: settings + windows, for saving/restoring. */
    snapshot() {
      return { settings: settings.get(), windows: windows.list() };
    },
  };
}
