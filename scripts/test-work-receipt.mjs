/* ---------------------------------------------------------------------------
   R-390: durable correlated receipts for explicit work requests.

   The tests use only local fakes and temp roots. No network, no model call and
   no paid lane. Each property is exercised fail-before, pass-after.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { BOT_OWNER } from "../packages/avante-engine-sdk/src/ai-cli.js";
import {
  classifyRequest,
  createReceipt,
  intentBriefFor,
  receiptIdFor,
  receiptReport,
  selectDispatchRun,
  updateReceipt,
} from "../packages/avante-engine-sdk/src/work-receipt.js";
import { appendLedger, orderFile, orderReply, planOrder } from "./bot-order.mjs";
import { dueRun, githubDispatch, readReceipt } from "./bot-jobs.mjs";

test("a clear authorized request gets one brief that keeps the user's goal apart from assumptions", () => {
  const goal = "Fix the Telegram webhook test in scripts/test-telegram-webhook.mjs";
  const brief = intentBriefFor(goal, {
    check: "node --test scripts/test-telegram-webhook.mjs",
    assumptions: ["the existing test fixture is the right harness"],
  });
  assert.equal(brief.ok, true);
  assert.equal(brief.brief.goal, goal, "the receipt retains the actual user goal");
  assert.equal(brief.brief.instruction, goal, "the user's instruction is kept verbatim");
  assert.deepEqual(brief.brief.assumptions, ["the existing test fixture is the right harness"]);
  assert.ok(brief.brief.allowedScope.includes("scripts/test-telegram-webhook.mjs"));
  assert.ok(brief.brief.invariants.some((line) => /authorization/.test(line)));
  assert.ok(brief.brief.acceptanceEvidence.includes("node --test scripts/test-telegram-webhook.mjs"));
  assert.ok(Array.isArray(brief.brief.uncertainty));
});

test("conflicting, ambiguous or expanding briefs never silently widen scope", () => {
  const only = intentBriefFor("Fix only scripts/bot-order.mjs, do not touch .github/workflows/ci.yml", {
    requestedScope: ["scripts/bot-order.mjs"],
  });
  assert.equal(only.ok, true);
  assert.deepEqual(only.brief.allowedScope, ["scripts/bot-order.mjs"]);

  const expands = intentBriefFor("Fix only scripts/bot-order.mjs", {
    requestedScope: ["scripts/bot-order.mjs", "scripts/bot-jobs.mjs"],
  });
  assert.equal(expands.ok, false, "a requested scope outside 'only' is refused");
  assert.match(expands.reason, /scope|only/i);

  const protectedPath = intentBriefFor("Fix scripts/bot-order.mjs", {
    requestedScope: [".github/workflows/ci.yml"],
  });
  assert.equal(protectedPath.ok, false);
  assert.match(protectedPath.reason, /protected|forbidden/i);

  const contradiction = intentBriefFor("Fix scripts/bot-order.mjs and do not touch scripts/bot-order.mjs");
  assert.equal(contradiction.ok, false);
  assert.equal(contradiction.needsClarification, true);
});

test("playback and chatter stay read-only or non-executing", () => {
  assert.equal(classifyRequest("Play the last clip"), "playback");
  assert.equal(classifyRequest("playback sample"), "playback");
  assert.equal(createReceipt({ owner: BOT_OWNER.id, goal: "Play the last clip", source: "telegram" }).readOnly, true);
  assert.equal(classifyRequest("hi"), "chatter");
  assert.equal(classifyRequest("what is the status"), "status");
  assert.equal(createReceipt({ owner: BOT_OWNER.id, goal: "hi", source: "telegram" }).ok, false);
  assert.equal(classifyRequest("Fix the failing test"), "work");
});

test("one explicit request produces one durable id that starts queued or accepted, never done", () => {
  const args = {
    owner: BOT_OWNER.id,
    goal: "Fix the failing test",
    source: "telegram",
    requestId: "update-9001",
    check: "node --test scripts/test-work-receipt.mjs",
  };
  const first = createReceipt(args);
  const retry = createReceipt(args);
  assert.equal(first.ok, true);
  assert.match(first.receipt.id, /^rcpt-[0-9a-f]{16}$/);
  assert.ok(["queued", "accepted"].includes(first.receipt.status), "starts queued/accepted, not done");
  assert.notEqual(first.receipt.status, "done");
  assert.equal(retry.receipt.id, first.receipt.id, "a retry reuses the same id");
  assert.deepEqual(retry.receipt.brief, first.receipt.brief, "and the same brief");

  const other = createReceipt({ ...args, requestId: "update-9002" });
  assert.notEqual(other.receipt.id, first.receipt.id, "a new request gets its own id");
  const otherText = createReceipt({ ...args, goal: "Fix the other failing test" });
  assert.notEqual(otherText.receipt.id, first.receipt.id, "a different goal never borrows the old receipt");
  assert.equal(otherText.receipt.goal, "Fix the other failing test");
  assert.equal(receiptIdFor(args), first.receipt.id);
});

test("done needs real evidence; repeated updates are idempotent; follow-up is exact or honestly unavailable", () => {
  const created = createReceipt({
    owner: BOT_OWNER.id,
    goal: "Fix the failing test",
    source: "telegram",
    requestId: "update-9001",
  });
  const receipt = created.receipt;

  const falseDone = updateReceipt(receipt, { status: "done", evidence: [] });
  assert.equal(falseDone.ok, false, "no evidence means no done");
  assert.equal(falseDone.receipt.status, receipt.status);

  const failedEvidence = updateReceipt(receipt, { status: "done", evidence: [{ check: "test", passed: false }] });
  assert.equal(failedEvidence.ok, false, "a failed check is not acceptance evidence");

  const accepted = updateReceipt(receipt, { status: "accepted" });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.receipt.status, "accepted");
  const again = updateReceipt(accepted.receipt, { status: "accepted" });
  assert.equal(again.ok, true);
  assert.equal(again.duplicate, true, "a repeated update does not append a second history row");
  assert.equal(again.receipt.history.length, accepted.receipt.history.length);

  const evidence = [{ check: "node --test scripts/test-work-receipt.mjs", passed: true, summary: "9/9" }];
  const done = updateReceipt(accepted.receipt, { status: "done", evidence });
  assert.equal(done.ok, true);
  assert.equal(done.receipt.status, "done");
  const report = receiptReport(done.receipt, { id: done.receipt.id });
  assert.equal(report.ok, true);
  assert.match(report.line, new RegExp(`receipt: ${done.receipt.id}`));
  assert.match(report.line, /goal: Fix the failing test/);
  assert.match(report.line, /node --test scripts\/test-work-receipt\.mjs/);
  assert.match(report.line, /9\/9/);

  const unknown = receiptReport(null, { id: "rcpt-0000000000000000" });
  assert.equal(unknown.ok, false);
  assert.match(unknown.line, /unavailable/);
  const mismatch = receiptReport(done.receipt, { id: "rcpt-0000000000000000" });
  assert.equal(mismatch.ok, false, "a different id never borrows another receipt");
  const pending = receiptReport(receipt, { id: receipt.id });
  assert.equal(pending.ok, true);
  assert.match(pending.line, /status: queued/);
  assert.match(pending.line, /evidence: unavailable/);
});

test("an accepted order persists its brief and receipt before side effects, and a retry reuses them", () => {
  const now = new Date("2026-12-23T20:00:00Z");
  const args = {
    owner: BOT_OWNER.id,
    orders: [],
    requestId: "telegram-update-77",
    now,
  };
  const plan = planOrder("Fix only scripts/bot-order.mjs", args);
  assert.equal(plan.allowed, true);
  assert.match(plan.receiptId, /^rcpt-[0-9a-f]{16}$/);
  assert.equal(plan.receipt.status, "queued");
  assert.equal(plan.brief.goal, "Fix only scripts/bot-order.mjs");
  assert.ok(plan.brief.allowedScope.includes("scripts/bot-order.mjs"));
  const file = orderFile(plan, "Fix only scripts/bot-order.mjs", { now });
  assert.match(file, new RegExp(`receipt: ${plan.receiptId}`));
  assert.match(file, /## Intent brief/);
  assert.match(file, /allowed scope: scripts\/bot-order\.mjs/);
  assert.match(file, /assumptions \(not user instructions\)/);
  const reply = orderReply(plan);
  assert.match(reply, new RegExp(plan.receiptId));
  assert.match(reply, /queued/);
  assert.match(reply, /not done/);

  const retry = planOrder("Fix only scripts/bot-order.mjs", { ...args, now: new Date("2026-12-23T20:05:00Z") });
  assert.equal(retry.receiptId, plan.receiptId, "retry reuses the durable receipt id");
  assert.deepEqual(retry.brief, plan.brief, "retry reuses the same brief");

  const dir = mkdtempSync(join(tmpdir(), "avante-order-brief-"));
  const rows = appendLedger(plan, dir, { now });
  appendLedger(retry, dir, { now });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].receiptId, plan.receiptId);
  assert.equal(rows[0].brief.goal, "Fix only scripts/bot-order.mjs");
  assert.equal(JSON.parse(readFileSync(join(dir, "plans", "orders.json"), "utf8")).orders.length, 1, "retry does not duplicate the ledger row");
});

test("playback is refused as a work order; a clear order proceeds once", () => {
  const playback = planOrder("Play the last clip", { owner: BOT_OWNER.id });
  assert.equal(playback.allowed, false);
  assert.equal(playback.readOnly, true);
  assert.match(playback.reason, /read-only/i);
  const clear = planOrder("Add the receipt test", { owner: BOT_OWNER.id, requestId: "u1" });
  assert.equal(clear.allowed, true);
});

test("a due job persists its receipt before dispatch, reuses it on retry and never sends twice", async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-job-receipt-"));
  mkdirSync(join(dir, "plans"), { recursive: true });
  writeFileSync(
    join(dir, "plans", "jobs.json"),
    JSON.stringify({ jobs: [{ id: "1", cron: "* * * * *", prompt: "Check the repos", paused: false, lastRun: "" }] }),
  );
  const now = new Date("2026-12-23T20:01:00Z");
  const calls = [];
  const first = await dueRun({
    root: dir,
    now,
    dispatch: (job, receipt) => {
      calls.push({ job, receipt });
      const stored = readReceipt(receipt.id, dir);
      assert.ok(stored, "the receipt is on disk before the dispatch runs");
      assert.equal(stored.brief.goal, "Check the repos", "the receipt retains the actual goal before side effects");
      assert.equal(stored.status, "queued");
      return { ok: true, why: "dispatched" };
    },
  });
  assert.equal(first.sent.length, 1);
  assert.equal(first.sent[0].ok, true);
  assert.equal(calls.length, 1);
  const id = first.sent[0].receiptId;
  assert.match(id, /^rcpt-[0-9a-f]{16}$/);
  assert.ok(existsSync(join(dir, ".internal", "RECEIPTS", `${id}.json`)));
  const storedAfter = readReceipt(id, dir);
  assert.equal(storedAfter.status, "accepted", "dispatch accepted is not done");
  assert.notEqual(storedAfter.status, "done");

  const second = await dueRun({
    root: dir,
    now,
    dispatch: (job, receipt) => {
      calls.push({ job, receipt });
      return { ok: true, why: "dispatched" };
    },
  });
  assert.equal(calls.length, 1, "repeating the same due window does not execute twice");
  assert.equal(second.sent.length, 0, "the accepted job is already stamped for this window");
});

test("githubDispatch carries the correlated receipt and brief, and classifies missing, denied and timeout safely", async () => {
  const created = createReceipt({ owner: BOT_OWNER.id, goal: "Check the repos", source: "job", requestId: "job:1:minute" });
  let seen = null;
  const ok = await githubDispatch(
    { id: "1", prompt: "Check the repos" },
    {
      token: "test-token",
      receipt: created.receipt,
      fetchImpl: async (url, init) => {
        seen = JSON.parse(init.body);
        return new Response(null, { status: 204 });
      },
    },
  );
  assert.equal(ok.ok, true);
  assert.equal(ok.receiptId, created.receipt.id);
  assert.equal(seen.event_type, "buffy");
  assert.equal(seen.client_payload.receipt_id, created.receipt.id);
  assert.equal(seen.client_payload.goal, "Check the repos");
  assert.equal(seen.client_payload.intent_brief.goal, "Check the repos");
  assert.equal(seen.client_payload.receipt_status, "queued");

  let calls = 0;
  const missing = await githubDispatch({ id: "1", prompt: "Check the repos" }, {
    token: "",
    receipt: created.receipt,
    fetchImpl: async () => {
      calls += 1;
      return new Response(null, { status: 204 });
    },
  });
  assert.equal(missing.ok, false);
  assert.equal(missing.notSet, true);
  assert.equal(calls, 0, "missing credentials never reach the network");

  const denied = await githubDispatch({ id: "1", prompt: "Check the repos" }, {
    token: "test-token",
    receipt: created.receipt,
    fetchImpl: async () => new Response("denied", { status: 403 }),
  });
  assert.equal(denied.ok, false);
  assert.equal(denied.refused, true);
  assert.match(denied.why, /HTTP 403/);

  const timeout = await githubDispatch({ id: "1", prompt: "Check the repos" }, {
    token: "test-token",
    receipt: created.receipt,
    fetchImpl: async () => {
      const error = new Error("timed out");
      error.name = "TimeoutError";
      throw error;
    },
  });
  assert.equal(timeout.ok, false);
  assert.equal(timeout.unknown, true);
  assert.match(timeout.why, /outcome unknown|timed out/i);
});

test("a timed-out dispatch is not retried into a duplicate execution", async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-job-timeout-"));
  mkdirSync(join(dir, "plans"), { recursive: true });
  writeFileSync(
    join(dir, "plans", "jobs.json"),
    JSON.stringify({ jobs: [{ id: "1", cron: "* * * * *", prompt: "Check the repos", paused: false, lastRun: "" }] }),
  );
  const now = new Date("2026-12-23T20:02:00Z");
  let calls = 0;
  const dispatch = async () => {
    calls += 1;
    return { ok: false, unknown: true, why: "the dispatch request timed out; outcome unknown" };
  };
  const first = await dueRun({ root: dir, now, dispatch });
  assert.equal(calls, 1);
  assert.equal(first.sent[0].unknown, true);
  const stored = readReceipt(first.sent[0].receiptId, dir);
  assert.match(stored.id, /^rcpt-/);
  const second = await dueRun({ root: dir, now, dispatch });
  assert.equal(calls, 1, "the retry reuses receipt status and does not call dispatch again");
  assert.equal(second.sent[0].receiptId, first.sent[0].receiptId);
});

test("R-421 plan-only work is refused at the local order entry without even an accepted receipt", () => {
  for (const goal of [
    "Fix the failing test, just show proposed plan, don't execute yet",
    "Fix the failing test, plan only",
    "Fix the failing test, no execution",
  ]) {
    const brief = intentBriefFor(goal);
    assert.equal(brief.ok, false);
    assert.equal(brief.readOnly, true);
    const plan = planOrder(goal, { owner: BOT_OWNER.id, requestId: "r421-plan" });
    assert.equal(plan.allowed, false);
    assert.equal(plan.kind, "plan");
    assert.equal(plan.readOnly, true);
    assert.equal(plan.receipt, undefined);
  }
  const normal = planOrder("Fix scripts/bot-order.mjs, no changes to other files", {
    owner: BOT_OWNER.id, requestId: "r421-work",
  });
  assert.equal(normal.allowed, true);
  assert.equal(normal.receipt.status, "queued");
});

test("R-421 correlation needs a whole receipt token in an actual run title", () => {
  const id = "rcpt-0123456789abcdef";
  const suffix = { id: 1, name: "buffy " + id + "z" };
  const headMessage = { id: 2, name: "other", head_commit: { message: id } };
  const exact = { id: 3, display_title: "buffy " + id };
  assert.equal(selectDispatchRun([suffix, headMessage, exact], id), exact);
  assert.equal(selectDispatchRun([suffix, headMessage], id), null);
  assert.equal(selectDispatchRun([{ name: "buffy bad" }], "bad"), null);
});
