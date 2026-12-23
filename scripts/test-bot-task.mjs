/* ---------------------------------------------------------------------------
   test-bot-task — the four checks at the end of section 15, run for real.

   Each test builds a small repository in a temp folder, plants a real failure
   and runs the real runner against it. Nothing is mocked: the build and the
   check are node processes, and the fix is a real file copy.

     1. a broken build and a broken check: the runner reads the cause from the
        output, changes one thing, and proves the fix with the check.
     2. a missing detail it may decide: it picks, finishes and says what it
        picked.
     3. a detail only Andy decides: it asks one question and waits.
     4. a step that always fails: it stops after two tries and names the
        blocker, and the step after it never runs.
   --------------------------------------------------------------------------- */

import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { claimOf, parseTask, renderTask, runSteps, stepFrom } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { readTask, reportLines, runTask, shellRun, writeTask } from "./bot-task.mjs";

/** A repository with a broken build and a broken check, and the fix for each. */
function brokenRepo() {
  const dir = mkdtempSync(join(tmpdir(), "avante-task-"));
  writeFileSync(join(dir, "build.mjs"), "const = 1;\n");
  writeFileSync(join(dir, "build.good.mjs"), 'console.log("build ok");\n');
  writeFileSync(
    join(dir, "check.mjs"),
    'console.error("check.mjs:1 assertion failed: expected 2, got 1");\nprocess.exit(1);\n',
  );
  writeFileSync(join(dir, "check.good.mjs"), 'console.log("check ok");\n');
  return dir;
}

test("a broken build and a broken check: it reads the cause, fixes it, proves it", () => {
  const root = brokenRepo();
  const task = {
    id: "proof",
    goal: "get the build and the check green",
    state: "open",
    steps: [
      { text: "build", check: "node build.mjs", fix: "cp build.good.mjs build.mjs", state: "open" },
      { text: "run the check", check: "node check.mjs", fix: "cp check.good.mjs check.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  const lines = reportLines(result).join("\n");

  assert.equal(result.task.state, "done", "the plan finished");
  assert.equal(result.report.steps[0].tries, 2, "the build took two tries");
  assert.equal(result.report.steps[1].tries, 2, "the check took two tries");
  assert.match(result.report.steps[0].first, /build\.mjs:1/, "the cause names the file and the line");
  assert.match(result.report.steps[1].first, /check\.mjs:1/, "the second cause names its file");
  assert.match(lines, /cause: .*build\.mjs:1/, "the report carries the cause");
  assert.match(lines, /1\. build — passed on try 2/);
  assert.match(lines, /2\. run the check — passed on try 2/);
  assert.match(lines, /we are so back/, "a green plan says so");
  assert.equal(shellRun("node build.mjs", { cwd: root }).ok, true, "the fix is in the tree, not only in the report");
});

test("a missing detail it may decide: it picks, finishes and says what it picked", () => {
  const root = brokenRepo();
  const task = {
    id: "decide",
    goal: "write the watcher notes",
    state: "open",
    steps: [{ text: "write the docs file", check: "node build.good.mjs", pick: "docs/WATCH.md", state: "open" }],
  };
  const result = runTask(task, { root });
  const lines = reportLines(result).join("\n");
  assert.equal(result.task.state, "done");
  assert.match(lines, /picked docs\/WATCH\.md for write the docs file: that is my call\./);
  assert.equal((lines.match(/\?/g) || []).length, 0, "a decision it may make asks nothing");
});

test("a detail only Andy decides: one question, and it waits", () => {
  const root = brokenRepo();
  const task = {
    id: "ask",
    goal: "set the sponsor price",
    state: "open",
    steps: [
      { text: "set the sponsor price", check: "node build.good.mjs", state: "open" },
      { text: "publish it", check: "node check.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  const lines = reportLines(result);
  assert.equal(result.task.state, "waiting", "the plan waits for him");
  assert.equal(lines.length, 1, "one line, not a list");
  assert.match(lines[0], /^i need one thing from you: set the sponsor price\?/);
  assert.equal((lines[0].match(/\?/g) || []).length, 1, "exactly one question");
  assert.equal(result.report, null, "no step ran while the question is open");
});

test("a step that always fails: it stops after two tries and names the blocker", () => {
  const root = brokenRepo();
  const task = {
    id: "stuck",
    goal: "run a step that cannot pass",
    state: "open",
    steps: [
      { text: "the flaky step", check: "exit 1", state: "open" },
      { text: "the step after it", check: "node check.good.mjs", state: "open" },
    ],
  };
  const result = runTask(task, { root });
  const lines = reportLines(result).join("\n");
  assert.equal(result.task.state, "blocked");
  assert.equal(result.report.steps.length, 1, "the run stopped at the failing step");
  assert.equal(result.report.steps[0].tries, 2, "two tries, not a loop");
  assert.match(result.report.blocker, /the flaky step\) failed twice/);
  assert.match(lines, /blocker: step 1 \(the flaky step\) failed twice/);
  assert.equal(result.task.steps[1].state, "open", "the step after it never ran");
});

test("a step it cannot undo waits for a yes, and runs nothing", () => {
  const root = brokenRepo();
  const task = {
    id: "unsafe",
    goal: "clean the branch",
    state: "open",
    steps: [{ text: "force-push the branch", check: "node build.good.mjs", state: "open" }],
  };
  const result = runTask(task, { root });
  assert.equal(result.task.state, "waiting");
  assert.match(result.report.blocker, /a force-push needs your yes/);
  assert.equal(result.report.steps[0].tries, 0, "nothing ran");
});

test("no claim without a check, and a claim with one names it", () => {
  assert.equal(claimOf({ says: "done" }).ok, false);
  assert.match(claimOf({ says: "done" }).line, /no check ran/);
  const ok = claimOf({ says: "the gate is green", checks: [{ name: "npm test", ran: true }] });
  assert.equal(ok.ok, true);
  assert.match(ok.line, /1 check ran: npm test/);
});

test("a plan file survives a round trip, marks and all", () => {
  const text = "# get it green\n\nid: t9\nstate: open\ngoal: get it green\n\n- [x] build | check: node build.mjs\n- [ ] check | check: node check.mjs | fix: cp check.good.mjs check.mjs | note: check.mjs:1\n";
  const task = parseTask(text, "t9");
  assert.equal(task.goal, "get it green");
  assert.deepEqual(task.steps.map((step) => step.state), ["done", "open"]);
  assert.equal(task.steps[1].fix, "cp check.good.mjs check.mjs");
  const again = parseTask(renderTask(task), "t9");
  assert.deepEqual(again.steps.map((step) => [step.text, step.state, step.fix]), [
    ["build", "done", ""],
    ["check", "open", "cp check.good.mjs check.mjs"],
  ]);
});

test("the runner reports a step it could not even start", () => {
  const root = brokenRepo();
  const task = {
    id: "missing",
    goal: "run a command that is not there",
    state: "open",
    steps: [{ text: "run the missing tool", check: "no-such-tool-avante --check", state: "open" }],
  };
  const result = runTask(task, { root });
  assert.equal(result.task.state, "blocked");
  assert.match(result.report.blocker, /no-such-tool-avante/);
});

test("runSteps is pure: the caller supplies the executor", () => {
  const calls = [];
  const task = {
    id: "pure",
    goal: "two steps",
    state: "open",
    steps: [
      { text: "one", check: "a", state: "open" },
      { text: "two", check: "b", state: "open" },
    ],
  };
  const { report } = runSteps(task, {
    exec(step, attempt) {
      calls.push(`${step.text}:${attempt}`);
      return { ok: step.text === "two" ? attempt === 2 : true, output: "" };
    },
  });
  assert.deepEqual(calls, ["one:1", "two:1", "two:2"]);
  assert.equal(report.steps[1].tries, 2);
  assert.equal(report.stopped, "");
});

test("a real bot run shows the routed skill line in its report", () => {
  const root = brokenRepo();
  mkdirSync(join(root, "registry"), { recursive: true });
  writeFileSync(join(root, "registry/skills.json"), readFileSync(new URL("../registry/skills.json", import.meta.url), "utf8"));
  const task = {
    id: "skills",
    goal: "three.js scene orbit controls",
    state: "open",
    steps: [{ text: "run the check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  assert.equal(result.skills[0]?.name, "open-3d-skills", "the real run routes the matching skill");
  const lines = reportLines(result);
  assert.ok(lines.includes(`skills: ${result.skills.map((pick) => pick.name).join(", ")}`), `report lines show the routed skills: ${JSON.stringify(lines)}`);
  assert.match(lines.find((line) => line.startsWith("skills: ")), /open-3d-skills/);
});

test("bot-task run writes todo-plan files and reports the todo summary in the real path", () => {
  const root = brokenRepo();
  const task = {
    id: "todos",
    goal: "prove the todo plan in a real bot run",
    state: "open",
    steps: [
      { text: "first step", check: "node build.good.mjs", state: "open" },
      { text: "second step", check: "node check.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  assert.ok(result.todo, "runTask returns the todo-plan adapter result");
  assert.match(result.todo.summary, /^2\/2 todos completed; next: none$/);
  assert.ok(result.todo.files, "runTask writes the plan files");
  const planPath = result.todo.files["task_plan.md"];
  assert.ok(existsSync(planPath), "task_plan.md exists on disk");
  assert.match(readFileSync(planPath, "utf8"), /# Task Plan: prove the todo plan in a real bot run/);
  assert.match(readFileSync(planPath, "utf8"), /- \[x\] #1 first step/);
  assert.match(reportLines(result).join("\n"), /todos: 2\/2 todos completed; next: none/);
});

test("a real bot run shows the plan files it wrote in its report", () => {
  const root = brokenRepo();
  const task = {
    id: "plans",
    goal: "prove the written plan files are visible in a real bot run",
    state: "open",
    steps: [{ text: "run the check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  const plan = result.todo?.files?.["task_plan.md"];
  assert.ok(plan && existsSync(plan), "runTask writes task_plan.md on disk");
  const lines = reportLines(result);
  const line = lines.find((entry) => entry.startsWith("plans: "));
  assert.ok(line, `report lines show the written plan files: ${JSON.stringify(lines)}`);
  for (const name of ["findings.md", "progress.md", "task_plan.md"]) {
    assert.match(line, new RegExp(name.replace(".", "\\.")), `report line names ${name}`);
  }
});

test("a real bot run reports the task receipt file it wrote", () => {
  const root = brokenRepo();
  const task = {
    id: "receipt",
    goal: "prove the task receipt file is visible in a real bot run",
    state: "open",
    steps: [{ text: "run the check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  assert.ok(result.path && existsSync(result.path), "runTask writes the task file");
  const line = reportLines(result).find((entry) => entry.startsWith("task file: "));
  assert.ok(line, `report lines name the task receipt file: ${JSON.stringify(reportLines(result))}`);
  assert.equal(line, `task file: ${result.path}`, "line names the exact written path");
  assert.match(readFileSync(result.path, "utf8"), /receipt/, "written file belongs to the task");
});

test("a real bot run shows its step count line, failed steps included", () => {
  const root = brokenRepo();
  const task = {
    id: "steps-summary",
    goal: "prove the step count line in a real bot run",
    state: "open",
    steps: [
      { text: "first step", check: "node build.good.mjs", state: "open" },
      { text: "second step", check: "node check.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const result = runTask(task, { root });
  const lines = reportLines(result);
  assert.ok(lines.includes("steps: 2/2 passed"), `report lines show the real step count: ${JSON.stringify(lines)}`);
  assert.equal(lines.filter((line) => line.startsWith("steps: ")).length, 1, "one step count line only");
});

test("a real bot run shows its retry count line", () => {
  const root = brokenRepo();
  const task = {
    id: "retries-summary",
    goal: "prove the retry count line in a real bot run",
    state: "open",
    steps: [
      { text: "fix build", check: "node build.mjs", fix: "cp build.good.mjs build.mjs", state: "open" },
      { text: "fix check", check: "node check.mjs", fix: "cp check.good.mjs check.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const fixed = reportLines(runTask(task, { root }));
  assert.ok(fixed.includes("retries: 2"), `report lines show two real retries: ${JSON.stringify(fixed)}`);
  assert.equal(fixed.filter((line) => line.startsWith("retries: ")).length, 1, "one retry count line only");
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "retries-zero",
    goal: "prove a first-try run shows zero retries",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("retries: 0"), `first-try run shows zero retries: ${JSON.stringify(clean)}`);
});

test("a real bot run shows its unfinished step count line", () => {
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "unfinished-zero",
    goal: "prove a finished run shows zero unfinished steps",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("unfinished: 0"), `finished run shows zero unfinished steps: ${JSON.stringify(clean)}`);
  assert.equal(clean.filter((line) => line.startsWith("unfinished: ")).length, 1, "one unfinished count line only");
  const failRoot = brokenRepo();
  const failTask = {
    id: "unfinished-one",
    goal: "prove a stopped run shows its unfinished step",
    state: "open",
    steps: [{ text: "the flaky step", check: "exit 1", state: "open" }],
  };
  writeTask(failTask, failRoot);
  const failed = reportLines(runTask(failTask, { root: failRoot }));
  assert.ok(failed.includes("unfinished: 1"), `stopped run shows one unfinished step: ${JSON.stringify(failed)}`);
});

test("a real bot run shows its total attempt count line", () => {
  const root = brokenRepo();
  const task = {
    id: "attempts-summary",
    goal: "prove the total attempt count line in a real bot run",
    state: "open",
    steps: [
      { text: "fix build", check: "node build.mjs", fix: "cp build.good.mjs build.mjs", state: "open" },
      { text: "fix check", check: "node check.mjs", fix: "cp check.good.mjs check.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const fixed = reportLines(runTask(task, { root }));
  assert.ok(fixed.includes("attempts: 4"), `report lines show all real attempts: ${JSON.stringify(fixed)}`);
  assert.equal(fixed.filter((line) => line.startsWith("attempts: ")).length, 1, "one attempt count line only");
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "attempts-one",
    goal: "prove a first-try run shows one attempt",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("attempts: 1"), `first-try run shows one attempt: ${JSON.stringify(clean)}`);
});

test("a stopped real bot run names the next unfinished step and a clean run says none", () => {
  const root = brokenRepo();
  const task = {
    id: "next-step-summary",
    goal: "prove the next unfinished step line in a real bot run",
    state: "open",
    steps: [
      { text: "green check", check: "node build.good.mjs", state: "open" },
      { text: "the flaky step", check: "node missing.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const stopped = reportLines(runTask(task, { root }));
  assert.ok(stopped.includes("next step: the flaky step"), `stopped run names first unfinished step: ${JSON.stringify(stopped)}`);
  assert.equal(stopped.filter((line) => line.startsWith("next step: ")).length, 1, "one next step line only");
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "next-step-none",
    goal: "prove a clean run has no next step",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("next step: none"), `clean run says none: ${JSON.stringify(clean)}`);
});

test("a real bot run names every retried step and a first-try run says none", () => {
  const root = brokenRepo();
  const task = {
    id: "retried-steps-summary",
    goal: "prove the retried steps line in a real bot run",
    state: "open",
    steps: [
      { text: "fix build", check: "node build.mjs", fix: "cp build.good.mjs build.mjs", state: "open" },
      { text: "fix check", check: "node check.mjs", fix: "cp check.good.mjs check.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const fixed = reportLines(runTask(task, { root }));
  assert.ok(fixed.includes("retried steps: fix build, fix check"), `report names both retried steps in order: ${JSON.stringify(fixed)}`);
  assert.equal(fixed.filter((line) => line.startsWith("retried steps: ")).length, 1, "one retried steps line only");
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "retried-steps-none",
    goal: "prove a first-try run has no retried steps",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("retried steps: none"), `first-try run says none: ${JSON.stringify(clean)}`);
});

test("a real bot run names attempted failed steps and a clean run says none", () => {
  const root = brokenRepo();
  const task = {
    id: "failed-steps-summary",
    goal: "prove the failed steps line in a real bot run",
    state: "open",
    steps: [
      { text: "green check", check: "node build.good.mjs", state: "open" },
      { text: "the broken step", check: "node missing.mjs", state: "open" },
      { text: "later step", check: "node build.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const stopped = reportLines(runTask(task, { root }));
  assert.ok(stopped.includes("failed steps: the broken step"), `report names the attempted failed step: ${JSON.stringify(stopped)}`);
  assert.equal(stopped.filter((line) => line.startsWith("failed steps: ")).length, 1, "one failed steps line only");
  assert.ok(!stopped.find((line) => line.startsWith("failed steps: ")).includes("later step"), "unattempted later step is not called failed");
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "failed-steps-none",
    goal: "prove a clean run has no failed steps",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("failed steps: none"), `clean run says none: ${JSON.stringify(clean)}`);
});

test("a real bot run names unattempted skipped steps and a clean run says none", () => {
  const root = brokenRepo();
  const task = {
    id: "skipped-steps-summary",
    goal: "prove the skipped steps line in a real bot run",
    state: "open",
    steps: [
      { text: "green check", check: "node build.good.mjs", state: "open" },
      { text: "the broken step", check: "node missing.mjs", state: "open" },
      { text: "later step", check: "node build.good.mjs", state: "open" },
      { text: "last step", check: "node build.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const stopped = reportLines(runTask(task, { root }));
  assert.ok(stopped.includes("skipped steps: later step, last step"), `report names unattempted steps in order: ${JSON.stringify(stopped)}`);
  assert.equal(stopped.filter((line) => line.startsWith("skipped steps: ")).length, 1, "one skipped steps line only");
  assert.ok(!stopped.find((line) => line.startsWith("skipped steps: ")).includes("the broken step"), "attempted failed step is not called skipped");
  const cleanRoot = brokenRepo();
  const cleanTask = {
    id: "skipped-steps-none",
    goal: "prove a clean run has no skipped steps",
    state: "open",
    steps: [{ text: "green check", check: "node build.good.mjs", state: "open" }],
  };
  writeTask(cleanTask, cleanRoot);
  const clean = reportLines(runTask(cleanTask, { root: cleanRoot }));
  assert.ok(clean.includes("skipped steps: none"), `clean run says none: ${JSON.stringify(clean)}`);
});

test("a stopped real bot run does not call later already-done steps skipped", () => {
  const root = brokenRepo();
  const task = {
    id: "skipped-steps-done",
    goal: "prove already-done later steps are not called skipped",
    state: "open",
    steps: [
      { text: "the broken step", check: "node missing.mjs", state: "open" },
      { text: "already done step", check: "node build.good.mjs", state: "done" },
      { text: "later open step", check: "node build.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const stopped = reportLines(runTask(task, { root }));
  assert.ok(stopped.includes("skipped steps: later open step"), `report names only unattempted open steps: ${JSON.stringify(stopped)}`);
  assert.equal(stopped.filter((line) => line.startsWith("skipped steps: ")).length, 1, "one skipped steps line only");
  assert.ok(!stopped.find((line) => line.startsWith("skipped steps: ")).includes("already done step"), "an already done later step is not called skipped");
});

test("a stopped real bot run does not call later already-blocked steps skipped", () => {
  const root = brokenRepo();
  const task = {
    id: "skipped-steps-blocked",
    goal: "prove already-blocked later steps are not called skipped",
    state: "open",
    steps: [
      { text: "the broken step", check: "node missing.mjs", state: "open" },
      { text: "already blocked step", check: "node build.good.mjs", state: "blocked" },
      { text: "later open step", check: "node build.good.mjs", state: "open" },
    ],
  };
  writeTask(task, root);
  const stopped = reportLines(runTask(task, { root }));
  assert.ok(stopped.includes("skipped steps: later open step"), `report names only unattempted open steps: ${JSON.stringify(stopped)}`);
  assert.equal(stopped.filter((line) => line.startsWith("skipped steps: ")).length, 1, "one skipped steps line only");
  assert.ok(!stopped.find((line) => line.startsWith("skipped steps: ")).includes("already blocked step"), "an already blocked later step is not called skipped");
});

test("a shell pipeline in a step check or fix survives parsing and render round trip", () => {
  const step = stepFrom("build | check: printf 'ok\\n' | grep ok");
  assert.equal(step.check, "printf 'ok\\n' | grep ok", "raw shell pipe stays in the check command");
  const task = { id: "pipeline", goal: "keep shell pipelines in steps", state: "open", steps: [step] };
  const parsed = parseTask(renderTask(task), "pipeline");
  assert.equal(parsed.steps[0].check, "printf 'ok\\n' | grep ok", "render and parse keep the whole pipeline");
  const fixed = stepFrom("check | check: echo ok | grep ok | fix: echo ok | head -1 | note: done");
  assert.equal(fixed.check, "echo ok | grep ok");
  assert.equal(fixed.fix, "echo ok | head -1");
  assert.equal(fixed.note, "done");
});

test("a step pick survives stepFrom, renderTask and parseTask as a round trip", () => {
  const step = stepFrom("write the docs file | check: node build.good.mjs | pick: docs/WATCH.md | note: small choice");
  assert.equal(step.pick, "docs/WATCH.md", "stepFrom keeps the pick field");
  assert.equal(step.note, "small choice");
  const task = { id: "pick-round-trip", goal: "keep the pick on disk", state: "open", steps: [step] };
  const parsed = parseTask(renderTask(task), "pick-round-trip");
  assert.equal(parsed.steps[0].pick, "docs/WATCH.md", "task file round trip keeps the pick");
  assert.equal(parsed.steps[0].check, "node build.good.mjs");
  assert.equal(parsed.steps[0].note, "small choice");
  const noPick = stepFrom("plain step | check: true");
  assert.equal("pick" in noPick, false, "steps without a pick keep their existing shape");
});

test("R399 missing, blank and literal no-op checks cannot run or execute a fix", () => {
  for (const check of [undefined, "  ", "true", ":", "exit 0", "exit", "/bin/true", "true;", "# comment"]) {
    const root = brokenRepo();
    const task = {
      id: "unverified", goal: "verify the artifact", state: "open",
      steps: [
        { text: "verify artifact", check, fix: "cp build.good.mjs build.mjs", state: "open" },
        { text: "later check", check: "node check.good.mjs", state: "open" },
      ],
    };
    const calls = [];
    const result = runTask(task, { root, run(command) {
      calls.push(command);
      return shellRun(command, { cwd: root });
    } });
    assert.equal(result.task.state, "blocked", String(check));
    assert.deepEqual(calls, [], String(check));
    assert.equal(result.report.steps[0].tries, 0);
    assert.equal(readTask(task.id, root).steps[1].state, "open");
    assert.doesNotMatch(reportLines(result).join("\n"), /gate is green|[1-9] checks? ran|— passed/);
    assert.match(reportLines(result).join("\n"), /check.*(?:missing|no-op)|(?:missing|no-op).*check/i);
  }
});

test("R399 empty task does not persist a done state or claim green", () => {
  const root = brokenRepo();
  const task = { id: "empty-proof", goal: "verify the artifact", state: "open", steps: [] };
  const result = runTask(task, { root });
  assert.equal(result.task.state, "blocked");
  assert.equal(readTask(task.id, root).state, "blocked");
  assert.doesNotMatch(reportLines(result).join("\n"), /gate is green|checks? ran:/);
});

test("R399 legacy done marks are historical, not verified, and are not rerun", () => {
  const root = brokenRepo();
  const task = { id: "legacy-proof", goal: "verify artifact", state: "done", steps: [
    { text: "old mark", state: "done", check: "node build.good.mjs", note: "keep this note" },
    { text: "new work", state: "open", check: "node check.good.mjs" },
  ] };
  writeTask(task, root);
  const calls = [];
  const result = runTask(readTask(task.id, root), { root, run(command) {
    calls.push(command);
    return shellRun(command, { cwd: root });
  } });
  assert.equal(result.task.state, "blocked");
  assert.deepEqual(calls, []);
  assert.equal(readTask(task.id, root).steps[0].state, "done");
  assert.equal(readTask(task.id, root).steps[0].note, "keep this note");
  assert.equal(readTask(task.id, root).steps[1].state, "open");
  assert.match(reportLines(result).join("\n"), /previous.*unverified|historical.*unverified/i);
  assert.doesNotMatch(reportLines(result).join("\n"), /gate is green|old mark — passed/);
});

test("R399 successful silent checks survive reload as prior proof and do not rerun", () => {
  const root = brokenRepo();
  writeFileSync(join(root, "silent.mjs"), "if (2 + 2 !== 4) process.exit(1);\n");
  const task = { id: "silent-proof", goal: "verify artifact", state: "open", steps: [
    { text: "check artifact", state: "open", check: "node silent.mjs" },
  ] };
  const first = runTask(task, { root });
  assert.equal(first.task.state, "done");
  assert.match(reportLines(first).join("\n"), /gate is green/);
  const findings = first.todo.files["findings.md"];
  const progress = first.todo.files["progress.md"];
  writeFileSync(findings, "keep these exact findings\n");
  writeFileSync(progress, "keep this exact progress\n");
  const second = runTask(readTask(task.id, root), { root, run() { assert.fail("prior successful check reran"); } });
  assert.equal(second.task.state, "done");
  assert.match(reportLines(second).join("\n"), /previously verified/);
  assert.doesNotMatch(reportLines(second).join("\n"), /gate is green|[1-9] checks? ran/);
  assert.equal(readFileSync(findings, "utf8"), "keep these exact findings\n");
  assert.equal(readFileSync(progress, "utf8"), "keep this exact progress\n");
});

test("R399 a changed check or moved duplicate step does not inherit another step's receipt", () => {
  const root = brokenRepo();
  const task = { id: "receipt-identity", goal: "verify artifact", state: "open", steps: [
    { text: "same name", state: "open", check: "node build.good.mjs" },
    { text: "same name", state: "open", check: "node check.good.mjs" },
  ] };
  assert.equal(runTask(task, { root }).task.state, "done");
  const loaded = readTask(task.id, root);
  loaded.steps.reverse();
  writeTask(loaded, root);
  const result = runTask(readTask(task.id, root), { root, run() { assert.fail("a prior mark must not rerun implicitly"); } });
  assert.equal(result.task.state, "blocked");
  assert.doesNotMatch(reportLines(result).join("\n"), /gate is green/);
});

test("R399 genuine failures and refused actions cannot become positive evidence", () => {
  const root = brokenRepo();
  const failed = runTask({ id: "failed-proof", goal: "verify artifact", state: "open", steps: [
    { text: "failing check", state: "open", check: "exit 1" },
  ] }, { root });
  assert.equal(failed.task.state, "blocked");
  assert.doesNotMatch(reportLines(failed).join("\n"), /gate is green|[1-9] checks? ran/);
  const waiting = runTask({ id: "refused-proof", goal: "verify artifact", state: "open", steps: [
    { text: "force-push the branch", state: "open", check: "node build.good.mjs" },
  ] }, { root, run() { assert.fail("refused check ran"); } });
  assert.equal(waiting.task.state, "waiting");
  assert.doesNotMatch(reportLines(waiting).join("\n"), /gate is green|[1-9] checks? ran/);
});

test("R399 a denied executor response cannot pass or trigger a repair retry", () => {
  const root = brokenRepo();
  const task = { id: "executor-denied", goal: "verify artifact", state: "open", steps: [
    { text: "restricted endpoint", state: "open", check: "node build.good.mjs", fix: "cp build.good.mjs build.mjs" },
  ] };
  const calls = [];
  const result = runTask(task, { root, run(command) {
    calls.push(command);
    return { ok: true, status: "denied", output: "permission denied" };
  } });
  assert.equal(result.task.state, "blocked");
  assert.deepEqual(calls, ["node build.good.mjs"]);
  assert.match(result.report.blocker, /denied/);
  assert.doesNotMatch(reportLines(result).join("\n"), /gate is green|— passed/);
});

test("R399 the CLI returns a blocked exit code instead of green for a legacy-only done task", () => {
  const root = brokenRepo();
  const task = { id: "cli-legacy", goal: "verify artifact", state: "done", steps: [
    { text: "old mark", state: "done", check: "node build.good.mjs" },
  ] };
  writeTask(task, root);
  const cli = fileURLToPath(new URL("./bot-task.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [cli, "run", task.id, "--root", root], { encoding: "utf8" });
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stdout, /historical done mark.*unverified/);
  assert.doesNotMatch(result.stdout, /gate is green|— passed/);
  assert.equal(readTask(task.id, root).steps[0].state, "done");
});

test("R399 an intact prior receipt and a newly passed check distinguish their outcomes", () => {
  const root = brokenRepo();
  const task = { id: "mixed-proof", goal: "verify artifact", state: "open", steps: [
    { text: "old check", state: "open", check: "node build.good.mjs", note: "keep my comment" },
  ] };
  assert.equal(runTask(task, { root }).task.state, "done");
  const loaded = readTask(task.id, root);
  assert.equal(loaded.steps[0].note, "keep my comment");
  loaded.steps.push({ text: "new check", state: "open", check: "node check.good.mjs" });
  writeTask(loaded, root);
  const calls = [];
  const result = runTask(readTask(task.id, root), { root, run(command) {
    calls.push(command);
    return shellRun(command, { cwd: root });
  } });
  assert.equal(result.task.state, "done");
  assert.deepEqual(calls, ["node check.good.mjs"]);
  const lines = reportLines(result).join("\n");
  assert.match(lines, /old check — previously verified/);
  assert.match(lines, /new check — passed/);
  assert.match(lines, /1 check ran: new check\./);
});
