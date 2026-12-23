/* ---------------------------------------------------------------------------
   YouTube research commands.

   A thin layer over the skill router for `/research <niche or channel>`.
   It picks a vendored TubeLab skill, reads its Markdown as-is, and refuses
   with one honest line when YouTube data is not connected. It never writes a
   scraper and never calls a paid API.
   --------------------------------------------------------------------------- */

import { pickSkillsForEntryPoint } from "./skills.js";
import { scrubSecrets } from "./ava-secrets.js";

export const YOUTUBE_RESEARCH_REPO = "TubeLabHQ/youtube-research-skills";
export const YOUTUBE_RESEARCH_FOLDER = "vendor/youtube-research-skills";
export const TUBELAB_DATA_ENV = Object.freeze(["TUBELAB_API_KEY", "TUBELAB_MCP_TOKEN", "TUBELAB_MCP_API_KEY"]);

/** Parse `/research <niche or channel>`; anything else is null. */
export function parseResearchCommand(input) {
  const text = String(input || "").trim();
  const match = text.match(/^\/research(?:\s+([\s\S]+))?$/i);
  if (!match) return null;
  const target = String(match[1] || "").replace(/\s+/g, " ").trim();
  return { action: "research", target, missing: !target };
}

/** True only when the TubeLab MCP account credential is present. */
export function youtubeDataSource(env = {}) {
  const name = TUBELAB_DATA_ENV.find((key) => typeof env?.[key] === "string" && env[key].trim());
  return { connected: Boolean(name), source: "tubelab-mcp", envName: name || null };
}

/** The words the shared picker reads for a niche or channel target. */
export function researchPromptFor(target) {
  const clean = String(target || "").replace(/\s+/g, " ").trim();
  if (/^@|youtube\.com|youtu\.be|\bchannel\b|\bcompetitor\b/i.test(clean)) return `reverse engineer channel ${clean}`;
  return `find outlier videos in this niche ${clean}`;
}

/** Pick from the TubeLab repo only; explicit words in the target win. */
export function researchPicks(registry, target, { entryPoint = "cli", repo = "avante" } = {}) {
  const own = new Set((registry?.skills || []).filter((skill) => skill.repo === YOUTUBE_RESEARCH_REPO).map((skill) => skill.name));
  if (!own.size) return [];
  const clean = String(target || "").replace(/\s+/g, " ").trim();
  const direct = pickSkillsForEntryPoint({ registry, entryPoint, text: clean, repo, limit: 2 }).filter((pick) => own.has(pick.name));
  if (direct.length) return direct;
  return pickSkillsForEntryPoint({ registry, entryPoint, text: researchPromptFor(clean), repo, limit: 2 }).filter((pick) => own.has(pick.name));
}

/** One line, no claim, when the skill needs YouTube data that is not connected. */
export function researchUnavailableReply(skillName, target) {
  const clean = String(target || "").replace(/\s+/g, " ").trim();
  return `The ${skillName} skill needs YouTube data from TubeLab MCP, which is not connected, so /research "${clean}" makes no claim.`;
}

/** One line for a connected host: the skill is loaded, its tools do the work. */
export function researchReadyReply(skillName, target) {
  const clean = String(target || "").replace(/\s+/g, " ").trim();
  return `The ${skillName} skill is loaded as-is for /research "${clean}"; TubeLab MCP is connected, so run it with its tools without calling a paid API from this engine.`;
}

/* Offline creator strategy. The payload is supplied evidence, not a request
   to retrieve data or run a vendored skill. All six stages are draft only. */
const DRAFT_LIMIT = 16000;
const CRITERIA = Object.freeze(["economic-potential", "demand", "competitive-feasibility", "evergreen-interest", "production-effort"]);
const METRICS = Object.freeze({
  "search-volume": "Supplied search-volume count for the stated observation window",
  cpm: "Supplied cost per thousand impressions; user-supplied three-letter currency code",
  rpm: "Supplied revenue per thousand views; user-supplied three-letter currency code",
  views: "Supplied long-form public view count",
  "shorts-public-starts-replays": "Shorts public starts/replays (not Engaged views)",
  "shorts-engaged-views": "Shorts Engaged views (not public starts/replays)",
  "eligible-watch-hours": "Supplied long-form eligible watch hours (not an eligibility decision)",
});
const REFERENCES = Object.freeze([
  "https://support.google.com/youtube/answer/72851",
  "https://support.google.com/youtube/answer/13429240",
  "https://support.google.com/youtube/answer/94522",
  "https://support.google.com/youtube/answer/10059070",
  "https://support.google.com/youtube/answer/1311392",
  "https://support.google.com/youtube/answer/2801973",
]);

/** An explicit subcommand; regular /research parsing and routing stay intact. */
export function parseCreatorDraftCommand(input) {
  const match = String(input || "").trim().match(/^\/research\s+draft(?:\s+([\s\S]*))?$/i);
  if (!match) return null;
  const payload = match[1] || "";
  // A regular niche/channel may start with “draft”; only reserve the bare
  // subcommand and JSON-shaped payloads for the offline workflow.
  return !payload || payload.trimStart().startsWith("{") || payload.trimStart().startsWith("[") ? { payload } : null;
}

// Validation errors deliberately name only schema fields, never raw input.
class DraftInputError extends Error {}
function invalid(field) { throw new DraftInputError(field); }
function record(value, fields, field) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => !fields.includes(key))) invalid(field);
  return value;
}
function list(value, field, max, min = 0) {
  if (value === undefined && !min) return [];
  if (!Array.isArray(value) || value.length > max || value.length < min) invalid(field);
  return value;
}
function line(value, field, max = 300) {
  if (typeof value !== "string" || !value.trim() || value.length > max ||
      /[\u0000-\u001f\u007f]/.test(value)) invalid(field);
  return value.trim();
}
function ident(value, field) {
  if (typeof value !== "string" || !/^[a-z0-9_-]{1,32}$/i.test(value)) invalid(field);
  return value;
}
function choice(value, allowed, field) {
  if (!allowed.includes(value)) invalid(field);
  return value;
}
function day(value, field) {
  if (typeof value !== "string" || !/^[12]\d{3}-\d\d-\d\d$/.test(value)) invalid(field);
  const instant = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(instant.getTime()) || instant.toISOString().slice(0, 10) !== value) invalid(field);
  return value;
}
function integer(value, low, high, field) {
  if (!Number.isInteger(value) || value < low || value > high) invalid(field);
  return value;
}
function unique(items, key, field) {
  if (new Set(items.map(item => item[key])).size !== items.length) invalid(field);
  return items;
}
function publicUrl(value) {
  const raw = line(value, "sources.url", 500);
  let url;
  try { url = new URL(raw); } catch { invalid("sources.url"); }
  // Public citation only: no credentials, fragments, arbitrary query tokens,
  // IP addresses or local names. Accept YouTube's ordinary watch identifier.
  if (url.protocol !== "https:" || url.username || url.password || url.hash || url.port ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(url.hostname)) invalid("sources.url");
  if (url.search && !(
    ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname) &&
    url.pathname === "/watch" && [...url.searchParams].length === 1 &&
    /^[A-Za-z0-9_-]{1,40}$/.test(url.searchParams.get("v") || "")
  )) invalid("sources.url");
  return url.href;
}

function normalizeSources(value) {
  return unique(list(value, "sources", 16).map(raw => {
    const item = record(raw, ["id", "kind", "label", "url", "observedOn"], "sources");
    const kind = choice(item.kind, ["user-observation", "public-url", "example"], "sources.kind");
    const source = { id: ident(item.id, "sources.id"), kind,
      observedOn: day(item.observedOn, "sources.observedOn"),
      verification: kind === "example" ? "illustrative-example" : "supplied-not-independently-verified" };
    if (kind === "public-url") {
      source.url = publicUrl(item.url);
      if (item.label !== undefined) source.label = line(item.label, "sources.label");
    } else {
      if (item.url !== undefined) invalid("sources.url");
      source.label = line(item.label, "sources.label");
    }
    return source;
  }), "id", "sources.id");
}
function evidenceRefs(value, sourceMap, field, observedOnly = false) {
  const refs = list(value, field, 8, 1).map(id => ident(id, field));
  if (new Set(refs).size !== refs.length || refs.some(id =>
    !sourceMap.has(id) || (observedOnly && sourceMap.get(id).kind === "example"))) invalid(field);
  return refs;
}
function evidenceStatus(ids, sources) {
  return ids.some(id => sources.get(id).kind === "example") ? "includes-example" : "supplied-not-independently-verified";
}
function normalizeMetrics(value, sources) {
  const items = list(value, "metrics", 24).map(raw => {
    const item = record(raw, ["kind", "format", "value", "unit", "sourceId", "window", "subject"], "metrics");
    const kind = choice(item.kind, Object.keys(METRICS), "metrics.kind");
    const format = choice(item.format, ["shorts", "longform", "channel", "unspecified"], "metrics.format");
    const subject = choice(item.subject ?? "unspecified", ["own-channel", "competitor", "market", "example", "unspecified"], "metrics.subject");
    if ((kind.startsWith("shorts-") && format !== "shorts") ||
        (["views", "eligible-watch-hours"].includes(kind) && format !== "longform")) invalid("metrics.format");
    const sourceId = ident(item.sourceId, "metrics.sourceId");
    const source = sources.get(sourceId);
    if (!source) invalid("metrics.sourceId");
    const window = record(item.window, ["start", "end"], "metrics.window");
    const start = day(window.start, "metrics.window.start");
    const end = day(window.end, "metrics.window.end");
    if (start > end || end > source.observedOn) invalid("metrics.window");
    const currency = kind === "cpm" || kind === "rpm";
    if (currency ? (typeof item.unit !== "string" || !/^[A-Z]{3}$/.test(item.unit)) :
        item.unit !== (kind === "eligible-watch-hours" ? "hours" : "count")) invalid("metrics.unit");
    if (typeof item.value !== "number" || !Number.isFinite(item.value) || item.value < 0 ||
        item.value > Number.MAX_SAFE_INTEGER || scrubSecrets(String(item.value)) !== String(item.value) ||
        (item.unit === "count" && !Number.isInteger(item.value))) invalid("metrics.value");
    return { kind, definition: METRICS[kind], format, subject, value: item.value, unit: item.unit,
      sourceId, observedOn: source.observedOn, window: { start, end },
      status: source.kind === "example" || subject === "example" ? "illustrative-example" : "supplied-not-independently-verified" };
  });
  // Do not combine unlike formats, subjects or windows; retain each observation.
  for (const kind of Object.keys(METRICS)) {
    if (!items.some(item => item.kind === kind && item.status !== "illustrative-example")) items.push({ kind, definition: METRICS[kind], value: null, status: "unknown" });
  }
  return items;
}
function draftCalendar(raw) {
  const item = raw === undefined ? {} : record(raw, ["draftsPerWeek", "assets", "drafts"], "production");
  const perWeek = item.draftsPerWeek === undefined ? null : integer(item.draftsPerWeek, 0, 7, "production.draftsPerWeek");
  const assets = unique(list(item.assets, "production.assets", 32).map(raw => {
    const asset = record(raw, ["id", "label"], "production.assets");
    return { id: ident(asset.id, "production.assets.id"), label: line(asset.label, "production.assets.label") };
  }), "id", "production.assets.id");
  const available = new Set(assets.map(asset => asset.id));
  const drafts = list(item.drafts, "production.drafts", 32).map(raw => {
    const draft = record(raw, ["topic", "assetIds"], "production.drafts");
    const ids = list(draft.assetIds, "production.drafts.assetIds", 8, 1).map(id => ident(id, "production.drafts.assetIds"));
    if (new Set(ids).size !== ids.length) invalid("production.drafts.assetIds");
    return { topic: line(draft.topic, "production.drafts.topic"), assetIds: ids };
  });
  const days = Array.from({ length: 30 }, (_, index) => ({ day: index + 1, draft: null,
    ...(index >= 28 ? { review: true } : {}) }));
  const slots = [];
  for (let week = 0; week < 4; week += 1) {
    for (let i = 0; i < perWeek; i += 1) slots.push(week * 7 + Math.floor(i * 7 / perWeek));
  }
  const unscheduled = [];
  for (const draft of drafts) {
    const reason = draft.assetIds.some(id => !available.has(id)) ? "missing-assets" :
      perWeek === null ? "capacity-unknown" : slots.length ? null : "capacity-exhausted";
    if (reason) unscheduled.push({ ...draft, reason });
    else days[slots.shift()].draft = draft;
  }
  return { status: "draft-only", draftsPerWeek: perWeek, assets, days, unscheduled };
}

function strategyBrief(input) {
  const doc = record(input, ["target", "sources", "criteria", "competitors", "identity", "keywords",
    "metrics", "production", "checkpoints"], "draft");
  const target = line(doc.target, "target", 160);
  const sources = normalizeSources(doc.sources);
  const sourceMap = new Map(sources.map(source => [source.id, source]));
  const scored = unique(list(doc.criteria, "criteria", 5).map(raw => {
    const item = record(raw, ["name", "score", "assessment", "sourceIds"], "criteria");
    return { name: choice(item.name, CRITERIA, "criteria.name"),
      score: integer(item.score, 1, 5, "criteria.score"),
      assessment: line(item.assessment, "criteria.assessment"),
      sourceIds: evidenceRefs(item.sourceIds, sourceMap, "criteria.sourceIds", true),
      status: "user-supplied-rating" };
  }), "name", "criteria.name");
  const criteria = CRITERIA.map(name => scored.find(item => item.name === name) ||
    { name, score: null, status: "unknown", sourceIds: [] });
  const competitors = list(doc.competitors, "competitors", 12).map(raw => {
    const item = record(raw, ["pattern", "gap", "sourceIds"], "competitors");
    const sourceIds = evidenceRefs(item.sourceIds, sourceMap, "competitors.sourceIds");
    return { pattern: line(item.pattern, "competitors.pattern"), gap: line(item.gap, "competitors.gap"),
      sourceIds, evidenceStatus: evidenceStatus(sourceIds, sourceMap), gapStatus: "hypothesis-to-test" };
  });
  const identityInput = doc.identity === undefined ? {} :
    record(doc.identity, ["audience", "positioning", "voice", "series"], "identity");
  const identity = Object.fromEntries(["audience", "positioning", "voice"].map(key => [
    key, identityInput[key] === undefined ? null : line(identityInput[key], `identity.${key}`),
  ]));
  identity.series = list(identityInput.series, "identity.series", 8).map(text => line(text, "identity.series"));
  identity.status = "proposal";
  const keywords = list(doc.keywords, "keywords", 20).map(raw => {
    const item = record(raw, ["phrase", "type", "intent", "sourceIds"], "keywords");
    const sourceIds = evidenceRefs(item.sourceIds, sourceMap, "keywords.sourceIds");
    return { phrase: line(item.phrase, "keywords.phrase", 160),
      type: choice(item.type, ["search", "long-tail", "question", "trend"], "keywords.type"),
      intent: choice(item.intent, ["informational", "commercial", "transactional", "navigational", "unknown"], "keywords.intent"),
      sourceIds, evidenceStatus: evidenceStatus(sourceIds, sourceMap), status: "draft-keyword" };
  });
  const checkpoints = list(doc.checkpoints, "checkpoints", 8).map(raw => {
    const item = record(raw, ["day", "condition", "nextAction"], "checkpoints");
    return { day: integer(item.day, 1, 30, "checkpoints.day"), condition: line(item.condition, "checkpoints.condition"),
      nextAction: line(item.nextAction, "checkpoints.nextAction"), status: "conditional" };
  });
  if (!checkpoints.length) checkpoints.push(
    { day: 7, condition: "If comparable observations and available production time are recorded",
      nextAction: "Review the draft series against capacity; otherwise collect evidence", status: "conditional" },
    { day: 30, condition: "If original drafts and actual audience feedback are available",
      nextAction: "Review comparable metric windows and choose whether to continue the series", status: "conditional" },
  );
  return {
    target, sources, criteria, totalScore: scored.length === CRITERIA.length ? scored.reduce((sum, item) => sum + item.score, 0) : null,
    scoreBasis: "User ratings 1–5 (higher is more favorable, including lower effort); not a forecast",
    competitors, identity, keywords, metrics: normalizeMetrics(doc.metrics, sourceMap),
    calendar: draftCalendar(doc.production), checkpoints,
    eligibility: {
      status: "not-assessed",
      note: "Use current official account-, region- and review-specific requirements. Eligible long-form watch hours and Shorts eligibility are separate routes; public Shorts starts/replays are not Engaged views. No thresholds or revenue predicted.",
      references: [...REFERENCES],
    },
  };
}

function creatorDraftReply(brief) {
  const lines = [`Offline creator strategy draft: ${brief.target}`,
    "Supplied evidence only (not independently verified). No posting, rendering, data fetch, or model call.",
    `Niche ratings: ${brief.criteria.map(c => `${c.name}: ${c.score === null ? "unknown" : `${c.score}/5 (${c.assessment}; sources ${c.sourceIds.join(", ")})`}`).join("; ")}`,
    `Overall: ${brief.totalScore === null ? "unknown (incomplete evidence)" : `${brief.totalScore}/25 from user ratings only`}`,
    "Competitor patterns and gaps to test:"];
  lines.push(...(brief.competitors.length ? brief.competitors.map(c => `- ${c.pattern} → hypothesis: ${c.gap} [${c.evidenceStatus}; ${c.sourceIds.join(", ")}]`) : ["- Unknown; supply observations or labeled examples."]));
  lines.push(`Identity proposal: audience ${brief.identity.audience ?? "unknown"}; positioning ${brief.identity.positioning ?? "unknown"}; voice ${brief.identity.voice ?? "unknown"}; series ${brief.identity.series.join(", ") || "unknown"}`,
    "Keyword drafts:", ...(brief.keywords.length ? brief.keywords.map(k => `- ${k.phrase} (${k.type}; ${k.intent}; ${k.evidenceStatus}; ${k.sourceIds.join(", ")})`) : ["- Unknown."]),
    "Metric observations (never aggregated):", ...brief.metrics.map(m => `- ${m.kind}: ${m.value === null ? "unknown" : `${m.value} ${m.unit}; ${m.format}; ${m.subject}; ${m.status}; ${m.window.start} to ${m.window.end}; ${m.sourceId} observed ${m.observedOn}`}`),
    `30-day draft calendar: capacity ${brief.calendar.draftsPerWeek ?? "unknown"} drafts/week; days 29–30 reserved for review.`,
    ...(brief.calendar.days.filter(d => d.draft).map(d => `- Day ${d.day}: ${d.draft.topic} (assets ${d.draft.assetIds.join(", ")})`)),
    ...(brief.calendar.unscheduled.map(d => `- Unscheduled: ${d.topic} (${d.reason})`)),
    ...(!brief.calendar.days.some(d => d.draft) ? ["- No drafts scheduled; supply capacity, assets and topics."] : []),
    "Conditional checkpoints:", ...brief.checkpoints.map(c => `- Day ${c.day}: ${c.condition} → ${c.nextAction}`),
    `Eligibility: ${brief.eligibility.note}`, ...brief.eligibility.references,
    "Supplied sources:", ...(brief.sources.length ? brief.sources.map(s => `- ${s.id}: ${s.label || s.url} (${s.kind}; observed ${s.observedOn}; ${s.verification})${s.label && s.url ? ` ${s.url}` : ""}`) : ["- None."]));
  return lines.join("\n");
}

/** Deterministic explicit local draft: no external tool or model invocation. */
export function runCreatorStrategyDraft({ payload = "", registry, scrub = scrubSecrets } = {}) {
  const base = { action: "research-draft", apiCalled: false, modelCalled: false, published: false, status: "draft-only" };
  if (typeof payload !== "string" || !payload.trim() || payload.length > DRAFT_LIMIT) {
    return { ...base, ok: false, reply: "Provide a creator draft JSON object (at most 16,000 characters)." };
  }
  let brief;
  try {
    let input;
    try { input = JSON.parse(scrubSecrets(payload)); } catch { invalid("JSON"); }
    brief = strategyBrief(input);
  } catch (error) {
    return { ...base, ok: false, reply: error instanceof DraftInputError ? `Creator draft refused: invalid ${error.message}. No data fetched.` : "Creator draft refused: invalid input. No data fetched." };
  }
  // Use only the existing registered TubeLab skill router as stage references.
  // Do not execute or reproduce its vendor Markdown or call its hosted tools.
  const skills = [...new Set(["validate a niche", "competitor research", "youtube video ideas", "comment mining", "trend report"]
    .flatMap(phrase => researchPicks(registry, phrase, { entryPoint: "cli" }).map(pick => pick.name)))];
  return JSON.parse(JSON.stringify({ ...base, ok: true, skills, brief, reply: creatorDraftReply(brief) },
    (_key, value) => typeof value === "string" ? scrubSecrets(scrub(value)) : value));
}
