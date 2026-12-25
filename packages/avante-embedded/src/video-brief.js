/* ---------------------------------------------------------------------------
   Grounded creator briefs for Clipfarm video plans (R-401).

   Pure data in, draft data out. It reads only supplied/authorized local
   transcript and media identity, distinguishes source evidence from creative
   proposals, scores only evidenced criteria, and never renders, queues,
   uploads, posts, downloads or predicts CTR/revenue.
   --------------------------------------------------------------------------- */

import { frameTimeForClip, validatePlan } from "./edl.js";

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
  const local = /^(?:\/(?!\/)|[A-Za-z]:[\\\/])/.test(asset) && !/[\x00-\x1f]/.test(asset);
  const fixture = /^fixture:\/\/[^\s]+$/.test(asset);
  if (asset.trim() !== asset ||
      !(local && input.media.authorization === "authorized-local" || fixture && input.media.authorization === "synthetic-fixture")) {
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

/**
 * Turn one supplied creator brief and cut evidence into a grounded draft plan.
 * The result is always a draft: no queue entry, no render, no upload, no post.
 */
export function buildCreatorBrief(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("brief: a brief object is required");
  }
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

  return {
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
}
