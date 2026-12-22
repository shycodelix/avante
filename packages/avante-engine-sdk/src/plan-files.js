/* ---------------------------------------------------------------------------
   Cross-turn plan files for Ava, adapted from the planning-with-files pattern
   vendored whole in `vendor/planning-with-files` (MIT, OthmanAdi). No vendor
   file is copied here; only the three-file plan/findings/progress contract is
   implemented in Avante's own words so a task can resume after a turn ends.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const PLAN_FILES = Object.freeze({
  task: "task_plan.md",
  findings: "findings.md",
  progress: "progress.md",
});

export const PLAN_STATUSES = Object.freeze(["pending", "in_progress", "done"]);
const MARK = { pending: " ", in_progress: "~", done: "x" };
const FROM_MARK = { " ": "pending", "~": "in_progress", x: "done" };

const taskText = (plan) => (typeof plan === "string" ? plan : String(plan?.[PLAN_FILES.task] ?? ""));

/** Build the three plan files from a goal, constraints and ordered steps. */
export function createPlan({ goal = "", constraints = [], steps = [] } = {}) {
  const title = String(goal || "Untitled task").trim();
  const lines = [
    `# Task Plan: ${title}`,
    "",
    "## Goal",
    "",
    title,
    "",
    "## Constraints",
    "",
    ...(constraints.length ? constraints.map((item) => `- ${item}`) : ["- none recorded"]),
    "",
    "## Steps",
    "",
    ...steps.map((step, index) => `- [ ] #${index + 1} ${String(step).trim()}`),
    "",
  ];
  return {
    [PLAN_FILES.task]: lines.join("\n"),
    [PLAN_FILES.findings]: `# Findings: ${title}\n\n- durable discoveries go here\n`,
    [PLAN_FILES.progress]: `# Progress: ${title}\n\n- latest result and next action go here\n`,
  };
}

/** Parse the task markdown back into goal, steps and counts. */
export function parsePlan(plan) {
  const markdown = taskText(plan);
  const goalMatch = /^## Goal\n\n([^\n]+)/m.exec(markdown);
  const steps = [];
  for (const match of markdown.matchAll(/^- \[( |~|x)\] #(\d+) (.+)$/gm)) {
    steps.push({ id: Number(match[2]), text: match[3], status: FROM_MARK[match[1]] || "pending" });
  }
  return { goal: goalMatch ? goalMatch[1].trim() : "", steps };
}

/** Update one step's checkbox; all other lines stay byte-identical. */
export function setStepStatus(plan, id, status) {
  if (!PLAN_STATUSES.includes(status)) throw new Error(`plan-files: unknown status ${status}`);
  const parsed = parsePlan(plan);
  if (!parsed.steps.some((step) => step.id === id)) throw new Error(`plan-files: unknown step #${id}`);
  const markdown = taskText(plan);
  const updated = markdown.replace(
    new RegExp(`^- \\[( |~|x)\\] #${id} (.+)$`, "m"),
    `- [${MARK[status]}] #${id} $2`,
  );
  if (updated === markdown) return plan;
  return typeof plan === "string" ? updated : { ...plan, [PLAN_FILES.task]: updated };
}

export function planCounts(plan) {
  const steps = parsePlan(plan).steps;
  const done = steps.filter((step) => step.status === "done").length;
  return { done, total: steps.length, open: steps.length - done };
}

export function nextPlanStep(plan) {
  return parsePlan(plan).steps.find((step) => step.status !== "done") || null;
}

export function planSummary(plan) {
  const counts = planCounts(plan);
  const next = nextPlanStep(plan);
  return `${counts.done}/${counts.total} steps done; next: ${next ? `#${next.id} ${next.text}` : "none"}`;
}

/** Append one timestamped finding/progress line, keeping earlier bytes. */
export function appendProgress(markdown = "", { at = "", entry = "" } = {}) {
  const base = String(markdown);
  const prefix = base === "" ? "" : base.endsWith("\n") ? base : `${base}\n`;
  const stamp = at ? `${at} ` : "";
  return `${prefix}- ${stamp}— ${entry}\n`.replace("-  —", "- —");
}

/** Write the three files to one folder; returns their absolute paths. */
export function savePlanFiles(dir, files) {
  mkdirSync(dir, { recursive: true });
  const paths = {};
  for (const name of Object.values(PLAN_FILES)) {
    const path = join(dir, name);
    writeFileSync(path, files[name] ?? "", "utf8");
    paths[name] = path;
  }
  return paths;
}

/** Load the three files back; missing files load as empty strings. */
export function loadPlanFiles(dir) {
  const files = {};
  for (const name of Object.values(PLAN_FILES)) {
    const path = join(dir, name);
    files[name] = existsSync(path) ? readFileSync(path, "utf8") : "";
  }
  return files;
}
