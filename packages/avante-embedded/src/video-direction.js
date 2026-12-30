/* ---------------------------------------------------------------------------
   Reading an editing direction in plain words.

   "Cut 00:18 to 00:42, clean up the audio and add readable captions" names an
   exact interval. The highlight picker must never be allowed to answer it with
   a different thirty seconds, so the interval, the counts, the shapes and any
   "the previous edit" reference are read here as data before a job exists.

   Pure text in, plain object out. Nothing is guessed: a detail the person did
   not give stays null, and the cut plan decides (or asks) from there.
   --------------------------------------------------------------------------- */

import { formatCutRange } from "./edl.js";

const NUMBER_WORDS = Object.freeze({
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
});
const COUNT = "\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten";
const ORDINAL = "first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth";
const CLOCK = "(?:\\d{1,2}:)?\\d{1,3}:\\d{2}(?:\\.\\d{1,3})?";
const SECONDS = "\\d{1,5}(?:\\.\\d{1,3})?";
const UNIT = "\\s*(?:s|secs?|seconds?)";
const JOIN = "\\s*(?:-|–|—|to|until|till|through|and)\\s*";

function numberOf(value) {
  const key = String(value ?? "").toLowerCase();
  return NUMBER_WORDS[key] ?? (/^\d+$/.test(key) ? Number(key) : null);
}

/** `00:18`, `1:02:03.5` or `18.5` as seconds; null when it is not a time. */
export function parseTimecode(value) {
  const text = String(value ?? "").trim();
  if (new RegExp(`^${SECONDS}$`).test(text)) return Number(text);
  if (!new RegExp(`^${CLOCK}$`).test(text)) return null;
  const parts = text.split(":").map(Number);
  // "00:75" is a typo, not seventy-five seconds. Minutes may pass 59 only when
  // there is no hour in front of them.
  if (parts.at(-1) >= 60 || (parts.length === 3 && parts[1] >= 60)) return null;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

const REMOVE_VERB = /\b(?:cut\s+out|take\s+out|remove|delete|drop|lose|without)\s+(?:(?:the|everything|anything)\s+)?(?:(?:part|section|bit|piece|segment|stretch)\s+)?(?:from\s+|between\s+)?$/i;

/**
 * Every named interval, in the order it was said. Bare numbers only count as
 * a time when a unit closes them and an editing word opens them, so "make it
 * 30 to 45 seconds" stays a length and never becomes a cut.
 */
export function readTimeRanges(text = "") {
  const source = String(text ?? "");
  const found = [];
  const take = (pattern) => {
    for (const match of source.matchAll(pattern)) {
      const from = parseTimecode(match[1]);
      const to = parseTimecode(match[2]);
      const at = match.index + match[0].indexOf(match[1]);
      if (found.some((entry) => at < entry.until && match.index + match[0].length > entry.at)) continue;
      found.push({
        at, until: match.index + match[0].length,
        start: from, end: to, said: source.slice(at, match.index + match[0].length).trim(),
        remove: REMOVE_VERB.test(source.slice(0, at)),
      });
    }
  };
  take(new RegExp(`(?<![\\d:.])(${CLOCK})${JOIN}(${CLOCK})(?![\\d:])`, "gi"));
  take(new RegExp(`\\b(?:cut|trim|clip|keep|use|from|between|remove|delete|cut out|take out)\\s+(${SECONDS})(?:${UNIT})?${JOIN}(${SECONDS})${UNIT}\\b`, "gi"));
  return found.sort((a, b) => a.at - b.at).map(({ start, end, said, remove }) => ({ start, end, said, remove }));
}

/** "three engaging vertical clips" is 3; "a 30 second clip" is not 30. */
export function readClipCount(text = "") {
  const match = new RegExp(
    `\\b(${COUNT})\\s+(?!(?:s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?)\\b)(?:[a-z][\\w-]*,?\\s+){0,4}?(?:clips?|shorts?|reels?|highlights?|cuts)\\b`, "i",
  ).exec(String(text ?? "").replace(/\b\d+[- ](?:s|secs?|seconds?|mins?|minutes?|hrs?|hours?)(?:[- ]long)?\b/gi, " "));
  const count = match ? numberOf(match[1]) : null;
  return count && count >= 1 ? Math.min(10, count) : null;
}

/* ---------- wanted or refused ---------- */

const MAYBE = "(?:(?:please|ever|even|also|really|want\\s+(?:you\\s+)?to|need\\s+to|have\\s+to|bother\\s+(?:to|with)|try\\s+to|going\\s+to)\\s+)*";
const DONT = "(?:do\\s+not|does\\s+not|should\\s+not|must\\s+not|never|(?:do|does|should|must)n['’]?t)";
const REFUSAL = new RegExp([
  `\\b(?<dont>${DONT})\\s+${MAYBE}(?<verb>\\w+)?`,
  "\\b(?<not>not)\\b(?!\\s+(?:only|just|yet)\\b)",
  "\\b(?<no>no|without|instead\\s+of|rather\\s+than|except(?:\\s+for)?|excluding)\\b",
  "\\b(?<drop>remove|hide|drop|skip|omit|exclude|avoid|delete|disable|leave\\s+out|take\\s+out|turn\\s+off|get\\s+rid\\s+of)\\b",
].join("|"), "gi");
// "Don't cut mid-sentence in this vertical video" refuses a cut, not a shape.
const MAKING = /^(?:make|create|add|put|include|use|want|need|do|export|render|give|generate|produce|crop|reframe|convert|turn|change|burn|show|apply|have|require|deliver|send|run|perform|touch)$/i;
const NEW_CLAUSE = /[.;!?\n]|\b(?:but|with|just|only|then|however|make|add|give|use|export|render|keep|so)\b/i;
const NOT_NEEDED = /^\s*(?:(?:version|copy|cut|one)s?\s*)?(?::\s*(?:no|off|none)\b|(?:turned\s+)?off\b|no\b|(?:(?:is|are)n['’]?t|(?:(?:is|are)\s+)?not)\s+(?:needed|wanted|necessary|required)\b)/i;
const STARTS_WITH_VERB = /^(?:clean|remove|reduce|normali|de-?nois|cut|trim|close|delete|take|get|tighten|lower|kill)/i;

/** The refusal that governs the words at `at`, or null. */
function refusalBefore(text, at, words) {
  const before = text.slice(0, at), found = [...before.matchAll(REFUSAL)].at(-1);
  if (!found) return null;
  const { dont, verb, not, no, drop } = found.groups, between = before.slice(found.index + found[0].length);
  if (drop && new RegExp(`${DONT}\\s+${MAYBE}$`, "i").test(before.slice(0, found.index))) return null;
  if (NEW_CLAUSE.test(between) || between.trim().split(/\s+/).length > 6) return null;
  // "Don't add music, titles or captions" is one list; "no captions, vertical" is two wishes.
  const comma = between.lastIndexOf(",");
  if (comma >= 0 && !/^[^,.;!?\n]*\b(?:or|nor)\b/i.test(text.slice(found.index + found[0].length + comma + 1))) return null;
  if (/\band\s*$/i.test(between) && STARTS_WITH_VERB.test(words)) return null;
  // "Don't add captions to the vertical version" still wants that version, and
  // "don't make the captions too big" still wants captions.
  if (dont && /^(?:add|put|include|burn|show|apply)$/i.test(verb ?? "") && /\w\s+(?:to|on|in|for|from|over)\b/i.test(between)) return null;
  if (dont && (/^\s+(?:too|so|that|quite|very)\b/i.test(text.slice(at + words.length)) || /\b(?:big|huge|large|small|tiny|long|flashy|ugly|loud|bright)\s+$/i.test(between))) return null;
  if (dont) return !verb || MAKING.test(verb) ? { verb: (verb ?? "").toLowerCase() } : null;
  if (/\band\b/i.test(between) || (!not && /\b(?:in|as|into|for|to)\b/i.test(between))) return null;
  return { verb: "", noun: Boolean(no) };
}

/** Whether each thing a pattern finds was asked for or turned down. */
function weigh(text, pattern) {
  const out = { wanted: false, refused: false, at: -1 };
  for (const match of text.matchAll(new RegExp(pattern.source, "gi"))) {
    if (refusalBefore(text, match.index, match[0]) || NOT_NEEDED.test(text.slice(match.index + match[0].length))) out.refused = true;
    else { if (!out.wanted) out.at = match.index; out.wanted = true; }
  }
  return out;
}

/** Something nobody wants, like hiss: "no hiss" asks for work, "don't touch the hiss" does not. */
function weighNuisance(text, pattern) {
  const out = { wanted: false, refused: false };
  for (const match of text.matchAll(new RegExp(pattern.source, "gi"))) {
    const before = text.slice(0, match.index);
    const kept = /\b(?:keep|leave)\s+(?:(?:all|in|the|any|some|every)\s+)*(?:\w+\s+)?$/i.test(before) && !new RegExp(`${DONT}\\s+${MAYBE}(?:keep|leave)\\s+(?:\\w+\\s+){0,3}$`, "i").test(before);
    if (kept || new RegExp(`${DONT}\\s+${MAYBE}(?!keep\\b|leave\\b)\\w+\\s+(?:\\w+\\s+){0,3}$`, "i").test(before)) out.refused = true;
    else out.wanted = true;
  }
  return out;
}

const SHAPES = [
  ["9:16", /\b(?:9:16|vertical|portrait|tiktok|tik tok|reels?|youtube shorts)\b/], ["16:9", /\b(?:16:9|landscape|horizontal|widescreen|wide)\b/], ["1:1", /\b(?:1:1|square)\b/],
];
const shapes = (text) => SHAPES.map(([aspect, pattern]) => ({ aspect, ...weigh(String(text ?? ""), pattern) }));

/** Every shape asked for, in the order it was said, without repeats. */
export function readAspects(text = "") {
  return shapes(text).filter((entry) => entry.wanted).sort((a, b) => a.at - b.at).map((entry) => entry.aspect);
}

/** The sentence without the shapes it turns down, for readers that only spot words. */
export function withoutRefusedShapes(text = "") {
  const said = String(text ?? "");
  return SHAPES.reduce((left, [, pattern]) => left.replace(new RegExp(pattern.source, "gi"), (match, at) => refusalBefore(said, at, match) || NOT_NEEDED.test(said.slice(at + match.length)) ? " ".repeat(match.length) : match), said);
}

const CAPTION_WORDS = /\b(?:captions?|captioned|subtitles?|subtitled)\b/;

/** true = wanted, false = refused, null = not mentioned. */
export function readCaptions(text = "") {
  const { wanted, refused } = weigh(String(text ?? ""), CAPTION_WORDS);
  return refused ? false : wanted ? true : null;
}

const NOISE = "(?:background\\s+|room\\s+|wind\\s+)?(?:noise|hum|hiss)";
const CLEANING = new RegExp(`\\bclean(?:\\s*|-)(?:up\\s+)?(?:the\\s+|this\\s+|its\\s+|my\\s+)?(?:audio|sound|noise|voice)\\b|\\b(?:audio|sound)[\\s-]*clean(?:ed|ing)?(?:[\\s-]*up)?\\b|\\bde-?nois(?:e|ed|ing)\\b|\\bnoise\\s+(?:reduction|removal|suppression|clean-?\\s?up|filter(?:ing)?|gate)\\b|\\b(?:remove|reduce|cut|kill|lower|get\\s+rid\\s+of|take\\s+out)\\s+(?:the\\s+|any\\s+|all\\s+)?${NOISE}\\b`, "i");
const LEVELLING = /\bnormali[sz](?:e|ed|ing|ation)\b(?:\s+(?:the\s+)?(?:loudness|volume|levels?))?|\bloudness\b/;

function sound(text) {
  const cleaning = weigh(text, CLEANING), rest = text.replace(new RegExp(CLEANING.source, "gi"), (match) => " ".repeat(match.length));
  const nuisance = weighNuisance(rest, new RegExp(`\\b${NOISE}\\b`)), levelling = weigh(text, LEVELLING);
  return { wanted: cleaning.wanted || nuisance.wanted, refused: cleaning.refused || nuisance.refused, levelling };
}

export function readAudioCleanup(text = "") {
  const { wanted, refused, levelling } = sound(String(text ?? ""));
  return !refused && (wanted || levelling.wanted);
}

/** One question when the words ask for something and also turn it down. */
export function readContradiction(text = "") {
  const said = String(text ?? "");
  const shape = shapes(said).find((entry) => entry.wanted && entry.refused);
  if (shape) return `Do you want a ${shape.aspect} version or not?`;
  const captions = weigh(said, CAPTION_WORDS), heard = sound(said);
  if (captions.wanted && captions.refused) return "Do you want captions on this or not?";
  if (heard.wanted && heard.refused) return "Should I clean up the sound or leave it as it was recorded?";
  const spared = readTimeRanges(said).find((range) => new RegExp(`${DONT}\\s+${MAYBE}(?:cut|use|trim|clip|include|keep|export|render|remove|delete|touch)(?:\\s+(?:out|from|between|the\\s+part|the\\s+section))*\\s*$`, "i").test(said.slice(0, said.indexOf(range.said))));
  return spared ? `Should I use ${spared.said} or leave it out?` : "";
}

const PREVIOUS = /\b(?:(?:the\s+|my\s+|that\s+|your\s+)?(?:previous|last|earlier)\s+(?:edit|cut|clip|version|render|video|one)|(?:the\s+|that\s+|this\s+)?selected\s+(?:cut|clip|edit|version)|that\s+(?:edit|cut|version)|(?:the\s+)?same\s+(?:edit|cut|clip))\b/i;
const CUT_REFERENCE = new RegExp(`\\b(?:cut|clip)\\s+(?:#|number\\s+|no\\.?\\s+)?(${COUNT})\\b(?!\\s*(?::|-|–|to\\b|s\\b|secs?\\b|seconds?\\b|\\.\\d))|\\b(?:the\\s+)(${ORDINAL})\\s+(?:cut|clip)\\b`, "i");

function readLengthChange(text) {
  const shorter = /\b(?:shorter|shorten|tighter|tighten|snappier|trim\s+(?:it|cut|clip|the))\b/i.exec(text);
  const longer = /\b(?:longer|lengthen|extend)\b/i.exec(text);
  if (!shorter === !longer) return null;
  const by = new RegExp(`\\b(?:by\\s+)?(${SECONDS}|${COUNT})(?:${UNIT})\\b`, "i").exec(text);
  const seconds = by ? numberOf(by[1]) ?? Number(by[1]) : null;
  // "make it 12 seconds" is a target; "12 seconds shorter" is a difference.
  return {
    direction: shorter ? "shorter" : "longer",
    seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : null,
    amount: /\b(?:slightly|a\s+(?:little|bit|touch|tad)|a\s+little\s+bit)\b/i.test(text) ? "slight" : /\b(?:much|a\s+lot|way|far)\b/i.test(text) ? "large" : "normal",
  };
}

function readEdgeMove(text) {
  const pattern = new RegExp(`\\b(start|begin|end|finish|stop)s?\\b(?:\\s+(?:it|cut|clip|the\\s+\\w+)(?:\\s+(?:${COUNT}))?)?\\s+(?:(${SECONDS})${UNIT}\\s+)?(earlier|later|sooner)\\b`, "i");
  const match = pattern.exec(text);
  if (match) {
    const sign = /later/i.test(match[3]) ? 1 : -1;
    return { edge: /start|begin/i.test(match[1]) ? "start" : "end", by: sign * (match[2] ? Number(match[2]) : 1) };
  }
  const at = new RegExp(`\\b(start|begin|end|finish|stop)s?\\b[^.;]{0,24}?\\b(?:at|on)\\s+(${CLOCK}|${SECONDS}(?=${UNIT}\\b))`, "i").exec(text);
  return at ? { edge: /start|begin/i.test(at[1]) ? "start" : "end", at: parseTimecode(at[2]) } : null;
}

/** What changes about an edit that already exists, or null for a new edit. */
export function readRevision(text = "") {
  const source = String(text ?? "");
  const reference = CUT_REFERENCE.exec(source);
  const previous = PREVIOUS.test(source);
  if (!reference && !previous) return null;
  const change = readLengthChange(source);
  const edge = readEdgeMove(source);
  const makes = /\b(?:version|alternates?|variants?|export|render|again|redo|re-?export|re-?render)\b/i.test(source)
    || shapes(source).some((entry) => entry.wanted || entry.refused) || readCaptions(source) !== null || readAudioCleanup(source) || sound(source).refused || readBrandKit(source) || readTighten(source);
  if (!change && !edge && !makes) return null;
  return { cut: reference ? numberOf(reference[1] ?? reference[2]) : null, change, edge };
}

export function readBrandKit(text = "") {
  return weigh(String(text ?? ""), /\bbrand(?:ing)?\s*(?:kit|preset|style|guide)?\b/).wanted;
}

/** "Remove dead air": close the pauses, keep the words. */
export function readTighten(text = "") {
  const said = String(text ?? ""), air = weighNuisance(said, /\bdead[- ]?air\b/), pauses = weigh(said, /\b(?:remove|cut|trim|close|delete|take\s+out|get\s+rid\s+of|tighten)\s+(?:up\s+)?(?:out\s+)?(?:all\s+)?(?:the\s+)?(?:long\s+|awkward\s+)?(?:silences?|silent\s+(?:parts?|bits?|gaps?)|pauses?|gaps?)\b/);
  return (air.wanted || pauses.wanted) && !air.refused && !pauses.refused;
}

export function readFocus(text = "") {
  const match = /\b(?:focus|frame|crop|keep)\s+(?:it\s+|the\s+\w+\s+)?(?:on\s+|to\s+)?(?:the\s+)?(left|right|cent(?:er|re)|middle)\b/i.exec(String(text ?? ""));
  if (!match) return null;
  return /left/i.test(match[1]) ? 0.2 : /right/i.test(match[1]) ? 0.8 : 0.5;
}

export function readQuality(text = "") {
  const source = String(text ?? "");
  if (/\b(?:high|best|highest|full)\s+quality\b|\bquality\s+high\b/i.test(source)) return "high";
  return /\b(?:small|smallest|tiny)\s+(?:file|size|export)\b|\blow\s+quality\b/i.test(source) ? "small" : null;
}

const QUESTION = /^\s*(?:how|what|why|when|where|who|which|is|are|was|were|does|do\s+(?:you|i|we)|did|should|would|tell\s+me|explain)\b/i;
const ASK = "(?:please\\s+|can\\s+you\\s+|could\\s+you\\s+|now\\s+|ok(?:ay)?,?\\s+|then\\s+)*";
const FOOTAGE = "(?:stream|vod|video|footage|recording|podcast|episode|interview|gameplay|webinar|clip|film)";
const NEW_EDIT = [
  // Turn/make/cut … stream … into … clips.
  new RegExp(`^\\s*${ASK}(?:turn|make|cut|create|split|chop|pull|find|get|give\\s+me)\\b[^.?!]*\\b${FOOTAGE}\\b[^.?!]*\\b(?:clips?|shorts?|reels?|highlights?|teaser|trailer)\\b`, "i"),
];
const NEEDS_FOOTAGE = new RegExp(`^\\s*${ASK}(?:turn|make|cut|create|trim|clean|add|remove|edit|export|render|crop|tighten|give\\s+me|pull|find|get|keep|caption|subtitle|reframe)\\b`, "i");

/**
 * Is this sentence an editing direction at all? `hasFootage` is true when a
 * video was attached or named. Weak wording ("make a teaser") only counts with
 * footage beside it, so ordinary chat is never taken over.
 */
export function isVideoDirection(text = "", { hasFootage = false } = {}) {
  const source = String(text ?? "").trim();
  if (!source || QUESTION.test(source)) return false;
  const begins = NEEDS_FOOTAGE.test(source) || /^\s*(?:use|start|end|begin)\b/i.test(source);
  if (begins && readRevision(source)) return true;
  if (NEW_EDIT.some((pattern) => pattern.test(source))) return true;
  if (!NEEDS_FOOTAGE.test(source)) return false;
  const ranges = readTimeRanges(source);
  if (ranges.length && (hasFootage || new RegExp(`^\\s*${ASK}(?:cut|trim|clip|keep|remove)\\s+(?:out\\s+)?(?:from\\s+|between\\s+)?\\d`, "i").test(source))) return true;
  if (/\bdead[- ]?air\b/i.test(source)) return true;
  return hasFootage && (readClipCount(source) !== null || readCaptions(source) !== null || readAudioCleanup(source) || readAspects(source).length > 0 || readTighten(source)
    || /\b(?:clip|short|reel|highlight|teaser|trailer|montage)s?\b/i.test(source));
}

/** A teaser and its length in seconds; `seconds` stays null when nobody said. */
export function readTeaser(text = "") {
  if (!weigh(text, /\b(?:teaser|trailer|sizzle(?:\s+reel)?)s?\b/).wanted) return null;
  const length = /\b(\d+(?:\.\d+)?)[\s-]*(?:s|secs?|seconds?)\b/i.exec(text);
  return { seconds: length ? Number(length[1]) : null };
}

const NOT_YET = [
  ["music", /\b(?:music|songs?|soundtrack|backing\s+track)\b/i], ["a voice-over", /\b(?:voice-?\s?overs?|narration)\b/i],
  ["transitions", /\b(?:transitions?|cross-?\s?fades?|wipes?)\b/i], ["titles", /\b(?:titles?(?:\s+cards?)?|text\s+overlays?|lower\s+thirds?|end\s+cards?)\b/i],
  ["a logo", /\b(?:logos?|watermarks?)\b/i], ["speed changes", /\b(?:slow[- ]?mo(?:tion)?|speed\s+ramps?|speed\s+(?:it\s+)?up|time-?lapse)\b/i],
  ["colour grading", /\b(?:colou?r[- ]?(?:grad(?:e|ing)|correct(?:ion)?)|luts?)\b/i], ["zooms", /\b(?:zooms?|zoom(?:ing)?[- ]ins?|punch[- ]ins?)\b/i],
];

/** Things asked for that no renderer here can do, so the answer can say so. */
export function readUnsupported(text = "") {
  const said = String(text ?? "");
  return [...NOT_YET.filter(([, pattern]) => weigh(said, pattern).wanted).map(([name]) => name), ...(weigh(said, LEVELLING).refused ? ["keeping the original loudness"] : [])];
}

const THE_WORK = "(?:(?:\\s+(?:on|with))?\\s+(?:any\\s?thing|any|it|this|that|(?:the|this|any)\\s+(?:video|footage|file|clip|job|work|render|edit|export|tools?)))?";
const NOT_A_FINGER = new RegExp([
  "\\bno\\s+(?:processing|execution|analysis)\\b", "\\bnothing\\s+yet\\b", "[,;.]\\s*(?:but\\s+)?not\\s+yet\\b", "\\bhold\\s+(?:off|fire)\\b", "\\bhold\\s+on\\s*(?:$|[.,;!?]|for\\s+now\\b|a\\s+(?:sec(?:ond)?|minute|moment|bit)\\b)",
  `\\b${DONT}\\s+${MAYBE}(?:process|execute|analy[sz]e|probe|scan|transcribe|inspect)\\b`,
  `\\b${DONT}\\s+${MAYBE}(?:start|begin|run|launch|open|touch|do|read|look\\s+at)${THE_WORK}\\s*(?:$|[.,;!?]|\\b(?:yet|now|until|for\\s+now|before|just\\s+yet)\\b)`,
].join("|"), "i");

/** "Do not process yet": not even a look at the file. "Show me the plan" may look. */
export function isStrictDraft(text = "") {
  return NOT_A_FINGER.test(String(text ?? ""));
}

/**
 * What the words alone settle, for a draft that may not open the footage, and
 * what has to wait until it may.
 */
export function outlineDirection(direction) {
  const { ranges, aspects, captions, audioCleanup, refused, tighten, teaser, clips, revision, brand, unsupported } = direction;
  const lines = [], unchecked = ["whether the file opens, and its length, shape and sound"];
  for (const range of ranges) {
    const fault = range.start === null || range.end === null ? "is not a time I can read" : range.end <= range.start ? "ends before it starts" : "";
    lines.push(fault ? `${range.said} ${fault}` : `${range.remove ? "leave out" : "cut"} ${formatCutRange(range.start, range.end)}, ${Math.round((range.end - range.start) * 1000) / 1000} s`);
  }
  if (ranges.length) unchecked.push("whether those times are inside the video, and the exact frames");
  if (teaser) { lines.push(`a teaser of ${teaser.seconds ?? "about 15"} s`); unchecked.push("which moments to use"); }
  if (clips) { lines.push(`${clips} clip${clips === 1 ? "" : "s"}`); unchecked.push("which moments to use"); }
  if (tighten) { lines.push("close the long pauses, keep every word"); unchecked.push("where the pauses are"); }
  if (revision) { lines.push(revision.cut ? `change cut ${revision.cut} of the last edit` : "change the last edit"); unchecked.push("which edit that is, and that its video has not changed"); }
  lines.push(`shape: ${aspects.length ? aspects.join(" and ") : "as filmed"}${refused.aspects.length ? `, not ${refused.aspects.join(" or ")}` : ""}`);
  lines.push(`captions: ${captions ? "yes" : "none"}`);
  if (captions) unchecked.push("where the caption words come from");
  lines.push(`sound: ${audioCleanup ? "noise reduced" : "no noise reduction"}`);
  if (brand) unchecked.push("the brand kit");
  if (unsupported.length) lines.push(`not supported yet: ${unsupported.join(", ")}`);
  return { lines, unchecked: [...new Set(unchecked)] };
}

/**
 * The whole direction as data. `exact` is the promise that matters: named
 * intervals and revisions are rendered as asked and never re-picked.
 */
export function readVideoDirection(text = "") {
  const said = String(text ?? "").trim();
  const ranges = readTimeRanges(said);
  const revision = ranges.some((range) => !range.remove) ? null : readRevision(said);
  const tighten = readTighten(said);
  const teaser = ranges.length || revision ? null : readTeaser(said);
  return {
    said,
    exact: ranges.length > 0 || revision !== null || tighten || teaser !== null,
    ranges,
    join: /\b(?:join(?:ed)?|stitch(?:ed)?|combined?|merged?|together|into\s+(?:one|a\s+single)|back\s+to\s+back)\b/i.test(said),
    tighten,
    teaser,
    unsupported: readUnsupported(said),
    clips: ranges.length || revision || teaser ? null : readClipCount(said),
    aspects: readAspects(said),
    captions: readCaptions(said),
    audioCleanup: readAudioCleanup(said),
    refused: { aspects: shapes(said).filter((entry) => entry.refused).map((entry) => entry.aspect), audioCleanup: sound(said).refused },
    clarify: readContradiction(said),
    quality: readQuality(said),
    focus: readFocus(said),
    brand: readBrandKit(said),
    revision,
  };
}
