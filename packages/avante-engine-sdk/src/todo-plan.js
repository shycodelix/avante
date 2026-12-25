/* ---------------------------------------------------------------------------
   Todo-list plan adapter for Ava.

   LangChain's deepagentsjs harness stays whole in `vendor/deepagentsjs` (MIT,
   pin 4d2113ec2e7d573199580b8bdfabe84da70ed140). Its planning tool
   `write_todos` writes a list of todos with a content string and a status
   (pending, in_progress, completed), with at most one active item. This module
   is the smallest adapter for Ava: validate the write_todos payload
   deterministically, report the active/next todo, and map the list onto Ava's
   cross-turn plan files. No vendor file is copied here.
   --------------------------------------------------------------------------- */

import { createPlan, PLAN_FILES, setStepStatus } from "./plan-files.js";

export const TODO_TOOL = "write_todos";
export const TODO_STATUSES = Object.freeze(["pending", "in_progress", "completed"]);

const STATUS_TO_PLAN = Object.freeze({ pending: "pending", in_progress: "in_progress", completed: "done" });
const cleanText = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

/** Validate and normalize one write_todos payload, rejecting a bad shape. */
export function normalizeTodos(todos) {
  if (!Array.isArray(todos) || todos.length === 0) throw new Error("todo-plan: write_todos needs a non-empty list");
  const active = [];
  const normalized = todos.map((item, index) => {
    if (!item || typeof item !== "object") throw new Error(`todo-plan: todo #${index + 1} is not an object`);
    const content = cleanText(item.content);
    if (!content) throw new Error(`todo-plan: todo #${index + 1} has no content`);
    const status = String(item.status ?? "pending");
    if (!TODO_STATUSES.includes(status)) throw new Error(`todo-plan: todo #${index + 1} has unknown status ${status}`);
    if (status === "in_progress") active.push(index + 1);
    return Object.freeze({ id: index + 1, content, status });
  });
  if (active.length > 1) throw new Error(`todo-plan: more than one todo is in_progress (${active.join(", ")})`);
  return Object.freeze(normalized);
}

/** The first todo that is not completed, or null when every item is done. */
export function activeTodo(todos) {
  const list = normalizeTodos(todos);
  const current = list.find((todo) => todo.status === "in_progress") || list.find((todo) => todo.status === "pending");
  return current || null;
}

/** A deterministic one-line status for the todo list. */
export function todoSummary(todos) {
  const list = normalizeTodos(todos);
  const done = list.filter((todo) => todo.status === "completed").length;
  const current = activeTodo(list);
  return `${done}/${list.length} todos completed; next: ${current ? `#${current.id} ${current.content}` : "none"}`;
}

/** Turn a write_todos payload into Ava's plan files and per-item states. */
export function todosToPlan(todos, { goal = "Task todos", constraints = [] } = {}) {
  const list = normalizeTodos(todos);
  let plan = createPlan({ goal, constraints, steps: list.map((todo) => todo.content) });
  for (const todo of list) {
    const status = STATUS_TO_PLAN[todo.status];
    if (status !== "pending") plan = setStepStatus(plan, todo.id, status);
  }
  return { plan, todoFile: PLAN_FILES.task, summary: todoSummary(list), active: activeTodo(list) };
}

/** Apply a write_todos payload to an existing plan without changing other steps. */
export function applyWriteTodos(plan, todos) {
  const list = normalizeTodos(todos);
  const parsedCount = String(plan?.[PLAN_FILES.task] ?? plan).match(/^- \[( |~|x)\] #\d+ /gm)?.length ?? 0;
  if (parsedCount !== list.length) throw new Error(`todo-plan: plan has ${parsedCount} steps, write_todos has ${list.length}`);
  let next = plan;
  for (const todo of list) {
    const status = STATUS_TO_PLAN[todo.status];
    next = setStepStatus(next, todo.id, status);
  }
  return { plan: next, summary: todoSummary(list), active: activeTodo(list) };
}

/** Turn a bot/task file into a write_todos payload: the first open step is active. */
export function taskToTodos(task) {
  const steps = Array.isArray(task?.steps) ? task.steps : [];
  if (!steps.length) throw new Error("todo-plan: task has no steps");
  let active = false;
  const todos = steps.map((step, index) => {
    const content = cleanText(typeof step === "string" ? step : step?.text);
    if (!content) throw new Error(`todo-plan: task step #${index + 1} has no text`);
    let status = step?.state === "done" ? "completed" : "pending";
    if (status !== "completed" && !active) {
      status = "in_progress";
      active = true;
    }
    return { content, status };
  });
  return normalizeTodos(todos);
}
