# @avante/app — the shared app shell

One shell for the Desktop OS surfaces and clipfarm: window frame, menus, a
crash-safe settings store and an updater hook. Framework-agnostic; Tauri stays
the desktop shell and this package never imports it, so the same shell mounts
in a browser window, a Tauri window and a headless test over the same store.

```js
import { createAppShell, memoryStorage } from "@avante/app";

const shell = createAppShell({
  storage: memoryStorage(),               // localStorage, a file, or a Map
  settings: { theme: "light" },           // defaults
  menus: [{ id: "file", label: "File", children: [{ id: "quit", label: "Quit" }] }],
  windows: [{ id: "main", title: "Notes" }],
});

shell.settings.set({ theme: "dark" });    // persisted crash-safely (backup first)
shell.windows.open({ id: "help", title: "Help" });
shell.menus.bind("quit", () => shell.windows.close("main"));
await shell.updater.latest();             // null until a feed is wired
```

## Pieces

- `createWindowManager({ grid })` — windows as data: open/focus/close, bounds
  snapped to the grid, state (`normal`/`minimised`/`maximised`), z-order.
- `createMenus(menus)` — a menu bar as data; `bind(id, handler)` +
  `dispatch(id)` run host actions. Unknown ids throw, never no-op.
- `createSettingsStore({ storage, defaults, validate })` — flat settings,
  written backup-first so a crash mid-write still boots with a valid value;
  `load()` reports `"main" | "backup" | "defaults"`.
- `createUpdater({ feed, apply, currentVersion })` — the update hook. With no
  feed wired it answers `null`/`false` honestly; the host's own mechanism
  (Tauri updater, a static JSON feed, a browser prompt) does the work.
- `createAppShell(options)` — all of it wired, sharing one settings store.

## Proving it

`examples/site-min` mounts this shell in the browser over the SDK store;
the same `createAppShell` call mounts in a Tauri window with a file-backed
storage injected. `scripts/test-app-shell.mjs` drives the store's crash
recovery, the window model and the menu dispatch headlessly.
