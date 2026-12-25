/* ---------------------------------------------------------------------------
   test-ava-self-check — Ava runs a bounded self-check through the agent-loop
   verifier and the agent-proof evidence module.

   Invariants:
   1. A passing first check runs exactly once and claims done because a check ran.
   2. A failed check runs the fix callback once, retries once, then reports.
   3. Attempts are bounded to two no matter what budget is passed; an always-fail
      check is never reported as done and its report says it failed.
   4. A disallowed command is refused before execution, never creates its
      marker file, and does not retry.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { runSelfCheck, selfCheckLines } from "../packages/avante-engine-sdk/src/self-check.js";

const manifest = (checks) => ({
  version: 1,
  task: "Ava self-check test",
  allowedCommands: ["node"],
  checks,
});

test("a passing first check claims done after one attempt", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-pass-"));
  let fixCalls = 0;
  const result = await runSelfCheck(
    manifest([{ id: "prints", command: "node", args: ["-e", "console.log('self check ok')"] }]),
    { cwd: root, fix: () => { fixCalls += 1; }, out: "report" },
  );
  assert.equal(result.ok, true);
  assert.equal(result.done, true);
  assert.equal(result.attempts, 1);
  assert.equal(result.limit, 2);
  assert.equal(fixCalls, 0);
  assert.match(result.claim.line, /1 check ran: prints/);
  assert.match(result.markdown, /Status: passed/);
  assert.match(result.markdown, /self check ok/);
  assert.ok(existsSync(join(root, "report", "self-check.md")));
  assert.ok(existsSync(join(root, "report", "self-check.json")));
  assert.match(selfCheckLines(result).join("\n"), /self-check: passed on attempt 1\/2/);
});

test("a failed check retries once after the fix and reports the pass", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-retry-"));
  let fixCalls = 0;
  const result = await runSelfCheck(
    manifest([{
      id: "needs-fix",
      command: "node",
      args: ["-e", "process.exit(require('node:fs').existsSync('fixed.txt') ? 0 : 1)"],
    }]),
    {
      cwd: root,
      fix({ attempt, report }) {
        fixCalls += 1;
        assert.equal(attempt, 1);
        assert.equal(report.passed, false);
        writeFileSync(join(root, "fixed.txt"), "fixed\n");
      },
    },
  );
  assert.equal(result.ok, true);
  assert.equal(result.done, true);
  assert.equal(result.attempts, 2);
  assert.equal(result.limit, 2);
  assert.equal(fixCalls, 1);
  assert.equal(result.report.initialEvidence.passed, false);
  assert.equal(result.report.iterations.length, 1);
  assert.equal(result.report.iterations[0].evidence.passed, true);
  assert.match(result.markdown, /Status: passed/);
  assert.match(selfCheckLines(result).join("\n"), /self-check: passed on attempt 2\/2/);
});

test("an always-failing check stops at two attempts and is never reported done", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-fail-"));
  let fixCalls = 0;
  const result = await runSelfCheck(
    manifest([{ id: "always-fails", command: "node", args: ["-e", "console.error('still broken'); process.exit(3)"] }]),
    {
      cwd: root,
      maxAttempts: 99,
      fix() { fixCalls += 1; },
      out: "report",
    },
  );
  assert.equal(result.ok, false);
  assert.equal(result.done, false);
  assert.equal(result.status, "exhausted");
  assert.equal(result.attempts, 2, "a large budget is still capped at one retry");
  assert.equal(result.limit, 2);
  assert.equal(fixCalls, 1);
  assert.equal(result.claim.line, "", "a failed check makes no done claim");
  assert.match(result.markdown, /Status: exhausted/);
  assert.match(result.markdown, /### always-fails: FAIL/);
  assert.match(selfCheckLines(result).join("\n"), /self-check: failed after 2\/2 attempts; not done/);
  const saved = JSON.parse(readFileSync(join(root, "report", "self-check.json"), "utf8"));
  assert.equal(saved.done, false);
  assert.equal(saved.attempts, 2);
});

test("a disallowed command never runs and does not retry", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-deny-"));
  const marker = join(root, "ran.txt");
  let fixCalls = 0;
  const result = await runSelfCheck(
    manifest([{ id: "would-write", command: "sh", args: ["-c", `touch ${JSON.stringify(marker)}`] }]),
    { cwd: root, fix() { fixCalls += 1; } },
  );
  assert.equal(result.ok, false);
  assert.equal(result.done, false);
  assert.equal(result.status, "blocked");
  assert.equal(result.disallowed, true);
  assert.equal(result.attempts, 1);
  assert.equal(fixCalls, 0);
  assert.equal(existsSync(marker), false, "the disallowed shell command never executed");
  assert.match(result.markdown, /Status: blocked/);
  assert.match(result.checks[0].error, /not in allowedCommands/);
  assert.match(selfCheckLines(result).join("\n"), /not done/);
});
