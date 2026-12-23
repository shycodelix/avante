#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bot-jobs — the schedule file the bot's /jobs command reads and writes (14.4).

   The schedule is committed at `plans/jobs.json`, not `.internal/SCHEDULE.json`,
   because a Vercel route cannot read a private checkout and a CI job cannot
   persist a gitignored file. The private path is still honoured when it exists,
   so the laptop runtime and the live bot agree.

   Commands (the same text Telegram sends):
     node scripts/bot-jobs.mjs "/jobs"                    list
     node scripts/bot-jobs.mjs "/jobs add 0 8 * * * check the repos"
     node scripts/bot-jobs.mjs "/jobs pause 1"
     node scripts/bot-jobs.mjs "/jobs rm 1"
     node scripts/bot-jobs.mjs --due                      jobs due at this minute
     node scripts/bot-jobs.mjs --mark 1                   stamp lastRun = now
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { BOT_OWNER, applyJobCommand, dueJobs, jobCommand, jobsFrom } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { createReceipt, receiptIdFor, updateReceipt } from "../packages/avante-engine-sdk/src/work-receipt.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SCHEDULE_PATH = "plans/jobs.json";
export const RECEIPTS_DIR = ".internal/RECEIPTS";

/** A durable receipt per job dispatch, written before anything is sent. */
export function receiptPath(id, root = ROOT) {
  return join(root, RECEIPTS_DIR, `${id}.json`);
}

export function readReceipt(id, root = ROOT) {
  try {
    const receipt = JSON.parse(readFileSync(receiptPath(id, root), "utf8"));
    return receipt && receipt.id ? receipt : null;
  } catch {
    return null;
  }
}

export function writeReceipt(receipt, root = ROOT) {
  const path = receiptPath(receipt.id, root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(receipt, null, 2) + "\n");
  return path;
}

function jobReceiptId(job, now) {
  const requestId = `job:${job.id}:${now.toISOString().slice(0, 16)}`;
  return receiptIdFor({ owner: BOT_OWNER.id, goal: job.prompt, source: "job", requestId });
}

/** The private copy wins when it exists; it is the one a laptop writes. */
export function schedulePath(root = ROOT) {
  const privatePath = join(root, ".internal", "SCHEDULE.json");
  return existsSync(privatePath) ? privatePath : join(root, SCHEDULE_PATH);
}

export function loadSchedule(root = ROOT) {
  const path = schedulePath(root);
  if (!existsSync(path)) return { jobs: [] };
  try {
    return { jobs: jobsFrom(JSON.parse(readFileSync(path, "utf8"))) };
  } catch {
    return { jobs: [] };
  }
}

export function saveSchedule(schedule, root = ROOT) {
  const path = schedulePath(root);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify({ jobs: jobsFrom(schedule) }, null, 2) + "\n");
  return path;
}

/** The jobs due now, each stamped so a second pass this minute skips it. */
export function takeDue(root = ROOT, now = new Date()) {
  const schedule = loadSchedule(root);
  const due = dueJobs(schedule, now);
  if (due.length) {
    const stamp = now.toISOString();
    const marked = {
      jobs: jobsFrom(schedule).map((job) => (due.some((entry) => entry.id === job.id) ? { ...job, lastRun: stamp } : job)),
    };
    saveSchedule(marked, root);
  }
  return due;
}

/**
 * The runner (15.5): a job that is due becomes a work order, and the order
 * worker does the work. Nothing is sent when the token is absent — a job is
 * not marked as run when it was never sent.
 */
export async function dueRun({ root = ROOT, now = new Date(), dispatch } = {}) {
  const due = dueJobs(loadSchedule(root), now);
  if (!due.length) return { due: [], sent: [] };
  if (typeof dispatch !== "function") return { due, sent: [], why: "no dispatcher" };
  const sent = await Promise.all(due.map(async (job) => {
    const requestId = `job:${job.id}:${now.toISOString().slice(0, 16)}`;
    const receiptId = jobReceiptId(job, now);
    let receipt = readReceipt(receiptId, root);
    if (!receipt) {
      const created = createReceipt({
        id: receiptId,
        owner: BOT_OWNER.id,
        goal: job.prompt,
        source: "job",
        requestId,
        check: job.check || "the job's existing gate",
        assumptions: ["scheduled job runs under the existing authorization"],
        now,
        status: "queued",
      });
      if (!created.ok) {
        return { id: job.id, prompt: job.prompt, ok: false, why: created.reason, receiptId };
      }
      receipt = created.receipt;
    }
    if (receipt.attempted) {
      return {
        id: job.id,
        prompt: job.prompt,
        ok: receipt.status === "accepted" || receipt.status === "done",
        why: "already dispatched for this receipt; not sent twice",
        duplicate: true,
        receiptId,
        status: receipt.status,
        attempted: true,
        receipt,
      };
    }
    // Persist the original goal and brief before any side effect. If the
    // process dies after this write, a retry reuses this id and does not send
    // a second execution.
    const pending = { ...receipt, attempted: true, status: "queued", updatedAt: new Date(now).toISOString() };
    writeReceipt(pending, root);
    const out = (await dispatch(job, pending)) || { ok: false, why: "the dispatch returned nothing" };
    let updated = pending;
    if (out.ok) {
      const accepted = updateReceipt(pending, { status: "accepted", at: now, note: "dispatch accepted; not done" });
      updated = { ...(accepted.receipt || pending), attempted: true };
    } else if (out.unknown) {
      updated = { ...pending, lastError: out.why || "outcome unknown" };
    } else if (out.refused) {
      const refused = updateReceipt(pending, { status: "refused", at: now, note: out.why || "dispatch refused" });
      updated = { ...(refused.receipt || pending), lastError: out.why || "dispatch refused", attempted: true };
    } else if (out.notSet || /not set|no token/i.test(out.why || "")) {
      updated = { ...pending, attempted: false, status: "not_dispatched", lastError: out.why || "not sent" };
    } else {
      updated = { ...pending, attempted: false, status: "not_dispatched", lastError: out.why || "dispatch failed" };
    }
    writeReceipt(updated, root);
    return {
      id: job.id,
      prompt: job.prompt,
      ...out,
      receiptId,
      status: updated.status,
      attempted: updated.attempted,
      receipt: updated,
      ...(out.unknown ? { unknown: true } : {}),
    };
  }));
  const stamp = now.toISOString();
  const okIds = sent.filter((entry) => entry.ok || entry.refused).map((entry) => entry.id);
  if (okIds.length) {
    const schedule = loadSchedule(root);
    saveSchedule({ jobs: jobsFrom(schedule).map((job) => (okIds.includes(job.id) ? { ...job, lastRun: stamp } : job)) }, root);
  }
  return { due, sent };
}

/** The dispatch the runner uses: the same event the bridge sends, with a receipt. */
export function githubDispatch(
  job,
  { token = process.env.GH_DISPATCH_TOKEN || "", fetchImpl = fetch, receipt = job?.receipt || null, timeoutMs = 10_000 } = {},
) {
  const receiptId = receipt?.id || job?.receiptId || "";
  if (!token) return { ok: false, why: "GH_DISPATCH_TOKEN is not set", notSet: true, receiptId };
  const request = {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "user-agent": "avanteenginebot",
    },
    body: JSON.stringify({
      event_type: "buffy",
      client_payload: {
        instruction: job.prompt,
        owner: BOT_OWNER.id,
        title: `job: ${job.prompt}`,
        goal: job.prompt,
        receipt_id: receiptId,
        receipt_status: receipt?.status || "queued",
        idempotency_key: receiptId,
        intent_brief: receipt?.brief || null,
      },
    }),
  };
  if (timeoutMs && typeof AbortSignal?.timeout === "function") request.signal = AbortSignal.timeout(timeoutMs);
  return fetchImpl("https://api.github.com/repos/shycodelix/avante/dispatches", request)
    .then((res) =>
      res.ok
        ? { ok: true, why: "dispatched", receiptId }
        : { ok: false, refused: true, why: `GitHub refused the dispatch (HTTP ${res.status})`, receiptId },
    )
    .catch((error) => {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      return {
        ok: false,
        unknown: true,
        why: timedOut
          ? "the dispatch request timed out; outcome unknown — check the receipt before retrying"
          : "the dispatch request did not go through; outcome unknown — check the receipt before retrying",
        receiptId,
      };
    });
}

async function main(argv) {
  const args = argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? args[rootIndex + 1] : ROOT;
  const rest = args.filter((arg, index) => !arg.startsWith("--root") && args[index - 1] !== "--root");

  if (args.includes("--run")) {
    const result = await dueRun({ root, dispatch: (job, receipt) => githubDispatch(job, { receipt }) });
    if (!result.due.length) {
      console.log("no job is due.");
      return;
    }
    if (result.why) {
      console.log(`due: ${result.due.map((job) => job.id).join(", ")} — not sent: ${result.why}.`);
      return;
    }
    for (const entry of result.sent) {
      console.log(`job ${entry.id} ${entry.ok ? "sent" : "not sent"} (${entry.receiptId || "no receipt"} ${entry.status || ""}): ${entry.prompt}${entry.ok ? "" : ` (${entry.why})`}`);
    }
    return;
  }
  if (args.includes("--due")) {
    const due = takeDue(root);
    if (!due.length) return;
    process.stdout.write(JSON.stringify(due, null, 2) + "\n");
    return;
  }
  if (args.includes("--mark")) {
    const id = args[args.indexOf("--mark") + 1];
    const schedule = loadSchedule(root);
    const now = new Date().toISOString();
    saveSchedule({ jobs: jobsFrom(schedule).map((job) => (job.id === id ? { ...job, lastRun: now } : job)) }, root);
    console.log(`job ${id} marked at ${now}`);
    return;
  }

  const command = jobCommand(rest.join(" "));
  if (!command) {
    console.error('bot-jobs: give a /jobs command, or --due, or --mark <id>');
    process.exit(2);
  }
  const schedule = loadSchedule(root);
  const result = applyJobCommand(schedule, command);
  if (command.action !== "list") saveSchedule(result.schedule, root);
  console.log(result.reply);
}

if (process.argv[1] && basename(process.argv[1]) === "bot-jobs.mjs") main(process.argv);
