#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bot-task — the plan the bot works from, and the runner that holds it to the
   rules in section 15.

   A real job gets `.internal/TASKS/<id>.md`: the goal, the steps in order, the
   check that proves each step and the state of each step. The runner works the
   steps in order, marks each as it lands, gives a step two tries (running its
   `fix` before the second one), stops after two failures and names the blocker.
   It refuses a step that cannot be undone until it has a yes, and it refuses to
   say done when no check ran.

     node scripts/bot-task.mjs new "<goal>" --step "text | check: cmd | fix: cmd"
     node scripts/bot-task.mjs run <id>            work the plan
     node scripts/bot-task.mjs show <id>           the file, as it stands
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  askLine,
  choiceKind,
  claimOf,
  parseTask,
  renderTask,
  runSteps,
  stepFrom,
} from "../packages/avante-engine-sdk/src/ai-cli.js";
import { pickSkills, pickSkillsForEntryPoint, skillsLine, telegramSkillList } from "../packages/avante-engine-sdk/src/skills.js";
import { runEvidenceReport } from "../packages/avante-engine-sdk/src/evidence-report.js";
import { taskToTodos, todosToPlan } from "../packages/avante-engine-sdk/src/todo-plan.js";
import { savePlanFiles } from "../packages/avante-engine-sdk/src/plan-files.js";
import { runSelfCheckCommand } from "../packages/avante-engine-sdk/src/self-check-command.js";
import {
  addApproval,
  approvalInboxText,
  createApprovalInbox,
} from "../packages/avante-engine-sdk/src/panel.js";
import { slugOf, stampOf } from "./bot-order.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TASKS = ".internal/TASKS";

export function taskDir(root = ROOT) {
  return join(root, TASKS);
}

export function taskPath(id, root = ROOT) {
  return join(taskDir(root), `${id}.md`);
}

export function tasksIn(root = ROOT) {
  const dir = taskDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => ({ ...parseTask(readFileSync(join(dir, name), "utf8"), name.replace(/\.md$/, "")), path: join(dir, name) }));
}

export function readTask(id, root = ROOT) {
  const path = taskPath(id, root);
  if (!existsSync(path)) return null;
  return { ...parseTask(readFileSync(path, "utf8"), id), path };
}

export function writeTask(task, root = ROOT) {
  mkdirSync(taskDir(root), { recursive: true });
  const path = taskPath(task.id, root);
  writeFileSync(path, renderTask(task));
  return path;
}

/** One shell run, with both streams, so the cause is in the output. */
export function shellRun(command, { cwd = ROOT, timeout = 600000 } = {}) {
  try {
    const output = execFileSync("bash", ["-lc", command], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout,
      env: process.env,
    });
    return { ok: true, output: String(output || "") };
  } catch (error) {
    const out = `${error.stdout || ""}${error.stderr || ""}` || String(error.message || "");
    return { ok: false, output: out };
  }
}

/**
 * Work a plan. Each step's check runs through bash. A step marked `pick:` is a
 * small choice the bot made itself; a step whose text is the owner's choice and
 * that has no pick stops the run with one question and waits.
 */
/** Load the shared registry from a repo root; a test tree without one gets no picks. */
function skillsForRoot(root) {
  try {
    return JSON.parse(readFileSync(join(root, "registry/skills.json"), "utf8"));
  } catch {
    return null;
  }
}

/** The same router the CLI and heartbeats call, applied to a bot task. */
/** The Telegram bot's skill list; the same list every other entry point reads. */
export function telegramSkills(registry) {
  return telegramSkillList(registry);
}

export function taskSkillPicks(task, { registry = null, root = ROOT, repo = "avante", surface = null, entryPoint = "telegram", state = {}, now = Date.now() } = {}) {
  const doc = registry || skillsForRoot(root);
  if (!doc) return [];
  const text = [task?.goal, ...(task?.steps || []).map((step) => `${step.text || ""} ${step.check || ""} ${step.fix || ""}`)].join(" ");
  if (surface) return pickSkills({ registry: doc, text, repo, surface, state, now });
  return pickSkillsForEntryPoint({ registry: doc, entryPoint, text, repo, state, now });
}

/** A waiting owner choice becomes a yes/no item in the panel inbox and bot text. */
function ownerApproval(task, title, detail = "", action = "") {
  const inbox = addApproval(createApprovalInbox(), {
    id: `task:${task.id}:owner`,
    title: title || task.goal || "Run this task",
    detail: detail || task.goal || "",
    action: action || title || task.goal || "run",
    mode: "suggest",
  });
  return { inbox, approvalText: approvalInboxText(inbox) };
}

export function todoPlanForTask(task, root = ROOT) {
  const todo = todosToPlan(taskToTodos(task), {
    goal: task.goal || task.id || "Task todos",
    constraints: [`task: ${task.id || "unknown"}`, `state: ${task.state || "open"}`],
  });
  const dir = join(taskDir(root), task.id || "task");
  // Refresh the computed task plan without discarding notes from earlier runs.
  const save = { ...todo.plan };
  for (const name of ["findings.md", "progress.md"]) {
    const path = join(dir, name);
    if (existsSync(path)) save[name] = readFileSync(path);
  }
  const files = savePlanFiles(dir, save);
  return { ...todo, files };
}

// A receipt associates a previous successful command with its exact task step.
// This detects accidental plan edits; it is not an authentication or shell
// correctness proof. A legacy done mark has no such evidence.
function checkProof(task, step, index) {
  const fields = [task.id, task.goal, step.text, step.check, step.fix, step.pick];
  return createHash("sha256").update(JSON.stringify(["r399-v1", index, ...fields.map((x) => String(x ?? "").trim())])).digest("hex");
}

function checkIssue(task, step, index) {
  const check = typeof step.check === "string" ? step.check.trim() : "";
  const label = `step ${index + 1} (${step.text})`;
  // Deliberately narrow: these standalone shell literals cannot be evidence.
  const noop = /^(?:(?:(?:command|builtin)\s+)?(?:true|:)|\/(?:usr\/)?bin\/true|exit(?:\s+0)?)\s*;?$/.test(check) ||
      check.split(/\r?\n/).every((line) => /^\s*(?:#.*)?$/.test(line));
  if (step.state === "done") {
    return check && !noop && step.proof === checkProof(task, step, index) ? "" :
      `${label}: historical done mark is unverified; reopen it with a real check.`;
  }
  if (!check) return `${label}: missing check; provide a command that verifies the result.`;
  if (noop) return `${label}: no-op check; provide a command that verifies the result.`;
  return "";
}

/** Historical marks stay on disk; only valid receipts count in the todo view. */
function verifiedTodoTask(task) {
  return { ...task, steps: task.steps.map((step, index) =>
    step.state === "done" && checkIssue(task, step, index) ? { ...step, state: "open" } : step) };
}

export function runTask(task, { root = ROOT, yes = false, run = shellRun, registry = null, repo = "avante", surface = "chat", now = Date.now() } = {}) {
  if (!task.steps?.length) {
    const worked = { ...task, state: "blocked", steps: [] };
    const path = writeTask(worked, root);
    const report = { goal: worked.goal, id: worked.id, steps: [], stopped: "unverified check", blocker: "No steps or checks to verify.", left: [] };
    return { task: worked, report, path, picked: [], claim: claimOf({}), skills: taskSkillPicks(worked, { registry, root, repo, surface, now }) };
  }
  const pending = task.steps.find((step) => step.state !== "done" && !step.pick && choiceKind(step.text) === "owner");
  if (pending && !yes) {
    task.state = "waiting";
    writeTask(task, root);
    const approval = ownerApproval(task, pending.text, task.goal, pending.text);
    return { task, waiting: askLine(pending.text), report: null, todo: todoPlanForTask(verifiedTodoTask(task), root), ...approval, skills: taskSkillPicks(task, { registry, root, repo, surface, now }) };
  }

  const picked = [];
  const { task: worked, report } = runSteps(task, {
    checkIssue: (step, index) => checkIssue(task, step, index),
    exec(step, attempt, { fix }) {
      const line = fix ? step.fix : step.check;
      const out = run(line, { cwd: root });
      if (!fix && step.pick && attempt === 1) picked.push({ step: step.text, pick: step.pick });
      const denied = out?.denied === true || ["denied", "disallowed", "skipped"].includes(out?.status);
      const failed = ["failed", "error", "timeout", "timed_out"].includes(out?.status);
      return { ...out, denied, ok: out?.ok === true && !denied && !failed };
    },
  });
  const checks = [];
  report.steps.forEach((entry, index) => {
    const step = worked.steps[index];
    if (entry.state === "done" && entry.tries > 0) {
      step.proof = checkProof(worked, step, index);
      if (task.steps[index].state === "open" && task.steps[index].note) step.note = task.steps[index].note;
      checks.push({ name: entry.text, ran: true });
    } else if (entry.state !== "done") {
      delete step.proof;
    }
  });
  worked.state = report.stopped ? (report.stopped === "needs a yes" ? "waiting" : "blocked") : "done";
  const path = writeTask(worked, root);
  const todo = todoPlanForTask(verifiedTodoTask(worked), root);
  const claim = claimOf({ says: worked.state === "done" && checks.length ? "done" : "", checks });
  const approval = report.stopped === "needs a yes" ? ownerApproval(worked, worked.goal, report.blocker || "This step cannot be undone.", report.steps.find((step) => step.state !== "done")?.text || "") : {};
  return { task: worked, report, path, picked, claim, todo, ...approval, skills: taskSkillPicks(worked, { registry, root, repo, surface, now }) };
}

/**
 * One new kind of task Ava finishes alone: a reviewer hands over a check
 * manifest, she runs the allowlisted commands, refuses anything else, redacts
 * secrets and writes evidence.json + evidence.md. She claims done only when
 * every check passed and can name the check that ran.
 */
export async function runEvidenceTask(manifest, { cwd = ROOT, out = "evidence" } = {}) {
  const result = await runEvidenceReport(manifest, { cwd, out });
  const ran = result.report.checks.filter((check) => check.status === "passed").map((check) => ({ name: check.id, ran: true }));
  const claim = claimOf({ says: result.report.passed ? "done" : "", checks: ran });
  return { ...result, claim };
}

/** The reply for a verification-report task: status, per check, cause, claim. */
export function evidenceTaskLines(task = {}) {
  const report = task.report || {};
  const checks = report.checks || [];
  const lines = [`evidence report: ${task.ok ? "passed" : "failed"}`];
  for (const check of checks) {
    lines.push(`${check.id}: ${check.status}${check.exitCode === null || check.exitCode === undefined ? "" : ` (exit ${check.exitCode})`}`);
  }
  const failed = checks.find((check) => check.status !== "passed");
  if (failed) {
    const first = String(failed.stderr || failed.stdout || failed.status || "failed").trim().split(/\r?\n/)[0];
    lines.push(`cause: ${first}`);
  }
  if (task.claim?.line) lines.push(task.claim.line);
  if (task.ok) lines.push("evidence.json + evidence.md written");
  return lines;
}

/** The reply: the result, the checks that ran, and what is left. */
export function reportLines(result) {
  const { report, task, picked = [], claim } = result;
  const lines = [];
  if (!report) return [result.waiting || askLine(task.goal)];
  lines.push(`goal: ${report.goal}`);
  if (result.todo?.summary) lines.push(`todos: ${result.todo.summary}`);
  if (result.todo?.files) {
    const names = Object.keys(result.todo.files).sort();
    if (names.length) lines.push(`plans: ${names.join(", ")}`);
  }
  if (result.path) lines.push(`task file: ${result.path}`);
  if (Array.isArray(result.skills)) lines.push(skillsLine(result.skills));
  report.steps.forEach((step, index) => {
    if (step.state === "done" && step.unverified) {
      lines.push(`${index + 1}. ${step.text} — historical done mark (unverified)`);
    } else if (step.state === "done" && step.tries === 0) {
      lines.push(`${index + 1}. ${step.text} — previously verified`);
    } else if (step.state === "done") {
      lines.push(`${index + 1}. ${step.text} — passed${step.tries > 1 ? ` on try ${step.tries}` : ""}`);
    } else {
      lines.push(`${index + 1}. ${step.text} — ${step.state}`);
    }
  });
  for (const item of picked) lines.push(`picked ${item.pick} for ${item.step}: that is my call.`);
  const passed = report.steps.filter((step) => step.state === "done" && !step.unverified).length;
  lines.push(`steps: ${passed}/${report.steps.length} passed`);
  const retries = report.steps.reduce((sum, step) => sum + Math.max(0, (Number(step.tries) || 0) - 1), 0);
  lines.push(`retries: ${retries}`);
  const retried = report.steps.filter((step) => (Number(step.tries) || 0) > 1).map((step) => step.text);
  lines.push(`retried steps: ${retried.length ? retried.join(", ") : "none"}`);
  const attempts = report.steps.reduce((sum, step) => sum + Math.max(0, Number(step.tries) || 0), 0);
  lines.push(`attempts: ${attempts}`);
  const unfinished = report.steps.filter((step) => step.state !== "done" || step.unverified).length;
  lines.push(`unfinished: ${unfinished}`);
  const failedSteps = report.steps.filter((step) => step.state !== "done" && (Number(step.tries) || 0) > 0).map((step) => step.text);
  lines.push(`failed steps: ${failedSteps.length ? failedSteps.join(", ") : "none"}`);
  const skippedSteps = task.steps.slice(report.steps.length).filter((step) => step.state === "open").map((step) => step.text);
  lines.push(`skipped steps: ${skippedSteps.length ? skippedSteps.join(", ") : "none"}`);
  const next = report.steps.find((step) => step.state !== "done" || step.unverified);
  lines.push(`next step: ${next ? next.text : "none"}`);
  const first = report.steps.find((step) => step.first);
  if (first) lines.push(`cause: ${first.first}`);
  if (report.blocker) lines.push(`blocker: ${report.blocker}`);
  if (task.state === "done" && claim?.ok && claim.line) lines.push("we are so back: the gate is green.");
  else if (task.state === "done") lines.push("all steps were previously verified; no fresh check ran.");
  if (claim && claim.ok && claim.line) lines.push(claim.line);
  if (!claim || claim.ok) {
    const left = (report.left || []).filter(Boolean);
    if (left.length) lines.push(`left: ${left.join("; ")}`);
  } else {
    lines.push(claim.line);
  }
  return lines;
}

function argOf(args, name, fallback = "") {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] ?? fallback : fallback;
}

function argsNamed(args, name) {
  const out = [];
  args.forEach((arg, index) => {
    if (arg === name && args[index + 1]) out.push(args[index + 1]);
  });
  return out;
}

async function main(argv) {
  const args = argv.slice(2);
  const root = argOf(args, "--root", ROOT);
  const command = args[0] || "";
  const rest = args.slice(1);

  if (command === "new") {
    // The goal is the first bare word group; every flag takes the value after it.
    const flagValues = new Set();
    args.forEach((arg, index) => {
      if (arg.startsWith("--")) flagValues.add(index + 1);
    });
    const goal = rest.filter((arg, index) => !arg.startsWith("--") && !flagValues.has(index + 1)).join(" ");
    const lines = argsNamed(args, "--step");
    if (!lines.length) {
      console.error("bot-task: a plan needs at least one --step");
      process.exit(1);
    }
    const task = {
      id: `${stampOf().slice(0, 16).toLowerCase().replace("t", "-")}-${slugOf(goal, 32)}`,
      goal,
      state: "open",
      steps: lines.map((line) => stepFrom(line)),
    };
    const path = writeTask(task, root);
    console.log(`task: ${task.id}`);
    console.log(`file: ${path}`);
    for (const step of task.steps) console.log(`step: ${step.text}${step.check ? ` (check: ${step.check})` : ""}`);
    return;
  }

  if (command === "show") {
    const task = readTask(rest[0], root);
    if (!task) {
      console.error(`bot-task: no task ${rest[0] || ""}`);
      process.exit(1);
    }
    console.log(readFileSync(task.path, "utf8"));
    return;
  }

  if (command === "list") {
    const tasks = tasksIn(root);
    if (!tasks.length) console.log("no tasks yet.");
    for (const task of tasks) console.log(`${task.state}  ${task.id}  ${task.goal}`);
    return;
  }

  if (command === "run") {
    const task = readTask(rest[0], root);
    if (!task) {
      console.error(`bot-task: no task ${rest[0] || ""}`);
      process.exit(1);
    }
    const result = runTask(task, { root, yes: args.includes("--yes") });
    console.log(reportLines(result).join("\n"));
    if (result.waiting) process.exit(3);
    process.exit(result.task.state === "done" ? 0 : 2);
  }

  if (command === "selfcheck") {
    const result = await runSelfCheckCommand({
      text: `/selfcheck ${rest.join(" ")}`,
      root,
      surface: "bot",
    });
    console.log(result.reply);
    process.exit(result.ok ? 0 : 2);
  }

  if (command === "verify") {
    const manifestPath = rest[0];
    if (!manifestPath) {
      console.error("bot-task: verify needs a manifest.json path");
      process.exit(1);
    }
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const out = argOf(args, "--out", "evidence");
    const result = await runEvidenceTask(manifest, { cwd: root, out });
    console.log(evidenceTaskLines(result).join("\n"));
    process.exit(result.ok ? 0 : 2);
  }

  console.error("bot-task: new <goal> --step … | run <id> | show <id> | list | verify <manifest.json> [--out <dir>] | selfcheck <manifest.json> [--out <dir>]");
  process.exit(1);
}

if (process.argv[1] && basename(process.argv[1]) === "bot-task.mjs") main(process.argv);
