/* packages/desktop — the store every Avante surface mounts a desktop on.
   One localStorage key, shared with the phone build: settings (motion scale,
   theme, 8-bit mode off by default, reduced motion, wallpaper), window
   geometry per app, and the open-world mode. Pure functions over plain data
   so the gate can drive them in Node. */

export const DESK_STORE_KEY = "shycodelix.desk.v3";

export const DESK_DEFAULTS = Object.freeze({
  theme: "paper",
  accent: "mint",
  glass: "liquid",
  wall: "field",
  motionScale: "auto",
  reducedMotion: false,
  eightBit: false,
  worldMode: "windowed",
  windows: {},
});

export function normalizeSettings(raw = {}) {
  const next = { ...DESK_DEFAULTS, ...(raw && typeof raw === "object" ? raw : {}) };
  if (!["paper", "light"].includes(next.theme)) next.theme = "paper";
  if (!["mint", "amber", "red"].includes(next.accent)) next.accent = "mint";
  if (!["liquid", "opaque"].includes(next.glass)) next.glass = "liquid";
  if (!["field", "dune", "grid"].includes(next.wall)) next.wall = "field";
  if (!["low", "balanced", "high", "ultra", "auto"].includes(next.motionScale)) next.motionScale = "auto";
  if (!["windowed", "borderless", "fullscreen"].includes(next.worldMode)) next.worldMode = "windowed";
  next.reducedMotion = Boolean(next.reducedMotion);
  next.eightBit = Boolean(next.eightBit);
  if (!next.windows || typeof next.windows !== "object") next.windows = {};
  return next;
}

export function readDeskSettings(storage) {
  try {
    const raw = storage?.getItem?.(DESK_STORE_KEY);
    return normalizeSettings(raw ? JSON.parse(raw) : {});
  } catch {
    return normalizeSettings();
  }
}

export function writeDeskSettings(storage, settings) {
  const next = normalizeSettings(settings);
  try {
    storage?.setItem?.(DESK_STORE_KEY, JSON.stringify(next));
  } catch {
    /* session-only store; the desk still runs */
  }
  return next;
}

/* Window geometry remembered per app id: { [appId]: {x,y,w,h} }. */
export function rememberWindow(settings, appId, rect) {
  const next = normalizeSettings(settings);
  if (!appId || !rect) return next;
  next.windows = {
    ...next.windows,
    [appId]: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h) },
  };
  return next;
}

export function recalledWindow(settings, appId) {
  const rect = normalizeSettings(settings).windows?.[appId];
  return rect && [rect.x, rect.y, rect.w, rect.h].every(Number.isFinite) ? rect : null;
}

/* Snap: a window dragged within 16px of an edge sticks to it; to a screen
   half when pushed past the edge. Pure, so the gate can assert it. */
export function snapRect(rect, area, threshold = 16) {
  if (!area) return rect;
  const near = (v, target) => Math.abs(v - target) <= threshold;
  let { x, y, w: width, h: height } = rect;
  if (near(x, area.x)) x = area.x;
  if (near(y, area.y)) y = area.y;
  if (near(x + width, area.x + area.w)) x = area.x + area.w - width;
  if (near(y + height, area.y + area.h)) y = area.y + area.h - height;
  if (x <= area.x - threshold) return { x: area.x, y: area.y, w: Math.floor(area.w / 2), h: area.h };
  if (x + width >= area.x + area.w + threshold) return { x: area.x + Math.ceil(area.w / 2), y: area.y, w: Math.floor(area.w / 2), h: area.h };
  return { x: Math.round(x), y: Math.round(y), w: Math.round(width), h: Math.round(height) };
}

/* Keyboard map: Cmd/Ctrl+W close, +M minimise, +Q quit, Esc close front,
   Cmd/Ctrl+Space launcher, Tab cycle (handled by the shell). */
export const DESK_SHORTCUTS = Object.freeze({
  close: (e) => (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key?.toLowerCase() === "w",
  minimise: (e) => (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key?.toLowerCase() === "m",
  quit: (e) => (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key?.toLowerCase() === "q",
  launcher: (e) => (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === " " || e.code === "Space"),
  escape: (e) => e.key === "Escape",
});

/* The files the Files app shows with Andrew's file-name labels and the lab
   date stamp. Real media ships at native resolution under public/media/;
   the 8 reference files from his /lab grid are reference entries until the
   bytes are supplied — listed, labelled, and never a broken image. */
export const REFERENCE_FILES = Object.freeze([
  "RenderModule.jpg",
  "Potato.mp4",
  "UberRide.mp4",
  "Z08.gif",
  "ByteEvents.gif",
  "R02.gif",
  "PanicCrew.jpg",
  "PurpleCat.jpg",
].map((name) => Object.freeze({ name, kind: "reference", needsBytes: true })));

export function labStamp(date = new Date()) {
  const day = date.toLocaleDateString([], { month: "short", day: "numeric" });
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `${day}\n${time}`;
}
