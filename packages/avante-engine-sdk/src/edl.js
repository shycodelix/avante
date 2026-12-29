/* ---------------------------------------------------------------------------
   EDL diff and bounded undo/redo over real clip plans.

   A plan is data: the clipfarm project JSON (`clips[]` with source start/end
   and editable title/caption/settings), the declarative edit-plan-v1 JSON
   (`shots[]`, captions, audio, output) or an EDL with `cuts[]`. This module
   normalizes all three to one read-only view, prints plain diff lines such as
   `cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9` and `cut 4 removed`, and keeps
   a bounded history that restores the previous plan JSON exactly.

   Pure: no filesystem, no clock, no process. Snapshots are deep clones.
   --------------------------------------------------------------------------- */

export const EDL_UNDO_LIMIT = 20;

import { stableStringify } from "./fast-json-stable-stringify.js";
import { cloneJsonState } from "./devalue.js";

const TIMING_KEYS = ["sourceIn", "sourceOut", "inS", "outS", "startS", "endS", "start", "end", "in", "out"];
const TEXT_KEYS = ["text", "title", "caption", "label"];
const CLIPFARM_TOP_VOLATILE = new Set(["clips", "schema_version", "id", "created_at", "updated_at", "stages", "transcript", "media", "model_record"]);
const CLIPFARM_CLIP_VOLATILE = new Set(["id", "start", "end", "exports", "qa", "thumbnail", "model", "camera_track", "reframe_reason"]);
const EDIT_PLAN_TOP = new Set(["schema", "shots", "captions", "transcript"]);

function clonePlan(value) {
  if (value === null || value === undefined) return value;
  return cloneJsonState(value);
}

function firstNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return null;
}

/** Plain time on a cut line: `MM:SS.t` (for example `00:12.4`). */
export function formatCutTime(seconds) {
  const value = Number(seconds);
  const safe = Number.isFinite(value) && value > 0 ? value : 0;
  const tenths = Math.round(safe * 10);
  const minutes = Math.floor(tenths / 600);
  const rest = tenths - minutes * 600;
  return `${String(minutes).padStart(2, "0")}:${(rest / 10).toFixed(1).padStart(4, "0")}`;
}

/** `00:12.4-00:18.0` for one cut. */
export function formatCutRange(start, end) {
  const fromRaw = start === null || start === undefined || start === "" ? null : Number(start);
  const toRaw = end === null || end === undefined || end === "" ? null : Number(end);
  const from = Number.isFinite(fromRaw) && fromRaw >= 0 ? fromRaw : null;
  const to = Number.isFinite(toRaw) && toRaw >= 0 ? toRaw : null;
  return `${from === null ? "?" : formatCutTime(from)}-${to === null ? "?" : formatCutTime(to)}`;
}

function textKeyOf(object, candidates) {
  for (const key of candidates) {
    if (typeof object?.[key] === "string" && object[key].trim() !== "") return key;
  }
  return "";
}

function pickCut(raw, index, kind) {
  const start = firstNumber(raw?.sourceIn, raw?.inS, raw?.startS, raw?.start, raw?.in);
  const end = firstNumber(raw?.sourceOut, raw?.outS, raw?.endS, raw?.end, raw?.out);
  const textKey = textKeyOf(raw, TEXT_KEYS);
  const text = textKey ? String(raw[textKey]) : "";
  const fields = {};
  const skip = new Set([...TIMING_KEYS, "id", ...(textKey ? [textKey] : [])]);
  if (kind === "clipfarm-project") {
    for (const key of CLIPFARM_CLIP_VOLATILE) skip.add(key);
  }
  for (const key of Object.keys(raw || {})) {
    if (skip.has(key)) continue;
    fields[key] = raw[key];
  }
  return {
    index: index + 1,
    id: typeof raw?.id === "string" ? raw.id : "",
    sourceIn: start,
    sourceOut: end,
    range: formatCutRange(start, end),
    textKey: textKey || "text",
    text,
    fields,
  };
}

function pickCaptionCard(raw, index) {
  const start = firstNumber(raw?.startS, raw?.sourceIn, raw?.start);
  const end = firstNumber(raw?.endS, raw?.sourceOut, raw?.end);
  const words = Array.isArray(raw?.words) ? raw.words : null;
  const text = words ? words.map((word) => String(word?.text ?? "")).join(" ").trim() : String(raw?.text ?? raw?.caption ?? "").trim();
  const fields = {};
  const skip = new Set(["startS", "endS", "start", "end", "sourceIn", "sourceOut", "words", "text", "caption"]);
  for (const key of Object.keys(raw || {})) {
    if (!skip.has(key)) fields[key] = raw[key];
  }
  return { index: index + 1, sourceIn: start, sourceOut: end, range: formatCutRange(start, end), text, fields };
}

/** Read any of the three real plan shapes into one canonical view for diffing. */
export function normalizePlan(plan) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    throw new Error("edl: a plan must be a JSON object");
  }
  if (Array.isArray(plan.shots)) {
    const cuts = plan.shots.map((shot, index) => pickCut(shot, index, "edit-plan-v1"));
    const cards = Array.isArray(plan.captions?.cards) ? plan.captions.cards.map(pickCaptionCard) : [];
    const captions = plan.captions && typeof plan.captions === "object"
      ? { burnIn: plan.captions.burnIn !== false, cards }
      : null;
    const other = {};
    for (const key of Object.keys(plan)) {
      if (!EDIT_PLAN_TOP.has(key)) other[key] = plan[key];
    }
    return { kind: "edit-plan-v1", cuts, captions, other };
  }
  if (Array.isArray(plan.clips)) {
    const cuts = plan.clips.map((clip, index) => pickCut(clip, index, "clipfarm-project"));
    const other = {};
    for (const key of Object.keys(plan)) {
      if (!CLIPFARM_TOP_VOLATILE.has(key)) other[key] = plan[key];
    }
    return { kind: "clipfarm-project", cuts, captions: null, other };
  }
  if (Array.isArray(plan.cuts)) {
    const cuts = plan.cuts.map((cut, index) => pickCut(cut, index, "edl"));
    const cards = Array.isArray(plan.captions?.cards) ? plan.captions.cards.map(pickCaptionCard) : [];
    const captions = plan.captions && typeof plan.captions === "object"
      ? { burnIn: plan.captions.burnIn !== false, cards }
      : null;
    const other = {};
    for (const key of Object.keys(plan)) {
      if (key !== "cuts" && key !== "captions" && key !== "schema") other[key] = plan[key];
    }
    return { kind: "edl", cuts, captions, other };
  }
  const other = {};
  for (const key of Object.keys(plan)) other[key] = plan[key];
  return { kind: "unknown", cuts: [], captions: null, other };
}

function brief(value) {
  if (value === undefined) return "none";
  if (value === null) return "null";
  if (typeof value === "string") {
    const flat = value.replace(/\s+/g, " ").trim();
    const cut = flat.length > 60 ? `${flat.slice(0, 57)}...` : flat;
    return JSON.stringify(cut);
  }
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  const text = stableStringify(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
}

function deepEqual(a, b) {
  return stableStringify(a) === stableStringify(b);
}

function diffFields(before, after, prefix, lines, changes, actionLabel = "field") {
  if (deepEqual(before, after)) return;
  const bothObjects = before && after && typeof before === "object" && typeof after === "object" && !Array.isArray(before) && !Array.isArray(after);
  if (bothObjects) {
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
    for (const key of keys) {
      const joiner = prefix.startsWith("cut ") || prefix.startsWith("caption ") ? " " : ".";
      const path = prefix ? `${prefix}${joiner}${key}` : key;
      const inBefore = Object.prototype.hasOwnProperty.call(before, key);
      const inAfter = Object.prototype.hasOwnProperty.call(after, key);
      if (!inBefore) {
        lines.push(`${path} added: ${brief(after[key])}`);
        changes.push({ kind: "field", action: "added", path, before: null, after: clonePlan(after[key]), line: lines[lines.length - 1] });
      } else if (!inAfter) {
        lines.push(`${path} removed`);
        changes.push({ kind: "field", action: "removed", path, before: clonePlan(before[key]), after: null, line: lines[lines.length - 1] });
      } else {
        diffFields(before[key], after[key], path, lines, changes, actionLabel);
      }
    }
    return;
  }
  lines.push(`${prefix}: ${brief(before)} -> ${brief(after)}`);
  changes.push({ kind: "field", action: "changed", path: prefix, before: clonePlan(before), after: clonePlan(after), line: lines[lines.length - 1] });
}

// Preserve the usual tenth-second text. When valid numeric ranges collide
// at that precision, Number-to-string retains even adjacent finite values.
function rangeDiffLabels(a, b) {
  if (a.range !== b.range) return [a.range, b.range];
  if (a.sourceIn === b.sourceIn && a.sourceOut === b.sourceOut) return null;
  const valid = (cut) => Number.isFinite(cut.sourceIn) && Number.isFinite(cut.sourceOut) && cut.sourceIn >= 0 && cut.sourceOut > cut.sourceIn;
  if (!valid(a) || !valid(b)) return null;
  const exact = (cut) => `${cut.sourceIn}s-${cut.sourceOut}s`;
  return [exact(a), exact(b)];
}

function diffCaptions(before, after, lines, changes) {
  if (!before && !after) return;
  if (!before && after) {
    lines.push(`captions added: ${after.cards.length} card${after.cards.length === 1 ? "" : "s"}`);
    changes.push({ kind: "captions", action: "added", line: lines[lines.length - 1] });
    before = { burnIn: false, cards: [] };
  }
  if (before && !after) {
    lines.push(`captions removed: ${before.cards.length} card${before.cards.length === 1 ? "" : "s"}`);
    changes.push({ kind: "captions", action: "removed", line: lines[lines.length - 1] });
    return;
  }
  if (before.burnIn !== after.burnIn) {
    lines.push(`captions burnIn: ${brief(before.burnIn)} -> ${brief(after.burnIn)}`);
    changes.push({ kind: "captions", action: "changed", field: "burnIn", before: before.burnIn, after: after.burnIn, line: lines[lines.length - 1] });
  }
  const count = Math.max(before.cards.length, after.cards.length);
  for (let index = 0; index < count; index += 1) {
    const a = before.cards[index];
    const b = after.cards[index];
    const n = index + 1;
    if (!b) {
      lines.push(`caption ${n} removed`);
      changes.push({ kind: "caption", action: "removed", index: n, before: clonePlan(a), line: lines[lines.length - 1] });
      continue;
    }
    if (!a) {
      lines.push(`caption ${n} added: ${b.range}${b.text ? ` ${brief(b.text)}` : ""}`);
      changes.push({ kind: "caption", action: "added", index: n, after: clonePlan(b), line: lines[lines.length - 1] });
      continue;
    }
    const range = rangeDiffLabels(a, b);
    if (range) {
      const [from, to] = range;
      lines.push(`caption ${n}: ${from} -> ${to}`);
      changes.push({ kind: "caption", action: "changed", index: n, field: "range", before: from, after: to, line: lines[lines.length - 1] });
    }
    if (a.text !== b.text) {
      lines.push(`caption ${n} text: ${brief(a.text)} -> ${brief(b.text)}`);
      changes.push({ kind: "caption", action: "changed", index: n, field: "text", before: a.text, after: b.text, line: lines[lines.length - 1] });
    }
    diffFields(a.fields, b.fields, `caption ${n}`, lines, changes);
  }
}

/**
 * Validate source and timeline axes before a plan is applied. Diffing stays
 * read-only and tolerant; apply/commit must reject inverted spans, spans past
 * the supplied source duration, and inverted or past-duration timeline spans.
 */
export function validatePlan(plan, { sourceDuration = null, timelineDuration = null } = {}) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    throw new Error("edl: a plan must be a JSON object");
  }
  const view = normalizePlan(plan);
  const sourceLimit = Number.isFinite(Number(sourceDuration)) && Number(sourceDuration) > 0 ? Number(sourceDuration) : null;
  const timelineLimit = Number.isFinite(Number(timelineDuration)) && Number(timelineDuration) > 0 ? Number(timelineDuration) : null;
  for (const cut of view.cuts) {
    const start = cut.sourceIn;
    const end = cut.sourceOut;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < 0) {
      throw new Error(`edl: cut ${cut.index} has an invalid source span`);
    }
    if (start >= end) {
      throw new Error(`edl: cut ${cut.index} has an inverted source span (${start} >= ${end})`);
    }
    if (sourceLimit !== null && end > sourceLimit + 1e-9) {
      throw new Error(`edl: cut ${cut.index} source span ends at ${end}s past source duration ${sourceLimit}s`);
    }
  }
  const rawList = Array.isArray(plan.clips) ? plan.clips : Array.isArray(plan.shots) ? plan.shots : Array.isArray(plan.cuts) ? plan.cuts : [];
  rawList.forEach((raw, index) => {
    const tIn = firstNumber(raw?.timelineIn, raw?.timelineStart, raw?.tlIn);
    const tOut = firstNumber(raw?.timelineOut, raw?.timelineEnd, raw?.tlOut);
    if (tIn === null && tOut === null) return;
    if (tIn === null || tOut === null || tIn < 0 || tOut < 0 || tIn >= tOut) {
      throw new Error(`edl: cut ${index + 1} has an invalid timeline span`);
    }
    if (timelineLimit !== null && tOut > timelineLimit + 1e-9) {
      throw new Error(`edl: cut ${index + 1} timeline span ends at ${tOut}s past timeline duration ${timelineLimit}s`);
    }
  });
  return { ok: true, kind: view.kind, cuts: view.cuts.length };
}


const RETIME_KEYS = ["speed", "retime", "timeScale", "time_scale", "playbackRate", "rate", "speedFactor", "timeMap"];
const TRANSITION_KEYS = ["transition", "transitions", "xfade", "transitionType"];

/** The native frame command rounds absolute source seek to milliseconds. */
export function frameTimeForClip(project, { clipId, asset, sourceTime, timeAxis } = {}) {
  const clips = project?.clips ?? project?.shots ?? project?.cuts;
  if (!Array.isArray(clips) || !clips.length || typeof clipId !== "string" || !clipId) {
    throw new Error("video: frame mapping needs an explicit clip");
  }
  const matches = clips.filter((clip) => clip?.id === clipId);
  if (matches.length !== 1) throw new Error("video: missing or ambiguous duplicate clip for frame mapping");
  const clip = matches[0];
  const projectAsset = project.source?.path ?? (typeof project.source === "string" ? project.source : project.asset);
  if (asset !== undefined && (typeof asset !== "string" || !asset || asset !== projectAsset)) {
    throw new Error("video: selected asset does not match project source");
  }
  const mapping = [project, clip, clip.settings || {}];
  if (mapping.some((part) => RETIME_KEYS.some((key) => part[key] != null && part[key] !== false && part[key] !== 1) || part.retimed === true)) {
    throw new Error("video: ambiguous retimed clip frame mapping");
  }
  if (mapping.some((part) => TRANSITION_KEYS.some((key) => part[key] != null && part[key] !== false && part[key] !== "none"))) {
    throw new Error("video: ambiguous transition frame mapping");
  }
  const start = clip.start ?? clip.sourceIn ?? clip.inS ?? clip.startS ?? clip.in;
  const end = clip.end ?? clip.sourceOut ?? clip.outS ?? clip.endS ?? clip.out;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start ||
      (project.media?.duration !== undefined && (!Number.isFinite(project.media.duration) || end > project.media.duration))) {
    throw new Error("video: clip source span is invalid for frame mapping");
  }
  if (!Number.isFinite(sourceTime)) throw new Error("video: frame mapping needs a finite sourceTime");
  if (timeAxis !== "source" && timeAxis !== "clip") throw new Error("video: timeAxis must be explicitly source or clip");
  const absolute = timeAxis === "source" ? sourceTime : start + sourceTime;
  if ((timeAxis === "clip" && sourceTime < 0) || absolute < start || absolute >= end) throw new Error("video: frame source time is out-of-range");
  // Match native ffmpeg seek formatting; refuse a rounded value outside [start,end).
  const relative = Number((absolute - start).toFixed(6));
  const at = start + relative;
  const scaled = at * 1000;
  const lower = Math.floor(scaled);
  const seek = Number(at.toFixed(3));
  // Rust and JS can differ on an exact half-ms tie. Require both neighbours
  // to stay inside the clip if multiplication could represent a tie.
  const possibleTie = Math.abs(scaled - lower - 0.5) <= Math.max(1e-10, Math.abs(scaled) * Number.EPSILON * 2);
  if (!Number.isSafeInteger(lower) || seek < start || seek >= end ||
      (possibleTie && (lower / 1000 < start || (lower + 1) / 1000 >= end))) {
    throw new Error("video: rounded frame source time is out-of-range");
  }
  return relative;
}

/** Store a stable thumbnail choice separately from volatile thumbnail output paths. */
export function setThumbnailSelection(plan, { clipId, asset, sourceTime, timeAxis } = {}) {
  if (typeof asset !== "string" || !asset) throw new Error("edl: thumbnail selection needs a source asset");
  frameTimeForClip(plan, { clipId, asset, sourceTime, timeAxis });
  const next = clonePlan(plan);
  const existing = Array.isArray(next.creative?.thumbnailSelections) ? next.creative.thumbnailSelections : [];
  const selection = { clipId, asset, sourceTime, timeAxis };
  next.creative = { ...(next.creative || {}), thumbnailSelections: [...existing.filter((entry) => entry.clipId !== clipId), selection] };
  return next;
}

/**
 * Diff two plan versions in plain lines. Returns counts and structured changes
 * too, so a screen can show just the lines it wants.
 */
export function diffPlans(beforePlan, afterPlan) {
  const before = normalizePlan(beforePlan);
  const after = normalizePlan(afterPlan);
  const lines = [];
  const changes = [];
  const count = Math.max(before.cuts.length, after.cuts.length);
  for (let index = 0; index < count; index += 1) {
    const a = before.cuts[index];
    const b = after.cuts[index];
    const n = index + 1;
    if (!b) {
      lines.push(`cut ${n} removed`);
      changes.push({ kind: "cut", action: "removed", index: n, before: clonePlan(a), line: lines[lines.length - 1] });
      continue;
    }
    if (!a) {
      lines.push(`cut ${n} added: ${b.range}${b.text ? ` ${brief(b.text)}` : ""}`);
      changes.push({ kind: "cut", action: "added", index: n, after: clonePlan(b), line: lines[lines.length - 1] });
      continue;
    }
    const range = rangeDiffLabels(a, b);
    if (range) {
      const [from, to] = range;
      lines.push(`cut ${n}: ${from} -> ${to}`);
      changes.push({ kind: "cut", action: "changed", index: n, field: "range", before: from, after: to, line: lines[lines.length - 1] });
    }
    if (a.text !== b.text) {
      lines.push(`cut ${n} ${b.textKey}: ${brief(a.text)} -> ${brief(b.text)}`);
      changes.push({ kind: "cut", action: "changed", index: n, field: b.textKey, before: a.text, after: b.text, line: lines[lines.length - 1] });
    }
    diffFields(a.fields, b.fields, `cut ${n}`, lines, changes);
  }
  diffCaptions(before.captions, after.captions, lines, changes);
  diffFields(before.other, after.other, "", lines, changes);
  if (!lines.length) lines.push("no changes");
  const added = changes.filter((entry) => entry.action === "added").length;
  const removed = changes.filter((entry) => entry.action === "removed").length;
  const changed = changes.filter((entry) => entry.action === "changed").length;
  return {
    ok: true,
    kinds: [before.kind, after.kind],
    lines,
    changes,
    added,
    removed,
    changed,
    hasChanges: changes.length > 0,
    summary: changes.length ? `${added} added · ${removed} removed · ${changed} changed` : "no changes",
  };
}

/**
 * Change one cut's source in/out in the real plan JSON shape (edit-plan-v1,
 * clipfarm project or cuts[]) and return a new plan. Does not touch other cuts
 * or fields, and keeps the existing timing key names.
 */
export function updateCutRange(plan, index, { start, end } = {}) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    throw new Error("edl: a plan must be a JSON object");
  }
  const cutIndex = Number(index);
  let list = null;
  let kind = "cuts";
  if (Array.isArray(plan.shots)) {
    list = plan.shots;
    kind = "edit-plan-v1";
  } else if (Array.isArray(plan.clips)) {
    list = plan.clips;
    kind = "clipfarm-project";
  } else if (Array.isArray(plan.cuts)) {
    list = plan.cuts;
    kind = "cuts";
  }
  if (!list) throw new Error("edl: plan has no cuts to edit");
  if (!Number.isInteger(cutIndex) || cutIndex < 1 || cutIndex > list.length) {
    throw new RangeError(`edl: cut ${index} is out of range 1..${list.length}`);
  }
  const next = clonePlan(plan);
  const target = (kind === "edit-plan-v1" ? next.shots : kind === "clipfarm-project" ? next.clips : next.cuts)[cutIndex - 1];
  const pairs = [["sourceIn", "sourceOut"], ["inS", "outS"], ["startS", "endS"], ["in", "out"], ["start", "end"]];
  const own = (key) => Object.prototype.hasOwnProperty.call(target, key);
  const hasTiming = ([a, b]) => own(a) || own(b);
  let keys = ["sourceIn", "sourceOut"];
  if (kind === "edit-plan-v1") keys = ["startS", "endS"];
  else if (kind === "clipfarm-project") keys = ["start", "end"];
  else {
    const found = pairs.find(hasTiming);
    if (found) keys = found;
  }
  // Preserve one coherent existing numeric pair; leave legacy defaults for
  // partial, conflicting, or malformed timing fields untouched.
  if (target && typeof target === "object" && !Array.isArray(target)) {
    const present = pairs.filter(hasTiming);
    if (present.length === 1) {
      const [a, b] = present[0];
      if (own(a) && own(b) && Number.isFinite(target[a]) && Number.isFinite(target[b]) && target[a] >= 0 && target[b] > target[a]) {
        keys = present[0];
      }
    }
  }
  const existing = normalizePlan(plan).cuts[cutIndex - 1];
  if (start !== undefined && start !== null) {
    const value = Number(start);
    if (!Number.isFinite(value) || value < 0) throw new Error("edl: start must be a non-negative number");
    target[keys[0]] = value;
  } else if (!Object.prototype.hasOwnProperty.call(target, keys[0]) && existing.sourceIn !== null) {
    target[keys[0]] = existing.sourceIn;
  }
  if (end !== undefined && end !== null) {
    const value = Number(end);
    if (!Number.isFinite(value) || value < 0) throw new Error("edl: end must be a non-negative number");
    target[keys[1]] = value;
  } else if (!Object.prototype.hasOwnProperty.call(target, keys[1]) && existing.sourceOut !== null) {
    target[keys[1]] = existing.sourceOut;
  }
  return next;
}

/** A readable cut list for the CLI `plan` command. */
export function formatPlanLines(plan) {
  const view = normalizePlan(plan);
  const lines = [];
  if (!view.cuts.length) lines.push("no cuts");
  view.cuts.forEach((cut) => {
    lines.push(`cut ${cut.index}: ${cut.range}${cut.text ? ` ${brief(cut.text)}` : ""}`);
  });
  if (view.captions) {
    lines.push(`captions: ${view.captions.cards.length} card${view.captions.cards.length === 1 ? "" : "s"} · burn-in ${view.captions.burnIn ? "on" : "off"}`);
  }
  return lines;
}

function planFingerprint(plan) {
  try {
    return stableStringify(normalizePlan(plan));
  } catch {
    return stableStringify(plan);
  }
}

function samePlan(a, b) {
  if (a === null || a === undefined || b === null || b === undefined) return a === b;
  return planFingerprint(a) === planFingerprint(b);
}

function cleanLabel(label) {
  const text = String(label ?? "").replace(/\s+/g, " ").trim();
  return text || "edit";
}

function cloneEntry(entry) {
  return { label: cleanLabel(entry?.label), plan: clonePlan(entry?.plan ?? null) };
}

/**
 * Bounded undo/redo history of whole plan snapshots. A new edit clears redo,
 * a no-op edit is not recorded, and the oldest step drops once `limit` is
 * reached. `undo()` / `redo()` restore the exact stored plan JSON.
 */
export function createEdlHistory({ limit = EDL_UNDO_LIMIT, initial = null, state = null, sourceDuration = null, timelineDuration = null, validate = null } = {}) {
  const check = (candidate) => { validatePlan(candidate, { sourceDuration, timelineDuration }); if (validate) validate(candidate); };
  const cap = Math.max(1, Math.trunc(Number(limit) || EDL_UNDO_LIMIT));
  let present = initial === null || initial === undefined ? null : clonePlan(initial);
  let undoStack = [];
  let redoStack = [];

  const history = {
    reset(plan, _label = "initial") {
      present = plan === null || plan === undefined ? null : clonePlan(plan);
      undoStack = [];
      redoStack = [];
      return history;
    },

    restore(saved) {
      if (!saved || typeof saved !== "object") return history;
      present = saved.present === null || saved.present === undefined ? null : clonePlan(saved.present);
      undoStack = (Array.isArray(saved.undo) ? saved.undo : []).slice(-cap).map(cloneEntry);
      redoStack = (Array.isArray(saved.redo) ? saved.redo : []).slice(-cap).map(cloneEntry);
      return history;
    },

    state() {
      return {
        present: clonePlan(present),
        undo: undoStack.map(cloneEntry),
        redo: redoStack.map(cloneEntry),
      };
    },

    current() {
      return clonePlan(present);
    },

    canUndo() {
      return undoStack.length > 0;
    },

    canRedo() {
      return redoStack.length > 0;
    },

    undoLabel() {
      return undoStack.length ? undoStack[undoStack.length - 1].label : "";
    },

    redoLabel() {
      return redoStack.length ? redoStack[redoStack.length - 1].label : "";
    },

    depth() {
      return { undo: undoStack.length, redo: redoStack.length, limit: cap };
    },

    commit(label, nextPlan) {
      if (!nextPlan || typeof nextPlan !== "object" || Array.isArray(nextPlan)) {
        throw new Error("edl: a plan must be a JSON object");
      }
      check(nextPlan);
      const name = cleanLabel(label);
      const next = clonePlan(nextPlan);
      if (present === null) {
        present = next;
        return { changed: true, label: name, plan: clonePlan(present), diffLines: [], changes: [], summary: "initial plan", ...history.depth() };
      }
      if (samePlan(present, next)) {
        // A no-op edit is not a history step and does not touch the stored plan.
        return { changed: false, label: name, plan: clonePlan(present), diffLines: ["no changes"], changes: [], summary: "no changes", ...history.depth() };
      }
      const previous = clonePlan(present);
      undoStack.push({ label: name, plan: previous });
      while (undoStack.length > cap) undoStack.shift();
      redoStack = [];
      present = next;
      const diff = diffPlans(previous, present);
      return {
        changed: true,
        label: name,
        plan: clonePlan(present),
        diffLines: diff.lines,
        changes: diff.changes,
        summary: diff.summary,
        ...history.depth(),
      };
    },

    edit(label, mutate) {
      if (present === null) throw new Error("edl: no plan loaded to edit");
      if (typeof mutate !== "function") throw new Error("edl: an edit function is required");
      const draft = clonePlan(present);
      const result = mutate(draft);
      const next = result && typeof result === "object" ? result : draft;
      check(next);
      return history.commit(label, next);
    },

    undo() {
      if (!undoStack.length) {
        return { ok: false, label: "", plan: clonePlan(present), diffLines: [], changes: [], summary: "nothing to undo", ...history.depth() };
      }
      if (undoStack.at(-1).plan) check(undoStack.at(-1).plan);
      const entry = undoStack.pop();
      const before = clonePlan(present);
      redoStack.push({ label: entry.label, plan: before });
      present = clonePlan(entry.plan);
      const diff = diffPlans(before, present);
      return {
        ok: true,
        label: entry.label,
        plan: clonePlan(present),
        diffLines: diff.lines,
        changes: diff.changes,
        summary: diff.summary,
        ...history.depth(),
      };
    },

    redo() {
      if (!redoStack.length) {
        return { ok: false, label: "", plan: clonePlan(present), diffLines: [], changes: [], summary: "nothing to redo", ...history.depth() };
      }
      if (redoStack.at(-1).plan) check(redoStack.at(-1).plan);
      const entry = redoStack.pop();
      const before = clonePlan(present);
      undoStack.push({ label: entry.label, plan: before });
      while (undoStack.length > cap) undoStack.shift();
      present = clonePlan(entry.plan);
      const diff = diffPlans(before, present);
      return {
        ok: true,
        label: entry.label,
        plan: clonePlan(present),
        diffLines: diff.lines,
        changes: diff.changes,
        summary: diff.summary,
        ...history.depth(),
      };
    },
  };
  if (state) history.restore(state);
  return history;
}
