/* ---------------------------------------------------------------------------
   work-receipt — durable, correlated receipts for explicit work requests (R-390).

   Adapts the pre-write intent brief principle from pstack's in-your-own-words
   skill (MIT, cursor/plugins commit 48669ee2546d78385e7ef9373fa389050f03b910):
   before a substantive authorized task writes anything, keep the original goal,
   allowed scope, invariants, acceptance evidence and uncertainty together, and
   keep assumptions separate from the user's instructions. This is a local
   pure module: no model call, no network, no new permission and no paid lane.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { arrayUniq } from "./array-uniq.js";

export const PROTECTED_PATHS = Object.freeze([
  "secrets/",
  ".env",
  "licenses.json",
  "LICENSE",
  ".github/workflows/",
  "SECURITY.md",
]);

const INITIAL_STATUSES = new Set(["queued", "accepted"]);
const STATUSES = new Set(["queued", "accepted", "running", "refused", "not_dispatched", "done", "failed", "cancelled"]);
const PATH_RE = /[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+|\b[A-Za-z0-9_-]+\.(?:md|mjs|js|json|ya?ml|txt|py|rs|ts|tsx|css|html)\b/g;
const PLAYBACK_RE = /^\s*(?:\/?play(?:back)?|\/?replay)\b|^\s*(?:show|display|preview)\s+(?:me\s+)?(?:the\s+)?(?:last\s+)?(?:clip|video|reel|playback|output)\b/i;
const STATUS_RE = /^\s*\/(?:status|model|jobs|skills|plugins|awake|start|buffy|help)\b|^\s*(?:are you doing|what(?:'s| is) the status|is this being (?:worked|done|handled)|what are you working on)\b/i;
const PLAN_ONLY_RE = /\b(?:plan\s+only|only\s+(?:a\s+)?plan|just\s+draft(?:\s+it)?|draft\s+only|no\s+(?:execution|dispatch)|(?:do not|don\x27t|never)\s+(?:execute|dispatch|implement)|(?:show|give|review)\s+(?:me\s+)?(?:the\s+)?(?:proposed\s+)?plan\s+first)\b/i;
const CHATTER_RE = /^\s*(?:hi|hello|hey|thanks|thank you|good (?:morning|evening|afternoon|night))\b[\s!.?]*$/i;
const FORBIDDEN_RE = /(?:do not|don't|never|must not)\s+(?:touch|edit|change|modify|write to|alter|include)\s+[^,;\n]+/gi;
const ONLY_RE = /\bonly\s+([^,;\n]+)/i;

const clean = (value) => String(value ?? "").trim();
const list = (value) => {
  if (Array.isArray(value)) return value.map(clean).filter(Boolean);
  const text = clean(value);
  return text ? [text] : [];
};
const unique = (values) => arrayUniq(values.map(clean).filter(Boolean));

/** What a message is: explicit work, read-only playback, status, chatter, or empty. */
export function classifyRequest(text) {
  const goal = clean(text);
  if (!goal) return "empty";
  if (PLAYBACK_RE.test(goal)) return "playback";
  if (PLAN_ONLY_RE.test(goal)) return "plan";
  if (STATUS_RE.test(goal)) return "status";
  if (CHATTER_RE.test(goal)) return "chatter";
  return "work";
}

function protectedHit(text) {
  const lower = clean(text).toLowerCase();
  return PROTECTED_PATHS.find((entry) => lower.includes(entry.toLowerCase())) || "";
}

function pathsIn(text) {
  const stripped = clean(text).replace(/https?:\/\/\S+/gi, " ");
  return unique(stripped.match(PATH_RE) || []);
}

function forbiddenClauses(text) {
  const matches = [...clean(text).matchAll(FORBIDDEN_RE)].map((match) => clean(match[0]));
  return unique(matches);
}

function forbiddenPaths(text) {
  return unique(forbiddenClauses(text).flatMap((clause) => pathsIn(clause)));
}

function isForbidden(value, text) {
  const lower = clean(value).toLowerCase();
  if (!lower) return false;
  const paths = forbiddenPaths(text);
  if (paths.some((path) => lower.includes(path.toLowerCase()))) return true;
  return forbiddenClauses(text).some((clause) => {
    const rest = clean(clause.replace(/^.*?\b(?:touch|edit|change|modify|write to|alter|include)\s+/i, "")).toLowerCase();
    return rest && (lower === rest || lower.includes(rest) || rest.includes(lower));
  });
}

function onlyClause(text) {
  const match = ONLY_RE.exec(clean(text));
  if (!match) return { phrase: "", tokens: [] };
  const phrase = clean(match[1]);
  const tokens = pathsIn(phrase);
  return { phrase, tokens: tokens.length ? tokens : [phrase.toLowerCase()] };
}

function withinOnly(value, only) {
  const lower = clean(value).toLowerCase();
  if (!only.phrase) return true;
  if (only.tokens.some((token) => lower === token || lower.endsWith(token) || lower.includes(token))) return true;
  return lower.includes(only.phrase.toLowerCase()) || only.phrase.toLowerCase().includes(lower);
}

/**
 * The brief persisted before side effects. The user's instruction is the goal;
 * assumptions are inferred defaults and never joined to allowed scope.
 */
export function intentBriefFor(goal, options = {}) {
  const text = clean(goal);
  const kind = classifyRequest(text);
  if (!text) return { ok: false, kind: "empty", reason: "the request needs a goal" };
  if (kind !== "work") {
    return {
      ok: false,
      kind,
      readOnly: kind === "playback" || kind === "status" || kind === "plan",
      reason:
        kind === "playback"
          ? "playback is read-only, not execution"
          : kind === "plan"
            ? "plan requests are read-only, not execution"
            : kind === "status"
              ? "status requests are read-only, not execution"
            : "not an explicit work request",
    };
  }

  const forbidden = forbiddenClauses(text);
  const withoutForbidden = text.replace(FORBIDDEN_RE, " ");
  const hit = protectedHit(withoutForbidden);
  if (hit) return { ok: false, kind: "work", reason: `conflicting scope: names a protected path (${hit})` };

  const only = onlyClause(withoutForbidden);
  const requiredPaths = pathsIn(withoutForbidden);
  const forbiddenNow = forbiddenPaths(text);
  const contradiction = [...requiredPaths, ...only.tokens].find((token) => isForbidden(token, text));
  if (contradiction) {
    return {
      ok: false,
      kind: "work",
      needsClarification: true,
      reason: `conflicting scope: ${contradiction} is both required and forbidden`,
    };
  }
  if (requiredPaths.some((path) => forbiddenNow.includes(path) && !withoutForbidden.includes(path))) {
    return { ok: false, kind: "work", needsClarification: true, reason: "conflicting scope" };
  }

  const requested = list(options.requestedScope);
  for (const entry of requested) {
    const entryHit = protectedHit(entry);
    if (entryHit) return { ok: false, kind: "work", reason: `conflicting scope: protected path (${entryHit})` };
    if (isForbidden(entry, text)) return { ok: false, kind: "work", reason: `conflicting scope: ${entry} is forbidden` };
    if (!withinOnly(entry, only)) {
      return { ok: false, kind: "work", reason: "conflicting scope: requested scope expands beyond the explicit only restriction" };
    }
  }

  const allowedScope = requested.length
    ? requested
    : only.tokens.length
      ? only.tokens.filter((token) => !isForbidden(token, text))
      : requiredPaths.filter((path) => !forbiddenNow.includes(path)).length
        ? requiredPaths.filter((path) => !forbiddenNow.includes(path))
        : [only.phrase ? only.phrase : "only the work described by the stated goal"];

  const assumptions = list(options.assumptions);
  const invariants = unique([
    "existing authorization and approval boundary unchanged",
    "no new tools and no broader Full Access",
    "no multiple owners on the same item",
    "no arbitrary shell/model instructions or external actions without existing approval",
    ...list(options.invariants),
    ...forbidden.map((clause) => clause.toLowerCase()),
    ...(only.phrase ? [`only ${only.phrase}`] : []),
  ]);
  const explicitEvidence = list(options.evidence);
  const check = clean(options.check);
  const acceptanceEvidence = explicitEvidence.length
    ? explicitEvidence
    : check
      ? [check]
      : ["a recorded check or artifact matching this receipt; done only with real evidence"];
  const uncertainty = unique([
    ...list(options.uncertainty),
    ...(assumptions.length ? ["depends on the stated assumptions until a check confirms them"] : []),
    "the real check has not been recorded before side effects",
  ]);

  return {
    ok: true,
    kind: "work",
    brief: {
      schema: 1,
      goal: text,
      instruction: text,
      allowedScope,
      invariants,
      acceptanceEvidence,
      uncertainty,
      assumptions,
    },
  };
}

/** A stable durable id for one explicit permitted request and its retries. */
export function receiptIdFor({ owner = "", goal = "", source = "", requestId = "" } = {}) {
  const key = `${clean(owner)}\n${clean(source)}\n${clean(requestId)}\n${clean(goal)}`;
  return `rcpt-${createHash("sha256").update(key).digest("hex").slice(0, 16)}`;
}

/** A receipt starts queued or accepted; it never starts done. */
export function createReceipt({
  owner = "",
  goal = "",
  source = "engine",
  requestId = "",
  check = "",
  requestedScope,
  assumptions,
  invariants,
  evidence,
  uncertainty,
  now = new Date(),
  status = "queued",
  id = "",
} = {}) {
  if (!INITIAL_STATUSES.has(status)) {
    return { ok: false, reason: "a receipt starts queued or accepted, not done" };
  }
  const brief = intentBriefFor(goal, { check, requestedScope, assumptions, invariants, evidence, uncertainty });
  if (!brief.ok) return brief;
  const at = new Date(now).toISOString();
  const receiptId = clean(id) || receiptIdFor({ owner, goal, source, requestId });
  return {
    ok: true,
    receipt: {
      schema: 1,
      id: receiptId,
      owner: clean(owner),
      source: clean(source) || "engine",
      requestId: clean(requestId),
      goal: brief.brief.goal,
      instruction: brief.brief.instruction,
      status,
      createdAt: at,
      updatedAt: at,
      attempted: false,
      brief: brief.brief,
      evidence: [],
      history: [{ status, at, note: status === "accepted" ? "accepted before side effects" : "queued before side effects" }],
    },
  };
}

function validEvidenceEntry(entry) {
  if (typeof entry === "string") return clean(entry).length > 0;
  if (!entry || typeof entry !== "object") return false;
  if (entry.passed === false) return false;
  return entry.passed === true || entry.status === "passed" || entry.result === "passed" || entry.ok === true;
}

export function validEvidence(evidence) {
  const entries = Array.isArray(evidence) ? evidence : evidence ? [evidence] : [];
  return entries.length > 0 && entries.every(validEvidenceEntry);
}

/** Update a receipt. Done needs real evidence; identical repeated updates are idempotent. */
export function updateReceipt(receipt, { status, at = new Date(), evidence, note = "" } = {}) {
  if (!receipt || typeof receipt !== "object" || !receipt.id) return { ok: false, reason: "no receipt" };
  if (!STATUSES.has(status)) return { ok: false, reason: `unknown receipt status: ${status}`, receipt };
  if (status === "done" && !validEvidence(evidence)) {
    return { ok: false, reason: "done requires real evidence", receipt };
  }
  const nextEvidence = evidence === undefined ? receipt.evidence || [] : Array.isArray(evidence) ? evidence : [evidence];
  const previousEvidence = Array.isArray(receipt.evidence) ? receipt.evidence : [];
  if (receipt.status === status && JSON.stringify(previousEvidence) === JSON.stringify(nextEvidence)) {
    return { ok: true, duplicate: true, receipt };
  }
  const iso = new Date(at).toISOString();
  return {
    ok: true,
    duplicate: false,
    receipt: {
      ...receipt,
      status,
      evidence: nextEvidence,
      updatedAt: iso,
      history: [
        ...(Array.isArray(receipt.history) ? receipt.history : []),
        { status, at: iso, ...(note ? { note } : {}) },
      ],
    },
  };
}

function evidenceLine(entry) {
  if (typeof entry === "string") return entry;
  return [
    entry.check || entry.name || "check",
    entry.summary || "",
    entry.url || "",
    entry.passed === true ? "passed" : entry.passed === false ? "failed" : entry.conclusion || entry.status || entry.result || "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The follow-up answer: exact matching receipt with evidence, or honest unavailable. */
export function receiptReport(receipt, { id = "" } = {}) {
  const want = clean(id);
  if (!receipt || typeof receipt !== "object") {
    return { ok: false, id: want, status: "unavailable", line: `receipt ${want || "?"}: unavailable — no matching receipt was found.` };
  }
  if (want && receipt.id !== want) {
    return { ok: false, id: want, status: "unavailable", line: `receipt ${want}: unavailable — it does not match the recorded receipt.` };
  }
  const evidence = Array.isArray(receipt.evidence) ? receipt.evidence : [];
  const lines = [`receipt: ${receipt.id}`, `status: ${receipt.status}`, `goal: ${receipt.goal}`];
  if (evidence.length) {
    for (const entry of evidence) lines.push(`evidence: ${evidenceLine(entry)}`);
  } else {
    lines.push("evidence: unavailable — no recorded check result yet");
  }
  if (receipt.status === "done" && !validEvidence(evidence)) {
    lines.push("not accepted: done without real evidence is not a completion");
  }
  return { ok: true, id: receipt.id, status: receipt.status, line: lines.join("\n") };
}

/** Pick the run that advertises this receipt; never a newer unrelated run. */
export function selectDispatchRun(runs, receiptId) {
  const want = clean(receiptId);
  if (!/^rcpt-[0-9a-f]{16}$/.test(want)) return null;
  const candidates = Array.isArray(runs) ? runs : [];
  return (
    candidates.find((run) =>
      [run?.name, run?.display_title].some(
        (value) => typeof value === "string" && value.split(/\s+/).includes(want),
      ),
    ) || null
  );
}
