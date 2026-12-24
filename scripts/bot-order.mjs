#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bot-order — Andy's Telegram prompt as a work order (section 12.1).

   The planner is pure: it decides whether the prompt may become an order, names
   the branch, writes the order body and the revert line. The workflow that
   calls it (`.github/workflows/buffy.yml`) owns the git work — branch, gate,
   merge — because a planner that also pushed would be the thing section 12.3
   forbids.

   Guards, in the order they are checked:
   - only the owner's chat id may start an order;
   - a prompt that names a protected path is refused (12.3's list);
   - one order at a time: a running order waits, it never runs in parallel;
   - three orders an hour, counted from the order files themselves.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { BOT_OWNER } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { ordersIn } from "./bot-status.mjs";
import { fireWatches } from "./heartbeat.mjs";
import { classifyRequest, createReceipt, intentBriefFor, receiptIdFor } from "../packages/avante-engine-sdk/src/work-receipt.js";
import { cutTextAt } from "../packages/avante-engine-sdk/src/text-cut.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const ORDER_LIMIT_PER_HOUR = 3;

/** 12.3's list. A prompt that names one of these is refused, not reviewed. */
export const PROTECTED = [
  "secrets/",
  ".env",
  "licenses.json",
  "LICENSE",
  ".github/workflows/",
  "SECURITY.md",
];

/** A stable, short id from the prompt: the branch name and the file name. */
export function slugOf(prompt, max = 48) {
  const slug = String(prompt || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
  return slug || "order";
}

/** `2026-12-11T00-42Z` — sorts by time, and is safe in a file name. */
export function stampOf(now = new Date()) {
  return now.toISOString().replace(/\.\d+Z$/, "Z").replace(/:/g, "-");
}

function protectedHit(prompt) {
  const lower = String(prompt || "").toLowerCase();
  return PROTECTED.find((entry) => lower.includes(entry.toLowerCase())) || "";
}

/**
 * The decision. `owner` is the Telegram chat id, and it must be Andy's; a
 * string comparison, so a number and a string agree.
 */
export function planOrder(prompt, { owner = "", orders = [], now = new Date(), requestId = "" } = {}) {
  const goal = String(prompt || "").trim();
  if (String(owner) !== BOT_OWNER.id) {
    return { allowed: false, reason: "only the owner's chat may start a work order" };
  }
  if (!goal) return { allowed: false, reason: "the order needs a goal" };
  const hit = protectedHit(goal);
  if (hit) return { allowed: false, reason: `the order names a protected path (${hit})` };
  const kind = classifyRequest(goal);
  if (kind === "playback" || kind === "plan") return { allowed: false, readOnly: true, kind, reason: `${kind} is read-only, not a work order` };
  if (kind !== "work") return { allowed: false, kind, reason: "not an explicit work request" };
  const running = orders.find((order) => order.state === "running");
  if (running) return { allowed: false, reason: `order ${running.id} is still running; one at a time` };

  const hourAgo = now.getTime() - 60 * 60 * 1000;
  const recent = orders.filter((order) => {
    const at = Date.parse(order.created || "");
    return Number.isFinite(at) && at > hourAgo;
  });
  if (recent.length >= ORDER_LIMIT_PER_HOUR) {
    return { allowed: false, reason: `${recent.length} orders in the last hour; the cap is ${ORDER_LIMIT_PER_HOUR}` };
  }

  const slug = slugOf(goal);
  const id = `${stampOf(now)}-${slug}`;
  // The branch is unique per order. Two orders with the same words used to
  // share a branch, and the second push was refused as a non-fast-forward, so
  // the order died before its gate.
  const branch = `bot/${slug}-${stampOf(now).slice(0, 16).toLowerCase().replace("t", "-")}`;
  const check = "npm test (the engine's own gate), then the consumer build for any synced repo";
  const assumptions = ["the order runs on its dedicated branch after the existing gate"];
  const brief = intentBriefFor(goal, { check, assumptions });
  if (!brief.ok) return { allowed: false, reason: brief.reason, ...(brief.needsClarification ? { needsClarification: true } : {}) };
  const receiptId = requestId ? receiptIdFor({ owner: String(owner), goal, source: "order", requestId }) : id;
  const created = createReceipt({
    id: receiptId,
    owner: String(owner),
    goal,
    source: "order",
    requestId: requestId || id,
    check,
    assumptions,
    now,
    status: "queued",
  });
  if (!created.ok) return { allowed: false, reason: created.reason };
  return {
    allowed: true,
    id,
    slug,
    branch,
    path: `.internal/ORDERS/${id}.md`,
    title: goal.length > 80 ? `${cutTextAt(goal, 77)}...` : goal,
    check,
    receiptId,
    receipt: created.receipt,
    status: created.receipt.status,
    brief: created.receipt.brief,
    revert: `git revert -m 1 <merge-sha>   # or: git branch -D ${branch}`,
  };
}

/**
 * The committed order ledger (`plans/orders.json`). `.internal/ORDERS/` is not
 * in git, so on a runner the caps saw an empty list and never held. This file
 * is committed with the order, so the next run — on a laptop or on CI — counts
 * the orders that came before it.
 */
export const LEDGER_PATH = "plans/orders.json";

export function ledgerIn(root = ROOT) {
  try {
    const data = JSON.parse(readFileSync(join(root, LEDGER_PATH), "utf8"));
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

/** Record an accepted order. The last fifty rows are enough for a one-hour cap. */
export function appendLedger(plan, root = ROOT, { now = new Date() } = {}) {
  const receiptId = plan.receiptId || plan.id;
  const row = {
    id: plan.id,
    created: now.toISOString(),
    state: "open",
    branch: plan.branch,
    title: plan.title,
    receiptId,
    receiptStatus: plan.receipt?.status || plan.status || "queued",
    brief: plan.brief || plan.receipt?.brief || null,
  };
  const next = ledgerIn(root)
    .filter((order) => order.id !== row.id && order.receiptId !== receiptId)
    .concat(row)
    .slice(-50);
  const path = join(root, LEDGER_PATH);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify({ orders: next }, null, 2) + "\n");
  return next;
}

/** The order file: goal, expected files, the check that proves it, the revert. */
export function orderFile(plan, prompt, { now = new Date() } = {}) {
  const brief = plan.brief || plan.receipt?.brief || {
    goal: String(prompt || "").trim(),
    allowedScope: ["only the work described by the stated goal"],
    invariants: ["existing authorization and approval boundary unchanged"],
    acceptanceEvidence: [plan.check || "the order's own check"],
    uncertainty: ["the real check has not been recorded before side effects"],
    assumptions: [],
  };
  return [
    "# Work order",
    "",
    `state: open`,
    `id: ${plan.id}`,
    `receipt: ${plan.receiptId || plan.id}`,
    `receipt_status: ${plan.status || plan.receipt?.status || "queued"}`,
    `title: ${plan.title}`,
    `created: ${now.toISOString()}`,
    `branch: ${plan.branch}`,
    `check: ${plan.check}`,
    "",
    "## Goal",
    "",
    String(prompt || "").trim(),
    "",
    "## Intent brief",
    "",
    `- goal: ${brief.goal}`,
    `- allowed scope: ${(brief.allowedScope || []).join("; ")}`,
    `- invariants: ${(brief.invariants || []).join("; ")}`,
    `- acceptance evidence: ${(brief.acceptanceEvidence || []).join("; ")}`,
    `- uncertainty: ${(brief.uncertainty || []).join("; ")}`,
    `- assumptions (not user instructions): ${(brief.assumptions || []).join("; ") || "none"}`,
    "",
    "## Files this order expects to touch",
    "",
    "- none named yet; the worker records them before it commits",
    "",
    "## Check that proves it",
    "",
    plan.check,
    "",
    "## Revert",
    "",
    "```",
    plan.revert,
    "```",
    "",
  ].join("\n");
}

/** The reply Telegram gets when an order is accepted. */
export function orderReply(plan, { commit = "" } = {}) {
  return [
    `Work order accepted: ${plan.title}`,
    `receipt: ${plan.receiptId || plan.id} (${plan.status || plan.receipt?.status || "queued"} — not done)`,
    `branch: ${plan.branch}`,
    `order: ${plan.path}`,
    `check: ${plan.check}`,
    commit ? `commit: ${commit}` : "commit: not yet — the gate runs first",
    `revert: ${plan.revert}`,
  ].join("\n");
}

/**
 * An order ended: wake the watchers that waited for it, now, not on the next beat.
 *
 * The order's own last reply is what the wake carries, so a watcher can say what
 * the order did without reading the order file.
 */
export async function finishOrder(orderId, { exitCode = 0, tail = "", root = ROOT, now = Date.now(), decide, send } = {}) {
  return fireWatches({ root, now, finished: { orderId, exitCode, tail }, ...(decide ? { decide } : {}), ...(send ? { send } : {}) });
}

async function main(argv) {
  const args = argv.slice(2);
  const finishAt = args.indexOf("--finish");
  if (finishAt >= 0) {
    // node scripts/bot-order.mjs --finish <orderId> <exitCode> ["<tail>"]
    const orderId = args[finishAt + 1] || "";
    const exitCode = Number(args[finishAt + 2] || 0);
    const tail = args[finishAt + 3] || "";
    const out = await finishOrder(orderId, { exitCode, tail, root: args.includes("--root") ? args[args.indexOf("--root") + 1] : ROOT });
    console.error(`bot-order: ${out.wakes} wake(s) for order ${orderId}, ${out.sent} sent`);
    return;
  }
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? args[rootIndex + 1] : ROOT;
  const ownerIndex = args.indexOf("--owner");
  const owner = ownerIndex >= 0 ? args[ownerIndex + 1] : BOT_OWNER.id;
  const requestIndex = args.indexOf("--request-id");
  const requestId = requestIndex >= 0 ? args[requestIndex + 1] || "" : "";
  const prompt = args.filter((arg, index) => {
    if (arg.startsWith("--")) return false;
    const before = args[index - 1];
    return before !== "--root" && before !== "--owner" && before !== "--request-id";
  }).join(" ");
  const orders = ordersIn(join(root, ".internal", "ORDERS")).concat(ledgerIn(root));
  const plan = planOrder(prompt, { owner, orders, requestId });
  if (!plan.allowed) {
    console.error(`bot-order: refused: ${plan.reason}`);
    process.exit(1);
  }
  if (args.includes("--write")) {
    const path = join(root, plan.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, orderFile(plan, prompt));
    appendLedger(plan, root);
    console.log(orderReply(plan));
    return;
  }
  process.stdout.write(JSON.stringify(plan, null, 2) + "\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv).catch((error) => {
    console.error(`bot-order: ${error.message}`);
    process.exit(1);
  });
}
