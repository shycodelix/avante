/* ---------------------------------------------------------------------------
   Grounded creator briefs for Clipfarm video plans (R-401).

   Pure data in, draft data out. It reads only supplied/authorized local
   transcript and media identity, distinguishes source evidence from creative
   proposals, scores only evidenced criteria, and never renders, queues,
   uploads, posts, downloads or predicts CTR/revenue.
   --------------------------------------------------------------------------- */

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are",
  "was", "were", "what", "when", "where", "how", "why", "into", "about", "over",
  "under", "before", "after", "actually", "really", "just", "one", "two", "our",
]);

const CLICKBAIT_RE = /won'?t believe|shocking|guaranteed|free money|secret hack|you need to see|insane results|clickbait|miracle|will go viral/i;

function wordsOf(text) {
  return String(text || "").toLowerCase().match(/[a-z0-9']+/g) || [];
}

function contentWords(text) {
  return wordsOf(text).filter((word) => word.length >= 3 && !STOPWORDS.has(word));
}

function numericTokens(text) {
  return (String(text || "").match(/\d+(?:[.,]\d+)?/g) || []).map((token) => token.replace(/,/g, ""));
}

function cutEvidence(transcript, cut) {
  return (transcript || []).filter((line) => Number(line.start) >= cut.start - 1e-9 && Number(line.end) <= cut.end + 1e-9);
}

/** Reject a title that does not match the actual cut, or is clickbait/misquoted. */
export function validateTitleAgainstCut(title, { transcript, cut } = {}) {
  const text = String(title ?? "").trim();
  if (!text) throw new Error("brief: title is empty");
  if (CLICKBAIT_RE.test(text)) throw new Error("brief: misleading clickbait title rejected");
  if (!cut || !Number.isFinite(Number(cut.start)) || !Number.isFinite(Number(cut.end)) || Number(cut.start) >= Number(cut.end)) {
    throw new Error("brief: title check needs a valid cut");
  }
  const lines = cutEvidence(transcript, { start: Number(cut.start), end: Number(cut.end) });
  if (!lines.length) throw new Error("brief: title mismatch; no transcript evidence inside the cut");
  const evidenceText = lines.map((line) => String(line.text || "")).join(" ").toLowerCase();
  const quote = /["“”]([^"“”]{3,})["“”]/.exec(text);
  if (quote) {
    const normalized = quote[1].replace(/\s+/g, " ").trim().toLowerCase();
    if (!evidenceText.includes(normalized)) throw new Error("brief: fabricated quote is not in the cut evidence");
  }
  for (const token of numericTokens(text)) {
    const present = lines.some((line) => numericTokens(line.text).includes(token));
    if (!present) throw new Error(`brief: unsupported number ${token} is not in the cut evidence`);
  }
  const titleWords = contentWords(text);
  const evidenceWords = new Set(contentWords(evidenceText));
  if (!titleWords.some((word) => evidenceWords.has(word))) {
    throw new Error("brief: title mismatch with the actual cut evidence");
  }
  return { ok: true, sourceTimes: lines.map((line) => Number(line.start)) };
}

function evidenceLines(transcript, cut, windowEnd) {
  return transcript
    .filter((line) => Number(line.end) > cut.start + 1e-9 && Number(line.start) < windowEnd - 1e-9)
    .map((line) => ({
      start: Math.max(cut.start, Number(line.start)),
      end: Math.min(windowEnd, Number(line.end)),
      text: String(line.text || "").trim(),
      sourceStart: Number(line.start),
      sourceEnd: Number(line.end),
    }))
    .filter((line) => line.text && line.end > line.start);
}

function lineForTime(lines, at) {
  return lines.find((line) => at >= line.start - 1e-9 && at <= line.end + 1e-9) || lines.reduce((best, line) => {
    const distance = at < line.start ? line.start - at : at > line.end ? at - line.end : 0;
    return !best || distance < best.distance ? { line, distance } : best;
  }, null)?.line || lines[0];
}

function buildBeats(lines, cut, targetDurationSeconds) {
  const windowEnd = Math.min(cut.end, cut.start + targetDurationSeconds);
  const duration = windowEnd - cut.start;
  if (!(duration > 0)) throw new Error("brief: target duration does not fit the cut");
  const spans = [
    { kind: "hook", from: 0, to: 0.2 },
    { kind: "context", from: 0.2, to: 0.5 },
    { kind: "progression", from: 0.5, to: 0.8 },
    { kind: "payoff", from: 0.8, to: 1 },
  ];
  const beats = spans.map((span) => {
    const start = Math.round((cut.start + duration * span.from) * 1000) / 1000;
    const end = Math.round((cut.start + duration * span.to) * 1000) / 1000;
    const line = lineForTime(lines, (start + end) / 2);
    return {
      kind: span.kind,
      start,
      end,
      status: "proposal",
      evidence: line.text,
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
    status: "proposal",
  }));
  return { beats, storyboard, windowEnd };
}

function overlayFor(topic) {
  const words = String(topic || "").trim().split(/\s+/).filter(Boolean);
  const chosen = words.slice(0, 6);
  const text = chosen.join(" ");
  return { text, words: chosen.length, chars: text.length, readable: chosen.length > 0 && chosen.length <= 6 && text.length <= 42 };
}

function normalizedSources(sources) {
  const map = new Map();
  for (const source of Array.isArray(sources) ? sources : []) {
    if (!source || typeof source !== "object") continue;
    const id = String(source.id || "").trim();
    if (!id || map.has(id)) continue;
    if (!["user-observation", "public-url", "example"].includes(source.kind)) continue;
    if (!/^\d{4}-\d\d-\d\d$/.test(String(source.observedOn || ""))) continue;
    map.set(id, { id, kind: source.kind, label: String(source.label || ""), observedOn: source.observedOn });
  }
  return map;
}

function normalizeCriteria(criteria, sources) {
  const rows = (Array.isArray(criteria) ? criteria : []).map((criterion) => {
    const name = String(criterion?.name || "").trim();
    const score = Number(criterion?.score);
    const refs = (Array.isArray(criterion?.sourceIds) ? criterion.sourceIds : []).map((id) => String(id));
    const evidenced = name.length > 0 && Number.isFinite(score) && score >= 0 && score <= 5
      && refs.length > 0 && refs.every((id) => sources.has(id));
    return evidenced
      ? { name, score, status: "evidenced", sourceIds: refs }
      : { name: name || "(unnamed criterion)", score: null, status: "unknown", sourceIds: [] };
  });
  const anyEvidenced = rows.some((row) => row.status === "evidenced");
  const allEvidenced = rows.length > 0 && rows.every((row) => row.status === "evidenced");
  const totalScore = allEvidenced ? rows.reduce((sum, row) => sum + row.score, 0) : null;
  const overallStatus = allEvidenced ? "evidenced" : anyEvidenced ? "partial-evidence" : "unknown";
  return { criteria: rows, totalScore, overallStatus };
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
  const sourceDuration = Number(input.sourceDuration);
  const targetDurationSeconds = Number(input.targetDurationSeconds);
  if (!Number.isFinite(sourceDuration) || sourceDuration <= 0) {
    throw new Error("brief: unsupported source (sourceDuration missing)");
  }
  if (!Number.isFinite(targetDurationSeconds) || targetDurationSeconds <= 0) {
    throw new Error("brief: targetDurationSeconds must be positive");
  }
  const cut = { start: Number(input.cut?.start), end: Number(input.cut?.end) };
  if (!Number.isFinite(cut.start) || !Number.isFinite(cut.end) || cut.start < 0 || cut.start >= cut.end) {
    throw new Error("brief: unsupported source cut interval");
  }
  if (cut.end > sourceDuration + 1e-9) {
    throw new Error("brief: cut is out-of-range for sourceDuration");
  }
  if (typeof input.media?.asset !== "string" || !input.media.asset.trim()) {
    throw new Error("brief: unsupported source (media asset missing)");
  }
  if (!Array.isArray(input.transcript) || input.transcript.length === 0) {
    throw new Error("brief: unsupported source (no transcript evidence)");
  }
  for (const line of input.transcript) {
    const start = Number(line?.start);
    const end = Number(line?.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= end || end > sourceDuration + 1e-9 || !String(line?.text || "").trim()) {
      throw new Error("brief: transcript evidence is out-of-range or invalid for the source");
    }
  }
  const lines = evidenceLines(input.transcript, cut, Math.min(cut.end, cut.start + targetDurationSeconds));
  if (!lines.length) throw new Error("brief: unsupported source (no transcript evidence inside the cut)");

  const topic = String(input.topic || "").trim();
  if (!topic) throw new Error("brief: topic is required");
  const titleCtx = { transcript: input.transcript, cut };
  let titles;
  if (Array.isArray(input.titles) && input.titles.length) {
    titles = input.titles.map((entry, index) => {
      const text = String(entry?.text ?? entry ?? "").trim();
      const checked = validateTitleAgainstCut(text, titleCtx);
      return {
        text,
        angle: String(entry?.angle || `option-${index + 1}`),
        status: "proposal",
        sourceTimes: checked.sourceTimes,
      };
    });
  } else {
    const proposals = [
      { angle: "practical-breakdown", text: `${topic}: a practical breakdown` },
      { angle: "question", text: `${topic}: what actually works?` },
      { angle: "tradeoff", text: `${topic}: the tradeoff to know` },
    ];
    titles = proposals.map((entry) => {
      const checked = validateTitleAgainstCut(entry.text, titleCtx);
      return { ...entry, status: "proposal", sourceTimes: checked.sourceTimes };
    });
  }

  if (!input.thumbnail || typeof input.thumbnail !== "object") {
    throw new Error("brief: thumbnail selection with asset, sourceTime and explicit timeAxis is required");
  }
  const thumbAsset = String(input.thumbnail.asset || "").trim();
  const thumbTime = input.thumbnail.sourceTime;
  const thumbAxis = input.thumbnail.timeAxis;
  if (!thumbAsset) throw new Error("brief: unsupported source for thumbnail frame");
  if (thumbAxis !== "source" && thumbAxis !== "clip") {
    throw new Error("brief: thumbnail timeAxis must be explicitly source or clip");
  }
  if (!Number.isFinite(thumbTime)) throw new Error("brief: thumbnail sourceTime is missing");
  const absolute = thumbAxis === "source" ? thumbTime : cut.start + thumbTime;
  const seek = Number((cut.start + Number((absolute - cut.start).toFixed(6))).toFixed(3));
  if ((thumbAxis === "clip" && thumbTime < 0) || absolute < cut.start || absolute >= Math.min(cut.end, sourceDuration) || seek < cut.start || seek >= Math.min(cut.end, sourceDuration)) {
    throw new Error("brief: thumbnail sourceTime is out-of-range for the cut");
  }
  if (thumbAsset !== input.media.asset.trim()) {
    throw new Error("brief: unsupported source; thumbnail frame must come from the supplied media");
  }

  const { beats, storyboard } = buildBeats(lines, cut, targetDurationSeconds);
  const overlay = overlayFor(topic);
  if (!overlay.readable) throw new Error("brief: thumbnail overlay must be short and readable");
  const altText = overlayFor(wordsOf(topic).slice(-2).join(" ") || topic).text;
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
    topic,
    format,
    formatStatus: format === "unknown" ? "explicit-unknown" : "explicit",
    platform: String(input.platform || "unknown"),
    shortsNote,
    source: {
      asset: input.media.asset.trim(),
      cut,
      sourceDuration,
      targetDurationSeconds,
      cutDuration: Math.round((cut.end - cut.start) * 1000) / 1000,
      status: "supplied-not-independently-verified",
      bytesUntouched: true,
    },
    titles,
    beats,
    storyboard,
    thumbnail: {
      brief: {
        concept: "original thumbnail using the selected actual frame",
        brand: String(input.brand?.name || "brand"),
        status: "proposal",
      },
      selectedFrame: {
        asset: thumbAsset,
        sourceTime: thumbTime,
        timeAxis: thumbAxis,
        clipId: input.thumbnail.clipId ? String(input.thumbnail.clipId) : null,
      },
      overlay: { ...overlay, status: "proposal" },
    },
    abHypotheses: [{
      variable: "overlayText",
      variants: [
        { label: "A", overlay: overlay.text },
        { label: "B", overlay: altText },
      ],
      constants: ["frame", "brand", "placement"],
      status: "editorial-hypothesis",
      launched: false,
      winner: null,
      metric: "unknown",
      note: shortsNote,
    }],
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
