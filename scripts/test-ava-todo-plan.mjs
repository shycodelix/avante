/* ---------------------------------------------------------------------------
   test-ava-todo-plan — R-243 (R-220): deepagentsjs write_todos planning
   pattern adapted for Ava's task loop.

   Invariants:
   1. A valid write_todos payload normalizes deterministically and keeps order.
   2. At most one todo is in_progress; empty content and unknown status fail.
   3. The next todo is the in_progress item, else the first pending item.
   4. Mapping to plan files keeps every step and maps completed to done.
   5. The vendored deepagentsjs tree keeps its MIT LICENSE and pinned manifest.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

import {
  TODO_TOOL,
  TODO_STATUSES,
  activeTodo,
  applyWriteTodos,
  normalizeTodos,
  taskToTodos,
  todosToPlan,
  todoSummary,
} from "../packages/avante-engine-sdk/src/todo-plan.js";
import { parsePlan } from "../packages/avante-engine-sdk/src/plan-files.js";

const PIN = "4d2113ec2e7d573199580b8bdfabe84da70ed140";
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

test("a write_todos payload normalizes deterministically and reports the next todo", () => {
  const input = [
    { content: "  read   the ledger ", status: "completed" },
    { content: "write the adapter", status: "in_progress" },
    { content: "run the test", status: "pending" },
  ];
  const a = normalizeTodos(input);
  const b = normalizeTodos(input);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.equal(a[0].content, "read the ledger");
  assert.equal(activeTodo(input).id, 2);
  assert.match(todoSummary(input), /1\/3 todos completed; next: #2 write the adapter/);
  assert.deepEqual(TODO_STATUSES, ["pending", "in_progress", "completed"]);
  assert.equal(TODO_TOOL, "write_todos");
});

test("bad write_todos payloads fail: empty list, blank content, unknown status, two active", () => {
  assert.throws(() => normalizeTodos([]), /non-empty/);
  assert.throws(() => normalizeTodos([{ content: "  ", status: "pending" }]), /no content/);
  assert.throws(() => normalizeTodos([{ content: "x", status: "blocked" }]), /unknown status/);
  assert.throws(
    () => normalizeTodos([{ content: "a", status: "in_progress" }, { content: "b", status: "in_progress" }]),
    /more than one/,
  );
});

test("mapping to plan files keeps every step and completed becomes done", () => {
  const todos = [
    { content: "read the ledger", status: "completed" },
    { content: "write the adapter", status: "in_progress" },
    { content: "run the test", status: "pending" },
  ];
  const out = todosToPlan(todos, { goal: "R-243" });
  const parsed = parsePlan(out.plan);
  assert.deepEqual(parsed.steps.map((step) => [step.id, step.text, step.status]), [
    [1, "read the ledger", "done"],
    [2, "write the adapter", "in_progress"],
    [3, "run the test", "pending"],
  ]);
  assert.equal(out.active.id, 2);
  const updated = applyWriteTodos(out.plan, [
    { content: "read the ledger", status: "completed" },
    { content: "write the adapter", status: "completed" },
    { content: "run the test", status: "pending" },
  ]);
  assert.equal(activeTodo([
    { content: "read the ledger", status: "completed" },
    { content: "write the adapter", status: "completed" },
    { content: "run the test", status: "pending" },
  ]).id, 3);
  assert.deepEqual(parsePlan(updated.plan).steps.map((step) => step.status), ["done", "done", "pending"]);
  assert.throws(() => applyWriteTodos(out.plan, todos.slice(0, 1)), /has 3 steps/);
});

test("vendored deepagentsjs keeps its MIT LICENSE and pinned manifest", () => {
  const root = new URL("../vendor/deepagentsjs/", import.meta.url).pathname;
  assert.ok(existsSync(`${root}LICENSE`), "vendor LICENSE exists");
  assert.equal(sha256(`${root}LICENSE`), "61e5e8faf0b76db76793ecd8aa0edca36a82bd8dba279d2a31972f026c132423");
  const registry = JSON.parse(readFileSync(new URL("../registry/vendor-repos.json", import.meta.url), "utf8"));
  const entry = registry.repos.find((repo) => repo.name === "deepagentsjs");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.files["LICENSE"], entry.licenseSha256);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  assert.match(provenance, new RegExp(PIN));
  assert.match(provenance, /MIT/);
});

test("taskToTodos maps a task file to one active todo and preserves step order", () => {
  const todos = taskToTodos({
    goal: "g",
    steps: [
      { text: "one", state: "done" },
      { text: "two", state: "open" },
      { text: "three", state: "open" },
    ],
  });
  assert.deepEqual(todos.map((t) => [t.content, t.status]), [
    ["one", "completed"],
    ["two", "in_progress"],
    ["three", "pending"],
  ]);
  assert.throws(() => taskToTodos({ steps: [] }), /no steps/);
  assert.throws(() => taskToTodos({ steps: [{ text: " " }] }), /no text/);
});
