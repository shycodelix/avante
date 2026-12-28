/* ---------------------------------------------------------------------------
   Grounded creator briefs for Clipfarm video plans (R-401).

   Pure data in, draft data out. It reads only supplied/authorized local
   transcript and media identity, distinguishes source evidence from creative
   proposals, scores only evidenced criteria, and never renders, queues,
   uploads, posts, downloads or predicts CTR/revenue.
   --------------------------------------------------------------------------- */

import { frameTimeForClip, validatePlan } from "./edl.js";
import { hexRgb } from "./hex-rgb.js";

const CLICKBAIT_RE = /won'?t believe|shocking|guaranteed|free money|secret hack|you need to see|insane results|clickbait|miracle|will go viral/i;

const TITLE_ANGLES = [
  { angle: "practical-breakdown", suffix: ": a practical breakdown" },
  { angle: "question", suffix: ": what actually works?" },
  { angle: "tradeoff", suffix: ": the tradeoff to know" },
];
const normalize = (text) => text.trim().replace(/\s+/g, " ").toLowerCase();

function validCut(cut) {
  return !!cut && Number.isFinite(cut.start) && Number.isFinite(cut.end) && cut.start >= 0 && cut.start < cut.end;
}

function validLine(line) {
  return validCut(line) && typeof line.text === "string" && !!line.text.trim();
}

function cutEvidence(transcript, cut) {
  return (Array.isArray(transcript) ? transcript : [])
    .filter((line) => validLine(line) && line.start >= cut.start && line.end <= cut.end)
    .map(({ start, end, text }) => ({ start, end, text: text.trim() }))
    .sort((a, b) => a.start - b.start || a.end - b.end);
}

// A topic is only a framing hypothesis, not a factual assertion. Match the
// actual contiguous phrase, rather than unrelated words or a number prefix.
function topicEvidence(topic, lines) {
  const phrase = normalize(topic);
  if (!phrase) return [];
  const escaped = phrase.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
  const left = /^\d/.test(phrase) ? "(?<![\\p{L}\\p{N}\\p{M}_.,+-])" : "(?<![\\p{L}\\p{N}\\p{M}_])";
  const right = /\d$/.test(phrase) ? "(?![\\p{L}\\p{N}\\p{M}_]|[.,]\\d)" : "(?![\\p{L}\\p{N}\\p{M}_])";
  const pattern = new RegExp(left + escaped + right, "u");
  return lines.filter((line) => pattern.test(normalize(line.text)));
}

function citedStarts(lines) {
  return [...new Set(lines.map((line) => line.start))];
}

/** Support only complete supplied wording or one of the fixed editorial frames. */
export function validateTitleAgainstCut(title, { transcript, cut } = {}) {
  const text = typeof title === "string" ? title.trim() : "";
  if (!text) throw new Error("brief: title is empty");
  if (CLICKBAIT_RE.test(text)) throw new Error("brief: misleading clickbait title rejected");
  if (!validCut(cut)) throw new Error("brief: title check needs a valid cut");
  const lines = cutEvidence(transcript, cut);
  if (!lines.length) throw new Error("brief: title mismatch; no transcript evidence inside the cut");

  // Complete lines (optionally visibly quoted) preserve negation, qualifiers,
  // all quotes and numeric context; this verifies wording, not factual truth.
  const quotation = /^(?:"([\s\S]+)"|“([\s\S]+)”)$/.exec(text);
  const titleKey = normalize(text);
  const quotedWording = quotation ? normalize(quotation[1] ?? quotation[2]) : null;
  const exact = lines.filter((line) => [titleKey, quotedWording].includes(normalize(line.text)));
  if (exact.length) return { ok: true, sourceTimes: citedStarts(exact), evidenceStatus: "source-excerpt" };

  const angle = TITLE_ANGLES.find(({ suffix }) => titleKey.endsWith(suffix));
  if (angle) {
    const topic = titleKey.slice(0, -angle.suffix.length).trim();
    if (!/["“”]/.test(topic)) {
      const matches = topicEvidence(topic, lines);
      if (matches.length) {
        return { ok: true, sourceTimes: citedStarts(matches), evidenceStatus: "editorial-hypothesis" };
      }
    }
  }
  if (/["“”]/.test(text)) throw new Error("brief: unsupported or fabricated quote; use complete supplied transcript wording");
  throw new Error("brief: unsupported title mismatch; use complete cut evidence or an editorial frame");
}

function lineForTime(lines, at) {
  return lines.find((line) => at >= line.start && at < line.end) || lines.reduce((best, line) => {
    const distance = at < line.start ? line.start - at : at > line.end ? at - line.end : 0;
    return !best || distance < best.distance ? { line, distance } : best;
  }, null)?.line || lines[0];
}

function buildBeats(lines, cut) {
  const duration = cut.end - cut.start;
  // Keep actual cut boundaries. Rounding independent endpoints can collapse a
  // short span or push the last beat beyond the selected output window.
  const edges = [cut.start, ...[0.2, 0.5, 0.8].map((at) => cut.start + duration * at), cut.end];
  if (edges.some((at, index) => index > 0 && at <= edges[index - 1])) {
    throw new Error("brief: target duration too short for ordered beats");
  }
  const beats = ["hook", "context", "progression", "payoff"].map((kind, index) => {
    const start = edges[index];
    const end = edges[index + 1];
    const line = lineForTime(lines, (start + end) / 2);
    return {
      kind,
      start,
      end,
      status: "proposal",
      evidence: line.text,
      evidenceStatus: "source-excerpt-for-proposal",
      evidenceTiming: line.end > start && line.start < end ? "overlaps-proposed-beat" : "elsewhere-in-output-cut",
      sourceTimes: [line.start, line.end],
    };
  });
  const storyboard = beats.map((beat) => ({
    kind: beat.kind,
    start: beat.start,
    end: beat.end,
    line: beat.kind === "payoff"
      ? beat.evidence
      : beat.kind === "hook"
        ? `Open on: ${beat.evidence}`
        : `Continue: ${beat.evidence}`,
    evidence: beat.evidence,
    evidenceStatus: beat.evidenceStatus,
    evidenceTiming: beat.evidenceTiming,
    sourceTimes: [...beat.sourceTimes],
    status: "proposal",
  }));
  return { beats, storyboard };
}

function overlayFor(topic) {
  const words = topic.trim().split(/\s+/).filter(Boolean);
  const text = words.join(" ");
  return { text, words: words.length, chars: text.length, readable: words.length > 0 && words.length <= 6 && text.length <= 42 };
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validPublicUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

function normalizedSources(sources) {
  const map = new Map();
  const seen = new Set();
  for (const source of Array.isArray(sources) ? sources : []) {
    if (!source || typeof source !== "object" || typeof source.id !== "string") continue;
    const id = source.id.trim();
    if (!id) continue;
    if (seen.has(id)) {
      map.delete(id); // ambiguous references are not evidence
      continue;
    }
    seen.add(id);
    const label = typeof source.label === "string" ? source.label.trim() : "";
    if (!label || !validDate(source.observedOn)) continue;
    if (!["user-observation", "public-url", "example"].includes(source.kind)) continue;
    const url = source.kind === "public-url" ? source.url ?? label : null;
    if (source.kind === "public-url" && !validPublicUrl(url)) continue;
    map.set(id, {
      id, kind: source.kind, label, observedOn: source.observedOn,
      ...(url ? { url } : {}),
      status: source.kind === "example" ? "illustrative-only" : "supplied-not-independently-verified",
    });
  }
  return map;
}

function normalizeCriteria(criteria, sources) {
  const rows = (Array.isArray(criteria) ? criteria : []).map((criterion) => {
    const name = typeof criterion?.name === "string" ? criterion.name.trim() : "";
    const score = criterion?.score;
    const refs = Array.isArray(criterion?.sourceIds) ? criterion.sourceIds : [];
    const evidenced = name.length > 0 && Number.isFinite(score) && score >= 0 && score <= 5
      && refs.length > 0 && refs.every((id) => typeof id === "string" && sources.has(id) && sources.get(id).kind !== "example");
    return evidenced
      ? { name, score, status: "evidenced", evidenceStatus: "supplied-not-independently-verified", sourceIds: [...new Set(refs)] }
      : { name: name || "(unnamed criterion)", score: null, status: "unknown", sourceIds: [] };
  });
  const anyEvidenced = rows.some((row) => row.status === "evidenced");
  const allEvidenced = rows.length > 0 && rows.every((row) => row.status === "evidenced");
  const totalScore = allEvidenced ? rows.reduce((sum, row) => sum + row.score, 0) : null;
  const overallStatus = allEvidenced ? "evidenced" : anyEvidenced ? "partial-evidence" : "unknown";
  return { criteria: rows, totalScore, overallStatus };
}


const TEASER_FPS = new Set([24, 25, 30, 50, 60]);
const CREATIVE_CTA = new Set(["Learn more", "See the full story", "Explore the project"]);

// The frame grid is the declared output cadence applied to source seconds,
// not observed/decoded source frames. No arbitrary retime or skipped material.
function teaserFrame(seconds, fps) {
  const frames = seconds * fps;
  const rounded = Math.round(frames);
  if (!Number.isSafeInteger(rounded) || rounded < 0 || Math.abs(frames - rounded) > 1e-7) {
    throw new Error("brief: launch teaser requires frame-aligned source and target times");
  }
  return rounded;
}

function strictId(id) {
  return typeof id === "string" && id.length > 0 && id.length <= 128 && id.trim() === id;
}

function authorizedBriefAsset(media) {
  const asset = media?.asset;
  if (typeof asset !== "string" || asset.trim() !== asset) return false;
  const local = /^(?:\/(?!\/)|[A-Za-z]:[\\\/])/.test(asset) && !/[\x00-\x1f]/.test(asset);
  const fixture = /^fixture:\/\/[^\s]+$/.test(asset);
  return local && media.authorization === "authorized-local" || fixture && media.authorization === "synthetic-fixture";
}

/** One already-selected contiguous cut, with caller-supplied original cues. */
function buildLaunchTeaser(input, cut, overlay, lines) {
  const config = input.launchTeaser;
  const asset = input.media.asset;
  const clipId = input.cut.id;
  if (!config || !TEASER_FPS.has(config.fps) || !strictId(clipId) ||
      Object.keys(config).some(key => !["fps", "shots", "cta"].includes(key)) ||
      Object.keys(input.cut).some(key => !["id", "start", "end"].includes(key))) {
    throw new Error("brief: launch teaser needs an explicit output fps and selected clip id");
  }
  if (!authorizedBriefAsset(input.media)) {
    throw new Error("brief: launch teaser needs supplied authorized local media or a synthetic fixture; a reference URL is not source");
  }
  if (input.exportPath != null) throw new Error("brief: launch teaser proposal cannot select an export path");
  if (input.targetDurationSeconds > input.cut.end - cut.start + 1e-9) {
    throw new Error("brief: launch teaser target exceeds selected cut");
  }
  const fps = config.fps;
  const firstFrame = teaserFrame(cut.start, fps);
  const lastFrame = teaserFrame(cut.end, fps);
  const totalFrames = teaserFrame(input.targetDurationSeconds, fps);
  if (lastFrame - firstFrame !== totalFrames || !Array.isArray(config.shots) || config.shots.length < 4 || config.shots.length > 120) {
    throw new Error("brief: launch teaser requires a contiguous frame-exact hook, contrast shots and final hold");
  }
  const ids = new Set();
  const cues = new Set();
  let nextFrame = firstFrame;
  const shots = config.shots.map((shot, index) => {
    const { id, clipId: sourceClipId, asset: shotAsset, sourceStartFrame, sourceEndFrame, visualCue } = shot || {};
    const cue = typeof visualCue === "string" ? normalize(visualCue) : "";
    if (Object.keys(shot || {}).some(key => !["id", "clipId", "asset", "sourceStartFrame", "sourceEndFrame", "visualCue"].includes(key)) ||
        !strictId(id) || ids.has(id) || sourceClipId !== clipId || shotAsset !== asset ||
        cue.length < 3 || cue.length > 160 || cues.has(cue)) {
      throw new Error("brief: launch teaser needs distinct shot ids/cues and matching source identity");
    }
    if (!Number.isSafeInteger(sourceStartFrame) || !Number.isSafeInteger(sourceEndFrame) ||
        sourceStartFrame !== nextFrame || sourceEndFrame <= sourceStartFrame || sourceEndFrame > lastFrame) {
      throw new Error("brief: launch teaser shots must partition the effective cut without gaps or overlap");
    }
    const role = index === 0 ? "hook" : index === config.shots.length - 1 ? "hold" : "contrast";
    const frames = sourceEndFrame - sourceStartFrame;
    if ((role === "hook" && frames > fps) || (role === "contrast" && frames >= fps) || (role === "hold" && frames < fps)) {
      throw new Error("brief: launch teaser requires compact hook/contrast shots and at least a one-second final hold");
    }
    ids.add(id);
    cues.add(cue);
    nextFrame = sourceEndFrame;
    const timelineStartFrame = sourceStartFrame - firstFrame;
    const timelineEndFrame = sourceEndFrame - firstFrame;
    return {
      id, asset, clipId, role, sourceStartFrame, sourceEndFrame, timelineStartFrame, timelineEndFrame,
      sourceIn: sourceStartFrame / fps, sourceOut: sourceEndFrame / fps,
      timelineIn: timelineStartFrame / fps, timelineOut: timelineEndFrame / fps,
      visualCue: visualCue.trim(), visualEvidenceStatus: "supplied-not-independently-verified",
      transitionProposal: index === 0 ? "none" : "hard-cut", status: "proposal",
    };
  });
  // The validated integer endpoints are authoritative. Reconstructed seconds
  // can differ from start + duration by an insignificant floating-point rounding step.
  if (nextFrame !== lastFrame) {
    throw new Error("brief: launch teaser shots do not cover only the effective cut");
  }
  // Reuse EDL validation, but retain the stricter frame, identity and partition checks above.
  const edl = { shots };
  const checked = validatePlan(edl, { sourceDuration: input.sourceDuration, timelineDuration: input.targetDurationSeconds });
  if (checked.cuts !== shots.length) throw new Error("brief: launch teaser EDL shot count mismatch");

  const thumb = input.thumbnail;
  const selectedShot = shots.find(shot => shot.id === thumb.shotId);
  if (!selectedShot || thumb.clipId !== clipId) throw new Error("brief: launch teaser thumbnail must name the selected source clip and shot");
  const absolute = thumb.timeAxis === "source" ? thumb.sourceTime : cut.start + thumb.sourceTime;
  try {
    frameTimeForClip({ source: { path: asset }, media: { duration: input.sourceDuration }, clips: [{ id: selectedShot.id, start: selectedShot.sourceIn, end: selectedShot.sourceOut }] }, {
      clipId: selectedShot.id, asset: thumb.asset, sourceTime: absolute, timeAxis: "source",
    });
  } catch {
    throw new Error("brief: launch teaser thumbnail is outside the selected shot");
  }
  const choice = config.cta;
  const ctaText = typeof choice?.text === "string" ? choice.text.trim() : "";
  const ctaOverlay = overlayFor(ctaText);
  if (!ctaOverlay.readable || !["source", "creative"].includes(choice?.evidence)) {
    throw new Error("brief: launch teaser CTA needs short text and explicit evidence type");
  }
  const ctaEvidence = choice.evidence === "source"
    ? validateTitleAgainstCut(ctaText, { transcript: input.transcript, cut })
    : CREATIVE_CTA.has(ctaText) ? { evidenceStatus: "creative-proposal", sourceTimes: [] } : null;
  if (!ctaEvidence) throw new Error("brief: launch teaser creative CTA must be neutral and non-factual");

  return {
    status: "proposal", fps, totalFrames, frameGrid: "declared-output-cadence-not-observed-source-frames",
    shots,
    textProposals: [
      { role: "focal-title", shotId: shots[0].id, text: overlay.text, sourceTimes: citedStarts(topicEvidence(overlay.text, lines)), evidenceStatus: "editorial-hypothesis", motion: "selective-title-entrance", status: "proposal" },
      { role: "final-cta", shotId: shots.at(-1).id, text: ctaText, motion: "stable-hold", ...ctaEvidence, status: "proposal" },
    ],
    cta: { text: ctaText, ...ctaEvidence, status: "proposal" },
    typographyProposal: "short safe-zone text, clean negative space; review before rendering",
    captionsBurnedIn: null, rendered: false,
    note: "Original editorial proposal only; cues are supplied descriptions, not verified frames or rendered effects.",
  };
}


const SERIES_ROLES = ["episode", "hero", "headline", "context", "captions", "disclosure"];
const SERIES_SAFE = { "9:16": [100, 80, 900, 840], "16:9": [80, 80, 920, 920] };
const SERIES_LAYOUT = {
  "9:16": [[100,80,800,60],[100,150,800,300],[100,465,800,120],[100,600,800,60],[100,675,800,75],[100,765,800,65]],
  "16:9": [[80,80,840,80],[80,180,420,480],[520,180,400,200],[520,400,400,260],[80,680,840,100],[80,800,840,100]],
};
const SERIES_PALETTE = { foreground: "#f5f5f5", background: "#181a20", accent: "#687c8c" };
function seriesRecord(value, keys, field) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => !keys.includes(key))) throw new Error("brief: invalid series "+field);
  return value;
}
function seriesId(value) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,63}$/.test(value);
}
function seriesText(value, max, field) {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > max || /[\x00-\x1f\x7f]/.test(value)) {
    throw new Error("brief: invalid series "+field+" text");
  }
  return value;
}
function luminance(hex) {
  const { red, green, blue } = hexRgb(hex);
  const channels = [red, green, blue].map((v) => v / 255)
    .map(c => c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4);
  return channels[0]*0.2126 + channels[1]*0.7152 + channels[2]*0.0722;
}
function seriesLayout(aspect, supplied) {
  const defaults = Object.fromEntries(SERIES_ROLES.map((role,i) => {
    const [x,y,w,h] = SERIES_LAYOUT[aspect][i];
    return [role,{x,y,w,h}];
  }));
  const layout = supplied === undefined ? defaults : seriesRecord(supplied,SERIES_ROLES,"layout");
  const [left,top,right,bottom] = SERIES_SAFE[aspect];
  const result = {};
  for (const role of SERIES_ROLES) {
    const {x,y,w,h} = seriesRecord(layout[role],["x","y","w","h"],"layout slot");
    if (![x,y,w,h].every(Number.isSafeInteger) || w < 120 || h < 40 || x < left || y < top || x+w > right || y+h > bottom) {
      throw new Error("brief: series layout slot outside safe bounds or too small");
    }
    for (const other of Object.values(result)) {
      if (x < other.x+other.w && x+w > other.x && y < other.y+other.h && y+h > other.y) throw new Error("brief: series layout slots overlap");
    }
    result[role] = {x,y,w,h};
  }
  return result;
}
function seriesTokens(input) {
  const kit = seriesRecord(input,["seriesId","brandId","version","palette","typeFamily","layouts"],"kit");
  if (!seriesId(kit.seriesId) || !seriesId(kit.brandId) || !Number.isSafeInteger(kit.version) || kit.version < 1 || kit.version > 9999) throw new Error("brief: invalid series/brand ID or version");
  const palette = kit.palette === undefined ? SERIES_PALETTE : seriesRecord(kit.palette,["foreground","background","accent"],"palette");
  if (!["foreground","background","accent"].every(key => typeof palette[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(palette[key]))) throw new Error("brief: series palette needs opaque hex colors");
  const [light,dark] = [luminance(palette.foreground),luminance(palette.background)].sort((a,b)=>b-a);
  const contrastRatio = (light+0.05)/(dark+0.05);
  if (contrastRatio < 4.5) throw new Error("brief: series text panel contrast must be at least 4.5:1");
  const family = kit.typeFamily === undefined ? "sans" : kit.typeFamily;
  if (!["sans","serif","mono"].includes(family)) throw new Error("brief: invalid series type family token");
  const layouts = kit.layouts === undefined ? {} : seriesRecord(kit.layouts,["9:16","16:9"],"layouts");
  return {
    seriesId:kit.seriesId,brandId:kit.brandId,version:kit.version,
    palette:Object.fromEntries(["foreground","background","accent"].map(key=>[key,palette[key].toLowerCase()])),
    typeFamily:family,typeScale:{episode:1,headline:1.5,context:1,captions:1,disclosure:1},
    tokenStatus:kit.palette === undefined || kit.typeFamily === undefined ? "neutral-proposal" : "user-supplied-proposal",
    contrastRatio, textPanel:"opaque-solid", accentRole:"decorative-only",
    layouts:Object.fromEntries(Object.keys(SERIES_SAFE).map(aspect=>[aspect,seriesLayout(aspect,layouts[aspect])])),
    layoutUnits:"normalized-0-1000", note:"Proposed geometric safe zones and text-panel contrast only; no rendered or platform-certified layout.",
  };
}
function seriesSponsor(raw) {
  const item = raw === undefined ? {status:"unknown"} : seriesRecord(raw,["status","name","disclosure"],"sponsor");
  if (!["unknown","none","paid"].includes(item.status)) throw new Error("brief: invalid series sponsor status");
  if (item.status === "paid") {
    const name = seriesText(item.name,40,"sponsor name");
    if (item.disclosure !== "Paid sponsorship: "+name) throw new Error("brief: paid series sponsor requires explicit matching disclosure");
    return {status:"paid",name,disclosure:item.disclosure,evidenceStatus:"user-supplied-not-independently-verified"};
  }
  if (item.name !== undefined || item.disclosure !== undefined) throw new Error("brief: unknown or none series sponsor cannot assert a name or disclosure");
  return {status:item.status,name:null,disclosure:null,evidenceStatus:item.status === "unknown" ? "unknown" : "user-supplied-not-independently-verified"};
}
function seriesField(text, input, cut, max, role) {
  const value = seriesText(text,max,role);
  const checked = validateTitleAgainstCut(value,{transcript:input.transcript,cut});
  const lines = cutEvidence(input.transcript,cut);
  const quotation = /^(?:"([\s\S]+)"|“([\s\S]+)”)$/.exec(value);
  const fullKey = normalize(value);
  const key = normalize(quotation ? quotation[1] ?? quotation[2] : value);
  const angle = TITLE_ANGLES.find(({suffix})=>key.endsWith(suffix));
  const cited = checked.evidenceStatus === "source-excerpt" ? lines.filter(line=>[fullKey,key].includes(normalize(line.text)))
    : topicEvidence(key.slice(0,-angle.suffix.length).trim(),lines);
  if (!cited.length) throw new Error("brief: series text lacks source evidence");
  return {text:value,evidenceStatus:checked.evidenceStatus,status:"proposal",
    evidence:cited.map(({start,end})=>({assetId:input.media.id,asset:input.media.asset,start,end}))};
}
function seriesCalendar(raw,input) {
  if (raw === undefined) return null;
  const draft = seriesRecord(raw,["day","topic","assetIds"],"calendar context");
  if (!Number.isSafeInteger(draft.day) || draft.day < 1 || draft.day > 28 || draft.topic !== input.topic ||
      !Array.isArray(draft.assetIds) || draft.assetIds.length !== 1 || draft.assetIds[0] !== input.media.id) {
    throw new Error("brief: series calendar context must match its episode topic and asset");
  }
  return {day:draft.day,topic:draft.topic,assetIds:[...draft.assetIds],status:"supplied-draft-context-only"};
}
/** One bounded, explicitly supplied series batch; no saved state or media I/O. */
function buildSeriesKit(input) {
  seriesRecord(input,["recipe","seriesKit","episodes"],"request");
  const kit = seriesTokens(input.seriesKit);
  if (!Array.isArray(input.episodes) || input.episodes.length < 2 || input.episodes.length > 8) throw new Error("brief: series requires 2–8 episodes");
  const episodeIds = new Set(), numbers = new Set(), assets = new Set(), mediaIds = new Set();
  const episodes = input.episodes.map(raw => {
    const episode = seriesRecord(raw,["episodeId","episodeNumber","aspect","brief","packaging","calendar"],"episode");
    const {episodeId,episodeNumber,aspect,brief} = episode;
    if (!seriesId(episodeId) || episodeIds.has(episodeId) || !Number.isSafeInteger(episodeNumber) || episodeNumber < 1 || episodeNumber > 9999 || numbers.has(episodeNumber)) throw new Error("brief: invalid or duplicate series episode ID/number");
    if (!Object.hasOwn(SERIES_SAFE,aspect) || !["9:16","16:9"].includes(aspect)) throw new Error("brief: invalid series aspect");
    if (!brief || typeof brief !== "object" || brief.recipe !== undefined || brief.seriesKit !== undefined || brief.launchTeaser !== undefined) throw new Error("brief: nested series episode recipe is not supported");
    if (brief.exportPath != null) throw new Error("brief: series draft cannot select an export path");
    seriesRecord(brief,["format","topic","sourceDuration","targetDurationSeconds","cut","media","transcript","thumbnail","titles","platform","sources","criteria","brand","exportPath"],"episode brief");
    const media = seriesRecord(brief.media,["id","asset","authorization"],"media source");
    if (!seriesId(media.id) || !authorizedBriefAsset(media) || /[\x00-\x1f\x7f]/.test(media.asset) || mediaIds.has(media.id) || assets.has(media.asset)) throw new Error("brief: series episodes need distinct authorized media IDs/assets");
    if (!Array.isArray(brief.transcript) || brief.transcript.length === 0 || brief.transcript.length > 256 || brief.transcript.some(line=>line?.asset!==media.asset || line.assetId!==media.id || typeof line.text!=="string" || line.text.length>2000) || brief.thumbnail?.asset!==media.asset) throw new Error("brief: series episode evidence/thumbnail must match the supplied asset ID");
    for (const field of ["titles","sources","criteria"]) {
      if (brief[field] !== undefined && (!Array.isArray(brief[field]) || brief[field].length > 32)) throw new Error("brief: series episode "+field+" exceeds draft bounds");
    }
    const draft = buildCreatorBrief(brief);
    const packaging = episode.packaging === undefined ? {} : seriesRecord(episode.packaging,["headline","context","sponsor"],"packaging");
    const cut = draft.source.cut;
    const headline = seriesField(packaging.headline ?? draft.titles[0].text,brief,cut,80,"headline");
    const context = packaging.context === undefined ? null : seriesField(packaging.context,brief,cut,100,"context");
    episodeIds.add(episodeId);numbers.add(episodeNumber);assets.add(media.asset);mediaIds.add(media.id);
    return {episodeId,episodeNumber,aspect,brief:draft,layout:kit.layouts[aspect],
      packaging:{headline,context,sponsor:seriesSponsor(packaging.sponsor),hero:{...draft.thumbnail.selectedFrame,assetId:media.id},
        captions:{status:"reserved-slot-not-rendered"},status:"proposal"},
      calendar:seriesCalendar(episode.calendar,brief)};
  });
  return {status:"draft",kind:"creator-series-brief",version:1,recipe:"series-kit",seriesKit:kit,
    continuityScope:"this-request-only",episodes,predictions:[],queueEntries:0,rendered:false,uploaded:false,posted:false,
    noNewChannel:true,noPaidProvider:true,noAutomaticPosting:true,trainingClaim:false,exportPath:null,
    exportNote:"series draft only; no persistent episode registry, export requires an explicit authorized edit"};
}

// R-494 uses a deliberately closed schema. Unknown edit/export directives
// must not be silently ignored in a request to preserve all supplied speech.
function speechRecord(value, keys, field) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) {
    throw new Error("brief: speech-lock invalid " + field);
  }
  return value;
}
function speechRequire(ok, field) {
  if (!ok) throw new Error("brief: speech-lock " + field);
}
// Keep the existing SDK/browser module graph free of Node-only imports.
// Only an explicit local speech-lock invocation needs a synchronous SHA-256.
function speechDigest(value) {
  const runtime = globalThis.process;
  const crypto = runtime?.versions?.node && typeof runtime.getBuiltinModule === "function"
    ? runtime.getBuiltinModule("node:crypto") : null;
  speechRequire(typeof crypto?.createHash === "function", "draft receipts require the Node 22+ local CLI runtime");
  return crypto.createHash("sha256").update(JSON.stringify(value), "utf8").digest("hex");
}
const speechMs = value => Number.isSafeInteger(value) && value >= 0 && value <= 86_400_000;
const speechSpan = value => speechMs(value.startMs) && speechMs(value.endMs) && value.startMs < value.endMs;
const captionLayoutText = text => text.replace(/[ \t\r\n]+/g, " ").replace(/^ | $/g, "");
const speechText = (text, max) => typeof text === "string" && text.length > 0 && text.length <= max &&
  text.isWellFormed() && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text);

/** A caller-attested transcript proposal. No source read, ASR or audio check. */
function buildSpeechLock(input) {
  speechRecord(input, ["recipe", "media", "sourceDurationMs", "cut", "transcript", "proposal"], "request (draft only)");
  const media = speechRecord(input.media, ["asset", "authorization", "sourceId", "clipId", "sha256"], "source identity");
  const { asset, authorization, sourceId, clipId, sha256 } = media;
  speechRequire(seriesId(sourceId) && seriesId(clipId) && typeof sha256 === "string" &&
    /^[a-f0-9]{64}$/.test(sha256) && authorizedBriefAsset(media) && speechText(asset, 4096) &&
    !/[\x00-\x1f\x7f]/.test(asset), "requires an authorized local source, clip ID and SHA-256");
  const { startMs, endMs } = speechRecord(input.cut, ["startMs", "endMs"], "selection");
  const sourceDurationMs = input.sourceDurationMs;
  speechRequire(speechSpan(input.cut) && speechMs(sourceDurationMs) && endMs <= sourceDurationMs, "selection must be a bounded whole-millisecond source span");
  const cut = { startMs, endMs }, durationMs = endMs - startMs;
  const source = { asset, authorization, sourceId, clipId, sha256, sourceDurationMs, cut,
    status: "supplied-not-independently-verified", bytesUntouched: true };
  const matchesSource = part => part.sourceId === sourceId && part.clipId === clipId && part.sha256 === sha256;
  const transcript = speechRecord(input.transcript, ["sourceId", "clipId", "sha256", "reviewed", "complete", "cues"], "transcript");
  speechRequire(matchesSource(transcript) && transcript.reviewed === true && transcript.complete === true,
    "requires a caller-reviewed complete transcript bound to this source");
  speechRequire(Array.isArray(transcript.cues) && transcript.cues.length > 0 && transcript.cues.length <= 256,
    "requires 1–256 ordered cues");
  const ids = new Set();
  function claimId(id) {
    speechRequire(seriesId(id) && !ids.has(id), "invalid or duplicate cue/token ID");
    ids.add(id);
  }
  let previousCueEnd = startMs, tokenCount = 0;
  const cues = Array.from(transcript.cues, raw => {
    const cue = speechRecord(raw, ["id", "startMs", "endMs", "tokens"], "cue");
    claimId(cue.id);
    speechRequire(speechSpan(cue) && cue.startMs >= previousCueEnd && cue.endMs <= endMs,
      "cues must not reverse, overlap or leave the selection");
    speechRequire(Array.isArray(cue.tokens) && cue.tokens.length > 0 &&
      (tokenCount += cue.tokens.length) <= 4096, "requires 1–4096 total tokens");
    let previousTokenEnd = cue.startMs;
    const tokens = Array.from(cue.tokens, rawToken => {
      const token = speechRecord(rawToken, ["id", "startMs", "endMs", "text"], "token");
      claimId(token.id);
      speechRequire(speechSpan(token) && token.startMs >= previousTokenEnd && token.endMs <= cue.endMs,
        "tokens must not reverse, overlap or leave their cue");
      speechRequire(speechText(token.text, 256) && !/[ \t\r\n]/.test(token.text),
        "each token needs literal non-layout-whitespace text");
      previousTokenEnd = token.endMs;
      return { id: token.id, startMs: token.startMs, endMs: token.endMs, text: token.text };
    });
    speechRequire(tokens[0].startMs === cue.startMs && previousTokenEnd === cue.endMs, "unknown cue edge");
    previousCueEnd = cue.endMs;
    return { id: cue.id, startMs: cue.startMs, endMs: cue.endMs, tokens };
  });
  speechRequire(cues[0].startMs === startMs && previousCueEnd === endMs, "unknown speech selection edge");

  const proposal = speechRecord(input.proposal, ["sourceId", "clipId", "sha256", "visual", "audio", "captions"], "proposal");
  speechRequire(matchesSource(proposal), "proposal source mismatch");
  speechRequire(["framing", "grade", "layout", "framing-and-grade"].includes(proposal.visual), "requires an original visual-only treatment");
  const audio = speechRecord(proposal.audio, ["mode", "sourceStartMs", "sourceEndMs", "timelineStartMs", "timelineEndMs"], "audio intent");
  speechRequire(audio.mode === "unchanged" && audio.sourceStartMs === startMs && audio.sourceEndMs === endMs &&
    audio.timelineStartMs === 0 && audio.timelineEndMs === durationMs, "audio intent must preserve the one contiguous source span and duration");
  const lockedAudio = { mode: "unchanged", sourceStartMs: startMs, sourceEndMs: endMs, timelineStartMs: 0, timelineEndMs: durationMs };
  speechRequire(Array.isArray(proposal.captions) && proposal.captions.length === cues.length, "caption cue count mismatch");
  const captions = Array.from(proposal.captions, (raw, index) => {
    const card = speechRecord(raw, ["id", "startMs", "endMs", "tokenIds", "text"], "caption cue");
    const cue = cues[index], tokenIds = cue.tokens.map(token => token.id);
    speechRequire(card.id === cue.id && card.startMs === cue.startMs && card.endMs === cue.endMs &&
      Array.isArray(card.tokenIds) && card.tokenIds.length === tokenIds.length &&
      tokenIds.every((id, i) => card.tokenIds[i] === id), "caption cue/token identity, time or order mismatch");
    const literal = cue.tokens.map(token => token.text).join(" ");
    speechRequire(speechText(card.text, 65_536) && captionLayoutText(card.text) === literal,
      "caption changes supplied speech (only ASCII layout whitespace can change)");
    return { id: cue.id, startMs: cue.startMs, endMs: cue.endMs, tokenIds, text: card.text };
  });
  // Authoring intent, not a runnable export. The same EDL validator guards
  // source/timeline bounds; the exact integer-ms contract above is stronger.
  const edl = { shots: [{ id: clipId, sourceIn: startMs / 1000, sourceOut: endMs / 1000,
    timelineIn: 0, timelineOut: durationMs / 1000, visual: proposal.visual }],
    audio: lockedAudio };
  validatePlan(edl, { sourceDuration: sourceDurationMs / 1000, timelineDuration: durationMs / 1000 });
  const transcriptSha256 = speechDigest({ schema: "speech-lock-transcript-v1", source, reviewed: true, complete: true, cues });
  const manifestSha256 = speechDigest({ schema: "speech-lock-draft-v1", transcriptSha256, audio: lockedAudio, captions, visual: proposal.visual });
  return { status: "draft", kind: "creator-brief", version: 1, recipe: "speech-lock", source,
    speechLock: { sequenceMatch: true, evidence: "caller-supplied transcript, not independent audio/ASR verification",
      transcriptSha256, manifestSha256, cues, captions, audio: lockedAudio,
      whitespacePolicy: "ASCII space, tab, CR and LF wrapping only; preserve every other codepoint",
      storyboard: { before: "original supplied source framing", proposed: proposal.visual, status: "proposal, not rendered" },
      edl, audioVerified: false, captionsBurnedIn: null },
    queueEntries: 0, rendered: false, uploaded: false, posted: false, exportPath: null,
    exportNote: "speech-lock proposal, not rendered; source digest supplied, not checked against media; no export" };
}

const EXPERIMENT_KEYS = ["id", "variable", "evaluatedOn", "minimumImpressions", "minimumLift", "baselineEstimator", "uncertainty", "metric", "observations", "baseline"];
const EXPERIMENT_METRIC_KEYS = ["name", "unit", "per", "maxOncePerImpression"];
const EXPERIMENT_DISTRIBUTION_KEYS = ["mode", "changedAtHour", "stableThroughWindow"];
const EXPERIMENT_ROW_KEYS = ["observationId", "sourceId", "variant", "asset", "cut", "publishedOn", "observedOn", "windowHours", "creator", "account", "platform", "format", "audience", "distribution", "metric", "numerator", "impressions", "plays"];
const EXPERIMENT_BASELINE_KEYS = EXPERIMENT_ROW_KEYS.filter((key) => key !== "variant");
const EXPERIMENT_SCOPE_FIELDS = ["creator", "account", "platform", "format", "audience"];

function expText(value, max) {
  return typeof value === "string" && value.length > 0 && value.length <= max && value.trim() === value && !/[\x00-\x1f\x7f]/.test(value) ? value : null;
}
function expClosed(value, keys) {
  return !!value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).every((key) => keys.includes(key));
}
function expMetric(raw) {
  if (!expClosed(raw, EXPERIMENT_METRIC_KEYS)) return null;
  const name = expText(raw.name, 64);
  if (!name || raw.unit !== "unique-qualifying-response" || raw.per !== "comparable-impression" || raw.maxOncePerImpression !== true) return null;
  return { name, unit: raw.unit, per: raw.per, maxOncePerImpression: true };
}
function expWilson95(numerator, impressions) {
  const z = 1.96, n = impressions, p = numerator / n, z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { low: Math.max(0, center - half), high: Math.min(1, center + half) };
}
function expDistribution(raw) {
  if (!expClosed(raw, EXPERIMENT_DISTRIBUTION_KEYS)) return { status: "invalid" };
  const mode = expText(raw.mode, 64);
  if (!mode) return { status: "invalid" };
  if (mode.toLowerCase() === "unknown" || raw.changedAtHour !== null || raw.stableThroughWindow !== true) return { status: "not-comparable" };
  return { status: "ok", mode };
}
function expSortRows(rows) {
  const key = (row) => `${typeof row?.observationId === "string" ? row.observationId : ""}|${typeof row?.sourceId === "string" ? row.sourceId : ""}|${typeof row?.variant === "string" ? row.variant : ""}|${JSON.stringify(row)}`;
  return [...rows].sort((a, b) => key(a).localeCompare(key(b)));
}
function expReadRow(raw, kind, brief, declaredMetric, declaredLabels, minimumImpressions, evaluatedMs) {
  const out = {
    observationId: null, sourceId: null, variant: null, asset: null, cut: null,
    publishedOn: null, observedOn: null, windowHours: null, creator: null, account: null,
    platform: null, format: null, audience: null, distribution: null, metric: null,
    numerator: null, impressions: null, plays: null, rate: null, interval95: null,
  };
  const errors = [], add = (code) => { if (!errors.includes(code)) errors.push(code); };
  const keys = kind === "variant" ? EXPERIMENT_ROW_KEYS : EXPERIMENT_BASELINE_KEYS;
  if (!expClosed(raw, keys)) add("invalid-row");
  const data = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  if (!seriesId(data.observationId)) add("invalid-observation-id"); else out.observationId = data.observationId;
  if (!seriesId(data.sourceId)) add("invalid-source-id"); else out.sourceId = data.sourceId;
  if (kind === "variant") {
    if (!declaredLabels.includes(data.variant)) add("invalid-variant"); else out.variant = data.variant;
  }
  const asset = expText(data.asset, 512);
  if (!asset || /^https?:\/\//i.test(asset)) add("invalid-asset"); else out.asset = asset;
  if (!expClosed(data.cut, ["start", "end"]) || !Number.isFinite(data.cut?.start) || !Number.isFinite(data.cut?.end) || data.cut.start < 0 || data.cut.start >= data.cut.end) add("invalid-cut");
  else out.cut = { start: data.cut.start, end: data.cut.end };
  if (kind === "variant" && out.asset && out.cut && (out.asset !== brief.source.asset || out.cut.start !== brief.source.cut.start || out.cut.end !== brief.source.cut.end)) add("source-binding-mismatch");
  if (!validDate(data.publishedOn) || !validDate(data.observedOn)) add("invalid-date");
  else { out.publishedOn = data.publishedOn; out.observedOn = data.observedOn; }
  if (!Number.isSafeInteger(data.windowHours) || data.windowHours <= 0 || data.windowHours > 8760) add("invalid-window-hours"); else out.windowHours = data.windowHours;
  if (out.publishedOn && out.observedOn && out.windowHours !== null) {
    const published = Date.parse(`${out.publishedOn}T00:00:00.000Z`), observed = Date.parse(`${out.observedOn}T00:00:00.000Z`);
    const windowEnd = published + out.windowHours * 3600000;
    if (windowEnd > observed) add("window-incomplete");
    if (evaluatedMs !== null && (published > evaluatedMs || observed > evaluatedMs || windowEnd > evaluatedMs)) add("window-future");
  }
  for (const field of EXPERIMENT_SCOPE_FIELDS) {
    const value = expText(data[field], 64);
    if (!value) add("scope-mismatch"); else out[field] = value;
  }
  if ((out.platform && (brief.platform === "unknown" || out.platform !== brief.platform)) || (out.format && (brief.format === "unknown" || out.format !== brief.format))) add("scope-mismatch");
  const distribution = expDistribution(data.distribution);
  if (distribution.status === "invalid") add("invalid-distribution");
  else if (distribution.status !== "ok") add("distribution-not-comparable");
  else out.distribution = distribution.mode;
  const metric = expMetric(data.metric);
  if (!metric) add("invalid-metric");
  else {
    if (!declaredMetric || metric.name !== declaredMetric.name || metric.unit !== declaredMetric.unit || metric.per !== declaredMetric.per || metric.maxOncePerImpression !== declaredMetric.maxOncePerImpression) add("metric-mismatch");
    out.metric = metric;
  }
  if (!Object.hasOwn(data, "impressions") || data.impressions === undefined) add("missing-impressions");
  else if (!Number.isSafeInteger(data.impressions) || data.impressions <= 0) add("invalid-impressions");
  else out.impressions = data.impressions;
  if (!Number.isSafeInteger(data.numerator) || data.numerator < 0) add("invalid-numerator");
  else {
    out.numerator = data.numerator;
    if (out.impressions !== null && data.numerator > out.impressions) add("invalid-numerator");
  }
  if (data.plays !== undefined) {
    if (!Number.isSafeInteger(data.plays) || data.plays < 0) add("invalid-plays"); else out.plays = data.plays;
  }
  if (out.impressions !== null && out.numerator !== null && out.numerator <= out.impressions) {
    out.rate = out.numerator / out.impressions;
    out.interval95 = expWilson95(out.numerator, out.impressions);
  }
  if (out.impressions !== null && minimumImpressions !== null && out.impressions < minimumImpressions) add("insufficient-impressions");
  return { out, errors };
}

/** Review-only evaluation of owner-supplied trial rows for a declared A/B hypothesis. */
function evaluateTrialExperiment(experiment, brief) {
  const reasons = [], add = (code) => { if (!reasons.includes(code)) reasons.push(code); };
  const hypothesis = Array.isArray(brief.abHypotheses) ? brief.abHypotheses[0] : null;
  const declaredVariable = typeof hypothesis?.variable === "string" ? hypothesis.variable : null;
  const declaredLabels = Array.isArray(hypothesis?.variants) ? hypothesis.variants.map((entry) => entry?.label).filter((label) => typeof label === "string") : [];
  const raw = expClosed(experiment, EXPERIMENT_KEYS) ? experiment : (experiment && typeof experiment === "object" && !Array.isArray(experiment) ? experiment : null);
  if (!raw) add("invalid-experiment");
  else if (Object.keys(raw).some((key) => !EXPERIMENT_KEYS.includes(key))) add("invalid-experiment-field");
  const data = raw || {};
  const experimentId = seriesId(data.id) ? data.id : (add("invalid-experiment-id"), null);
  if (!hypothesis || declaredLabels.length < 2) add("missing-declared-hypothesis");
  if (typeof data.variable !== "string" || data.variable !== declaredVariable) add("unapproved-variable");
  const evaluatedMs = validDate(data.evaluatedOn) ? Date.parse(`${data.evaluatedOn}T00:00:00.000Z`) : (add("invalid-evaluated-date"), null);
  const minimumImpressions = Number.isSafeInteger(data.minimumImpressions) && data.minimumImpressions > 0 ? data.minimumImpressions : (add("invalid-minimum-impressions"), null);
  const minimumLift = Number.isFinite(data.minimumLift) && data.minimumLift > 0 && data.minimumLift <= 100 ? data.minimumLift : (add("invalid-minimum-lift"), null);
  if (data.baselineEstimator !== "median") add("unsupported-baseline-estimator");
  if (data.uncertainty !== "wilson-95-nonoverlap") add("unsupported-uncertainty-gate");
  const declaredMetric = expMetric(data.metric);
  if (!declaredMetric) add("invalid-metric");
  const observationInput = Array.isArray(data.observations) ? data.observations : (add("missing-observations"), []);
  const baselineInput = Array.isArray(data.baseline) ? data.baseline : [];
  if (observationInput.length > 16) add("too-many-observations");
  if (baselineInput.length < 2) add("insufficient-baseline");
  if (baselineInput.length > 32) add("too-many-baseline-observations");
  const variantRows = expSortRows(observationInput.slice(0, 16)).map((row) => expReadRow(row, "variant", brief, declaredMetric, declaredLabels, minimumImpressions, evaluatedMs));
  const baselineRows = expSortRows(baselineInput.slice(0, 32)).map((row) => expReadRow(row, "baseline", brief, declaredMetric, declaredLabels, minimumImpressions, evaluatedMs));
  const allRows = [...variantRows, ...baselineRows];
  for (const row of allRows) for (const code of row.errors) add(code);
  const countIds = (field) => {
    const counts = new Map();
    for (const row of allRows) { const value = row.out[field]; if (value) counts.set(value, (counts.get(value) || 0) + 1); }
    return [...counts.values()].some((count) => count > 1);
  };
  if (countIds("observationId")) add("duplicate-observation-id");
  if (countIds("sourceId")) add("duplicate-source-id");
  const variantCounts = new Map(declaredLabels.map((label) => [label, 0]));
  for (const row of variantRows) if (row.out.variant && variantCounts.has(row.out.variant)) variantCounts.set(row.out.variant, variantCounts.get(row.out.variant) + 1);
  if ([...variantCounts.values()].some((count) => count > 1)) add("duplicate-variant");
  if (declaredLabels.length !== 2 || variantRows.length !== 2 || [...variantCounts.values()].some((count) => count !== 1)) add("incomplete-cohort");
  const uniqueAcross = (values) => new Set(values.filter((value) => value !== null)).size;
  if (uniqueAcross(allRows.map((row) => row.out.windowHours)) > 1) add("window-mismatch");
  for (const field of EXPERIMENT_SCOPE_FIELDS) if (uniqueAcross(allRows.map((row) => row.out[field])) > 1) add("scope-mismatch");
  if (uniqueAcross(allRows.map((row) => row.out.distribution)) > 1) add("distribution-mismatch");
  const baselineValid = baselineRows.length >= 2 && baselineRows.every((row) => row.errors.length === 0 && row.out.rate !== null);
  let baselineRate = null;
  if (baselineValid) {
    const rates = baselineRows.map((row) => row.out.rate).sort((a, b) => a - b);
    const middle = Math.floor(rates.length / 2);
    baselineRate = rates.length % 2 ? rates[middle] : (rates[middle - 1] + rates[middle]) / 2;
  }
  if (baselineRate !== null && baselineRate <= 0) add("zero-baseline-rate");
  const liftFor = (rate) => rate !== null && baselineRate !== null && baselineRate > 0 ? (rate - baselineRate) / baselineRate : null;
  const variantOrder = declaredLabels.length === 2 ? declaredLabels : ["A", "B"];
  const orderOf = (row) => { const index = variantOrder.indexOf(row.out.variant); return index < 0 ? 999 : index; };
  const comparison = [...variantRows].sort((a, b) => orderOf(a) - orderOf(b)).map((row) => ({
    variant: row.out.variant, observationId: row.out.observationId, sourceId: row.out.sourceId,
    asset: row.out.asset, cut: row.out.cut, publishedOn: row.out.publishedOn, observedOn: row.out.observedOn, windowHours: row.out.windowHours,
    numerator: row.out.numerator, impressions: row.out.impressions, plays: row.out.plays,
    rate: row.out.rate, normalizedLift: liftFor(row.out.rate), interval95: row.out.interval95,
    status: row.errors.length ? "invalid" : "supplied-not-independently-verified",
  }));
  let winner = null, ranking = [];
  if (reasons.length === 0 && baselineRate !== null && baselineRate > 0) {
    const a = comparison.find((row) => row.variant === "A"), b = comparison.find((row) => row.variant === "B");
    if (a.rate === b.rate) add("tie");
    else {
      const high = a.rate > b.rate ? a : b, low = a.rate > b.rate ? b : a;
      if (high.normalizedLift === null || high.normalizedLift < minimumLift) add("below-minimum-effect");
      else if (high.interval95.low <= low.interval95.high || (high.interval95.low - baselineRate) / baselineRate < minimumLift) add("uncertain-effect");
      else { winner = high.variant; ranking = [high.variant, low.variant]; }
    }
  }
  reasons.sort();
  const decision = winner ? "recommendation" : "inconclusive";
  const evidence = {
    observationIds: comparison.map((row) => row.observationId).filter(Boolean).sort(),
    sourceIds: [...comparison, ...baselineRows.map((row) => row.out)].map((row) => row.sourceId).filter(Boolean).sort(),
    baselineObservationIds: baselineRows.map((row) => row.out.observationId).filter(Boolean).sort(),
  };
  return {
    status: "draft", kind: "trial-evaluation", version: 1, reviewOnly: true,
    experimentId, variable: typeof data.variable === "string" ? data.variable : null, declaredVariable,
    metric: declaredMetric,
    decision, ranked: Boolean(winner), winner, ranking,
    recommendation: winner ? {
      variant: winner, status: "provisional-descriptive-recommendation",
      baselineRate, rate: comparison.find((row) => row.variant === winner).rate,
      normalizedLift: comparison.find((row) => row.variant === winner).normalizedLift,
      causalClaim: false, forecast: null,
    } : null,
    baseline: {
      estimator: data.baselineEstimator === "median" ? "median" : null,
      minimumImpressions, minimumLift,
      uncertainty: data.uncertainty === "wilson-95-nonoverlap" ? "wilson-95-nonoverlap" : null,
      rate: baselineRate,
      observations: baselineRows.map((row) => ({
        observationId: row.out.observationId, sourceId: row.out.sourceId, asset: row.out.asset, cut: row.out.cut,
        publishedOn: row.out.publishedOn, observedOn: row.out.observedOn, windowHours: row.out.windowHours,
        numerator: row.out.numerator, impressions: row.out.impressions, plays: row.out.plays, rate: row.out.rate,
        status: row.errors.length ? "invalid" : "supplied-not-independently-verified",
      })),
    },
    comparison,
    reasons,
    limitations: [
      "Supplied owner observations only; not independently verified analytics.",
      "Descriptive comparison only; no causal attribution, forecast or randomized-experiment claim.",
      "Distribution state across the whole window is caller-declared and not platform-verified.",
      "No launch, publication, DM, upload, scrape or persistent learning-log write.",
    ],
    evidence,
    learningLogDraft: {
      status: "draft-only-private", visibility: "private-review-only", private: true, experimentId, variable: declaredVariable,
      outcome: decision, winner,
      finding: winner
        ? `Descriptive review only: variant ${winner} had the higher normalized lift against the scoped own-creator baseline; not causal and not independently verified analytics.`
        : `Inconclusive review only; no winner or ranking. Reasons: ${reasons.join(", ")}.`,
      provenance: evidence, causalClaim: false, published: false, reused: false,
    },
    predictions: [], launched: false, published: false, uploaded: false, posted: false, dms: 0,
    queueEntries: 0, rendered: false, metricsWritten: false,
    note: "Review-only draft from supplied observations; no launch, publish, DM, upload, scrape, inferred outcome or persistent change.",
  };
}

/**
 * Turn one supplied creator brief and cut evidence into a grounded draft plan.
 * The result is always a draft: no queue entry, no render, no upload, no post.
 */
export function buildCreatorBrief(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("brief: a brief object is required");
  }
  if (input.recipe === "speech-lock") return buildSpeechLock(input);
  if (input.recipe === "series-kit") return buildSeriesKit(input);
  if (!["long-form", "shorts", "unknown"].includes(input.format)) {
    throw new Error("brief: explicit format is required (long-form, shorts or unknown)");
  }
  const format = input.format;
  const sourceDuration = input.sourceDuration;
  const targetDurationSeconds = input.targetDurationSeconds;
  if (!Number.isFinite(sourceDuration) || sourceDuration <= 0) {
    throw new Error("brief: unsupported source (sourceDuration missing)");
  }
  if (!Number.isFinite(targetDurationSeconds) || targetDurationSeconds <= 0) {
    throw new Error("brief: targetDurationSeconds must be positive");
  }
  const inputCut = { start: input.cut?.start, end: input.cut?.end };
  if (!validCut(inputCut)) {
    throw new Error("brief: unsupported source cut interval");
  }
  if (inputCut.end > sourceDuration) {
    throw new Error("brief: cut is out-of-range for sourceDuration");
  }
  const cut = { start: inputCut.start, end: Math.min(inputCut.end, inputCut.start + targetDurationSeconds) };
  if (!validCut(cut)) throw new Error("brief: target duration does not fit the cut");
  if (typeof input.media?.asset !== "string" || !input.media.asset.trim()) {
    throw new Error("brief: unsupported source (media asset missing)");
  }
  if (!Array.isArray(input.transcript) || input.transcript.length === 0) {
    throw new Error("brief: unsupported source (no transcript evidence)");
  }
  for (const line of input.transcript) {
    if (!validLine(line) || line.end > sourceDuration) {
      throw new Error("brief: transcript evidence is out-of-range or invalid for the source");
    }
  }
  const lines = cutEvidence(input.transcript, cut);
  if (!lines.length) throw new Error("brief: unsupported source (no transcript evidence inside the cut)");

  const topic = typeof input.topic === "string" ? input.topic.trim() : "";
  if (!topic) throw new Error("brief: topic is required");
  const overlay = overlayFor(topic);
  if (!overlay.readable) throw new Error("brief: thumbnail overlay must be short and readable");
  if (!topicEvidence(topic, lines).length) throw new Error("brief: topic mismatch with output cut evidence");
  const titleCtx = { transcript: input.transcript, cut };
  let titles;
  if (Array.isArray(input.titles) && input.titles.length) {
    titles = input.titles.map((entry, index) => {
      const candidate = typeof entry === "string" ? entry : entry?.text;
      const text = typeof candidate === "string" ? candidate.trim() : "";
      const checked = validateTitleAgainstCut(text, titleCtx);
      return {
        text,
        angle: String(entry?.angle || `option-${index + 1}`),
        status: "proposal",
        sourceTimes: checked.sourceTimes,
        evidenceStatus: checked.evidenceStatus,
      };
    });
  } else {
    const proposals = TITLE_ANGLES.map(({ angle, suffix }) => ({ angle, text: topic + suffix }));
    titles = proposals.map((entry) => {
      const checked = validateTitleAgainstCut(entry.text, titleCtx);
      return { ...entry, status: "proposal", sourceTimes: checked.sourceTimes, evidenceStatus: checked.evidenceStatus };
    });
  }

  if (!input.thumbnail || typeof input.thumbnail !== "object") {
    throw new Error("brief: thumbnail selection with asset, sourceTime and explicit timeAxis is required");
  }
  const thumbAsset = typeof input.thumbnail.asset === "string" ? input.thumbnail.asset.trim() : "";
  const thumbTime = input.thumbnail.sourceTime;
  const thumbAxis = input.thumbnail.timeAxis;
  if (!thumbAsset) throw new Error("brief: unsupported source for thumbnail frame");
  if (thumbAxis !== "source" && thumbAxis !== "clip") {
    throw new Error("brief: thumbnail timeAxis must be explicitly source or clip");
  }
  if (!Number.isFinite(thumbTime)) throw new Error("brief: thumbnail sourceTime is missing");
  if (thumbAsset !== input.media.asset.trim()) {
    throw new Error("brief: unsupported source; thumbnail frame must come from the supplied media");
  }
  try {
    frameTimeForClip({ source: { path: thumbAsset }, media: { duration: sourceDuration }, clips: [{ id: "draft-cut", start: cut.start, end: cut.end }] }, {
      clipId: "draft-cut", asset: thumbAsset, sourceTime: thumbTime, timeAxis: thumbAxis,
    });
  } catch {
    throw new Error("brief: thumbnail sourceTime is out-of-range for the cut");
  }

  const launchTeaser = input.recipe === "launch-teaser" ? buildLaunchTeaser(input, cut, overlay, lines) : null;
  const { beats, storyboard } = buildBeats(lines, cut);
  const topicWords = overlay.text.split(" ");
  const alt = overlayFor(topicWords.slice(Math.max(1, topicWords.length - 2)).join(" "));
  const distinctOverlay = topicWords.length > 1 && alt.readable && normalize(alt.text) !== normalize(overlay.text);
  const sources = normalizedSources(input.sources);
  const brandFit = normalizeCriteria(input.criteria, sources);
  const shortsNote = format === "shorts"
    ? "editorial hypotheses only; no launched test or invented winner"
    : format === "long-form"
      ? "long-form platform eligibility is not checked here; no launched test"
      : "format is unknown; alternatives are editorial hypotheses only";

  const result = {
    status: "draft",
    kind: "creator-brief",
    version: 1,
    ...(launchTeaser ? { recipe: "launch-teaser", launchTeaser } : {}),
    topic,
    format,
    formatStatus: format === "unknown" ? "explicit-unknown" : "explicit",
    platform: String(input.platform || "unknown"),
    shortsNote,
    source: {
      asset: input.media.asset.trim(),
      inputCut,
      cut,
      sourceDuration,
      targetDurationSeconds,
      cutDuration: cut.end - cut.start,
      status: "supplied-not-independently-verified",
      bytesUntouched: true,
    },
    titles,
    beats,
    storyboard,
    thumbnail: {
      brief: {
        concept: "original thumbnail proposal for the supplied frame selection",
        brand: String(input.brand?.name || "brand"),
        status: "proposal",
      },
      selectedFrame: {
        asset: thumbAsset,
        sourceTime: thumbTime,
        timeAxis: thumbAxis,
        clipId: input.thumbnail.clipId ? String(input.thumbnail.clipId) : null,
        ...(launchTeaser ? { shotId: input.thumbnail.shotId } : {}),
        status: "selection-only-not-independently-verified",
      },
      overlay: { ...overlay, status: "proposal", evidenceStatus: "editorial-hypothesis" },
    },
    abHypotheses: distinctOverlay ? [{
      variable: "overlayText",
      variants: [
        { label: "A", overlay: overlay.text },
        { label: "B", overlay: alt.text },
      ],
      constants: ["frame", "brand", "placement"],
      status: "editorial-hypothesis",
      launched: false,
      winner: null,
      metric: "unknown",
      note: shortsNote,
    }] : [],
    brandFit: {
      ...brandFit,
      brand: {
        name: String(input.brand?.name || "unknown"),
        audience: String(input.brand?.audience || "unknown"),
        voice: String(input.brand?.voice || "unknown"),
        values: Array.isArray(input.brand?.values) ? input.brand.values.map(String) : [],
      },
      sources: [...sources.values()],
    },
    predictions: [],
    queueEntries: 0,
    rendered: false,
    uploaded: false,
    posted: false,
    noNewChannel: true,
    noPaidProvider: true,
    noAutomaticPosting: true,
    trainingClaim: false,
    exportPath: typeof input.exportPath === "string" && input.exportPath.trim() ? input.exportPath.trim() : null,
    exportNote: "draft only; export requires an explicit authorized edit",
  };
  if (input.experiment !== undefined) result.experimentEvaluation = evaluateTrialExperiment(input.experiment, result);
  return result;
}
