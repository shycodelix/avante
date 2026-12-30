/* ---------------------------------------------------------------------------
   The cut plan: one source-bound edit, every version of it, and the exact
   steps that turn the chosen version into files.

   A plan is plain JSON with a `cuts[]` list, so edl.js already knows how to
   print it, diff it and undo it. Times are source seconds on frame boundaries,
   half open: the frame at `start` is in, the frame at `end` is out.

   Pure: no filesystem, process or clock. The runner supplies the probe, the
   sound levels and the transcript, and runs the steps this module returns.
   --------------------------------------------------------------------------- */

import { cloneJsonState } from "./devalue.js";
import { formatCutRange, validatePlan } from "./edl.js";

export const CUT_PLAN_SCHEMA = "avante-cut-plan-v1";
/** Clipfarm refuses clips outside this window; FFmpeg delivers those directly. */
export const CLIPFARM_SECONDS = Object.freeze({ min: 2, max: 60 });
const RATIOS = Object.freeze({ "9:16": 9 / 16, "16:9": 16 / 9, "1:1": 1 });
const MIN_CUT_SECONDS = 0.5;
/** Share of the frame that platform buttons and names cover, plus a margin. */
export const CAPTION_SAFE = Object.freeze({
  "9:16": Object.freeze({ left: 0.08, right: 0.14, bottom: 0.24, size: 0.052 }),
  "1:1": Object.freeze({ left: 0.07, right: 0.07, bottom: 0.09, size: 0.06 }),
  "16:9": Object.freeze({ left: 0.1, right: 0.1, bottom: 0.08, size: 0.062 }),
});

export class CutPlanError extends Error {
  constructor(message) { super(message); this.name = "CutPlanError"; }
}
const stop = (message) => { throw new CutPlanError(message); };
const round3 = (value) => Math.round(value * 1000) / 1000;

/** The nearest frame boundary, written so a millisecond seek cannot skip it. */
export function snapToFrame(seconds, fps) {
  if (!(fps > 0)) return round3(seconds);
  const frame = Math.round(seconds * fps);
  return Math.floor((frame / fps) * 1000 + 1e-6) / 1000;
}

export function frameCount(start, end, fps) {
  return Math.round(end * fps) - Math.round(start * fps);
}

/** 42 -> "00:42", for sentences a person reads. */
export function clockTime(seconds) {
  const whole = Math.max(0, Math.round(seconds * 10) / 10);
  const h = Math.floor(whole / 3600), m = Math.floor((whole % 3600) / 60), s = whole - h * 3600 - m * 60;
  const tail = Number.isInteger(s) ? String(s).padStart(2, "0") : s.toFixed(1).padStart(4, "0");
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${tail}`;
}

/** The largest centred-on-focus window of a shape. Same rounding as Clipfarm. */
export function shapeCrop(width, height, aspect, focusX = 0.5) {
  const ratio = RATIOS[aspect];
  if (!ratio) return { x: 0, y: 0, width: width & ~1, height: height & ~1 };
  const wide = width / Math.max(1, height) > ratio;
  const w = Math.max(2, Math.floor(wide ? height * ratio : width)) & ~1;
  const h = Math.max(2, Math.floor(wide ? height : width / ratio)) & ~1;
  const focus = Math.min(1, Math.max(0, focusX));
  return { x: Math.min(width - w, Math.round((width - w) * focus)) & ~1, y: Math.min(height - h, Math.round((height - h) * 0.5)) & ~1, width: w, height: h };
}

/** The named shape a frame already is, or "source" when it is none of them. */
export function aspectOf(width, height) {
  for (const aspect of Object.keys(RATIOS)) {
    const crop = shapeCrop(width, height, aspect);
    if (Math.abs(crop.width - width) <= 2 && Math.abs(crop.height - height) <= 2) return aspect;
  }
  return "source";
}

/* ---------- transcripts ---------- */

function cueTime(value) {
  const match = /^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/.exec(value.trim());
  return match ? Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4].padEnd(3, "0")) / 1000 : null;
}

/**
 * SRT, WebVTT or `{ words: [{ text, start, end }] }` as `{ cues, words }`.
 * Word times are only kept when the file had them; they are never estimated.
 */
export function parseTranscript(text) {
  const body = String(text ?? "").replace(/^\uFEFF/, "");
  if (/^\s*[{[]/.test(body)) {
    let parsed;
    try { parsed = JSON.parse(body); } catch { stop("that transcript is not valid JSON"); }
    const list = Array.isArray(parsed) ? parsed : parsed.words ?? parsed.transcript?.words;
    if (!Array.isArray(list)) stop("that transcript has no list of words");
    const words = list.map((word) => ({ text: String(word?.text ?? word?.word ?? "").trim(), start: Number(word?.start), end: Number(word?.end) })).filter((word) => word.text);
    checkCues(words);
    return { words, cues: groupWords(words) };
  }
  const cues = [];
  for (const block of body.split(/\r?\n\s*\r?\n/)) {
    const lines = block.split(/\r?\n/);
    const at = lines.findIndex((line) => line.includes("-->"));
    if (at < 0) continue;
    const [from, rest = ""] = lines[at].split("-->");
    const start = cueTime(from), end = cueTime(rest.trim().split(/\s+/)[0] ?? "");
    const said = lines.slice(at + 1).join(" ").replace(/<[^>]*>/g, "").replace(/\{\\[^}]*\}/g, "").replace(/\s+/g, " ").trim();
    if (said) cues.push({ start: start ?? NaN, end: end ?? NaN, text: said });
  }
  if (!cues.length) stop("that transcript has no timed lines; use an SRT or WebVTT file");
  checkCues(cues);
  return { words: [], cues };
}

function checkCues(cues) {
  let last = 0;
  for (const cue of cues) {
    if (!Number.isFinite(cue.start) || !Number.isFinite(cue.end) || cue.start < 0 || cue.end <= cue.start) stop(`the transcript line "${cue.text.slice(0, 40)}" has no valid time`);
    if (cue.start < last - 1e-6) stop(`the transcript is out of order at "${cue.text.slice(0, 40)}"`);
    last = cue.start;
  }
}

/** Words as caption lines: sentence ends, pauses and length close a line. */
export function groupWords(words, { maxChars = 42, maxSeconds = 3.6, maxGap = 0.5 } = {}) {
  const cues = [];
  let line = [];
  const flush = () => {
    if (line.length) cues.push({ start: line[0].start, end: line.at(-1).end, text: line.map((word) => word.text).join(" "), words: line });
    line = [];
  };
  for (const word of words) {
    const length = line.reduce((sum, entry) => sum + entry.text.length + 1, 0) + word.text.length;
    if (line.length && (length > maxChars || word.start - line.at(-1).end > maxGap || word.end - line[0].start > maxSeconds)) flush();
    line.push(word);
    if (/[.?!]["')\]]?$/.test(word.text)) flush();
  }
  flush();
  return cues;
}

/* ---------- dead air ---------- */

/** Read FFmpeg's silencedetect report. An open silence runs to the end. */
export function parseSilences(report, duration) {
  const silences = [];
  let open = null;
  for (const match of String(report ?? "").matchAll(/silence_(start|end):\s*(-?\d+(?:\.\d+)?)/g)) {
    const at = Math.min(duration, Math.max(0, Number(match[2])));
    if (match[1] === "start") open = at;
    else if (open !== null) { if (at > open) silences.push([open, at]); open = null; }
  }
  if (open !== null && duration > open) silences.push([open, duration]);
  return silences;
}

/** The level under which this recording counts as quiet, from its own average. */
export function quietLevel(report) {
  const mean = Number(/mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/.exec(String(report ?? ""))?.[1]);
  return Number.isFinite(mean) ? Math.min(-30, Math.max(-55, Math.round(mean - 14))) : -38;
}

/**
 * The parts of `[start, end)` to keep once long pauses close. Each pause keeps
 * a short breath on both sides, and a word that a transcript places inside a
 * pause pulls the pause back until the whole word is safe.
 */
export function keepSegments({ start, end, silences, words = [], fps, breath = 0.12, longest = 0.45 }) {
  const gaps = [];
  for (const [from, to] of silences) {
    let quiet = [[Math.max(start, from), Math.min(end, to)]];
    for (const word of words) {
      quiet = quiet.flatMap(([a, b]) => word.end <= a || word.start >= b ? [[a, b]] : [[a, word.start], [word.end, b]].filter(([x, y]) => y > x));
    }
    for (const [a, b] of quiet) {
      if (b - a < longest) continue;
      // Nothing is said before a cut opens or after it ends, so no breath there.
      // Sound and picture rarely end on the same instant, hence the tolerance.
      const cutFrom = snapToFrame(a <= start + breath ? start : a + breath, fps), cutTo = snapToFrame(b >= end - breath ? end : b - breath, fps);
      if (cutTo - cutFrom > 1 / (fps || 25)) gaps.push([cutFrom, cutTo]);
    }
  }
  const segments = [];
  let at = start;
  for (const [from, to] of gaps.sort((a, b) => a[0] - b[0])) {
    if (from > at) segments.push([at, from]);
    at = Math.max(at, to);
  }
  if (end > at) segments.push([at, end]);
  return segments;
}

/** Words that no kept segment holds whole. Empty is the speech lock's proof. */
export function lostWords(cut, words) {
  const segments = segmentsOf(cut);
  return words.filter((word) => word.start >= cut.start - 1e-6 && word.end <= cut.end + 1e-6
    && !segments.some(([a, b]) => word.start >= a - 1e-3 && word.end <= b + 1e-3));
}

/* ---------- teasers ---------- */

/** What one listening and looking pass found, from FFmpeg's own reports. */
export function parseMoments(report) {
  const text = String(report ?? ""), pairs = (pattern) => [...text.matchAll(pattern)].map((match) => match.slice(1).map(Number));
  return {
    changes: pairs(/lavfi\.scd\.time:\s*([\d.]+)/g).map(([at]) => at).sort((a, b) => a - b),
    black: pairs(/black_start:\s*([\d.]+)\s+black_end:\s*([\d.]+)/g),
    levels: pairs(/pts_time:([\d.]+)\s+lavfi\.astats\.Overall\.RMS_level=(-?[\d.]+|-?inf)/g).map(([at, level]) => [at, Number.isFinite(level) ? level : -120]),
  };
}

/**
 * One beat from each part of the video, in the order it happened. Every beat is
 * chosen on things that were measured, and says which. It does not judge what
 * is interesting; the reasons are there so a person can.
 */
export function pickTeaser({ source, moments, cues = [], seconds = null }) {
  if (seconds !== null && (seconds < 4 || seconds > 60)) stop("a teaser can be 4 to 60 seconds long");
  const { duration, fps } = source, total = Math.min(seconds ?? 15, duration * 0.6);
  if (total < 4) stop(`this video is only ${duration.toFixed(1)} s long, too short to pick a teaser from; name the times to keep`);
  const { changes, black, levels } = moments, count = Math.max(2, Math.min(12, Math.round(total / 3))), length = total / count;
  const ranked = levels.map(([, level]) => level).sort((a, b) => a - b);
  const below = (level) => { let low = 0, high = ranked.length; while (low < high) { const middle = (low + high) >> 1; if (ranked[middle] < level) low = middle + 1; else high = middle; } return low / Math.max(1, ranked.length - 1); };
  const loud = levels.map(([at, level]) => [at, below(level)]);
  const loudness = (a, b) => { const heard = loud.filter(([at]) => at >= a - 0.25 && at < b); return heard.length ? heard.reduce((sum, [, value]) => sum + value, 0) / heard.length : 0; };
  const covered = (a, b, spans) => spans.reduce((sum, [x, y]) => sum + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);
  const beats = [];
  for (let part = 0; part < count; part += 1) {
    const from = duration * part / count, until = duration * (part + 1) / count, starts = changes.filter((at) => at >= from && at < until);
    for (let at = from; at < until; at += 0.5) starts.push(at);
    const options = [
      ...starts.map((at) => [at, at + length]),
      ...cues.map((cue) => [Math.max(0, cue.start - 0.12), Math.min(duration, cue.end + 0.2)]).filter(([a, b]) => b - a >= 1 && b - a <= length * 1.6),
    ].map(([a, b]) => [snapToFrame(a, fps), snapToFrame(b, fps)]).filter(([a, b]) => a >= from - 1e-3 && b <= until + 1e-3 && covered(a, b, black) < 0.1
      && cues.every((cue) => cue.end <= a + 1e-3 || cue.start >= b - 1e-3 || (cue.start >= a - 1e-3 && cue.end <= b + 1e-3)));
    let best = null;
    for (const [a, b] of options) {
      const opens = changes.some((at) => Math.abs(at - a) <= 1.5 / fps), inside = changes.filter((at) => at > a + 0.2 && at < b - 0.05).length;
      const line = cues.find((cue) => cue.start >= a - 1e-3 && cue.end <= b + 1e-3), level = loudness(a, b);
      const score = level + (opens ? 0.5 : 0) + (line ? 0.4 : 0) - Math.min(0.6, inside * 0.3);
      if (!best || score > best.score + 1e-9) best = { start: a, end: b, score, reasons: [...(opens ? ["starts on a picture change"] : []), ...(line ? [`a whole line: "${line.text.slice(0, 60)}"`] : []), ...(level >= 0.6 ? ["among the louder moments"] : [])] };
    }
    if (best) beats.push({ start: best.start, end: best.end, reasons: best.reasons.length ? best.reasons : [`steady footage from part ${part + 1} of ${count}`] });
  }
  if (beats.length < 2) stop("I couldn't find two clean moments for a teaser in this video; name the times to keep");
  return beats;
}

/* ---------- building and revising ---------- */

export function segmentsOf(cut) {
  return Array.isArray(cut.segments) && cut.segments.length ? cut.segments : [[cut.start, cut.end]];
}

export function cutSeconds(cut) {
  return round3(segmentsOf(cut).reduce((sum, [a, b]) => sum + b - a, 0));
}

function checkRange(range, media, label) {
  if (range.start === null || range.end === null) stop(`${range.said || label} is not a time I can read; use minutes and seconds, like 00:18 to 00:42`);
  if (range.end <= range.start) stop(`${range.said || label} ends before it starts`);
  // A minute mark typed from a player can sit a few frames past the last one.
  if (range.start >= media.duration || range.end > media.duration + 0.5) stop(`${range.said || label} is outside the video, which is ${clockTime(media.duration)} long`);
  const last = Math.floor(media.duration * media.fps + 1e-6) / media.fps;
  const start = snapToFrame(range.start, media.fps), end = snapToFrame(Math.min(range.end, last), media.fps);
  if (end - start < MIN_CUT_SECONDS) stop(`${range.said || label} is under half a second, too short to export`);
  return [start, end];
}

function cardsFor(transcript, note) {
  return { burnIn: true, source: note || "transcript", cards: transcript.cues.map((cue) => ({ start: cue.start, end: cue.end, text: cue.text, ...(cue.words?.length ? { words: cue.words } : {}) })) };
}

export const CAPTIONS_NEED_WORDS = "captions need the words: attach an SRT or WebVTT file for this video, or set up local speech recognition (whisper.cpp). Say \"without captions\" to export it now.";

/** Settings a direction may change on a new plan or an old one. */
function applySettings(plan, direction, { transcript = null, transcriptNote = "", brand = null } = {}) {
  const refused = direction.refused?.aspects ?? [];
  if (direction.aspects?.length) plan.outputs = [...direction.aspects];
  if (direction.quality) plan.quality = direction.quality;
  if (direction.audioCleanup) {
    if (!plan.source.hasAudio) stop("this video has no sound to clean up");
    plan.audio = { ...plan.audio, cleanup: true };
  } else if (direction.refused?.audioCleanup) plan.audio = { ...plan.audio, cleanup: false };
  if (direction.focus !== null && direction.focus !== undefined) for (const cut of plan.cuts) cut.focusX = direction.focus;
  if (direction.brand) {
    if (!brand && !plan.brand) stop("attach the brand kit: a JSON file with its colours, font, caption style, shape or loudness");
    if (brand) plan.brand = readBrand(brand);
    if (plan.brand.aspect && !direction.aspects?.length && !refused.includes(plan.brand.aspect)) plan.outputs = [plan.brand.aspect];
  }
  if (refused.length) {
    const filmed = aspectOf(plan.source.width, plan.source.height);
    plan.outputs = plan.outputs.filter((aspect) => !refused.includes(aspect === "source" ? filmed : aspect));
    if (!plan.outputs.length) stop(`which shape do you want instead: ${Object.keys(RATIOS).filter((aspect) => !refused.includes(aspect)).join(" or ")}?`);
  }
  if (direction.captions === false && plan.captions) plan.captions = { ...plan.captions, burnIn: false };
  if (direction.captions === true || (transcript && plan.captions?.burnIn)) {
    if (transcript) plan.captions = cardsFor(transcript, transcriptNote);
    else if (plan.captions?.cards?.length) plan.captions = { ...plan.captions, burnIn: true };
    else stop(CAPTIONS_NEED_WORDS);
  }
  return plan;
}

function closePauses(plan, cuts, { silences, transcript }) {
  if (!plan.source.hasAudio) stop("this video has no sound, so there is no dead air to find");
  if (!Array.isArray(silences)) stop("the sound levels of this video were not measured");
  const words = transcript?.words?.length ? transcript.words : [];
  // Lines without word times are locked whole: a pause inside one stays.
  const locked = words.length ? words : transcript?.cues ?? [];
  for (const cut of cuts) {
    const segments = segmentsOf(cut).flatMap(([start, end]) => keepSegments({ start, end, silences, words: locked, fps: plan.source.fps }));
    if (!segments.length) stop("this part of the video is silent from start to finish");
    cut.start = segments[0][0];
    cut.end = segments.at(-1)[1];
    if (segments.length > 1) cut.segments = segments; else delete cut.segments;
    if (lostWords(cut, locked).length) stop("closing those pauses would clip a word, so nothing was changed");
  }
  plan.speechLock = locked.length ? "transcript" : "sound level only";
}

/**
 * A new plan from a direction. `candidates` are moments another stage picked
 * (Clipfarm's ranking) and are only used when no interval was named.
 */
export function buildCutPlan({ direction, source, owner = "local", transcript = null, transcriptNote = "", silences = null, candidates = null, moments = null, brand = null }) {
  if (!(source?.duration > 0) || !(source.width > 0) || !(source.height > 0) || !(source.fps > 0)) stop("that file has no readable video");
  const plan = {
    schema: CUT_PLAN_SCHEMA,
    owner,
    source: { ...source },
    cuts: [],
    captions: null,
    audio: { cleanup: false, loudness: -14 },
    outputs: [aspectOf(source.width, source.height)],
    quality: "balanced",
    brand: null,
  };
  const keep = direction.ranges.filter((range) => !range.remove), drop = direction.ranges.filter((range) => range.remove);
  const wholeEnd = snapToFrame(Math.floor(source.duration * source.fps + 1e-6) / source.fps, source.fps);
  let spans = keep.map((range) => [checkRange(range, source)]);
  if (direction.teaser && !keep.length) {
    if (direction.tighten || drop.length) stop("ask for the teaser first, then change it");
    if (!moments) stop("a teaser needs the video measured first");
    const beats = pickTeaser({ source, moments, cues: transcript?.cues ?? [], seconds: direction.teaser.seconds });
    plan.cuts = [{ id: "cut-1", start: beats[0].start, end: beats.at(-1).end, title: "", focusX: 0.5, segments: beats.map(({ start, end }) => [start, end]), beats }];
  } else if (!spans.length && candidates && !drop.length) {
    if (!candidates.length) stop("no moment in this video stood out enough to cut");
    plan.cuts = candidates.map((entry, index) => {
      const [start, end] = checkRange(entry, source, `cut ${index + 1}`);
      return { id: `cut-${index + 1}`, start, end, title: entry.title || "", focusX: entry.focusX ?? 0.5, ...(entry.reasons?.length ? { reasons: [...entry.reasons] } : {}), ...(Number.isFinite(entry.score) ? { score: entry.score } : {}) };
    });
  } else {
    if (!spans.length) spans = [[[0, wholeEnd]]];
    if (drop.length) {
      const gaps = drop.map((range) => checkRange(range, source));
      spans = spans.map((parts) => parts.flatMap(([start, end]) => gaps.reduce((left, [a, b]) => left.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]].filter(([p, q]) => q > p)), [[start, end]])));
      if (spans.some((parts) => !parts.length)) stop("that removes the whole video");
    }
    if (direction.join && spans.length > 1) spans = [spans.flat()];
    plan.cuts = spans.map((parts, index) => ({
      id: `cut-${index + 1}`, start: Math.min(...parts.map(([a]) => a)), end: Math.max(...parts.map(([, b]) => b)), title: "", focusX: 0.5, ...(parts.length > 1 ? { segments: parts } : {}),
    }));
  }
  if (direction.tighten) closePauses(plan, plan.cuts, { silences, transcript });
  applySettings(plan, direction, { transcript, transcriptNote, brand });
  return checkCutPlan(plan);
}

/** Which cut a follow-up means. One cut needs no name; several do. */
function targetCut(plan, wanted, selected) {
  if (wanted !== null && wanted !== undefined) {
    return plan.cuts[wanted - 1] ?? stop(`there is no cut ${wanted}: the last edit has ${plan.cuts.length} cut${plan.cuts.length === 1 ? "" : "s"}`);
  }
  if (plan.cuts.length === 1) return plan.cuts[0];
  return plan.cuts.find((cut) => cut.id === selected) ?? null;
}

const which = (plan) => `which cut? ${plan.cuts.map((cut, index) => `${index + 1} is ${formatCutRange(cut.start, cut.end)}`).join(", ")}`;

/** Move the end of a cut to `length` seconds, dropping or shrinking segments. */
function setLength(plan, cut, length, cues) {
  const fps = plan.source.fps, segments = [];
  let left = length;
  for (const [a, b] of segmentsOf(cut)) {
    if (left <= 0.5 / fps) break;
    const until = Math.min(b, a + left);
    segments.push([a, until]);
    left -= until - a;
  }
  let end = segments.at(-1)[1] + Math.max(0, left);
  if (end > plan.source.duration) end = Math.floor(plan.source.duration * fps + 1e-6) / fps;
  // Do not stop in the middle of something being said: fall back to the end of
  // the last whole line, or the word, whichever the transcript can prove.
  const running = cues.find((cue) => cue.start < end - 1e-3 && cue.end > end + 1e-3);
  if (running) {
    const word = running.words?.filter((entry) => entry.end <= end + 1e-3).at(-1);
    const back = word?.end ?? running.start;
    if (back - segments[0][0] >= Math.max(CLIPFARM_SECONDS.min, length * 0.5) && back > segments.at(-1)[0]) end = back;
  }
  segments.at(-1)[1] = snapToFrame(end, fps);
  cut.start = segments[0][0];
  cut.end = segments.at(-1)[1];
  if (segments.length > 1) cut.segments = segments; else delete cut.segments;
  if (cutSeconds(cut) < MIN_CUT_SECONDS) stop("that would leave less than half a second");
}

/**
 * The next version of an edit. Returns the full plan plus `render`, the cuts
 * this version is about, so "make cut 2 shorter and export it" exports cut 2.
 */
export function reviseCutPlan(previous, direction, { selected = "", transcript = null, transcriptNote = "", silences = null, brand = null } = {}) {
  const plan = cloneJsonState(previous);
  const { revision } = direction;
  if (!revision) stop("say which edit to change");
  const cut = targetCut(plan, revision.cut, selected);
  const needsOne = revision.change || revision.edge;
  if (needsOne && !cut) stop(which(plan));
  const cues = transcript?.cues ?? plan.captions?.cards ?? [];
  if (revision.change) {
    const { direction: way, seconds, amount } = revision.change, now = cutSeconds(cut);
    const by = seconds ?? now * ({ slight: 0.1, large: 0.4 }[amount] ?? 0.2);
    if (way === "shorter" && now - by < MIN_CUT_SECONDS) stop(`cut ${plan.cuts.indexOf(cut) + 1} is only ${now} seconds long`);
    if (way === "longer" && cut.end >= plan.source.duration - 1 / plan.source.fps) stop("that cut already runs to the end of the video");
    setLength(plan, cut, way === "shorter" ? now - by : now + by, cues);
  }
  if (revision.edge) {
    const { edge, by, at } = revision.edge;
    const segments = segmentsOf(cut).map((part) => [...part]);
    const from = edge === "start" ? segments[0][0] : segments.at(-1)[1];
    const next = checkRange(edge === "start" ? { start: at ?? from + by, end: segments[0][1] } : { start: segments.at(-1)[0], end: at ?? from + by }, plan.source, `cut ${plan.cuts.indexOf(cut) + 1}`);
    segments[edge === "start" ? 0 : segments.length - 1] = next;
    cut.start = segments[0][0]; cut.end = segments.at(-1)[1];
    if (segments.length > 1) cut.segments = segments;
  }
  if (direction.tighten) closePauses(plan, cut ? [cut] : plan.cuts, { silences, transcript: transcript ?? (cues.length ? { cues, words: [] } : null) });
  applySettings(plan, direction, { transcript, transcriptNote, brand });
  checkCutPlan(plan);
  return { plan, render: cut ? [cut.id] : plan.cuts.map((entry) => entry.id), selected: cut?.id ?? selected };
}

/** Refuse a plan that could not be rendered as written. Returns the plan. */
export function checkCutPlan(plan) {
  if (plan?.schema !== CUT_PLAN_SCHEMA) stop("that is not a cut plan");
  const { source } = plan;
  if (!source || typeof source.path !== "string" || !source.path || !(source.duration > 0) || !(source.fps > 0) || !(source.width > 0) || !(source.height > 0)) stop("the plan does not say which video it belongs to");
  if (!Array.isArray(plan.cuts) || !plan.cuts.length || plan.cuts.length > 20) stop("a plan needs between 1 and 20 cuts");
  try { validatePlan(plan, { sourceDuration: source.duration + 1e-3 }); } catch (error) { stop(String(error.message).replace(/^edl: /, "")); }
  if (new Set(plan.cuts.map((cut) => cut.id)).size !== plan.cuts.length || plan.cuts.some((cut) => !/^cut-\d{1,3}$/.test(cut.id ?? ""))) stop("every cut needs its own id");
  for (const cut of plan.cuts) {
    for (const [a, b] of segmentsOf(cut)) if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b <= a || b > source.duration + 1e-3) stop(`${cut.id} has a part outside the video`);
    if (cutSeconds(cut) < MIN_CUT_SECONDS) stop(`${cut.id} is under half a second`);
  }
  if (!Array.isArray(plan.outputs) || !plan.outputs.length || new Set(plan.outputs).size !== plan.outputs.length || plan.outputs.some((aspect) => aspect !== "source" && !RATIOS[aspect])) stop("shapes can be 9:16, 16:9 or 1:1");
  if (!["high", "balanced", "small"].includes(plan.quality)) stop("quality can be high, balanced or small");
  if (plan.captions?.burnIn && !plan.captions.cards?.length) stop(CAPTIONS_NEED_WORDS);
  return plan;
}

/* ---------- brand kits ---------- */

const HEX = /^#[0-9a-f]{6}$/i;

/** A brand kit in Clipfarm's own preset shape, plus font and text colours. */
export function readBrand(kit) {
  if (!kit || typeof kit !== "object" || Array.isArray(kit)) stop("that brand kit is not a JSON object");
  const brand = { name: String(kit.name ?? "brand").replace(/\s+/g, " ").trim().slice(0, 60) || "brand" };
  for (const key of ["text", "outline", "highlight"]) {
    if (kit[key] === undefined || kit[key] === null) continue;
    if (!HEX.test(kit[key])) stop(`the brand kit's ${key} colour must look like #FFAA00`);
    brand[key] = kit[key].toUpperCase();
  }
  if (kit.font !== undefined) {
    if (!/^[\p{L}\p{N} _-]{1,60}$/u.test(String(kit.font))) stop("the brand kit's font must be a plain font name");
    brand.font = String(kit.font).trim();
  }
  if (kit.caption_style !== undefined) {
    if (!["clean", "bold", "karaoke"].includes(kit.caption_style)) stop("the brand kit's caption style can be clean, bold or karaoke");
    brand.style = kit.caption_style;
  }
  if (kit.loudness_lufs !== undefined && kit.loudness_lufs !== null) {
    if (!(kit.loudness_lufs >= -30 && kit.loudness_lufs <= -8)) stop("the brand kit's loudness must be between -30 and -8 LUFS");
    brand.loudness = Number(kit.loudness_lufs);
  }
  if (kit.aspect !== undefined && kit.aspect !== null) {
    const aspect = { portrait916: "9:16", landscape169: "16:9", square11: "1:1" }[String(kit.aspect).replace(/_/g, "").toLowerCase()] ?? kit.aspect;
    if (!RATIOS[aspect]) stop("the brand kit's shape can be 9:16, 16:9 or 1:1");
    brand.aspect = aspect;
  }
  return brand;
}

/* ---------- captions ---------- */

/** Source-time caption lines moved onto one cut's own clock. */
export function captionsOnCut(plan, cut) {
  if (!plan.captions?.burnIn) return [];
  const out = [];
  let offset = 0;
  for (const [a, b] of segmentsOf(cut)) {
    for (const card of plan.captions.cards) {
      const start = Math.max(card.start, a), end = Math.min(card.end, b);
      if (end - start < 0.04) continue;
      const words = card.words?.filter((word) => word.end > a + 1e-3 && word.start < b - 1e-3);
      const text = words ? words.map((word) => word.text).join(" ") : card.text;
      if (!text) continue;
      const line = {
        start: round3(offset + start - a), end: round3(offset + end - a), text,
        ...(words?.length ? { words: words.map((word) => ({ text: word.text, start: round3(offset + Math.max(word.start, a) - a), end: round3(offset + Math.min(word.end, b) - a) })) } : {}),
      };
      const last = out.at(-1);
      // One line split by a closed pause is still one line on screen.
      if (last && last.card === card && !words) last.end = line.end;
      else out.push({ ...line, card });
    }
    offset += b - a;
  }
  return out.map(({ card, ...line }) => line);
}

/** Average letter width in ems, measured wide on purpose so lines stay inside. */
const EM = 0.6;

function wrap(items, limit) {
  const lines = [[]];
  let length = 0;
  for (const item of items) {
    const size = [...item.text].length;
    if (lines.at(-1).length && length + 1 + size > limit) { lines.push([]); length = 0; }
    length += (lines.at(-1).length ? 1 : 0) + size;
    lines.at(-1).push(item);
  }
  return lines;
}

const assColour = (hex) => `&H00${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}`.toUpperCase();
const assText = (text) => text.replace(/\\/g, "\\\\").replace(/\{/g, "(").replace(/\}/g, ")").replace(/\s+/g, " ");
const stamp = (seconds) => {
  const total = Math.round(Math.max(0, seconds) * 100), s = Math.floor(total / 100);
  const pad = (value) => String(value).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}.${pad(total % 100)}`;
};

/**
 * Two-line captions that fit the frame. The vendored writer sets no frame size
 * and turns wrapping off, which pushes an ordinary line past both edges of a
 * 9:16 frame, so the script here carries the real pixels and its own breaks.
 * A line too long for two rows is shown as several, sharing its time.
 */
export function captionScript(lines, { width, height, aspect, brand = null }) {
  const safe = CAPTION_SAFE[aspect] ?? CAPTION_SAFE[width >= height ? "16:9" : "9:16"];
  const room = width * (1 - safe.left - safe.right);
  let size = Math.round((width >= height ? height : width * 1.5) * safe.size);
  const longest = Math.max(1, ...lines.flatMap((line) => line.text.split(/\s+/).map((word) => [...word].length)));
  size = Math.max(10, Math.min(size, Math.floor(room / (longest * EM))));
  const limit = Math.max(1, Math.floor(room / (size * EM)));
  const style = brand?.style ?? "bold", highlight = brand?.highlight ?? "#FFE500", colour = brand?.text ?? "#FFFFFF";
  const events = [];
  for (const line of lines) {
    const timed = line.words?.length > 0;
    const rows = wrap(timed ? line.words : line.text.split(/\s+/).filter(Boolean).map((text) => ({ text })), limit);
    const total = rows.reduce((sum, row) => sum + row.length, 0);
    let from = line.start, used = 0;
    for (let index = 0; index < rows.length; index += 2) {
      const page = rows.slice(index, index + 2);
      used += page.flat().length;
      const until = index + 2 >= rows.length ? line.end : timed ? rows[index + 2][0].start : round3(line.start + (line.end - line.start) * (used / total));
      const text = page.map((row) => row.map((word) => {
        if (!timed || style !== "karaoke") return assText(word.text);
        const on = Math.max(0, Math.round((word.start - from) * 1000)), off = Math.max(on, Math.round((word.end - from) * 1000));
        return `{\\t(${on},${on + 1},\\1c${assColour(highlight)}&)\\t(${off},${off + 1},\\1c${assColour(colour)}&)}${assText(word.text)}{\\r}`;
      }).join(" ")).join("\\N");
      if (until > from) events.push(`Dialogue: 0,${stamp(from)},${stamp(until)},Line,,0,0,0,,${text}`);
      from = until;
    }
  }
  const outline = Math.max(1, Math.round(size * (style === "clean" ? 0.05 : 0.09)));
  return {
    size, limit, rows: 2,
    text: [
      "[Script Info]", "ScriptType: v4.00+", `PlayResX: ${width}`, `PlayResY: ${height}`, "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
      "[V4+ Styles]", "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
      `Style: Line,${brand?.font ?? "Arial"},${size},${assColour(colour)},${assColour(highlight)},${assColour(brand?.outline ?? "#101010")},&H80000000,${style === "clean" ? 0 : -1},0,0,0,100,100,0,0,1,${outline},0,2,${Math.round(width * safe.left)},${Math.round(width * safe.right)},${Math.round(height * safe.bottom)},1`, "",
      "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text", ...events, "",
    ].join("\n"),
  };
}

/* ---------- rendering ---------- */

export const NOISE_FILTER = "highpass=f=80,afftdn";
const CRF = Object.freeze({ high: 18, balanced: 21, small: 26 });
const slug = (aspect) => aspect.replace(":", "x");

/**
 * What to run for each chosen cut and shape. Clipfarm's export always writes
 * the final file when the length allows it. A cut that needs joined parts,
 * cleaned sound or captions is first prepared as a near-lossless master, so
 * Clipfarm still does the delivery encode, the loudness and its own check.
 */
export function cutPlanRenders(plan, { cuts = null } = {}) {
  checkCutPlan(plan);
  const wanted = cuts?.length ? plan.cuts.filter((cut) => cuts.includes(cut.id)) : plan.cuts;
  if (!wanted.length) stop("none of those cuts are in the plan");
  return wanted.flatMap((cut) => plan.outputs.map((aspect) => {
    const { source } = plan, crop = shapeCrop(source.width, source.height, aspect, cut.focusX ?? 0.5);
    const segments = segmentsOf(cut), seconds = cutSeconds(cut);
    const lines = captionsOnCut(plan, cut);
    const frames = segments.reduce((sum, [a, b]) => sum + frameCount(a, b, source.fps), 0);
    // Frames that skip, or start later than the sound, need a steady clock.
    const offGrid = source.variable === true || source.unindexed === true;
    const clipfarm = aspect !== "source" && seconds >= CLIPFARM_SECONDS.min && seconds <= CLIPFARM_SECONDS.max;
    return {
      name: `${cut.id}-${slug(aspect)}`, cut: cut.id, aspect, segments, seconds, frames, crop, lines,
      cleanup: plan.audio?.cleanup === true, hasAudio: source.hasAudio === true, quality: plan.quality, crf: CRF[plan.quality],
      loudness: plan.brand?.loudness ?? plan.audio?.loudness ?? -14, brand: plan.brand, focusX: cut.focusX ?? 0.5,
      deliver: clipfarm ? "clipfarm" : "ffmpeg", steadyFps: offGrid ? source.fps : 0,
      prepare: !clipfarm || offGrid || segments.length > 1 || lines.length > 0 || plan.audio?.cleanup === true,
    };
  }));
}

/** The one FFmpeg graph: exact parts, then crop, captions and sound. */
export function prepareArgs(render, { input, output, captions = "", final = false }) {
  const pieces = [], { segments, crop, hasAudio, steadyFps } = render;
  // Phones skip frames when nothing moves. Those parts keep their own clock, so
  // a missing first frame cannot pull the picture ahead of the sound.
  const rebase = steadyFps ? "null" : "setpts=PTS-STARTPTS", rebaseSound = steadyFps ? "anull" : "asetpts=PTS-STARTPTS";
  const steady = steadyFps ? `fps=${steadyFps}:start_time=0,tpad=stop_mode=clone:stop_duration=1,trim=end_frame=${render.frames},` : "";
  const args = ["-hide_banner", "-loglevel", "error", "-y"];
  // Each part opens the file at its own seek, so a cut late in a long stream
  // does not decode everything before it.
  segments.forEach(([a, b], index) => {
    args.push("-ss", a.toFixed(3), "-t", (b - a).toFixed(3), "-i", input);
    pieces.push(`[${index}:v:0]${rebase}[v${index}]`);
    // Ten-millisecond fades stop a join from clicking.
    if (hasAudio) pieces.push(`[${index}:a:0]${rebaseSound}${segments.length > 1 ? `,afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, b - a - 0.01).toFixed(3)}:d=0.01` : ""}[a${index}]`);
  });
  const inputs = segments.map((_, index) => `[v${index}]${hasAudio ? `[a${index}]` : ""}`).join("");
  pieces.push(`${inputs}concat=n=${segments.length}:v=1:a=${hasAudio ? 1 : 0}[v]${hasAudio ? "[a]" : ""}`);
  pieces.push(`[v]${steady}crop=${crop.width}:${crop.height}:${crop.x}:${crop.y},setsar=1${captions ? `,subtitles=filename=${captions}` : ""}[vout]`);
  if (hasAudio) {
    const sound = [render.cleanup ? NOISE_FILTER : "", final ? `loudnorm=I=${render.loudness}:TP=-1.5:LRA=11` : ""].filter(Boolean).join(",") || "anull";
    pieces.push(`[a]${sound},aresample=48000[aout]`);
  }
  args.push("-filter_complex", pieces.join(";"), "-map", "[vout]", ...(hasAudio ? ["-map", "[aout]"] : []), "-c:v", "libx264", "-pix_fmt", "yuv420p");
  if (final) args.push("-preset", "medium", "-crf", String(render.crf), ...(hasAudio ? ["-c:a", "aac", "-b:a", "192k"] : []), "-movflags", "+faststart");
  else args.push("-preset", "veryfast", "-crf", "8", ...(hasAudio ? ["-c:a", "pcm_s16le"] : []));
  return [...args, "-map_metadata", "-1", output];
}

/** The project file Clipfarm's export reads: one clip, no second opinion. */
export function clipfarmProject(render, { projectId, clipId, path, media, start, end, date }) {
  return {
    schema_version: 1, id: projectId, name: render.name, created_at: date, updated_at: date, niche: "generic", platform: "youtube_shorts",
    source: { kind: "local", path, display_name: render.name }, media,
    transcript: { language: "", words: [], duration: 0 },
    settings: { target_clips: 1, max_clip_seconds: CLIPFARM_SECONDS.max, captions_enabled: false, vertical: render.aspect === "9:16", llm_enabled: false, silence_floor_seconds: 0, publish_enabled: false },
    clips: [{
      id: clipId, start, end, score: 1, hook: "", reasons: [], title: render.name, caption: "", hashtags: [], captions: [], status: "kept",
      settings: { vertical: render.aspect === "9:16", captions_enabled: false, caption_style: "bold", focus_x: render.focusX, pad_start: 0, pad_end: 0, loudness_lufs: render.loudness },
    }],
  };
}

/** The plan in plain lines, for review before anything is rendered. */
export function describeCutPlan(plan) {
  const lines = plan.cuts.flatMap((cut, index) => {
    const parts = segmentsOf(cut), why = cut.reasons?.length ? ` — ${cut.reasons.join(", ")}` : "";
    // A beat keeps its reason only while the part it explains is still there.
    const beats = parts.flatMap(([a, b]) => (cut.beats ?? []).filter((beat) => beat.start === a).map((beat) => `  ${formatCutRange(a, b)} — ${beat.reasons.join(", ")}`));
    return [`cut ${index + 1}: ${formatCutRange(cut.start, cut.end)}, ${cutSeconds(cut)} s${parts.length > 1 ? ` in ${parts.length} parts` : ""}${why}`, ...beats];
  });
  lines.push(`shape: ${plan.outputs.map((aspect) => aspect === "source" ? "as filmed" : aspect).join(" and ")}`);
  lines.push(`captions: ${plan.captions?.burnIn ? `${plan.captions.cards.length} lines from the ${plan.captions.source}` : "none"}`);
  lines.push(`sound: ${plan.source.hasAudio ? `${plan.audio?.cleanup ? "noise reduced, " : ""}levelled to ${plan.brand?.loudness ?? plan.audio?.loudness ?? -14} LUFS` : "none in this video"}`);
  if (plan.speechLock) lines.push(`pauses closed: ${plan.speechLock === "transcript" ? "every transcript word kept" : "found by sound level only; no transcript to check words against"}`);
  if (plan.brand) lines.push(`brand: ${plan.brand.name}`);
  return lines;
}
