/* ---------------------------------------------------------------------------
   Workspot handoff — one plan kept in one plain file.

   A handoff passes a piece of work to another workspot or agent and wakes Ava
   when it ends. The plan file is the one source of truth and has every part
   the brief asks for: the goal, the pieces in order, where each piece lives
   and what is already done. It stays readable and editable by hand:

     # Workspot handoff
     goal: ship the shop card
     created: 2026-12-16T12:00:00+08:00

     ## Goal
     ship the shop card

     ## Plan
     | # | Piece | Workspot | Where | Done |
     |---|---|---|---|---|
     | p1 | write the card | ava-chat | packages/avante-engine-sdk/src/cards.js | [ ] |
     | p2 | add the test | codex | scripts/test-ava-shop.mjs | [x] |

   Pure functions over text. No filesystem, no clock, no network.
   --------------------------------------------------------------------------- */

import { scrubSecrets } from "./ava-secrets.js";
import { slugifySlug } from "./slugify.js";
import { cutTextAt } from "./text-cut.js";
import { normalizeNewline } from "./normalize-newline.js";

export const WORKSPOT_PLAN_DIR = "memory/workspots";
export const PIECE_STATES = Object.freeze(["todo", "doing", "done", "blocked"]);

export const PIECE_MARKS = Object.freeze({ todo: "[ ]", doing: "[~]", done: "[x]", blocked: "[!]" });
const MARK_STATES = new Map(Object.entries(PIECE_MARKS).map(([state, mark]) => [mark.replace(/\s/g, ""), state]));

const flat = (value, max = 400) => {
  const text = scrubSecrets(String(value ?? ""), []).replace(/\s+/g, " ").trim();
  return text.length > max ? `${cutTextAt(text, max - 1)}…` : text;
};

const cell = (value) => flat(value, 400).replace(/\|/g, "/");

export function planSlug(text = "") {
  const slug = slugifySlug(String(text ?? ""), { lower: true, strict: true, trim: true }).split("-").filter(Boolean).slice(0, 6).join("-");
  return slug || "handoff";
}

/** Normalise one piece: id, title, workspot, where, state. */
function makePiece(input = {}, index = 0) {
  const title = flat(input.title ?? input.piece ?? "", 160);
  if (!title) throw new Error("workspots: every piece needs a title");
  const state = PIECE_STATES.includes(String(input.state || "")) ? String(input.state) : input.done ? "done" : "todo";
  return {
    id: cell(flat(input.id || `p${index + 1}`, 40)).replace(/\s+/g, "-"),
    title,
    workspot: flat(input.workspot || "ava", 80) || "ava",
    where: flat(input.where || "", 400),
    state,
  };
}

/** The plan file: goal, pieces in order, where each lives and what is done. */
export function buildWorkspotPlan({ goal = "", pieces = [], created = "" } = {}) {
  const cleanGoal = flat(goal, 400);
  if (!cleanGoal) throw new Error("workspots: a plan needs a goal");
  if (!Array.isArray(pieces) || !pieces.length) throw new Error("workspots: a plan needs at least one piece");
  const rows = pieces.map((piece, index) => makePiece(piece, index));
  const ids = new Set();
  for (const row of rows) {
    if (ids.has(row.id)) throw new Error(`workspots: duplicate piece id ${row.id}`);
    ids.add(row.id);
  }
  const lines = [
    "# Workspot handoff",
    `goal: ${cleanGoal}`,
    `created: ${flat(created, 80)}`,
    "",
    "## Goal",
    cleanGoal,
    "",
    "## Plan",
    "| # | Piece | Workspot | Where | Done |",
    "|---|---|---|---|---|",
    ...rows.map((row) => `| ${cell(row.id)} | ${cell(row.title)} | ${cell(row.workspot)} | ${cell(row.where)} | ${PIECE_MARKS[row.state]} |`),
    "",
  ];
  return lines.join("\n");
}

/** Read a plan file back into its goal and ordered pieces. */
export function parseWorkspotPlan(text = "") {
  const lines = normalizeNewline(String(text ?? "")).split("\n");
  if (!lines.some((line) => line.trim() === "# Workspot handoff")) throw new Error("workspots: not a workspot handoff plan");
  let goal = "";
  let created = "";
  const pieces = [];
  const handoffs = [];
  const ids = new Set();
  let inPlan = false;
  let inHandoffs = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith("goal:")) goal = flat(line.slice(5), 400);
    else if (line.startsWith("created:")) created = flat(line.slice(8), 80);
    else if (line === "## Plan") {
      inPlan = true;
      inHandoffs = false;
    } else if (line === "## Handoffs") {
      inHandoffs = true;
      inPlan = false;
    } else if (line.startsWith("## ")) {
      inPlan = false;
      inHandoffs = false;
    } else if (inPlan && line.startsWith("|") && !/^\|\s*-+/.test(line)) {
      const cells = line.split("|").slice(1, -1).map((value) => value.trim());
      if (cells[0] === "#") continue;
      if (cells.length !== 5) throw new Error("workspots: malformed plan row");
      const [id, title, workspot, where, done] = cells;
      if (!id || !title) throw new Error("workspots: a plan row needs an id and a piece");
      const mark = String(done || "").replace(/[`\s]/g, "").toLowerCase();
      if (!MARK_STATES.has(mark)) throw new Error(`workspots: invalid state mark for ${id}`);
      if (ids.has(id)) throw new Error(`workspots: duplicate piece id ${id}`);
      ids.add(id);
      pieces.push({ id, title, workspot: workspot || "ava", where: where || "", state: MARK_STATES.get(mark) });
    } else if (inHandoffs && line.startsWith("|") && !/^\|\s*-+/.test(line)) {
      const cells = line.split("|").slice(1, -1).map((value) => value.trim());
      if (cells[0] === "#") continue;
      if (cells.length !== 3) throw new Error("workspots: malformed handoff row");
      const [pieceId, from, to] = cells;
      if (!pieceId || !from || !to) throw new Error("workspots: a handoff row needs a piece, from and to");
      handoffs.push({ pieceId, from, to });
    }
  }
  if (!goal) throw new Error("workspots: the plan has no goal");
  if (!pieces.length) throw new Error("workspots: the plan has no pieces");
  return { goal, created, pieces, handoffs };
}

/** Every problem with a plan, or none. */
export function checkWorkspotPlan(text = "") {
  const problems = [];
  let plan;
  try {
    plan = parseWorkspotPlan(text);
  } catch (error) {
    return [String(error.message || error)];
  }
  if (!plan.goal) problems.push("no goal");
  if (!plan.pieces.length) problems.push("no pieces");
  const seen = new Set();
  for (const piece of plan.pieces) {
    if (seen.has(piece.id)) problems.push(`duplicate piece id ${piece.id}`);
    seen.add(piece.id);
    if (!piece.title) problems.push(`piece ${piece.id} has no title`);
  }
  return problems;
}

/** Rewrite one plan row, leaving every other line byte for byte. */
function rewriteRow(text, id, change) {
  const plan = parseWorkspotPlan(text);
  if (!plan.pieces.some((piece) => piece.id === id)) throw new Error(`workspots: no piece ${id}`);
  const lines = String(text ?? "").split(/(\r?\n)/);
  let inPlan = false;
  let changed = false;
  const out = lines.map((line) => {
    if (line.trim() === "## Plan") inPlan = true;
    else if (line.trim().startsWith("## ")) inPlan = false;
    if (!inPlan || !line.trim().startsWith("|")) return line;
    const cells = line.split("|");
    if (cells.length < 7) return line;
    if (cells[1].trim() !== String(id)) return line;
    const next = change({
      id: cells[1].trim(),
      title: cells[2].trim(),
      workspot: cells[3].trim(),
      where: cells[4].trim(),
      done: cells[5].trim(),
    });
    changed = true;
    return `| ${cell(next.id)} | ${cell(next.title)} | ${cell(next.workspot)} | ${cell(next.where)} | ${next.done} |`;
  });
  if (!changed) throw new Error(`workspots: no piece ${id}`);
  return out.join("");
}

/** Mark a piece's state: todo, doing, done or blocked. Append-only in spirit:
 *  only that row's checkbox changes, the rest of the plan is untouched. */
export function setPieceState(text = "", id = "", state = "todo") {
  if (!PIECE_STATES.includes(state)) throw new Error(`workspots: a state is ${PIECE_STATES.join(", ")}`);
  const done = PIECE_MARKS[state];
  return rewriteRow(text, id, (row) => ({ ...row, done }));
}

export const markPieceDone = (text, id) => setPieceState(text, id, "done");
export const markPieceDoing = (text, id) => setPieceState(text, id, "doing");

/** Add a piece at the end of the ordered list. */
export function addWorkspotPiece(text = "", piece = {}) {
  const plan = parseWorkspotPlan(text);
  const next = makePiece({ ...piece, id: piece.id || `p${plan.pieces.length + 1}` }, plan.pieces.length);
  if (plan.pieces.some((row) => row.id === next.id)) throw new Error(`workspots: duplicate piece id ${next.id}`);
  const line = `| ${cell(next.id)} | ${cell(next.title)} | ${cell(next.workspot)} | ${cell(next.where)} | ${PIECE_MARKS[next.state]} |`;
  const lines = String(text ?? "").split(/(\r?\n)/);
  let inPlan = false;
  let lastRow = -1;
  for (let i = 0; i < lines.length; i += 2) {
    const row = lines[i].trim();
    if (row === "## Plan") inPlan = true;
    else if (row.startsWith("## ")) inPlan = false;
    if (inPlan && row.startsWith("|")) lastRow = i;
  }
  const newline = lines[lastRow + 1] || (String(text).includes("\r\n") ? "\r\n" : "\n");
  lines.splice(lastRow + 1, 0, newline, line);
  return lines.join("");
}

/** Remember the latest handoff for a piece without touching the plan table. */
function recordHandoff(text, pieceId, from, to) {
  const source = String(text ?? "");
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const row = `| ${cell(pieceId)} | ${cell(from)} | ${cell(to)} |`;
  const lines = source.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === "## Handoffs");
  if (start < 0) {
    const base = source.endsWith(eol) ? source : `${source}${eol}`;
    return `${base}${eol}## Handoffs${eol}| # | From | To |${eol}|---|---|---|${eol}${row}${eol}`;
  }
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (lines[index].trim().startsWith("## ")) {
      end = index;
      break;
    }
  }
  let lastRow = -1;
  for (let index = start + 1; index < end; index += 1) {
    const line = lines[index].trim();
    if (!line.startsWith("|")) continue;
    lastRow = index;
    const cells = line.split("|").slice(1, -1).map((value) => value.trim());
    if (cells.length >= 3 && cells[0] === cell(pieceId)) {
      lines[index] = row;
      return lines.join(eol);
    }
  }
  if (lastRow >= 0) lines.splice(lastRow + 1, 0, row);
  else lines.splice(start + 1, 0, "| # | From | To |", "|---|---|---|", row);
  return lines.join(eol);
}

/** Assign a piece to another workspot, keeping where it came from and where it continues. */
export function handoffPiece(text = "", id = "", { workspot = "", where = "" } = {}) {
  const plan = parseWorkspotPlan(text);
  const piece = plan.pieces.find((row) => row.id === id);
  if (!piece) throw new Error(`workspots: no piece ${id}`);
  if (!String(workspot || "").trim()) throw new Error("workspots: a handoff needs a workspot");
  const to = flat(workspot, 80);
  const next = rewriteRow(text, id, (row) => ({
    ...row,
    workspot: to,
    where: where ? flat(where, 400) : row.where,
    done: row.done,
  }));
  const updated = setPieceState(recordHandoff(next, id, piece.workspot, to), id, "doing");
  return {
    text: updated,
    piece: { ...piece, from: piece.workspot, fromWhere: piece.where, workspot: to, where: where ? flat(where, 400) : piece.where, state: "doing" },
    wakeOn: "completion",
  };
}

/** The first piece not done yet, in plan order. */
export function nextPiece(text = "") {
  const plan = parseWorkspotPlan(text);
  return plan.pieces.find((piece) => piece.state !== "done") || null;
}

/** The plan's one-line progress. */
export function pieceProgress(piece) {
  if (!piece) return "every piece is done";
  const prefix = piece.state === "doing" ? "underway" : piece.state === "blocked" ? "blocked" : "next";
  return `${prefix} ${piece.id} ${piece.title}`;
}

export function planProgress(text = "") {
  const plan = parseWorkspotPlan(text);
  const done = plan.pieces.filter((piece) => piece.state === "done").length;
  const next = plan.pieces.find((piece) => piece.state !== "done");
  return `${done} of ${plan.pieces.length} done${next ? `; ${pieceProgress(next)}` : ""}`;
}

/**
 * A piece ended in another workspot: mark it done when it finished, and build
 * the wake turn. A failed or blocked piece stays open and says why.
 */
export function pieceCompletionWake({ plan = "", pieceId = "", outcome, detail = "", workspot = "" } = {}) {
  const parsed = parseWorkspotPlan(plan);
  const piece = parsed.pieces.find((row) => row.id === pieceId);
  if (!piece) throw new Error(`workspots: no piece ${pieceId}`);
  if (!["finished", "failed", "stopped", "asking"].includes(outcome)) throw new Error("workspots: completion outcome must be finished, failed, stopped or asking");
  const status = outcome;
  if (piece.state === "done" && status !== "finished") throw new Error("workspots: completion contradicts a done piece");
  const updated = setPieceState(plan, pieceId, status === "finished" ? "done" : "blocked");
  const after = parseWorkspotPlan(updated);
  const next = after.pieces.find((row) => row.state !== "done") || null;
  const lines = [
    `Handoff result: piece ${pieceId} "${piece.title}" in ${workspot || piece.workspot} ${status}.`,
    detail ? `Detail: ${scrubSecrets(String(detail), [])}` : "",
    next ? `Plan status: ${pieceProgress(next)} (${next.workspot}).` : "Every piece in the plan is done.",
    "Review what came back before saying it is finished.",
  ].filter(Boolean);
  return { text: updated, status, wake: lines.join("\n"), slot: `piece:${pieceId}:${status}`, next };
}

const OWNER_DECISIONS = Object.freeze([
  { category: "money", re: /\b(?:money|pay|paid|payment|price|pricing|cost|budget|spend|buy|purchase|subscription|refund|invoice|card|bank|charge|billing)\b/i },
  { category: "taste", re: /\b(?:prefer|style|taste|look|colour|color|font|logo|name|title|vibe|aesthetic|theme|design|layout|copy|brand|tone)\b/i },
  { category: "sign-in", re: /\b(?:sign[- ]?in|log[- ]?in|login|password|2fa|two[- ]?factor|verification code|account|oauth)\b/i },
  { category: "secrets", re: /\b(?:secret|api[ _-]?key|token|credential|private key)\b/i },
]);

function decisionCategory(question = "") {
  const text = String(question || "");
  for (const entry of OWNER_DECISIONS) if (entry.re.test(text)) return entry.category;
  return "";
}

const QUESTION_WORDS = new Set(["the", "and", "for", "with", "that", "this", "which", "what", "where", "when", "why", "how", "who", "should", "would", "could", "does", "did", "can", "will", "you", "your", "are", "was", "were", "use", "using", "from", "into", "about", "there", "here", "have", "has", "not", "but", "all", "any"]);
const WORDS = (text) => new Set(String(text ?? "").toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !QUESTION_WORDS.has(word)));

function knownAnswer(question, known) {
  const qWords = WORDS(question);
  if (!qWords.size) return null;
  const rows = [];
  if (Array.isArray(known)) {
    for (const entry of known) {
      if (!entry || typeof entry !== "object") continue;
      rows.push({ key: String(entry.question ?? entry.key ?? ""), answer: String(entry.answer ?? entry.value ?? ""), source: String(entry.source ?? entry.key ?? "") });
    }
  } else if (known && typeof known === "object") {
    for (const [key, value] of Object.entries(known)) {
      if (value && typeof value === "object" && "answer" in value) rows.push({ key, answer: String(value.answer ?? ""), source: String(value.source ?? key) });
      else rows.push({ key, answer: String(value ?? ""), source: key });
    }
  }
  let best = null;
  let bestScore = 0;
  for (const row of rows) {
    if (!row.answer.trim()) continue;
    const rWords = WORDS(`${row.key} ${row.answer}`);
    let shared = 0;
    for (const word of qWords) if (rWords.has(word)) shared += 1;
    if (shared > bestScore) {
      best = row;
      bestScore = shared;
    }
  }
  return best;
}

/**
 * A piece asked something. Answer from what is known, unless the question is
 * one of the person's own decisions: money, taste, sign-in or secrets. An
 * unknown non-decision gets a safe default instead of a needless question.
 */
export function answerPieceQuestion(question = "", { known = null, pieceId = "" } = {}) {
  const text = flat(question, 500);
  if (!text) throw new Error("workspots: a question is required");
  const category = decisionCategory(text);
  if (category) {
    return {
      askedUser: true,
      answered: false,
      category,
      pieceId,
      question: text,
      reply: `Ask the user: this is their ${category} decision, not one I can make from what is known.`,
    };
  }
  const hit = knownAnswer(text, known);
  if (hit) {
    return {
      askedUser: false,
      answered: true,
      category: "known",
      pieceId,
      question: text,
      answer: hit.answer,
      source: hit.source,
      reply: hit.answer,
    };
  }
  return {
    askedUser: false,
    answered: true,
    category: "default",
    assumption: true,
    pieceId,
    question: text,
    answer: "Not known. Keep the smallest reversible default and record it in the plan.",
    source: "default",
    reply: "Not known. Keep the smallest reversible default and record it in the plan.",
  };
}
