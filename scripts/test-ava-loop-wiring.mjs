/* ---------------------------------------------------------------------------
   test-ava-loop-wiring — R-249: the bounded self-check loop must use the
   evidenceVerdict gate for its own done claim.

   Invariants:
   1. A passing run exposes a verdict with done=true, and the claim says done.
   2. A failing run exposes a verdict with done=false, and the claim is empty.
   3. A disallowed run exposes disallowed status and never claims done.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { runSelfCheck } from "../packages/avante-engine-sdk/src/self-check.js";

const manifest = (checks) => ({
  version: 1,
  task: "Ava loop wiring test",
  allowedCommands: ["node"],
  checks,
});

test("runSelfCheck uses evidenceVerdict for the done gate on a passing run", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-loop-pass-"));
  const result = await runSelfCheck(
    manifest([{ id: "prints", command: "node", args: ["-e", "console.log('ok')"] }]),
    { cwd: root },
  );
  assert.ok(result.verdict, "the loop exposes the evidence verdict it used");
  assert.equal(result.verdict.done, true);
  assert.equal(result.verdict.passed, 1);
  assert.equal(result.verdict.total, 1);
  assert.equal(result.done, true);
  assert.match(result.claim.line, /1 check ran: prints/);
});

test("runSelfCheck refuses done when the evidence verdict is not done", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-loop-fail-"));
  const failed = await runSelfCheck(
    manifest([{ id: "fails", command: "node", args: ["-e", "process.exit(2)"] }]),
    { cwd: root },
  );
  assert.ok(failed.verdict);
  assert.equal(failed.verdict.done, false);
  assert.equal(failed.verdict.failed, 1);
  assert.equal(failed.done, false);
  assert.equal(failed.claim.line, "");
  const blocked = await runSelfCheck(
    manifest([{ id: "blocked", command: "sh", args: ["-c", "true"] }]),
    { cwd: root },
  );
  assert.equal(blocked.verdict.done, false);
  assert.equal(blocked.verdict.disallowed, 1);
  assert.equal(blocked.done, false);
  assert.equal(blocked.claim.line, "");
});
