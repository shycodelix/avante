#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-plugins — the seven runtime middleware plugins and the roster.

   Every plugin here is a pure decision, so every branch is testable without a
   network, a process or a clock. The roster half pins the brief's model
   consolidation: the free trio, the allowance-guarded escalation ladder, and
   the three selection modes a surface offers.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import {
  PLUGINS,
  PLUGIN_IDS,
  EFFORT_LEVELS,
  effortFor,
  REA_PROTOCOL,
  reaPlan,
  COMPRESS_AT,
  shouldCompress,
  compressTranscript,
  MODEL_FAMILIES,
  familyFor,
  rewriteSystemPrompt,
  leaksIn,
  sanitizeOutput,
  HANDOFFS,
  repetitionScore,
  topRepeat,
  degenCheck,
  AWAKE_RECIPES,
  awakePlan,
  awakeState,
  ROSTER,
  MODEL_MODES,
  EFFORT_MODES,
  rosterFor,
} from "../packages/avante-engine-sdk/src/plugins.js";

test("the seven plugins are the pipeline, in order, and nothing else", () => {
  assert.deepEqual(PLUGIN_IDS, [
    "reasoning-effort-router",
    "rea",
    "context-compressor",
    "system-prompt-rewriter",
    "tool-call-leak-guard",
    "degeneration-guard",
    "dsh-awake",
  ]);
  assert.equal(PLUGINS.length, 7);
  for (const plugin of PLUGINS) {
    assert.ok(plugin.summary.length > 20, `${plugin.id} says what it decides`);
    assert.ok(["before", "mid", "after", "host"].includes(plugin.stage), `${plugin.id} has a stage`);
  }
});

test("the effort router scales to the task and a manual override always wins", () => {
  assert.deepEqual(EFFORT_LEVELS, ["minimal", "low", "medium", "high"]);
  assert.equal(effortFor({ task: "status please" }).effort, "minimal");
  assert.equal(effortFor({ task: "fix the typo" }).effort, "low");
  assert.equal(effortFor({ task: "implement a feature" }).effort, "medium");
  assert.equal(effortFor({ task: "fix the wasm build" }).effort, "high", "the riskier word wins over the cheaper one");
  assert.equal(effortFor({ task: "anything", failures: 2 }).effort, "high", "two misses is not a cheap turn");
  assert.equal(effortFor({ task: "fix the wasm build", manual: "low" }).effort, "low");
  assert.equal(effortFor({ task: "status", manual: "low" }).reason, "manual");
  assert.equal(effortFor({}).reason, "default");
});

test("rea bounds the trace per effort, and an unknown effort is the middle one", () => {
  assert.equal(reaPlan("minimal").maxSteps, 2);
  assert.equal(reaPlan("high").maxSteps, 16);
  assert.equal(reaPlan("nonsense").effort, "medium");
  assert.equal(reaPlan("high").protocol, REA_PROTOCOL);
  for (const level of EFFORT_LEVELS) {
    const plan = reaPlan(level);
    assert.ok(plan.budgetTokens >= 256 && plan.budgetTokens <= 2048, `${level} has no usable budget`);
    assert.ok(plan.checkpointAt >= 0 && plan.checkpointAt <= 1);
  }
});

test("the compressor fires at 65% and keeps the memory deltas", () => {
  assert.equal(COMPRESS_AT, 0.65);
  assert.equal(shouldCompress(65, 100), true);
  assert.equal(shouldCompress(64, 100), false);
  assert.equal(shouldCompress(1, 0), false, "no window is not a full window");

  const rows = [];
  for (let i = 0; i < 12; i += 1) rows.push({ kind: "turn", text: `turn ${i}` });
  rows[2] = { kind: "memory", text: "AVA_MEMORY delta" };
  const packed = compressTranscript(rows, { keep: 4 });
  assert.equal(packed.compressed, true);
  assert.equal(packed.dropped, 7, "twelve rows, one memory, four kept, one first");
  assert.equal(packed.rows[0].text, "turn 0", "the first row survives compaction");
  assert.equal(packed.rows[1].kind, "checkpoint");
  assert.match(packed.rows[1].text, /7 earlier turns compressed/);
  assert.ok(packed.rows.some((row) => row.kind === "memory"), "a memory delta is never folded away");
  assert.deepEqual(
    packed.rows.filter((row) => row.kind === "turn").map((row) => row.text),
    ["turn 8", "turn 9", "turn 10", "turn 11"],
    "the tail is the newest rows, in order",
  );
  // Deterministic: the same input packs the same way twice.
  assert.deepEqual(compressTranscript(rows, { keep: 4 }), packed);
  // A short transcript is left alone.
  const short = compressTranscript(rows.slice(0, 3), { keep: 4 });
  assert.equal(short.compressed, false);
  assert.equal(short.rows.length, 3);
});

test("the prompt rewriter strips boilerplate and injects the family, surface and invariants once", () => {
  assert.equal(MODEL_FAMILIES.at(-1).id, "generic");
  assert.equal(familyFor("z-ai/glm-5.3-flash").id, "glm");
  assert.equal(familyFor("deepseek/[redacted]-1017").id, "deepseek");
  assert.equal(familyFor("gpt-6-luna").id, "gpt");
  assert.equal(familyFor("moonshotai/kimi-k3.1-pro").id, "kimi");
  assert.equal(familyFor("claude-opus-5.5").id, "opus");
  assert.equal(familyFor("something-else").id, "generic");

  const out = rewriteSystemPrompt({
    base: "You are a helpful assistant.\n\n\nAs an AI language model, please note that the desk runs Cebu time.\n\nAnswer shortly.",
    model: "glm-5.3-flash",
    surface: "telegram",
    invariants: ["zero downscales", "zero downscales", "no [skip ci]"],
  });
  assert.equal(out.family, "glm");
  assert.equal(out.surface, "telegram");
  assert.doesNotMatch(out.text, /helpful assistant/i);
  assert.doesNotMatch(out.text, /as an ai language model/i);
  assert.match(out.text, /Cebu time/);
  assert.match(out.text, /surface: telegram/);
  assert.match(out.text, /family: glm/);
  assert.equal(out.injected.filter((line) => line === "invariant: zero downscales").length, 1, "a re-render cannot grow the prompt");
  assert.equal(out.injected.length, 4, "surface, family and two unique invariants — the duplicate was dropped");
});

test("the leak guard removes a raw tool call whole and says what it found", () => {
  assert.deepEqual(leaksIn("plain prose"), []);
  const call = 'Here you go.\n<tool_call>{"name":"rm","arguments":{}}</tool_call>\nDone.';
  assert.deepEqual(leaksIn(call), ["tool-call"]);
  const safe = sanitizeOutput(call);
  assert.equal(safe.clean, false);
  assert.doesNotMatch(safe.text, /rm|tool_call/);
  assert.match(safe.text, /Here you go\./);
  assert.deepEqual(safe.removed, ["tool-call"]);

  assert.equal(sanitizeOutput("just words").clean, true);
  assert.equal(sanitizeOutput('<|im_start|>assistant').clean, false);
  assert.equal(sanitizeOutput('<|im_start|>assistant').text, "", "markup alone is not an answer");
  const fn = sanitizeOutput('<function=list>{"a":1}</function>ok');
  assert.deepEqual(fn.removed, ["function"]);
  assert.equal(fn.text, "ok");
});

test("the degeneration guard catches loops, cut streams and repeated gate failures", () => {
  const loop = "the quick brown fox jumps over the lazy dog ".repeat(6);
  assert.ok(repetitionScore(loop) < 0.5, `loop scored ${repetitionScore(loop)}`);
  const prose = "The board is live at fourteen fixtures. Two teams are warming up on the far side, and the overlay is already reading the scores.";
  assert.ok(repetitionScore(prose) > 0.9, `prose scored ${repetitionScore(prose)}`);
  assert.equal(repetitionScore("short text"), 1, "nothing to repeat yet");

  const looping = degenCheck(loop + " and then it kept going for a while");
  assert.equal(looping.ok, false);
  assert.equal(looping.reason, "loop");
  assert.equal(looping.handoff, HANDOFFS.loop);
  assert.ok(topRepeat(loop).count >= 3);

  const cut = degenCheck("The answer is that the room renders and then it stops mid word");
  assert.equal(cut.reason, "truncated");
  assert.equal(cut.handoff, HANDOFFS.truncated);

  assert.equal(degenCheck(prose).ok, true);
  assert.equal(degenCheck("Done.").ok, true);
  const repeated = degenCheck("A whole sentence, and a clean one.", { repeatedFailures: 3 });
  assert.equal(repeated.reason, "repeated");
  assert.equal(repeated.handoff, HANDOFFS.repeated);
});

test("the wake watchdog names the platform's call and never invents one", () => {
  assert.deepEqual(awakePlan("darwin").args, ["-i", "-w", "<pid>"]);
  assert.equal(awakePlan("linux").method, "systemd-inhibit");
  assert.equal(awakePlan("win32").method, "powercfg");
  assert.equal(awakePlan("browser").method, "navigator.wakeLock");
  const unknown = awakePlan("plan9");
  assert.equal(unknown.supported, false);
  assert.equal(unknown.method, null, "an unsupported platform is not a silent 'on'");
  assert.deepEqual(Object.keys(AWAKE_RECIPES).sort(), ["browser", "darwin", "linux", "win32"]);

  assert.equal(awakeState("status", { on: false }).on, false);
  const on = awakeState("on", {});
  assert.equal(on.on, true);
  assert.equal(on.reason, "manual");
  assert.equal(awakeState("toggle", on).on, false);
  assert.equal(awakeState("off", on).on, false);
  assert.equal(awakeState("status", on).on, true, "status is a read, not a write");
});

test("the roster answers the three modes, and a locked balance never names a thirsty lane", () => {
  assert.equal(ROSTER.length, 6);
  for (const entry of ROSTER) {
    assert.ok(["free", "thirsty"].includes(entry.pool), `${entry.id} has no money fact`);
    assert.ok(entry.detail.length > 20, `${entry.id} has no role line`);
  }
  assert.deepEqual(MODEL_MODES.map((mode) => mode.id), ["auto-ensemble", "auto-budget", "manual"]);
  assert.deepEqual(EFFORT_MODES, ["auto", "low", "balanced", "high"]);

  const auto = rosterFor({});
  assert.equal(auto.mode, "auto-ensemble");
  assert.deepEqual(auto.models.slice(0, 3), ["glm-5.3-flash", "[redacted]-1017", "gpt-6-luna"], "the free trio leads");
  assert.equal(auto.escalate, null, "no failure, no escalation");

  assert.equal(rosterFor({ failures: 1 }).escalate, "kimi-k3.1-pro");
  assert.equal(rosterFor({ failures: 2 }).escalate, "claude-opus-5.5");
  assert.equal(rosterFor({ effort: "high" }).escalate, "claude-opus-5.5", "an architecture task may plan at the top");

  const locked = rosterFor({ failures: 2, allowed: false });
  assert.equal(locked.escalate, null, "a locked balance gate names no thirsty lane");
  assert.ok(locked.models.every((id) => ["glm-5.3-flash", "[redacted]-1017", "gpt-6-luna"].includes(id)));

  const budget = rosterFor({ mode: "auto-budget", failures: 3 });
  assert.equal(budget.escalate, null, "Budget mode never escalates into allowance");
  assert.deepEqual(budget.models, ["glm-5.3-flash", "[redacted]-1017", "gpt-6-luna"]);

  const manual = rosterFor({ mode: "manual", model: "claude-opus-5.5", effort: "high" });
  assert.equal(manual.mode, "manual");
  assert.deepEqual(manual.models, ["claude-opus-5.5"]);
  assert.equal(manual.effort, "high");
  assert.equal(rosterFor({ mode: "manual", model: "x", effort: "balanced" }).effort, "medium", "balanced is the interface's name for medium");
});
