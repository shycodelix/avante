#!/usr/bin/env node
/* test-policy — the section 22 model policy, and the registry it mirrors. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  DEFAULT_POLICY, MODES, EFFORTS, LEGACY_MODES, validatePolicy, findLane, laneFor,
  rankLanes, nextLane, classifyTask, namedFileCount, laneAllows, effortFor, stepsFor,
  checkLaneFor, loopDetected, pickLane, formatPick, parseModelCommand, modelListReply,
} from "../packages/avante-engine-sdk/src/policy.js";

const registry = JSON.parse(readFileSync(new URL("../registry/models.json", import.meta.url), "utf8"));

test("registry/models.json and the module's default are the same lanes", () => {
  assert.deepEqual(DEFAULT_POLICY.models.map((lane) => lane.id), registry.models.map((lane) => lane.id));
  for (const lane of registry.models) {
    const twin = DEFAULT_POLICY.models.find((row) => row.id === lane.id);
    assert.equal(twin.index, lane.index, `${lane.id} index`);
    assert.equal(twin.tier, lane.tier, `${lane.id} tier`);
    assert.deepEqual(twin.roles, lane.roles, `${lane.id} roles`);
  }
  validatePolicy(registry);
});

test("DeepSeek V4.1 Flash 1214 takes the quick slot and 1017 stays a fallback", () => {
  const quick = pickLane(registry, { prompt: "hello there", mode: "budget" });
  assert.equal(quick.lane.id, "deepseek/deepseek-v4.1-flash-1214");
  const text = rankLanes(registry, { role: "text" }).map((lane) => lane.id);
  assert.deepEqual(text.slice(0, 3), [
    "deepseek/deepseek-v4.1-flash-1214",
    "free/deepseek-v4.1-flash",
    "deepseek/deepseek-v4.1-flash-1017",
  ]);
  assert.equal(nextLane(registry, "free/deepseek-v4.1-flash", { role: "text" }).id, "deepseek/deepseek-v4.1-flash-1017");
  assert.ok(findLane(registry, "deepseek-v4.1-flash-1017"), "1017 is still a pinnable lane");
  assert.match(modelListReply(registry), /deepseek\/deepseek-v4\.1-flash-1214/);
  assert.match(modelListReply(registry), /deepseek\/deepseek-v4\.1-flash-1017/);
});

test("1214 has 1017's role, price class and never_for rules", () => {
  const replacement = registry.models.find((lane) => lane.id === "deepseek/deepseek-v4.1-flash-1214");
  const fallback = registry.models.find((lane) => lane.id === "deepseek/deepseek-v4.1-flash-1017");
  for (const key of ["tier", "price_in", "price_out", "roles", "never_for", "enabled"]) {
    assert.deepEqual(replacement[key], fallback[key], key);
  }
});

test("invariant: the balanced preset and its coding and deep picks stay unchanged with 1214", () => {
  const coding = pickLane(registry, { prompt: "fix lib/a.js", mode: "ensemble" });
  assert.equal(coding.lane.id, "z-ai/glm-5.4");
  const deep = pickLane(registry, { prompt: "explain the architecture of the whole repo", mode: "budget" });
  assert.equal(deep.lane.id, "kimi-k3.1-pro");
  assert.deepEqual(registry.modes.map((mode) => mode.id), ["ensemble", "budget", "manual"]);
  assert.deepEqual(registry.efforts.map((effort) => effort.id), ["Auto", "Low", "Balanced", "High"]);
  assert.deepEqual(stepsFor("Balanced"), ["plan", "draft", "check"]);
});

test("Andy's mode names are the names, and the old names resolve to them", () => {
  assert.deepEqual(MODES.map((mode) => mode.label), ["Auto (Opus Ensemble)", "Auto (Budget / Free-Only)", "Manual <model_id>"]);
  assert.deepEqual(EFFORTS, ["Auto", "Low", "Balanced", "High"]);
  assert.equal(LEGACY_MODES.powerful, "ensemble");
  assert.equal(LEGACY_MODES.balanced, "budget");
  assert.equal(LEGACY_MODES.cheap, "budget");
});

test("a task is code, text or depth by its own words", () => {
  assert.equal(classifyTask("fix components/RoomWalk.js"), "code");
  assert.equal(classifyTask("refactor the governor"), "code");
  assert.equal(classifyTask("what is the status"), "text");
  assert.equal(classifyTask("why does this happen in the sector stream"), "deep");
  assert.equal(classifyTask("x".repeat(2500)), "deep");
});

test("Muse Ember never takes multi-file code unless it is pinned", () => {
  const muse = findLane(registry, "muse-ember-1.1");
  assert.equal(laneAllows(muse, "code", { prompt: "fix a.js and b.js" }), false);
  assert.equal(laneAllows(muse, "code", { prompt: "fix a.js and b.js", pinned: true }), true);
  assert.equal(namedFileCount("fix a.js and b.js"), 2);
  assert.equal(laneAllows(muse, "text", { prompt: "tighten this sentence" }), true);
});

test("effort is separate from the mode, and each effort names its steps", () => {
  assert.deepEqual(stepsFor("Low"), ["draft"]);
  assert.deepEqual(stepsFor("Balanced"), ["plan", "draft", "check"]);
  assert.deepEqual(stepsFor("High"), ["plan", "draft", "check", "revise"]);
  assert.equal(effortFor("code"), "Low");
  assert.equal(effortFor("code", { failed: true }), "High");
});

test("budget picks a free lane and no check; ensemble adds a different check lane", () => {
  const budget = pickLane(registry, { prompt: "fix lib/a.js", mode: "budget" });
  assert.equal(budget.ok, true);
  assert.equal(budget.lane.id, "z-ai/glm-5.4");
  assert.equal(budget.check, null);
  const ensemble = pickLane(registry, { prompt: "fix lib/a.js", mode: "powerful", effort: "High" });
  assert.equal(ensemble.ok, true);
  assert.equal(ensemble.lane.id, "z-ai/glm-5.4");
  assert.ok(ensemble.check && ensemble.check.id !== ensemble.lane.id);
  assert.deepEqual(ensemble.steps, ["plan", "draft", "check", "revise"]);
});

test("the reply names every lane and the effort, never one lane", () => {
  const pick = pickLane(registry, { prompt: "fix lib/a.js", mode: "ensemble" });
  assert.match(formatPick(pick), /^model: [\w.-]+ → check: [\w.-]+ \(Auto \(Opus Ensemble\), effort \w+\)$/);
});

test("a pinned lane is refused with a reason, never swapped", () => {
  const cooling = pickLane(registry, { mode: "manual", pinned: "glm-5.4", cooling: ["z-ai/glm-5.4"] });
  assert.equal(cooling.ok, false);
  assert.match(cooling.reason, /cooling/);
  const paid = pickLane(registry, { mode: "manual", pinned: "claude-opus-5.5" });
  assert.equal(paid.ok, false);
  assert.match(paid.reason, /paid/);
  const unknown = pickLane(registry, { mode: "manual", pinned: "no-such-lane" });
  assert.equal(unknown.ok, false);
});

test("/model parses pin, auto, mode and effort", () => {
  assert.deepEqual(parseModelCommand(""), { action: "list" });
  assert.deepEqual(parseModelCommand("auto"), { action: "auto" });
  assert.deepEqual(parseModelCommand("glm-5.4"), { action: "pin", id: "glm-5.4" });
  assert.deepEqual(parseModelCommand("powerful"), { action: "mode", mode: "ensemble" });
  assert.deepEqual(parseModelCommand("high"), { action: "effort", effort: "High" });
});

test("two failed attempts are a loop, and the list shows every enabled lane", () => {
  assert.equal(loopDetected([{ ok: false }, { ok: false }]), true);
  assert.equal(loopDetected([{ ok: false }, { ok: true }]), false);
  const list = modelListReply(registry, { current: "z-ai/glm-5.4" });
  assert.match(list, /^\* z-ai\/glm-5\.4 — code-lead — free$/m);
});
