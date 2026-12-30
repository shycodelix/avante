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

const LEAVE_OUT = /(?:do\s+not|never|don['’]?t)\s+(?:please\s+)?(?:include|use|keep|export|render|show)\s+(?:(?:the|this)\s+)?(?:(?:part|section|bit|piece|segment|stretch)\s+)?(?:from\s+|between\s+)?$/i;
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
        remove: REMOVE_VERB.test(source.slice(0, at)) || LEAVE_OUT.test(source.slice(0, at)),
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

/* ---------- wanted or refused ----------
   A refusal has to act on the thing itself: "don't add captions", "no need for
   captions", "leave the captions out". A remark about how it should look
   ("don't use emojis in the captions") still wants it. Words that look like a
   refusal and fit neither are "unclear", and the person is asked. */

const MAYBE = "(?:(?:please|ever|even|also|really|actually|want\\s+(?:you\\s+)?to|need\\s+to|have\\s+to|bother\\s+(?:to|with)|try\\s+to|going\\s+to)\\s+)*";
const DONT = "(?:do\\s+not|does\\s+not|should\\s+not|must\\s+not|never|(?:do|does|should|must)n['’]?t)";
const MAKE = "make|create|add|put|include|burn|show|use|want|need|do|have|require|export|render|give(?:\\s+me)?|generate|produce|crop|reframe|convert|turn|deliver|send|perform|run|apply";
const MAKING = "making|creating|adding|putting|including|burning|showing|using|exporting|rendering|generating|producing|cropping|applying|doing|having";
const DROP = "remove|hide|drop|skip|omit|exclude|avoid|delete|disable|forget|scrap|ditch|lose|(?:turn|switch)\\s+off|leave\\s+out|take\\s+out|get\\s+rid\\s+of";
const REFUSAL = new RegExp([
  `\\b(?<doubt>${DONT}\\s+think\\s+(?:\\w+\\s+){1,2}(?:needs?|wants?|should\\s+(?:have|add|use)|requires?))\\b`,
  `\\b(?<dont>${DONT})\\s+${MAYBE}(?:(?<make>${MAKE})\\b|(?<other>\\w+))?`,
  "\\b(?<not>not)\\b(?!\\s+(?:only|just|yet)\\b)",
  `\\b(?<no>(?:stop|avoid|skip|quit|without)\\s+(?:${MAKING})|(?:no|without)(?:\\s+(?:any\\s+)?(?:need|use|point)\\s+(?:for|of|in))?|instead\\s+of|rather\\s+than|except(?:\\s+for)?|excluding|neither)\\b`,
  `\\b(?<drop>${DROP})\\b`,
].join("|"), "gi");
const DESCRIBING = "a|an|the|any|my|its|this|that|these|those|more|some|extra|all|other|another|separate|burned-in|burnt-in|on-screen";
// Nothing but articles, "it in" and the earlier items of one list may stand between.
const DIRECT = new RegExp(`^\\s*(?:(?:it|this|that|them|(?:the|this|my)\\s+(?:video|clip|footage|cut|edit|one))\\s+(?:(?:in|into|to|as)\\s+)?|(?:in|into|to|as)\\s+)?(?:(?:${DESCRIBING})\\s+)*(?:(?:[\\w:-]+\\s+){0,2}[\\w:-]+\\s*(?:,\\s*(?:or\\s+|and\\s+|nor\\s+)?|\\s(?:or|and|nor)\\s+)(?:(?:${DESCRIBING})\\s+)*)*$`, "i");
const STYLED = /\b(?:in|on|to|from|of|for|over|behind|under|with|off|around|near|between)\s+(?:\w+\s+){0,2}$/i;
const STYLE_AFTER = /^\s+(?:too|so|that|quite|very|until|before|while|when|during|over|at\s+the|on\s+top|cover|overlap|block)\b/i;
const STYLE_WORD = /\b(?:big|huge|large|small|tiny|long|short|flashy|ugly|loud|bright|fancy|yellow|white|coloured|colored|animated)\s+$/i;
const PLACED = /^(?:put|show|use|make|have)$/i;
const NEW_CLAUSE = /[.;!?\n]|\b(?:but|with|just|only|then|however|instead|make|add|give|export|render|keep|so)\b/i;
const REFUSED_AFTER = /^\s*(?:(?:version|copy|cut|one)s?\s*)?(?:(?:[:,?–—-]\s*)?(?:turned\s+|switched\s+)?(?:off|disabled|no|none|nope)(?=\s*(?:[.,;!?]|$))|(?:(?:is|are)n['’]?t|(?:(?:is|are)\s+)?not)\s+(?:\w+ly\s+)?(?:needed|wanted|necessary|required)\b)/i;
const STARTS_WITH_VERB = /^(?:clean|remove|reduce|normali|de-?nois|cut|trim|close|delete|take|get|tighten|lower|kill)/i;

/** "refused", "unclear", "aside" (only described) or "" for the words at `at`. */
function standing(text, at, words) {
  const before = text.slice(0, at), after = text.slice(at + words.length);
  if (REFUSED_AFTER.test(after)) return "refused";
  if (/^\s*(?:out|away|off)\b(?!\s+of\b)/i.test(after) && /\b(?:leave|take|turn|switch|keep)\s+(?:the\s+|any\s+|all\s+)?$/i.test(before)) {
    return new RegExp(`${DONT}\\s+${MAYBE}(?:leave|take|turn|switch|keep)\\s+(?:the\\s+|any\\s+|all\\s+)?$`, "i").test(before) ? "" : "refused";
  }
  if (/\b(?:there\s+(?:is|are)|(?:it|this|that|video|clip)\s+has|(?:it|this|that)\s+had)\s+(?:currently\s+)?no\s+(?:\w+\s+)?$/i.test(before) || (/\bnot\s+(?:\w+\s+)?$/i.test(before) && /^\s+(?:yet|right\s+now|at\s+the\s+moment)\b/i.test(after))) return "aside";
  const found = [...before.matchAll(REFUSAL)].at(-1);
  if (!found) return "";
  const { doubt, dont, make, other, not, no, drop } = found.groups, between = before.slice(found.index + found[0].length);
  if (NEW_CLAUSE.test(between)) return "";
  // "Don't forget the captions" wants them.
  if (drop && new RegExp(`${DONT}\\s+${MAYBE}$`, "i").test(before.slice(0, found.index))) return "";
  if (other) return "";
  const comma = between.lastIndexOf(",");
  // "Don't add music, titles or captions" is one list; "no captions, vertical" is two wishes.
  if (comma >= 0 && !/^[^,.;!?\n]*\b(?:or|nor)\b/i.test(text.slice(found.index + found[0].length + comma + 1))) return "";
  if (/\band\s*$/i.test(between) && (STARTS_WITH_VERB.test(words) || no || not || drop)) return "";
  if (dont && !make && between.trim() && !DIRECT.test(between)) return "";
  if (dont && PLACED.test(make ?? "") && (STYLE_AFTER.test(after) || (/^(?:put|show)$/i.test(make) && /^\s+(?:at|on|in|over|near|under|behind)\b(?!\s+(?:it|this|that|there|(?:the|this|my)\s+(?:video|clip|cut|edit|one))\b)/i.test(after)))) return "";
  if (dont && STYLE_AFTER.test(after) && /^\s+(?:too|so|that|quite|very)\b/i.test(after)) return "";
  if (STYLE_WORD.test(between)) return "";
  if (DIRECT.test(between)) return "refused";
  if (STYLED.test(between) || between.trim().split(/\s+/).length > 4) return "";
  return dont || doubt || no || not ? "unclear" : "";
}

/** Whether each thing a pattern finds was asked for or turned down. */
function weigh(text, pattern) {
  const out = { wanted: false, refused: false, unclear: false, at: -1 };
  for (const match of text.matchAll(new RegExp(pattern.source, "gi"))) {
    const how = standing(text, match.index, match[0]);
    if (how === "aside") continue;
    if (how) out[how] = true;
    else { if (!out.wanted) out.at = match.index; out.wanted = true; }
  }
  return out;
}

/** Something nobody wants, like hiss: "no hiss" asks for work, "don't touch the hiss" does not. */
function weighNuisance(text, pattern) {
  const out = { wanted: false, refused: false };
  const leave = "(?:keep|leave|want|need|have|like|let)";
  for (const match of text.matchAll(new RegExp(pattern.source, "gi"))) {
    const before = text.slice(0, match.index);
    // A crowd's roar is part of the recording, not a fault in it.
    if (/^\s+of\s+(?:the|a)\b/i.test(text.slice(match.index + match[0].length)) || /\b(?:crowd|audience|stadium|engine|traffic|street|ambient|game|city|rain)\s+$/i.test(before)) continue;
    const dontLeave = new RegExp(`${DONT}\\s+(?:${MAYBE})${leave}\\s+(?:\\w+\\s+){0,3}$`, "i").test(before);
    const kept = !dontLeave && /\b(?:keep|leave|want|like)\s+(?:(?:all|in|the|any|some|every)\s+)*(?:\w+\s+)?$/i.test(before);
    if (kept || (!dontLeave && new RegExp(`${DONT}\\s+${MAYBE}\\w+\\s+(?:\\w+\\s+){0,3}$`, "i").test(before))) out.refused = true;
    else out.wanted = true;
  }
  return out;
}

// Words in quotation marks are what somebody says in the video, not a direction.
const unquoted = (text) => String(text ?? "").replace(/"[^"\n]{0,200}"|“[^”\n]{0,200}”/g, (match) => " ".repeat(match.length));

const SHAPES = [
  ["9:16", /\b(?:9:16|vertical|portrait|tiktok|tik tok|reels?|youtube shorts)\b/], ["16:9", /\b(?:16:9|landscape|horizontal|widescreen|wide)\b/], ["1:1", /\b(?:1:1|square)\b/],
];
const shapes = (text) => SHAPES.map(([aspect, pattern]) => ({ aspect, ...weigh(unquoted(text), pattern) }));

/** Every shape asked for, in the order it was said, without repeats. */
export function readAspects(text = "") {
  return shapes(text).filter((entry) => entry.wanted).sort((a, b) => a.at - b.at).map((entry) => entry.aspect);
}

/** The sentence without the shapes it turns down, for readers that only spot words. */
export function withoutRefusedShapes(text = "") {
  const said = String(text ?? "");
  return SHAPES.reduce((left, [, pattern]) => left.replace(new RegExp(pattern.source, "gi"), (match, at) => standing(said, at, match) === "refused" ? " ".repeat(match.length) : match), said);
}

const CAPTION_WORDS = /\b(?:captions?|captioned|subtitles?|subtitled)\b/;

/** true = wanted, false = refused, null = not mentioned. */
export function readCaptions(text = "") {
  const { wanted, refused } = weigh(unquoted(text), CAPTION_WORDS);
  return refused ? false : wanted ? true : null;
}

const NOISE = "(?:background\\s+|room\\s+|wind\\s+)?(?:noise|hum|hiss)";
const CLEANING = new RegExp(`\\bclean(?:\\s*|-)(?:up\\s+)?(?:the\\s+|this\\s+|its\\s+|my\\s+)?(?:audio|sound|noise|voice)\\b|\\b(?:audio|sound)[\\s-]*clean(?:ed|ing)?(?:[\\s-]*up)?\\b|\\bde-?nois(?:e|ed|ing)\\b|\\bnoise\\s+(?:reduction|removal|suppression|clean-?\\s?up|filter(?:ing)?|gate)\\b|\\b(?:remove|reduce|cut|kill|lower|get\\s+rid\\s+of|take\\s+out)\\s+(?:the\\s+|any\\s+|all\\s+)?${NOISE}\\b`, "i");
const LEVELLING = /\bnormali[sz](?:e|ed|ing|ation)\b(?:\s+(?:the\s+)?(?:loudness|volume|levels?))?|\bloudness\b/;

function sound(text) {
  const cleaning = weigh(text, CLEANING), rest = text.replace(new RegExp(CLEANING.source, "gi"), (match) => " ".repeat(match.length));
  const nuisance = weighNuisance(rest, new RegExp(`\\b${NOISE}\\b`)), levelling = weigh(text, LEVELLING);
  return { wanted: cleaning.wanted || nuisance.wanted, refused: cleaning.refused || nuisance.refused, unclear: cleaning.unclear, levelling };
}

export function readAudioCleanup(text = "") {
  const { wanted, refused, levelling } = sound(unquoted(text));
  return !refused && (wanted || levelling.wanted);
}

/** One question when the words ask for something and also turn it down. */
export function readContradiction(text = "") {
  const said = unquoted(text);
  const shape = shapes(said).find((entry) => entry.unclear || (entry.wanted && entry.refused));
  if (shape) return `Do you want a ${shape.aspect} version or not?`;
  const captions = weigh(said, CAPTION_WORDS), heard = sound(said);
  if (captions.unclear || (captions.wanted && captions.refused)) return "Do you want captions on this or not?";
  if (heard.unclear || (heard.wanted && heard.refused)) return "Should I clean up the sound or leave it as it was recorded?";
  const spared = readTimeRanges(said).find((range) => new RegExp(`${DONT}\\s+${MAYBE}(?:cut|trim|clip|remove|delete|touch)(?:\\s+(?:out|from|between|the\\s+part|the\\s+section))*\\s*$`, "i").test(said.slice(0, said.indexOf(range.said))));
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
    || shapes(source).some((entry) => entry.wanted || entry.refused) || readCaptions(source) !== null || readAudioCleanup(source) || sound(unquoted(source)).refused || readBrandKit(source) || readTighten(source);
  if (!change && !edge && !makes) return null;
  return { cut: reference ? numberOf(reference[1] ?? reference[2]) : null, change, edge };
}

export function readBrandKit(text = "") {
  return weigh(unquoted(text), /\bbrand(?:ing)?\s*(?:kit|preset|style|guide)?\b/).wanted;
}

/** "Remove dead air": close the pauses, keep the words. */
export function readTighten(text = "") {
  const said = unquoted(text), air = weighNuisance(said, /\bdead[- ]?air\b/), pauses = weigh(said, /\b(?:remove|cut|trim|close|delete|take\s+out|get\s+rid\s+of|tighten)\s+(?:up\s+)?(?:out\s+)?(?:all\s+)?(?:the\s+)?(?:long\s+|awkward\s+)?(?:silences?|silent\s+(?:parts?|bits?|gaps?)|pauses?|gaps?)\b/);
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
  if (!weigh(unquoted(text), /\b(?:teaser|trailer|sizzle(?:\s+reel)?)s?\b/).wanted) return null;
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
  const said = unquoted(text);
  return [...NOT_YET.filter(([, pattern]) => weigh(said, pattern).wanted).map(([name]) => name), ...(weigh(said, LEVELLING).refused ? ["keeping the original loudness"] : [])];
}

const WORKING = "process|render|export|edit|cut|work|analy[sz]|execut|queu";
const LATER = "(?:just\\s+)?(?:yet|for\\s+now|right\\s+now|now|at\\s+this\\s+point)";
const NOT_A_FINGER = new RegExp([
  "\\bno\\s+(?:processing|execution|analysis)\\b", "\\bnothing\\s+yet\\b", "[,;.]\\s*(?:but\\s+)?not\\s+yet\\b", `\\bwithout\\s+(?:processing|executing|analy[sz]ing|opening)\\b`,
  "\\bhold\\s+(?:off|fire|on)(?:\\s+a\\s+(?:sec(?:ond)?|minute|moment|bit))?\\s*(?:$|[.,;!?]|for\\s+now\\b|until\\s+(?:i|we)\\b)", `\\bhold\\s+off\\s+on\\s+(?:it|this|that|the\\s+(?:edit|video|job|work)|(?:${WORKING})\\w*)\\b`,
  `\\b${DONT}\\s+${MAYBE}(?:process|execute|analy[sz]e|probe|scan|inspect)\\b`,
  `\\b${DONT}\\s+${MAYBE}(?:start|begin)\\s+(?:any\\s+|the\\s+)?(?:${WORKING})\\w*\\b`,
  // "Don't start yet", "don't cut it for now", "don't do anything yet".
  `\\b${DONT}\\s+${MAYBE}(?:start|begin|run|launch|open|touch|do|read|look\\s+at|proceed|continue|go\\s+ahead|make|cut|edit|queue)(?:\\s+(?:with|on|it|this|that|any\\s?thing|any|the|video|footage|file|clip|job|edit|cut|work|part|of|(?:${WORKING})\\w*)){0,5}\\s+${LATER}\\b`,
  // Nothing after it: "but don't start." With more words it is about the picture.
  `\\b${DONT}\\s+${MAYBE}(?:start|begin|proceed|go\\s+ahead|do\\s+(?:it|this|any\\s?thing))\\s*(?:$|[.,;!?]|(?:until|before)\\s+(?:i|we)\\s+(?:say|confirm|approve|agree|ok|give|check|tell)\\b)`,
  "\\bask\\s+(?:me\\s+)?(?:first|before\\s+(?:you\\s+)?(?:start|begin|do|process|touch|run)\\w*)\\b",
].join("|"), "i");

/** "Do not process yet": not even a look at the file. "Show me the plan" may look. */
export function isStrictDraft(text = "") {
  return NOT_A_FINGER.test(unquoted(text));
}

/** Waiting for a yes: plan it, show it, render nothing. */
export function wantsApproval(text = "") {
  return /\b(?:wait\s+(?:for|until)|(?:un)?til)\s+(?:my\s+|i\s+)(?:ok(?:ay)?|go[- ]ahead|approv(?:al|e)|confirm(?:ation)?|say(?:\s+so)?)\b|\blet\s+me\s+(?:approve|review|check|see|confirm|look\s+at)\s+(?:it|this|that|the\s+(?:plan|cuts?|edit))\s+first\b|\b(?:check|confirm)\s+with\s+me\s+(?:first|before)\b|\bbefore\s+(?:you\s+)?(?:render|export)(?:ing)?\b/i.test(unquoted(text));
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
    refused: { aspects: shapes(said).filter((entry) => entry.refused).map((entry) => entry.aspect), audioCleanup: sound(unquoted(said)).refused },
    clarify: readContradiction(said),
    quality: readQuality(said),
    focus: readFocus(said),
    brand: readBrandKit(said),
    revision,
  };
}
