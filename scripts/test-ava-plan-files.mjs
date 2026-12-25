/* ---------------------------------------------------------------------------
   test-ava-plan-files — R-227: planning files promoted from R-219. Ava keeps a
   task plan, findings and progress on disk across turns.

   Invariants:
   1. Same input renders byte-identical plan files; writing twice changes nothing.
   2. Parsing a rendered plan recovers every step and status.
   3. Status updates change one step line only and are idempotent.
   4. "Next step" is the first non-done step; done steps never hide an open one.
   5. Saved files load with the same bytes across a turn boundary.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import {
  PLAN_FILES,
  appendProgress,
  createPlan,
  loadPlanFiles,
  nextPlanStep,
  parsePlan,
  planCounts,
  planSummary,
  savePlanFiles,
  setStepStatus,
} from "../packages/avante-engine-sdk/src/plan-files.js";

test("render is byte-identical for the same input and reloads across turns", async () => {
  const goal = "Ship cross-turn plan files";
  const steps = ["read the ledger", "write the module", "run the check"];
  const first = createPlan({ goal, constraints: ["no push without a yes"], steps });
  const second = createPlan({ goal, constraints: ["no push without a yes"], steps });
  assert.deepEqual(first, second);
  const dir = mkdtempSync(join(tmpdir(), "avante-plan-"));
  const saved = savePlanFiles(dir, first);
  const loaded = loadPlanFiles(dir);
  assert.equal(loaded[PLAN_FILES.task], first[PLAN_FILES.task]);
  assert.equal(saved[PLAN_FILES.task], join(dir, "task_plan.md"));
  assert.equal(readFileSync(join(dir, "task_plan.md"), "utf8"), first[PLAN_FILES.task]);
  assert.match(first[PLAN_FILES.findings], /findings/i);
  assert.match(first[PLAN_FILES.progress], /progress/i);
});

test("parse recovers every step, status counts and the first open step", () => {
  let plan = createPlan({ goal: "g", steps: ["one", "two", "three"] });
  plan = setStepStatus(plan, 1, "in_progress");
  plan = setStepStatus(plan, 1, "done");
  const parsed = parsePlan(plan);
  assert.equal(parsed.goal, "g");
  assert.deepEqual(parsed.steps.map((step) => [step.id, step.text, step.status]), [
    [1, "one", "done"],
    [2, "two", "pending"],
    [3, "three", "pending"],
  ]);
  assert.deepEqual(planCounts(plan), { done: 1, total: 3, open: 2 });
  assert.equal(nextPlanStep(plan).id, 2);
  assert.match(planSummary(plan), /1\/3 steps done; next: #2 two/);
  plan = setStepStatus(plan, 2, "done");
  plan = setStepStatus(plan, 3, "done");
  assert.equal(nextPlanStep(plan), null);
  assert.match(planSummary(plan), /3\/3 steps done; next: none/);
});

test("status update touches one line, is idempotent, and refuses unknown ids/status", () => {
  const base = createPlan({ goal: "g", steps: ["one", "two"] });
  const updated = setStepStatus(base, 2, "in_progress");
  const before = base[PLAN_FILES.task].split("\n");
  const after = updated[PLAN_FILES.task].split("\n");
  assert.equal(before.length, after.length);
  const changed = before.map((line, index) => line === after[index] ? null : index).filter((index) => index !== null);
  assert.equal(changed.length, 1, "only one line changes");
  assert.equal(setStepStatus(updated, 2, "in_progress"), updated);
  assert.throws(() => setStepStatus(base, 9, "done"), /unknown step/);
  assert.throws(() => setStepStatus(base, 1, "maybe"), /unknown status/);
});

test("progress and findings append preserve earlier bytes and stay deterministic with a timestamp", () => {
  const files = createPlan({ goal: "g", steps: ["one"] });
  const findings = appendProgress(files[PLAN_FILES.findings], { at: "2026-12-22T05:00Z", entry: "found the ledger row" });
  const progress = appendProgress(files[PLAN_FILES.progress], { at: "2026-12-22T05:00Z", entry: "wrote the module" });
  assert.ok(findings.startsWith(files[PLAN_FILES.findings]));
  assert.ok(progress.startsWith(files[PLAN_FILES.progress]));
  assert.match(findings, /2026-12-22T05:00Z — found the ledger row/);
  assert.equal(
    appendProgress(files[PLAN_FILES.progress], { at: "2026-12-22T05:00Z", entry: "wrote the module" }),
    progress,
  );
});
