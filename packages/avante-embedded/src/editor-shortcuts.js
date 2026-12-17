/* ---------------------------------------------------------------------------
   Editor keyboard shortcuts over a real clip plan.

   J/K/L shuttle, I/O set in/out points at the real playhead on the current
   clip, Space toggles play/pause, Cmd/Ctrl+E runs the export handler, and
   Cmd/Ctrl+Z / Shift+Cmd/Ctrl+Z keep the EDL diff/undo history working. A
   shortcut never fires while the target is an input, textarea, select or
   contenteditable field.

   The transport advances the editor's playhead over real state and time. It
   does not decode or render video frames: a media player can read `playhead`
   to draw frames, but this module only owns the editor state.
   --------------------------------------------------------------------------- */

import { createEdlHistory, formatCutRange, formatCutTime, normalizePlan, updateCutRange } from "./edl.js";

export const EDITOR_SHORTCUT_HINTS = Object.freeze([
  Object.freeze({ keys: "J", action: "play reverse; press again to speed up (1x, 2x, 4x, 8x)" }),
  Object.freeze({ keys: "K", action: "pause" }),
  Object.freeze({ keys: "L", action: "play forward; press again to speed up (1x, 2x, 4x, 8x)" }),
  Object.freeze({ keys: "I", action: "set the in point at the playhead on the current clip" }),
  Object.freeze({ keys: "O", action: "set the out point at the playhead on the current clip" }),
  Object.freeze({ keys: "Space", action: "play or pause" }),
  Object.freeze({ keys: "Cmd/Ctrl+E", action: "export the current clip" }),
  Object.freeze({ keys: "Cmd/Ctrl+Z", action: "undo the last plan edit" }),
  Object.freeze({ keys: "Shift+Cmd/Ctrl+Z", action: "redo the last undone plan edit" }),
]);

export const EDITOR_MIN_CLIP_SECONDS = 0.1;
export const EDITOR_MAX_RATE = 8;

function roundSeconds(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 1000) / 1000 : 0;
}

/** True for an input, textarea, select or contenteditable target (the typing guard). */
export function isTypingTarget(target) {
  if (!target || typeof target !== "object") return false;
  const tag = String(target.tagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable === true) return true;
  const attr = typeof target.getAttribute === "function" ? target.getAttribute("contenteditable") : target.contentEditable;
  if (attr !== null && attr !== undefined && String(attr).toLowerCase() !== "false") return true;
  return false;
}

function sourceDurationOf(plan) {
  const candidates = [plan?.source?.durationS, plan?.media?.duration, plan?.duration, plan?.durationS];
  for (const value of candidates) {
    if (value === null || value === undefined || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number) && number > 0) return number;
  }
  return null;
}

function shortcutFor(event) {
  const key = String(event?.key ?? "");
  const code = String(event?.code ?? "");
  const mod = Boolean(event?.metaKey || event?.ctrlKey);
  const shift = Boolean(event?.shiftKey);
  if (event?.altKey) return null;
  if (mod) {
    const lower = key.length === 1 ? key.toLowerCase() : "";
    if (lower === "e" || code === "KeyE") return "export";
    if (lower === "z" || code === "KeyZ") return shift ? "redo" : "undo";
    if (lower === "y" || code === "KeyY") return "redo";
    return null;
  }
  if (key === " " || key === "Spacebar" || code === "Space") return "space";
  if (key.length === 1) {
    const lower = key.toLowerCase();
    if (lower === "j" || lower === "k" || lower === "l" || lower === "i" || lower === "o") return lower;
  }
  return null;
}

function rateLine(rate) {
  if (rate === 0) return "paused";
  return `${rate > 0 ? "play forward" : "play reverse"} ${Math.abs(rate)}x`;
}

/**
 * Create a clip editor over real plan JSON. Pass an existing `history` from
 * `createEdlHistory` to share undo/redo with the rest of the app, or let the
 * editor create its own. `onExport` receives the current plan, clip, playhead,
 * in/out and range when Cmd/Ctrl+E fires.
 */
export function createClipEditor({
  plan,
  history = null,
  cutIndex = 1,
  playhead = null,
  now = () => Date.now(),
  onExport = null,
  minClipSeconds = EDITOR_MIN_CLIP_SECONDS,
  maxRate = EDITOR_MAX_RATE,
} = {}) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    throw new Error("editor: a plan JSON object is required");
  }
  const historyRef = history || createEdlHistory({ limit: 20, initial: plan });
  if (!historyRef.current()) historyRef.commit("initial", plan);
  const minDuration = Math.max(0.001, Number(minClipSeconds) || EDITOR_MIN_CLIP_SECONDS);
  const rateCap = Math.max(1, Number(maxRate) || EDITOR_MAX_RATE);
  let index = Math.max(1, Math.trunc(Number(cutIndex) || 1));
  let rate = 0;
  let lastTickMs = Number(now());
  let lastAction = "ready";
  let lastLine = "";
  let lastDiffLines = [];
  let exportRequests = 0;
  let lastExport = null;

  const listCuts = () => normalizePlan(historyRef.current()).cuts;

  function currentCut() {
    const cuts = listCuts();
    if (!cuts.length) throw new Error("editor: the plan has no cuts");
    index = Math.min(Math.max(1, index), cuts.length);
    return cuts[index - 1];
  }

  function cutBounds(cut) {
    const start = cut?.sourceIn ?? 0;
    const end = cut?.sourceOut ?? start;
    return { start: Math.min(start, end), end: Math.max(start, end) };
  }

  function clampPlayhead(seconds) {
    const { start, end } = cutBounds(currentCut());
    const value = Number(seconds);
    if (!Number.isFinite(value)) return start;
    return roundSeconds(Math.min(Math.max(value, start), end));
  }

  let position = clampPlayhead(playhead === null || playhead === undefined ? cutBounds(currentCut()).start : playhead);

  function snapshot() {
    const planNow = historyRef.current() || {};
    const view = normalizePlan(planNow);
    const cut = view.cuts[Math.min(Math.max(1, index), Math.max(1, view.cuts.length)) - 1] || null;
    const depth = historyRef.depth();
    const bounds = cutBounds(cut);
    return {
      plan: planNow,
      cuts: view.cuts.map((entry) => ({
        index: entry.index,
        id: entry.id,
        start: entry.sourceIn,
        end: entry.sourceOut,
        range: entry.range,
        text: entry.text,
      })),
      cutIndex: cut ? cut.index : 0,
      cut: cut ? { index: cut.index, id: cut.id, start: cut.sourceIn, end: cut.sourceOut, range: cut.range, text: cut.text } : null,
      playhead: roundSeconds(position),
      playheadLine: formatCutTime(position),
      rate,
      speed: Math.abs(rate),
      direction: rate > 0 ? "forward" : rate < 0 ? "reverse" : "paused",
      playing: rate !== 0,
      transportLine: rateLine(rate),
      inPoint: bounds.start,
      outPoint: bounds.end,
      range: cut ? cut.range : formatCutRange(bounds.start, bounds.end),
      undoDepth: depth.undo,
      redoDepth: depth.redo,
      undoLabel: historyRef.undoLabel(),
      redoLabel: historyRef.redoLabel(),
      lastAction,
      lastLine,
      lastDiffLines: [...lastDiffLines],
      exportRequests,
      lastExport,
      shortcuts: EDITOR_SHORTCUT_HINTS.map((entry) => ({ ...entry })),
    };
  }

  function finish(action, line, extra = {}) {
    lastAction = action;
    lastLine = line;
    return { handled: true, action, ok: extra.ok !== false, line, diffLines: extra.diffLines || [], export: extra.export || null, state: snapshot() };
  }

  function transport(action, nextRate) {
    rate = nextRate;
    lastTickMs = Number(now());
    return finish(action, rateLine(rate));
  }

  function setInPoint() {
    const cut = currentCut();
    const bounds = cutBounds(cut);
    const maxStart = Math.max(0, bounds.end - minDuration);
    const nextStart = roundSeconds(Math.min(Math.max(position, 0), maxStart));
    rate = 0;
    lastTickMs = Number(now());
    if (Math.abs(nextStart - bounds.start) < 1e-9) {
      position = clampPlayhead(position);
      return finish("in", `in point unchanged at ${formatCutTime(bounds.start)}`, { ok: false, diffLines: ["no changes"] });
    }
    const result = historyRef.edit("in-point", (draft) => updateCutRange(draft, index, { start: nextStart }));
    position = clampPlayhead(position);
    lastDiffLines = result.diffLines || [];
    return finish("in", result.changed ? `in point ${formatCutTime(nextStart)}` : `in point unchanged at ${formatCutTime(bounds.start)}`, { diffLines: result.diffLines, ok: result.changed });
  }

  function setOutPoint() {
    const cut = currentCut();
    const bounds = cutBounds(cut);
    const maxSource = sourceDurationOf(historyRef.current());
    let nextEnd = Math.max(position, bounds.start + minDuration);
    if (maxSource !== null) nextEnd = Math.min(nextEnd, Math.max(maxSource, bounds.start + minDuration));
    nextEnd = roundSeconds(nextEnd);
    rate = 0;
    lastTickMs = Number(now());
    if (Math.abs(nextEnd - bounds.end) < 1e-9) {
      position = clampPlayhead(position);
      return finish("out", `out point unchanged at ${formatCutTime(bounds.end)}`, { ok: false, diffLines: ["no changes"] });
    }
    const result = historyRef.edit("out-point", (draft) => updateCutRange(draft, index, { end: nextEnd }));
    position = clampPlayhead(position);
    lastDiffLines = result.diffLines || [];
    return finish("out", result.changed ? `out point ${formatCutTime(nextEnd)}` : `out point unchanged at ${formatCutTime(bounds.end)}`, { diffLines: result.diffLines, ok: result.changed });
  }

  function runExport() {
    const planNow = historyRef.current();
    const cut = currentCut();
    const bounds = cutBounds(cut);
    const payload = {
      plan: planNow,
      cutIndex: index,
      cut: { index: cut.index, id: cut.id, start: bounds.start, end: bounds.end, range: cut.range, text: cut.text },
      playhead: roundSeconds(position),
      inPoint: bounds.start,
      outPoint: bounds.end,
      range: cut.range,
      source: planNow?.source?.path || planNow?.path || planNow?.name || "",
    };
    exportRequests += 1;
    if (typeof onExport === "function") {
      try {
        const result = onExport(payload);
        const ok = result?.ok !== false;
        lastExport = { ...payload, ok, result: result ?? null, line: result?.line || `export requested: cut ${index} ${cut.range}` };
        return finish("export", lastExport.line, { ok, export: lastExport });
      } catch (error) {
        const line = `export failed: ${String(error?.message || error)}`;
        lastExport = { ...payload, ok: false, result: null, line };
        return finish("export", line, { ok: false, export: lastExport });
      }
    }
    const line = `export: no export handler connected for cut ${index} ${cut.range}`;
    lastExport = { ...payload, ok: false, result: null, line };
    return finish("export", line, { ok: false, export: lastExport });
  }

  function undo() {
    const result = historyRef.undo();
    rate = 0;
    lastTickMs = Number(now());
    position = clampPlayhead(position);
    lastDiffLines = result.diffLines || [];
    if (!result.ok) return finish("undo", "nothing to undo", { ok: false, diffLines: [] });
    return finish("undo", `undo ${result.label}: ${result.summary}`, { diffLines: result.diffLines });
  }

  function redo() {
    const result = historyRef.redo();
    rate = 0;
    lastTickMs = Number(now());
    position = clampPlayhead(position);
    lastDiffLines = result.diffLines || [];
    if (!result.ok) return finish("redo", "nothing to redo", { ok: false, diffLines: [] });
    return finish("redo", `redo ${result.label}: ${result.summary}`, { diffLines: result.diffLines });
  }

  const editor = {
    history: historyRef,

    snapshot,

    /** Handle one keyboard event. A typing target or repeat event is never handled. */
    key(event) {
      if (isTypingTarget(event?.target) || isTypingTarget(event?.srcElement)) {
        return { handled: false, action: "typing", ok: false, line: "", diffLines: [], state: null };
      }
      if (event?.repeat) return { handled: false, action: "repeat", ok: false, line: "", diffLines: [], state: null };
      if (event?.isComposing) return { handled: false, action: "composing", ok: false, line: "", diffLines: [], state: null };
      const shortcut = shortcutFor(event);
      if (!shortcut) return { handled: false, action: "ignored", ok: false, line: "", diffLines: [], state: null };
      if (shortcut === "j") return transport("reverse", rate < 0 ? -Math.min(rateCap, Math.abs(rate) * 2) : -1);
      if (shortcut === "k") return transport("pause", 0);
      if (shortcut === "l") return transport("forward", rate > 0 ? Math.min(rateCap, rate * 2) : 1);
      if (shortcut === "space") return rate !== 0 ? transport("pause", 0) : transport("forward", 1);
      if (shortcut === "i") return setInPoint();
      if (shortcut === "o") return setOutPoint();
      if (shortcut === "export") return runExport();
      if (shortcut === "undo") return undo();
      if (shortcut === "redo") return redo();
      return { handled: false, action: "ignored", ok: false, line: "", diffLines: [], state: null };
    },

    /** Move the playhead on the current clip (clamped to its in/out). */
    seek(seconds) {
      rate = 0;
      lastTickMs = Number(now());
      position = clampPlayhead(seconds);
      lastAction = "seek";
      lastLine = `playhead ${formatCutTime(position)}`;
      return snapshot();
    },

    selectCut(nextIndex) {
      const cuts = listCuts();
      if (!cuts.length) throw new Error("editor: the plan has no cuts");
      const wanted = Math.trunc(Number(nextIndex) || 1);
      index = Math.min(Math.max(1, wanted), cuts.length);
      rate = 0;
      lastTickMs = Number(now());
      position = clampPlayhead(cutBounds(currentCut()).start);
      lastAction = "select-cut";
      lastLine = `cut ${index}/${cuts.length}`;
      return snapshot();
    },

    /** Advance the playhead by elapsed wall time while playing. Returns true if state changed. */
    tick(atMs = now()) {
      const stamp = Number(atMs);
      const previousMs = lastTickMs;
      lastTickMs = Number.isFinite(stamp) ? stamp : previousMs;
      if (rate === 0) return false;
      const deltaMs = Math.max(0, lastTickMs - previousMs);
      if (deltaMs === 0) return false;
      const { start, end } = cutBounds(currentCut());
      const next = position + (rate * deltaMs) / 1000;
      if (rate > 0) {
        if (next >= end) {
          const moved = position !== end;
          position = end;
          rate = 0;
          return moved;
        }
        position = roundSeconds(next);
        return true;
      }
      if (next <= start) {
        const moved = position !== start;
        position = start;
        rate = 0;
        return moved;
      }
      position = roundSeconds(next);
      return true;
    },
  };
  return editor;
}

/**
 * Attach the editor's keydown listener to a DOM-like target. Only a handled
 * shortcut calls preventDefault and onChange; typing targets never reach them.
 * Returns a detach function.
 */
export function attachEditorKeys(editor, target, { onChange = null } = {}) {
  if (!editor || typeof editor.key !== "function") throw new Error("editor: an editor is required");
  if (!target || typeof target.addEventListener !== "function") throw new Error("editor: a key event target is required");
  const listener = (event) => {
    const result = editor.key(event);
    if (result.handled) {
      if (typeof event.preventDefault === "function") event.preventDefault();
      if (typeof onChange === "function") onChange(result, editor);
    }
    return result;
  };
  target.addEventListener("keydown", listener);
  return () => {
    if (typeof target.removeEventListener === "function") target.removeEventListener("keydown", listener);
  };
}

/** The display model for the editor card: one range line, transport, undo state and hints. */
export function editorView(editorOrState) {
  const state = editorOrState && typeof editorOrState.snapshot === "function" ? editorOrState.snapshot() : editorOrState;
  if (!state || typeof state !== "object") throw new Error("editor: a state or editor is required");
  const undo = state.undoDepth > 0 ? `${state.undoLabel || "edit"} (${state.undoDepth} step${state.undoDepth === 1 ? "" : "s"})` : "none";
  const redo = state.redoDepth > 0 ? `${state.redoLabel || "edit"} (${state.redoDepth} step${state.redoDepth === 1 ? "" : "s"})` : "none";
  const cutLine = state.cut ? `cut ${state.cutIndex}/${state.cuts.length}: ${state.range}` : "no cuts";
  const transportLine = `${state.transportLine} · playhead ${state.playheadLine}`;
  const rangeLine = `in ${formatCutTime(state.inPoint)} · out ${formatCutTime(state.outPoint)}`;
  const undoLine = `undo: ${undo} · redo: ${redo}`;
  const exportLine = state.lastExport ? state.lastExport.line : "no export yet";
  const line = `${cutLine} · ${transportLine} · ${undoLine}`;
  return {
    title: "Clip editor",
    cutLine,
    transportLine,
    rangeLine,
    undoLine,
    actionLine: state.lastLine || "",
    diffLines: [...(state.lastDiffLines || [])],
    exportLine,
    line,
    shortcuts: (state.shortcuts || EDITOR_SHORTCUT_HINTS).map((entry) => ({ ...entry })),
  };
}
