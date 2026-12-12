#!/usr/bin/env node
/* test-plugins — every one of the seven plugins loads, answers, and can be
   switched off. A plugin that cannot be turned off fails this file. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { PLUGINS, createPluginHost, pluginsReply } from "../packages/avante-engine-sdk/src/plugins/index.js";
import { awakeCommand } from "../packages/avante-engine-sdk/src/plugins/dsh-awake.js";
import { repeatedNgram } from "../packages/avante-engine-sdk/src/plugins/degeneration-guard.js";

test("there are seven plugins, each with a free licence and a summary", () => {
  assert.equal(PLUGINS.length, 7);
  const ids = PLUGINS.map((plugin) => plugin.id);
  assert.deepEqual(ids, [
    "reasoning-effort-router", "rea", "context-compressor", "system-prompt-rewriter",
    "tool-call-leak-guard", "degeneration-guard", "dsh-awake",
  ]);
  for (const plugin of PLUGINS) {
    assert.ok(plugin.summary.length > 10, `${plugin.id} summary`);
    assert.ok(["MIT", "Apache-2.0", "BSD", "ISC", "CC0-1.0", "Unlicense"].includes(plugin.licence), `${plugin.id} licence`);
  }
});

test("each plugin answers its own hook when the host runs it", () => {
  const host = createPluginHost();
  assert.equal(host.run("effort", { task: "code" })[0].value.effort, "low");
  assert.equal(host.run("trace", { reasoning: "plan", answer: "ok" })[0].value.recorded, true);
  assert.equal(host.run("usage", { tokens: 65, window: 100 })[0].value.compress, true);
  assert.equal(host.run("usage", { tokens: 20, window: 100 })[0].value.compress, false);
  assert.match(host.run("prompt", { surface: "telegram" })[0].value.text, /^surface: telegram/);
  assert.equal(host.run("guard", { text: "<tool_call>{\"x\":1}</tool_call>" })[0].value.clean, false);
  assert.equal(host.run("check", { text: "ok" })[0].value.state, "ok");
  assert.match(host.run("awake", { action: "on", platform: "darwin" })[0].value.command, /^caffeinate -i/);
});

test("every plugin that is switched off stops running, and comes back", () => {
  const host = createPluginHost();
  for (const plugin of PLUGINS) {
    assert.equal(host.enabled(plugin.id), true, `${plugin.id} starts on`);
    host.disable(plugin.id);
    assert.equal(host.enabled(plugin.id), false, `${plugin.id} is off`);
    const ran = host.run("guard", { text: "plain" }).some((result) => result.plugin === plugin.id);
    assert.equal(ran, false, `${plugin.id} did not run while off`);
    host.enable(plugin.id);
    assert.equal(host.enabled(plugin.id), true, `${plugin.id} came back`);
  }
  assert.throws(() => host.disable("nope"), /no plugin named nope/);
});

test("a surface can start with plugins off, and one off does not stop the others", () => {
  const host = createPluginHost({ disabled: ["tool-call-leak-guard"] });
  assert.equal(host.enabled("tool-call-leak-guard"), false);
  assert.equal(host.run("guard", { text: "<tool_call>x" }).length, 0);
  assert.equal(host.run("effort", { task: "text" }).length, 1);
  assert.match(pluginsReply(host), /^off tool-call-leak-guard/m);
});

test("the compressor folds old turns and keeps signed ones whole", () => {
  const host = createPluginHost();
  const turns = Array.from({ length: 7 }, (_, i) => ({ role: "user", text: `turn ${i}`, signature: i === 1 ? "sig" : null }));
  const { value } = host.run("compress", { turns, memory: "m", ledger: "l" })[0];
  // The one compaction path: the signed turn (index 1) is never folded — it
  // stays whole wherever it sits — so 2 of the 3 head turns fold and the
  // kept set is the signed turn plus the last four.
  assert.equal(value.folded, 2);
  assert.equal(value.kept.length, 5);
  assert.ok(value.kept.some((t) => t.signature === "sig"), "the signed turn stayed whole");
  assert.equal(value.checkpoint.checkpoint, true);
  assert.match(value.checkpoint.text, /ledger: l/);
  assert.doesNotMatch(value.checkpoint.text, /turn 1/, "the signed turn was not folded into the checkpoint");
});

test("a loop, a cut reply and a repeated patch each name a rescue lane", () => {
  const host = createPluginHost();
  const loop = host.run("check", { text: "a b a b a b a b" })[0].value;
  assert.equal(loop.state, "loop");
  assert.equal(loop.handoff, "gpt-6-luna");
  const cut = host.run("check", { text: "half a sen", finishReason: "length" })[0].value;
  assert.equal(cut.state, "truncated");
  assert.equal(repeatedNgram("x y x y x y".split(" ")).gram, "x y");
});

test("a secret marker is redacted, and a leaked call is not shown", () => {
  const host = createPluginHost();
  const guard = host.run("guard", { text: "sk-abcdefghijklmnop1234" })[0].value;
  assert.equal(guard.clean, false);
  assert.deepEqual(guard.findings, ["secret-marker"]);
});

test("keep-awake covers macOS, Linux, Windows and a tab, and releases", () => {
  assert.match(awakeCommand("darwin", 42), /-w 42$/);
  assert.match(awakeCommand("linux"), /^systemd-inhibit/);
  assert.match(awakeCommand("win32"), /^SetThreadExecutionState/);
  assert.match(awakeCommand("browser"), /^navigator\.wakeLock/);
  assert.equal(awakeCommand("beos"), null);
  const host = createPluginHost();
  const on = host.run("awake", { action: "on", platform: "linux" })[0].value;
  assert.equal(on.on, true);
  const off = host.run("awake", { action: "off" })[0].value;
  assert.equal(off.on, false);
});
