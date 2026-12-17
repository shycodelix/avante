/* ---------------------------------------------------------------------------
   Outreach and deal-pipeline tools for Andy's Glitch Agency work.

   Independent Avante code; no vendor file is copied here. The seven outreach
   repos stay whole under vendor/<id> with their own licences. This module
   holds the small deal stages, draft/approval gate, reply stop and optional
   token status lines. It never sends mail itself.
   --------------------------------------------------------------------------- */

export const PIPELINE_STAGES = Object.freeze(["lead", "talked", "pitched", "won", "lost"]);

export const PRIVACY_RULES = Object.freeze([
  "No scraping behind logins.",
  "No buying personal data.",
  "No bulk spam; draft one-to-one outreach only.",
  "Redact secrets before saving or showing a draft.",
  "Never send without Andy's explicit yes.",
  "Stop follow-ups as soon as a reply arrives.",
]);

export const OUTREACH_PARTS = Object.freeze([
  Object.freeze({
    id: "laravel-crm", name: "Krayin Laravel CRM", repo: "https://github.com/krayin/laravel-crm", commit: "d8f56150214ac5f89f3f6f5fc10e9254e84ec567", folder: "vendor/laravel-crm", licence: "MIT", tokenEnvs: Object.freeze(["IMAP_PASSWORD", "MAIL_PASSWORD"]),
    capabilities: Object.freeze(["crm", "lead-pipeline", "quotes", "web-forms", "email-inbox"]),
    summary: "Lead pipeline, quotes, web forms, workflows and email inbox.",
  }),
  Object.freeze({
    id: "outreach-wise", name: "Outreach Wise", repo: "https://github.com/Channel-Wise/outreach-wise", commit: "36e91b262f568104ce9bf29479bc28d154fde5bb", folder: "vendor/outreach-wise", licence: "MIT", tokenEnvs: Object.freeze(["GOOGLE_CLIENT_SECRET", "MICROSOFT_CLIENT_SECRET", "ANTHROPIC_API_KEY"]),
    capabilities: Object.freeze(["sequences", "google-sheets", "gmail", "microsoft-365", "reply-stop", "ab-variants"]),
    summary: "One Python process and one SQLite file; leads from Google Sheets, multi-step sequences and reply stop.",
  }),
  Object.freeze({
    id: "quickly", name: "Quickly", repo: "https://github.com/AbdelftahZowail/Quickly", commit: "df59cb62bb22ea983b66c5e33489da930c4427c7", folder: "vendor/quickly", licence: "MIT", tokenEnvs: Object.freeze(["GOOGLE_CLIENT_SECRET", "OFFICE365_CLIENT_SECRET"]),
    capabilities: Object.freeze(["sequences", "multi-inbox", "reply-classification"]),
    summary: "Self-hosted cold email with multi-inbox sequences and AI reply classification.",
  }),
  Object.freeze({
    id: "openprospect", name: "OpenProspect", repo: "https://github.com/Bhanuteja005/openprospect", commit: "6c11160dadfbc826c17dfcb0022ad16b8ed46a44", folder: "vendor/openprospect", licence: "MIT", tokenEnvs: Object.freeze(["SMTP_PASSWORD", "TWENTY_API_KEY"]),
    capabilities: Object.freeze(["lead-scoring", "verification", "crm", "sequences", "reply-tracking"]),
    summary: "Lead scoring 0-100, verification, CRM, three-email sequence and reply tracking.",
  }),
  Object.freeze({
    id: "coldforge", name: "Coldforge", repo: "https://github.com/Makeph/coldforge", commit: "2cb96aa98c8e15ceb1cdce19b116e5da610978be", folder: "vendor/coldforge", licence: "MIT", tokenEnvs: Object.freeze(["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "TAVILY_API_KEY"]),
    capabilities: Object.freeze(["research", "personalization", "sequences", "follow-ups", "mcp-server"]),
    summary: "Local-first research, personalization, sequences and follow-ups; no required API keys.",
  }),
  Object.freeze({
    id: "openoutreach", name: "OpenOutreach", repo: "https://github.com/eracle/OpenOutreach", commit: "4e1b6464e67795e544f2b23269daa8adcd81cd46", folder: "vendor/openoutreach", licence: "Apache-2.0", tokenEnvs: Object.freeze(["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "BETTERCONTACT_API_KEY"]),
    capabilities: Object.freeze(["lead-finding", "qualification", "mailbox-send"]),
    summary: "AI lead generation agent; describes an offer, finds fitting people and drafts from your own mailbox.",
  }),
  Object.freeze({
    id: "campaigns", name: "ContactOut Campaigns", repo: "https://github.com/contactout/campaigns", commit: "feceec7cf31839d81d56669a74b3e664956b3c0d", folder: "vendor/campaigns", licence: "MIT", tokenEnvs: Object.freeze(["GOOGLE_CLIENT_SECRET", "MICROSOFT_CLIENT_SECRET", "MAIL_PASSWORD"]),
    capabilities: Object.freeze(["sequences", "contacts", "open-click-tracking", "reply-bounce"]),
    summary: "Multi-step email sequences, contacts spreadsheet, open/click tracking and reply/bounce detection.",
  }),
]);

export const OUTREACH_PART_IDS = Object.freeze(OUTREACH_PARTS.map((part) => part.id));
export const OUTREACH_TOKEN_ENVS = Object.freeze([...new Set(OUTREACH_PARTS.flatMap((part) => part.tokenEnvs))]);

function clean(value) {
  try {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function readEnv(env, key) {
  if (!env || (typeof env !== "object" && typeof env !== "function")) return null;
  try {
    return clean(env[key]);
  } catch {
    return null;
  }
}

export function findOptionalToken(partId, env = process.env) {
  const part = OUTREACH_PARTS.find((item) => item.id === partId);
  if (!part) return null;
  for (const key of part.tokenEnvs) {
    const value = readEnv(env, key);
    if (value) return { key, value };
  }
  return null;
}

/** One plain line for a part; a missing optional token never throws. */
export function outreachTokenLine(partId, env = process.env) {
  const part = OUTREACH_PARTS.find((item) => item.id === partId);
  if (!part) return `${String(partId)}: unknown outreach part`;
  const token = findOptionalToken(partId, env);
  if (token) return `${part.id}: token present (${token.key}); part loaded`;
  return `${part.id}: optional token missing; set ${part.tokenEnvs.join(", ")}; part loaded without sending`;
}

export function outreachPartStatus(env = process.env) {
  return OUTREACH_PARTS.map((part) => ({
    id: part.id,
    loaded: true,
    ready: true,
    tokenPresent: Boolean(findOptionalToken(part.id, env)),
    line: outreachTokenLine(part.id, env),
  }));
}

export function outreachStatusLines(env = process.env) {
  return outreachPartStatus(env).map((item) => item.line);
}

function isoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function activeStage(stage) {
  return stage === "lead" || stage === "talked" || stage === "pitched";
}

/** Validate a deal. Returns a list of faults; an empty list means valid. */
export function dealErrors(deal) {
  const faults = [];
  if (!deal || typeof deal !== "object" || Array.isArray(deal)) return ["deal must be an object"];
  if (!nonEmpty(deal.id)) faults.push("deal needs an id");
  if (!nonEmpty(deal.name)) faults.push("deal needs a name");
  if (!PIPELINE_STAGES.includes(deal.stage)) faults.push(`deal stage must be one of ${PIPELINE_STAGES.join(", ")}`);
  if (activeStage(deal.stage)) {
    if (!isoDate(deal.nextStep)) faults.push(`${deal.stage} deal needs a next-step date as YYYY-MM-DD`);
  } else if (deal.nextStep !== null && deal.nextStep !== undefined && !isoDate(deal.nextStep)) {
    faults.push("next-step date must be YYYY-MM-DD or null");
  }
  if (deal.replied === true && deal.followUpsStopped !== true) faults.push("a replied deal must stop follow-ups");
  return faults;
}

function assertDeal(deal) {
  const faults = dealErrors(deal);
  if (faults.length) throw new Error(faults.join("; "));
  return deal;
}

export function createDeal({ id, name, company = "", stage = "lead", nextStep = null, owner = "Andy", source = "", notes = "", to = "", replied = false, now = null } = {}) {
  const safeNextStep = activeStage(stage) ? nextStep : nextStep ?? null;
  const deal = {
    id,
    name: nonEmpty(name) ? name.trim() : name,
    company: String(company ?? ""),
    stage,
    nextStep: safeNextStep,
    owner: String(owner ?? "Andy"),
    source: String(source ?? ""),
    notes: String(notes ?? ""),
    to: String(to ?? ""),
    replied: replied === true,
    repliedAt: replied === true ? now ?? null : null,
    followUpsStopped: replied === true || !activeStage(stage),
    history: [{ stage, at: now ?? null }],
    createdAt: now ?? null,
    updatedAt: now ?? null,
  };
  return assertDeal(deal);
}

export function updateDeal(deal, patch = {}, { now = null } = {}) {
  assertDeal(deal);
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new Error("deal patch must be an object");
  if (patch.id !== undefined && patch.id !== deal.id) throw new Error("deal id cannot change");
  const next = { ...deal };
  for (const key of ["name", "company", "stage", "nextStep", "owner", "source", "notes", "to"]) {
    if (patch[key] !== undefined) next[key] = patch[key];
  }
  if (patch.name !== undefined && !nonEmpty(patch.name)) throw new Error("deal needs a name");
  if (patch.replied === true) {
    next.replied = true;
    next.repliedAt = patch.repliedAt ?? deal.repliedAt ?? now;
  } else if (patch.replied === false) {
    next.replied = false;
    next.repliedAt = null;
  }
  next.followUpsStopped = next.replied === true || !activeStage(next.stage);
  if (next.stage !== deal.stage) next.history = [...(deal.history || []), { stage: next.stage, at: now }];
  next.updatedAt = now ?? deal.updatedAt ?? null;
  return assertDeal(next);
}

export function moveDeal(deal, stage, { nextStep, now = null } = {}) {
  const patch = { stage };
  if (nextStep !== undefined) patch.nextStep = nextStep;
  return updateDeal(deal, patch, { now });
}

export function markReplied(deal, { now = null } = {}) {
  return updateDeal(deal, { replied: true, repliedAt: now }, { now });
}

export function handleReply(deal, { now = null } = {}) {
  return markReplied(deal, { now });
}

export function canFollowUp(deal) {
  return Boolean(deal && dealErrors(deal).length === 0 && deal.replied !== true && deal.followUpsStopped !== true && activeStage(deal.stage));
}

export function dueDeals(deals, today) {
  if (!Array.isArray(deals)) throw new Error("deals must be a list");
  if (!isoDate(today)) throw new Error("today must be YYYY-MM-DD");
  const rows = [];
  for (const deal of deals) {
    assertDeal(deal);
    if (activeStage(deal.stage) && !deal.replied && deal.followUpsStopped !== true && deal.nextStep <= today) rows.push(deal);
  }
  return rows.sort((a, b) => a.nextStep.localeCompare(b.nextStep) || String(a.id).localeCompare(String(b.id)));
}

export function pipelineSummary(deals) {
  if (!Array.isArray(deals)) throw new Error("deals must be a list");
  const counts = Object.fromEntries(PIPELINE_STAGES.map((stage) => [stage, 0]));
  for (const deal of deals) {
    assertDeal(deal);
    counts[deal.stage] += 1;
  }
  return counts;
}

/** Scrub token-shaped strings and secret assignments from text. Idempotent. */
export function redactSecrets(value) {
  let text = String(value ?? "");
  const patterns = [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    /\b(?:sk|pk|rk)-(?:proj-)?[A-Za-z0-9_-]{8,}\b/g,
    /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
    /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
    /\bAKIA[0-9A-Z]{16}\b/g,
    /\bAIza[0-9A-Za-z_-]{20,}\b/g,
    /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
    /\b(password|passwd|secret|token|api[_-]?key|authorization)\s*[:=]\s*["']?[^\s"',;]+/gi,
  ];
  for (const pattern of patterns) text = text.replace(pattern, (match, label) => (label ? `${label}: [redacted]` : "[redacted]"));
  return text;
}

function singleLine(value, fallback = "") {
  const text = redactSecrets(value).replace(/[\r\n]+/g, " ").trim();
  return text || fallback;
}

function activeDeal(deal) {
  const errors = dealErrors(deal);
  if (errors.length) throw new Error(errors.join("; "));
  return deal;
}

/** Draft in Ava's voice. It is always a draft and never sent here. */
export function draftOutreach({ deal, creatorName, kind = "outreach", to = "", context = {}, now = null } = {}) {
  const cleanName = singleLine(creatorName || deal?.name, "");
  if (!cleanName) throw new Error("a creator name is needed for a draft");
  if (kind === "follow-up") {
    if (!canFollowUp(deal)) throw new Error("follow-ups stopped: reply received or deal is closed");
  } else if (kind !== "outreach") {
    throw new Error("draft kind must be outreach or follow-up");
  }
  activeDeal(deal);
  const offer = singleLine(context.offer, "a creator partnership with Glitch Agency");
  const angle = singleLine(context.angle, "your recent work and audience fit");
  const nextLine = kind === "follow-up" && deal.nextStep ? `I have ${deal.nextStep} free for a quick call if that helps.` : "";
  const subject = singleLine(kind === "follow-up" ? `Following up: ${offer}` : `Quick idea for ${cleanName} from Glitch Agency`);
  const bodyLines = [
    `Hi ${cleanName},`,
    "",
    kind === "follow-up"
      ? `I am following up on my note about ${offer}.`
      : `I am Ava from Glitch Agency. I am reaching out about ${offer}.`,
    `I noticed ${angle}.`,
    nextLine,
    "If this is not a fit, reply \"no\" and I will stop following up.",
    "",
    "Ava",
    "Glitch Agency",
  ].filter((line) => line !== "");
  const body = redactSecrets(bodyLines.join("\n"));
  return {
    id: `draft-${deal.id}-${kind}`,
    dealId: deal.id,
    kind,
    to: singleLine(to || deal.to || ""),
    creatorName: cleanName,
    subject,
    body,
    status: "draft",
    requiresApproval: true,
    approved: false,
    approvedBy: null,
    approvedAt: null,
    sent: false,
    createdAt: now ?? null,
  };
}

export function draftFollowUp({ deal, creatorName, to = "", context = {}, now = null } = {}) {
  if (!canFollowUp(deal)) throw new Error("follow-ups stopped: reply received or deal is closed");
  return draftOutreach({ deal, creatorName: creatorName || deal.name, kind: "follow-up", to, context, now });
}

/** Mark a draft as approved only when Andy is the approver. */
export function approveDraft(draft, { by = "", approvedBy = "", now = null } = {}) {
  if (!draft || draft.status !== "draft" || draft.sent === true) throw new Error("only an unsent draft can be approved");
  const approver = String(by || approvedBy || "").trim().toLowerCase();
  if (approver !== "andy") throw new Error("only Andy can approve a draft");
  return { ...draft, status: "approved", approved: true, approvedBy: "Andy", approvedAt: now ?? null };
}

/** Send only one approved recipient. No transport means no send. */
export function sendDraft(draft, { send = null, by = "", now = null } = {}) {
  if (!draft || draft.status === "sent" || draft.sent === true) throw new Error("draft was already sent or is invalid");
  if (draft.approved !== true || String(draft.approvedBy || "").trim().toLowerCase() !== "andy") {
    throw new Error("Andy's yes is required before sending");
  }
  if (by && String(by).trim().toLowerCase() !== "andy") throw new Error("only Andy can send an approved draft");
  if (typeof send !== "function") throw new Error("no send transport supplied; draft stays unsent");
  const to = String(draft.to ?? "");
  if (!to || /[,;]/.test(to) || /[\r\n]/.test(to)) throw new Error("send one recipient at a time, never a bulk list");
  const result = send({ to, subject: draft.subject, body: draft.body });
  return { ...draft, status: "sent", sent: true, sentAt: now ?? null, transportResult: result ?? null };
}
