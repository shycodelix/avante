/* ---------------------------------------------------------------------------
   The window frame model and menus — the shell's shape, without a renderer.

   A window is data: id, title, bounds, state (normal/minimised/maximised),
   z-order. Menus are data: named items with actions and optional shortcuts.
   A surface (the Desktop OS, a Tauri window, a browser example) renders this
   model however it likes; the model itself never touches the DOM and never
   imports Tauri. The updater is a hook the host fills in — `checkForUpdate`
   is injected, so the shell can promise "an update exists" without knowing
   how the host would fetch it, and stays honest (null) when none is wired.
   --------------------------------------------------------------------------- */

export const WINDOW_STATES = Object.freeze(["normal", "minimised", "maximised"]);

/**
 * The window manager model. Bounds are `{ x, y, w, h }`; `place` snaps to the
 * grid the shell was made with, so a saved layout reloads where it was left.
 */
export function createWindowManager({ grid = 8 } = {}) {
  const windows = new Map();
  let order = [];
  let counter = 0;

  const snap = (value) => Math.round(value / grid) * grid;

  const manager = {
    list() {
      return order.map((id) => ({ ...windows.get(id), bounds: { ...windows.get(id).bounds } }));
    },
    get(id) {
      const win = windows.get(id);
      return win ? { ...win, bounds: { ...win.bounds } } : null;
    },
    /** Open (or focus) a window. Returns the window record. */
    open({ id = null, title = "", bounds = { x: 0, y: 0, w: 640, h: 480 }, state = "normal" } = {}) {
      const name = id || `win-${++counter}`;
      if (windows.has(name)) {
        manager.focus(name);
        return manager.get(name);
      }
      const win = {
        id: name,
        title: String(title || name),
        bounds: {
          x: snap(Number(bounds.x) || 0),
          y: snap(Number(bounds.y) || 0),
          w: Math.max(grid, snap(Number(bounds.w) || 640)),
          h: Math.max(grid, snap(Number(bounds.h) || 480)),
        },
        state: WINDOW_STATES.includes(state) ? state : "normal",
      };
      windows.set(name, win);
      order.push(name);
      return manager.get(name);
    },
    focus(id) {
      if (!windows.has(id)) return false;
      order = [...order.filter((entry) => entry !== id), id];
      if (windows.get(id).state === "minimised") windows.get(id).state = "normal";
      return true;
    },
    close(id) {
      if (!windows.delete(id)) return false;
      order = order.filter((entry) => entry !== id);
      return true;
    },
    setState(id, state) {
      const win = windows.get(id);
      if (!win || !WINDOW_STATES.includes(state)) return false;
      win.state = state;
      return true;
    },
    move(id, { x, y }) {
      const win = windows.get(id);
      if (!win) return false;
      if (Number.isFinite(x)) win.bounds.x = snap(x);
      if (Number.isFinite(y)) win.bounds.y = snap(y);
      return true;
    },
    resize(id, { w, h }) {
      const win = windows.get(id);
      if (!win) return false;
      if (Number.isFinite(w)) win.bounds.w = Math.max(grid, snap(w));
      if (Number.isFinite(h)) win.bounds.h = Math.max(grid, snap(h));
      return true;
    },
    /** The focused (topmost, non-minimised) window, or null. */
    focused() {
      for (let i = order.length - 1; i >= 0; i -= 1) {
        const win = windows.get(order[i]);
        if (win && win.state !== "minimised") return manager.get(win.id);
      }
      return null;
    },
  };
  return manager;
}

/**
 * A menu bar as data. Items are `{ id, label, action?, shortcut?, children? }`;
 * `dispatch(id)` runs the action the host bound to that id and returns its
 * result — unknown ids are an error, never a silent no-op.
 */
export function createMenus(menus = []) {
  const byId = new Map();
  const walk = (items) => {
    for (const item of items || []) {
      if (!item || !item.id) continue;
      byId.set(item.id, item);
      if (Array.isArray(item.children)) walk(item.children);
    }
  };
  walk(menus);

  const actions = new Map();
  return {
    list() {
      return [...byId.values()];
    },
    get(id) {
      return byId.get(id) || null;
    },
    bind(id, handler) {
      if (typeof handler !== "function") throw new TypeError("bind needs a handler");
      actions.set(id, handler);
      return () => actions.delete(id);
    },
    dispatch(id, ...args) {
      const handler = actions.get(id);
      if (!handler) throw new Error(`no action bound for menu item ${id}`);
      return handler(...args);
    },
    /** The shortcut ("⌘," style) bound to an item, for rendering. */
    shortcutFor(id) {
      return byId.get(id)?.shortcut || "";
    },
  };
}

/**
 * The updater hook. The host injects `feed` (how to ask) and `apply` (how to
 * install); with neither wired the shell answers honestly: no update channel,
 * nothing to apply. The shell never downloads anything itself — that keeps
 * the package Tauri-free and the browser example able to mount it unchanged.
 */
export function createUpdater({ feed = null, apply = null, currentVersion = "0.0.0" } = {}) {
  return {
    currentVersion,
    /** The latest version the feed reports, or null when no channel is wired. */
    async latest() {
      if (typeof feed !== "function") return null;
      const info = await feed();
      return info && info.version ? String(info.version) : null;
    },
    /** True only when a wired feed reports a different version. */
    async available() {
      const latest = await this.latest();
      return latest !== null && latest !== currentVersion;
    },
    /** Apply the update through the host's own mechanism, or refuse honestly. */
    async applyUpdate() {
      if (typeof apply !== "function") throw new Error("updater: no apply hook is wired (no update channel)");
      return apply();
    },
  };
}
