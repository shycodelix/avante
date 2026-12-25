/* ---------------------------------------------------------------------------
   test-ava-evidence-verdict — R-245: direct evidence verdict for Ava.

   Invariants:
   1. A verdict never says done without at least one passed check.
   2. Any failed, disallowed or skipped check blocks done.
   3. Counts always add up to the number of checks in the report.
   4. A secret value in evidence never changes the verdict wording.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import { evidenceVerdict } from "../packages/avante-engine-sdk/src/evidence-report.js";

test("a report with one passed check is done and counts every status", () => {
  const report = {
    passed: true,
    checks: [
      { id: "a", status: "passed" },
      { id: "b", status: "passed" },
    ],
  };
  const verdict = evidenceVerdict(report);
  assert.equal(verdict.done, true);
  assert.equal(verdict.total, 2);
  assert.equal(verdict.passed, 2);
  assert.equal(verdict.failed, 0);
  assert.equal(verdict.disallowed, 0);
  assert.match(verdict.line, /2\/2 checks passed; done/);
});

test("failed, disallowed or empty checks never claim done", () => {
  const failed = evidenceVerdict({ passed: false, checks: [{ id: "a", status: "passed" }, { id: "b", status: "failed" }] });
  assert.equal(failed.done, false);
  assert.equal(failed.failed, 1);
  assert.match(failed.line, /1\/2 checks passed; not done/);
  const disallowed = evidenceVerdict({ passed: false, checks: [{ id: "a", status: "disallowed" }] });
  assert.equal(disallowed.done, false);
  assert.equal(disallowed.disallowed, 1);
  const empty = evidenceVerdict({ passed: true, checks: [] });
  assert.equal(empty.done, false, "no check ran means no done claim");
  assert.match(empty.line, /no checks ran/);
  const skipped = evidenceVerdict({ passed: true, checks: [{ id: "a", status: "passed" }, { id: "b", status: "skipped" }] });
  assert.equal(skipped.done, false, "a skipped check blocks done");
  assert.equal(skipped.skipped, 1);
});
