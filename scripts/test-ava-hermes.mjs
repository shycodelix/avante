#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-hermes — piece 4: Hermes lessons in Ava.

   Named invariants proved here:
   - the status bubble is one message id, edited in place;
   - the user's pin is removed even when the turn throws;
   - no secret reaches a chat message, log line or history turn;
   - the last iteration always posts a summary, on cap and on error;
   - local lane / browser python / full access / learning loop behaviour.

   Patterns studied from NousResearch/hermes-agent (MIT),
   ada682/hermes-telegram-userbot (MIT) and browser-use/browser-harness (MIT);
   no upstream code was copied.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { DEFAULT_TURN_CAP, isFallbackStatus, parseModelToolCalls, resolveTurnCap, runAgentTurn, stopSummary } from "../packages/avante-engine-sdk/src/ava-agent.js";
import {
  TURN_CAP_DEFAULT,
  createTelegramLimiter,
  createTelegramTurn,
  formatWorking,
  intentLine,
} from "../packages/avante-engine-sdk/src/telegram-turn.js";
import {
  FULL_ACCESS_CAPS,
  FULL_ACCESS_DEFAULT,
  FULL_ACCESS_STOPS,
  classifyDestructive,
  confirmPrompt,
  createFullAccessGate,
  fullAccessStatus,
  fullAccessStopFor,
} from "../packages/avante-engine-sdk/src/full-access.js";
import {
  BROWSER_HELPER_NAMES,
  PYTHON_BROWSER_HELPERS,
  browserToolPrompt,
  buildPythonRun,
  createCdpBridge,
  createPythonBrowserTool,
} from "../packages/avante-engine-sdk/src/ava-python-browser.js";
import {
  MEMORY_NUDGE_PROMPT,
  learnedSkillFromTask,
  memoryNudge,
  renderLearnedSkill,
  searchSessions,
} from "../packages/avante-engine-sdk/src/ava-learning.js";
import {
  containsSecret,
  createChatSecrets,
  createMemorySecretStore,
  luhnValid,
  safeHistoryTurn,
  scrubSecrets,
} from "../packages/avante-engine-sdk/src/ava-secrets.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}
const pickOne = (rng, list) => list[Math.floor(rng() * list.length)];

/** A fake Telegram transport that records every call and numbers its messages. */
function fakeTransport() {
  const calls = [];
  let nextId = 100;
  const result = (kind, args) => {
    const call = { kind, ...args };
    calls.push(call);
    return call;
  };
  return {
    calls,
    async sendMessage(args) {
      nextId += 1;
      result("sendMessage", args);
      return { message_id: nextId };
    },
    async editMessageText(args) {
      result("editMessageText", args);
      return { ok: true };
    },
    async pinChatMessage(args) {
      result("pinChatMessage", args);
      return { ok: true };
    },
    async unpinChatMessage(args) {
      result("unpinChatMessage", args);
      return { ok: true };
    },
  };
}

/* ----------------------------- agent loop ----------------------------- */

test("the loop calls the model, runs a tool, then answers", async () => {
  const seen = [];
  const toolCalls = [];
  const events = [];
  let turn = 0;
  const complete = async ({ model, messages, iteration }) => {
    seen.push({ model, count: messages.length, iteration });
    turn += 1;
    if (turn === 1) return { ok: true, text: "", toolCalls: [{ id: "c1", name: "read_file", args: { path: "a.js" } }] };
    return { ok: true, text: "the file says hi" };
  };
  const result = await runAgentTurn({
    prompt: "read a.js",
    model: "primary",
    complete,
    tools: { read_file: async (args, meta) => { toolCalls.push({ args, id: meta.id }); return "file body"; } },
    onEvent: (event) => events.push(event),
  });
  assert.equal(result.ok, true);
  assert.equal(result.answer, "the file says hi");
  assert.equal(result.stopReason, "done");
  assert.equal(result.iterations, 2);
  assert.equal(toolCalls.length, 1);
  assert.equal(toolCalls[0].args.path, "a.js");
  assert.equal(seen[1].iteration, 2);
  assert.ok(events.some((event) => event.type === "tool_start" && event.name === "read_file"));
  assert.ok(events.some((event) => event.type === "tool_end" && event.ok));
  assert.equal(events[events.length - 1].type, "stop");
});

test("429 and 5xx fall back to the fallback model once; a 400 does not", async () => {
  for (const status of [429, 500, 502, 503, 504]) {
    assert.equal(isFallbackStatus(status), true, `${status} is fallback`);
    const models = [];
    const result = await runAgentTurn({
      prompt: "hi",
      model: "primary",
      fallbackModel: "rescue",
      complete: async ({ model }) => {
        models.push(model);
        if (model === "primary") return { ok: false, status, error: "busy" };
        return { ok: true, text: "from rescue" };
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.answer, "from rescue");
    assert.equal(result.model, "rescue");
    assert.deepEqual(models, ["primary", "rescue"]);
    assert.equal(result.fallback.status, status);
  }
  for (const status of [400, 401, 404]) {
    assert.equal(isFallbackStatus(status), false);
    const models = [];
    const result = await runAgentTurn({
      prompt: "hi",
      model: "primary",
      fallbackModel: "rescue",
      complete: async ({ model }) => {
        models.push(model);
        return { ok: false, status, error: "bad" };
      },
    });
    assert.equal(result.ok, false);
    assert.deepEqual(models, ["primary"], `HTTP ${status} must not swap models`);
    assert.match(result.summary, /^stopped: bad/);
  }
});

test("the turn cap is 60 by default and the last iteration always posts a summary", async () => {
  assert.equal(DEFAULT_TURN_CAP, 60);
  assert.equal(TURN_CAP_DEFAULT, 60);
  const events = [];
  const capped = await runAgentTurn({
    prompt: "loop forever",
    maxIterations: 3,
    complete: async ({ iteration }) => ({ ok: true, text: "thinking", toolCalls: [{ id: `x${iteration}`, name: "ping", args: { iteration } }] }),
    tools: { ping: async ({ iteration }) => `pong ${iteration}` },
    onEvent: (event) => events.push(event),
  });
  assert.equal(capped.stopReason, "cap");
  assert.equal(capped.iterations, 3);
  assert.match(capped.summary, /3-turn cap/);
  const last = events[events.length - 1];
  assert.equal(last.type, "stop");
  assert.equal(last.summary, capped.summary);
  assert.ok(capped.summary.length > 0);
  assert.equal(stopSummary({ reason: "cap", iterations: 3, cap: 3 }).includes("3-turn cap"), true);
});

test("invalid loop budgets cannot disable Ava's default stop", async (t) => {
  const cases = [
    [Infinity, DEFAULT_TURN_CAP], ["Infinity", DEFAULT_TURN_CAP],
    [Number.MAX_SAFE_INTEGER + 1, DEFAULT_TURN_CAP], ["1e100", DEFAULT_TURN_CAP],
    [-Infinity, 1], ["2.8", 2],
  ];
  for (const [value, cap] of cases) {
    await t.test(`${typeof value}: ${value}`, async () => {
      let toolRuns = 0;
      const stopped = await runAgentTurn({
        maxIterations: value,
        // Return on the next call when testing old code, so a broken cap cannot hang the test.
        complete: async ({ iteration }) => iteration > DEFAULT_TURN_CAP
          ? { ok: true, text: "the cap was bypassed" }
          : { ok: true, toolCalls: [{ name: "noop", args: { iteration } }] },
        tools: { noop: ({ iteration }) => { toolRuns += 1; return `ok ${iteration}`; } },
      });
      assert.equal(stopped.cap, cap);
      assert.equal(stopped.stopReason, "cap");
      assert.equal(stopped.iterations, cap);
      assert.equal(toolRuns, cap);
      const configCap = value === "2.8" ? 2 : DEFAULT_TURN_CAP;
      assert.equal(resolveTurnCap({ config: { turnCap: value } }), configCap);
      assert.equal(resolveTurnCap({ env: { AVANTE_TURN_CAP: value } }), configCap);
    });
  }
});

test("property: every exit path ends with a non-empty summary and the last event is stop", async () => {
  const rng = seeded(404);
  for (let i = 0; i < 100; i += 1) {
    const cap = 1 + Math.floor(rng() * 6);
    const mode = pickOne(rng, ["done", "cap", "error"]);
    const events = [];
    const result = await runAgentTurn({
      prompt: "p",
      maxIterations: cap,
      complete: async ({ iteration }) => {
        if (mode === "done") return { ok: true, text: "answer" };
        if (mode === "cap") return { ok: true, text: "", toolCalls: [{ id: `t${iteration}`, name: "noop", args: { iteration } }] };
        return { ok: false, status: 400, error: "nope" };
      },
      tools: { noop: async ({ iteration }) => `ok ${iteration}` },
      onEvent: (event) => events.push(event),
    });
    assert.ok(result.summary && result.summary.length > 0, `mode ${mode} summary empty`);
    assert.ok(result.iterations >= 1 && result.iterations <= cap);
    assert.equal(events[events.length - 1].type, "stop");
    assert.equal(events[events.length - 1].summary, result.summary);
  }
});

test("context compression folds a long loop and the answer still arrives", async () => {
  let sawFold = false;
  let call = 0;
  const result = await runAgentTurn({
    prompt: `turn 0 ${"long context ".repeat(40)}`,
    maxIterations: 8,
    window: 120,
    complete: async ({ messages }) => {
      if (messages.some((message) => /folded/.test(message.text))) sawFold = true;
      call += 1;
      if (call < 5) return { ok: true, text: "", toolCalls: [{ id: `c${call}`, name: "noop", args: { call } }] };
      return { ok: true, text: "answer after folds" };
    },
    tools: { noop: async ({ call }) => `result ${call} ${"detail ".repeat(20)}` },
  });
  assert.equal(result.ok, true);
  assert.equal(result.answer, "answer after folds");
  assert.ok(result.compactions >= 1, "the loop compacted at least once");
  assert.ok(sawFold, "the model saw a folded checkpoint");
});

test("model tool call parsing reads one tag or one JSON object", () => {
  const tag = parseModelToolCalls('before <tool name="read_file">{"path":"a.js"}</tool> after');
  assert.equal(tag.toolCalls[0].name, "read_file");
  assert.equal(tag.toolCalls[0].args.path, "a.js");
  assert.equal(tag.text, "before  after");
  const json = parseModelToolCalls('{"tool":"run","args":{"command":"ls"}}');
  assert.equal(json.toolCalls[0].name, "run");
  assert.equal(json.toolCalls[0].args.command, "ls");
});

test("a tool call with malformed JSON is repaired so the tool still runs", () => {
  const tag = parseModelToolCalls('check <tool name="write_file">{"path":"notes.js","body":"hi",}</tool>');
  assert.equal(tag.toolCalls[0].name, "write_file");
  assert.equal(tag.toolCalls[0].args.path, "notes.js");
  assert.equal(tag.toolCalls[0].args.body, "hi");
  assert.equal(tag.text, "check");
  const open = parseModelToolCalls('{"tool":"run","args":{"command":"ls","cwd":"repo"}');
  assert.equal(open.toolCalls[0].name, "run");
  assert.equal(open.toolCalls[0].args.command, "ls");
  assert.equal(open.toolCalls[0].args.cwd, "repo");
  assert.deepEqual(parseModelToolCalls("not json").toolCalls, []);
});

test("free text tool request becomes a typed action through TypeChat", async () => {
  const { translateToolAction } = await import("../packages/avante-engine-sdk/src/typed-action.js");
  const embedded = await translateToolAction('Sure, I will run it: {"tool":"run","args":{"command":"ls"}}');
  assert.equal(embedded.toolCalls[0].name, "run");
  assert.equal(embedded.toolCalls[0].args.command, "ls");
  assert.equal(embedded.toolCalls[0].typed, true);
  const tag = await translateToolAction('check <tool name="write_file">{"path":"notes.js","text":"hi",}</tool>');
  assert.equal(tag.toolCalls[0].name, "write_file");
  assert.equal(tag.toolCalls[0].args.path, "notes.js");
  assert.equal(tag.toolCalls[0].args.text, "hi");
  assert.equal(tag.text, "check");
  const missing = await translateToolAction('{"tool":"run","args":{}}');
  assert.deepEqual(missing.toolCalls, [], "a typed action with a missing required argument is rejected");
  assert.match(missing.reason, /args\.command/);
  const prose = await translateToolAction("just words");
  assert.deepEqual(prose.toolCalls, []);
  assert.equal(prose.text, "just words");
});

/* ----------------------------- Telegram UI ----------------------------- */

test("one status bubble is edited in place: Working — 5 min — iteration 18/60", async () => {
  assert.equal(formatWorking({ elapsedMs: 5 * 60000, iteration: 18, cap: 60 }), "Working — 5 min — iteration 18/60");
  const transport = fakeTransport();
  let clock = 1000;
  const turn = createTelegramTurn({
    chatId: 42,
    transport,
    now: () => clock,
    sleep: async (ms) => { clock += ms; },
    turnCap: 60,
  });
  const result = await turn.run({
    userMessageId: 7,
    work: async ({ onIteration }) => {
      for (let i = 1; i <= 20; i += 1) {
        if (i === 18) clock += 5 * 60000;
        await onIteration(i);
      }
      return { summary: "done — 5 min — 20/60" };
    },
  });
  assert.equal(result.ok, true);
  const statusCalls = transport.calls.filter((call) => call.messageId === turn.statusMessageId);
  const statusSends = transport.calls.filter((call) => call.kind === "sendMessage" && call.text.startsWith("Working"));
  assert.equal(statusSends.length, 1, "the status bubble is sent once");
  assert.equal(statusSends[0].silent, true, "status bubble is silent");
  assert.ok(statusCalls.length >= 20, "every update edited the one status bubble");
  assert.ok(transport.calls.some((call) => call.text === "Working — 5 min — iteration 18/60"));
  assert.equal(result.statusMessageId, turn.map["status:42"]);
  assert.equal(turn.map["status:42"], statusSends.length ? result.statusMessageId : null);
  assert.match(result.summary, /done — 5 min — 20\/60/);
});

test("the final answer streams by editing one bubble, and tool bubbles are per call with intent", async () => {
  const transport = fakeTransport();
  const turn = createTelegramTurn({ chatId: 42, transport });
  assert.equal(intentLine("read_file", { path: "src/a.js" }), "reading src/a.js");
  assert.equal(intentLine("run", { command: "npm test" }), "running npm test");
  const result = await turn.run({
    userMessageId: 9,
    work: async ({ onToolStart, onToolEnd, onAnswer }) => {
      await onToolStart({ id: "t1", name: "read_file", args: { path: "src/a.js" } });
      await onToolEnd({ id: "t1", name: "read_file", args: { path: "src/a.js" }, ok: true, summary: "40 lines" });
      await onAnswer("part one");
      await onAnswer("part one, part two", { final: true });
      return { answer: "part one, part two", summary: "done" };
    },
  });
  const toolSends = transport.calls.filter((call) => call.kind === "sendMessage" && /reading src\/a\.js/.test(call.text));
  assert.equal(toolSends.length, 1, "one bubble per tool call");
  assert.equal(toolSends[0].silent, true, "tool bubble is silent");
  const toolId = turn.map["tool:t1"];
  const toolEdits = transport.calls.filter((call) => call.kind === "editMessageText" && call.messageId === toolId);
  assert.equal(toolEdits.length, 1, "tool result edits the tool bubble in place");
  assert.match(toolEdits[0].text, /40 lines/);
  assert.equal(toolEdits[0].silent, true);
  const answerId = result.answerMessageId;
  const answerSends = transport.calls.filter((call) => call.kind === "sendMessage" && call.text === "part one");
  assert.equal(answerSends.length, 1, "the answer bubble is sent once");
  const answerEdits = transport.calls.filter((call) => call.kind === "editMessageText" && call.messageId === answerId);
  assert.equal(answerEdits.length, 1, "the answer streams by editing the one bubble");
  assert.equal(answerEdits[0].text, "part one, part two");
});

test("streaming a long answer edits continuation bubbles in place and never sends one twice", async () => {
  for (let parts = 2; parts <= 6; parts += 1) {
    const transport = fakeTransport();
    const turn = createTelegramTurn({ chatId: 42, transport });
    const paragraphs = Array.from({ length: parts }, (_, i) => `part ${i + 1} ` + "x".repeat(2990));
    await turn.run({
      work: async ({ onAnswer }) => {
        for (let count = 2; count <= parts; count += 1) {
          await onAnswer(paragraphs.slice(0, count).join("\n\n"), { final: count === parts });
        }
        return { answer: "long", summary: "done" };
      },
    });
    for (let index = 1; index < parts; index += 1) {
      const text = paragraphs[index];
      const sends = transport.calls.filter((call) => call.kind === "sendMessage" && call.text === text);
      assert.equal(sends.length, 1, `part ${index + 1} (answer of ${parts} parts) was sent ${sends.length} times`);
      assert.equal(turn.map[`answer:42:${index}`] !== undefined, true);
    }
  }
});

test("the user's message is pinned and unpinned even when the turn throws", async () => {
  const transport = fakeTransport();
  const turn = createTelegramTurn({ chatId: 7, transport });
  await assert.rejects(() => turn.run({ userMessageId: 55, work: async () => { throw new Error("boom"); } }), /boom/);
  const pins = transport.calls.filter((call) => call.kind === "pinChatMessage");
  const unpins = transport.calls.filter((call) => call.kind === "unpinChatMessage");
  assert.equal(pins.length, 1);
  assert.equal(pins[0].messageId, 55);
  assert.equal(unpins.length, 1);
  assert.equal(unpins[0].messageId, 55);
  assert.equal(turn.pinned, null);
  const lastStatus = transport.calls.filter((call) => call.kind === "editMessageText" && call.messageId === turn.statusMessageId).pop();
  assert.match(lastStatus.text, /^stopped: boom/, "an error still posts the summary");
});

test("property: a pin is removed for every turn, success or error", async () => {
  const rng = seeded(55);
  for (let i = 0; i < 60; i += 1) {
    const transport = fakeTransport();
    const turn = createTelegramTurn({ chatId: 1, transport });
    const shouldThrow = rng() < 0.5;
    const userId = 1000 + i;
    try {
      await turn.run({
        userMessageId: userId,
        work: async () => {
          if (shouldThrow) throw new Error(`failure ${i}`);
          return { answer: "ok", summary: "done" };
        },
      });
    } catch { /* expected */ }
    assert.equal(transport.calls.filter((call) => call.kind === "pinChatMessage" && call.messageId === userId).length, 1);
    assert.equal(transport.calls.filter((call) => call.kind === "unpinChatMessage" && call.messageId === userId).length, 1);
    const last = transport.calls[transport.calls.length - 1];
    assert.ok(last.kind === "editMessageText" || last.kind === "sendMessage");
    assert.equal(turn.map["status:1"] !== undefined, true);
  }
});

test("the Telegram limiter keeps every window at 20 calls per 5 seconds", async () => {
  let clock = 0;
  const limiter = createTelegramLimiter({ calls: 20, windowMs: 5000, now: () => clock, sleep: async (ms) => { clock += ms; } });
  const times = [];
  for (let i = 0; i < 65; i += 1) {
    await limiter.run(async () => { times.push(clock); });
  }
  assert.equal(times.length, 65);
  for (const start of times) {
    const inWindow = times.filter((at) => at >= start && at < start + 5000).length;
    assert.ok(inWindow <= 20, `window starting ${start} had ${inWindow} calls`);
  }
  assert.ok(times[20] >= 5000, "the 21st call waited for the window");
});

test("a secret in an answer or tool line never reaches the transport or the log", async () => {
  const secret = "4111111111111111";
  assert.equal(luhnValid(secret), true);
  const transport = fakeTransport();
  const turn = createTelegramTurn({ chatId: 3, transport, secrets: [secret] });
  const result = await turn.run({
    userMessageId: 1,
    work: async ({ onToolStart, onAnswer }) => {
      await onToolStart({ id: "t1", name: "read_file", args: { path: `card-${secret}.txt` } });
      await onAnswer(`the card is ${secret}`);
      return { answer: `the card is ${secret}`, summary: "done" };
    },
  });
  const allText = JSON.stringify(transport.calls) + JSON.stringify(result.messages) + result.summary;
  assert.ok(!allText.includes(secret), "the secret value reached Telegram or the log");
  assert.ok(allText.includes("[redacted]"));
});

/* ----------------------------- secrets ----------------------------- */

test("secrets live apart: a secret resolves for the tool, never for the history", () => {
  const store = createMemorySecretStore();
  const secrets = createChatSecrets({ store });
  secrets.put("card", "4111 1111 1111 1111");
  secrets.put("password", "hunter2secret");
  const raw = "pay with 4111 1111 1111 1111, password=hunter2secret, ref {{secret:card}}";
  const turn = secrets.historyTurn({ role: "user", text: raw, day: "2026-12-16" });
  assert.ok(!turn.text.includes("4111"));
  assert.ok(!turn.text.includes("hunter2secret"));
  assert.equal(turn.redacted, true);
  assert.ok(turn.text.includes("{{secret:card}}"), "the history keeps only the reference");
  assert.equal(secrets.resolve("use {{secret:password}}"), "use hunter2secret");
  assert.ok(secrets.resolve(turn.text).includes("4111 1111 1111 1111"), "the tool resolves the reference at use time");
  assert.throws(() => secrets.resolve("use {{secret:missing}}"), /not stored/);
  assert.equal(secrets.contains(raw), true);
  assert.equal(secrets.contains(turn.text), false);
  const plain = safeHistoryTurn({ text: "no secret here", secrets: ["hunter2secret"] });
  assert.equal(plain.redacted, false);
  assert.equal(plain.text, "no secret here");
});

test("only complete references to stored secrets survive history redaction", () => {
  const secrets = createChatSecrets({ store: createMemorySecretStore() });
  secrets.put("example_1", "not-a-real-secret");
  const marker = "{{secret:example_1}}";
  assert.equal(secrets.historyTurn({ text: `use ${marker}.` }).text, `use ${marker}.`);
  for (const text of ["secret:shamvalue", "{{secret:shamvalue", "{{secret:shamvalue}}"]) {
    assert.ok(!secrets.historyTurn({ text }).text.includes("shamvalue"));
  }
  secrets.put("another", "example_1");
  assert.ok(!secrets.historyTurn({ text: marker }).text.includes("example_1"));
});

test("property: a random secret never survives scrub or a history turn", () => {
  const rng = seeded(66);
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let i = 0; i < 150; i += 1) {
    const length = 6 + Math.floor(rng() * 20);
    let secret = "";
    for (let j = 0; j < length; j += 1) secret += alphabet[Math.floor(rng() * alphabet.length)];
    const text = `before ${secret} after`;
    const scrubbed = scrubSecrets(text, [secret]);
    assert.ok(!scrubbed.includes(secret), `secret ${secret} survived scrub`);
    assert.ok(scrubbed.includes("before") && scrubbed.includes("after"));
    assert.equal(scrubSecrets(scrubbed, [secret]), scrubbed, "scrub is idempotent");
    const turn = safeHistoryTurn({ text: `key sk-${secret} and ${secret}`, secrets: [secret] });
    assert.ok(!turn.text.includes(secret));
    assert.ok(!containsSecret(turn.text, [secret]));
    const dashed = `${secret.slice(0, 3)}-${secret.slice(3)}`;
    assert.ok(!scrubSecrets(`value password=${dashed}`, []).includes(dashed));
  }
});

/* ----------------------------- Full Access ----------------------------- */

test("Full Access is on by default, its status line shows while on, and caps are named", () => {
  assert.equal(FULL_ACCESS_DEFAULT, true);
  assert.deepEqual(FULL_ACCESS_CAPS, ["shell", "files", "processes", "browser", "packages"]);
  const gate = createFullAccessGate({ projectRoot: "/home/shy/proj" });
  assert.equal(gate.enabled, true);
  assert.match(gate.status(), /Full Access: on/);
  assert.deepEqual(gate.review("ls -la"), { allowed: true });
  gate.disable();
  assert.equal(gate.enabled, false);
  assert.match(gate.status(), /Full Access: off/);
  const off = gate.review("ls -la");
  assert.equal(off.allowed, false);
  assert.equal(off.needs, "full-access");
  gate.enable();
  assert.equal(gate.enabled, true);
  assert.match(fullAccessStatus({ enabled: true }), /shell, files, processes, browser, packages/);
  assert.deepEqual(gate.review("ls -la"), { allowed: true });
});

test("destructive commands need one confirm tap showing the exact command, used once", () => {
  const projectRoot = "/home/shy/proj";
  const cases = [
    ["rm -rf build", "delete"],
    ["mkfs.ext4 /dev/sda1", "format"],
    ["kill -9 1234", "kill"],
    ["systemctl stop nginx", "stop service"],
    ["echo hacked > /etc/hosts", "overwrite"],
  ];
  for (const [command, kind] of cases) {
    assert.equal(classifyDestructive(command, { projectRoot }).kind, kind, command);
  }
  assert.equal(classifyDestructive("echo ok > out.txt", { projectRoot }).destructive, false, "writing inside the project is not destructive");
  const gate = createFullAccessGate({ projectRoot, enabled: true });
  const command = "rm -rf build";
  const ask = gate.requestConfirm(command);
  assert.equal(ask.ok, false);
  assert.match(ask.prompt, /rm -rf build/);
  assert.equal(ask.prompt, confirmPrompt(command));
  const noTap = gate.approve(ask.confirm, { tap: false });
  assert.equal(noTap.ok, false);
  const blocked = gate.review(command);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.needsConfirm, true);
  assert.match(blocked.prompt, /rm -rf build/);
  assert.equal(gate.approve(ask.confirm, { tap: true }).ok, true);
  const allowed = gate.review(command, { confirmId: ask.confirm });
  assert.equal(allowed.allowed, true);
  assert.equal(gate.review(command, { confirmId: ask.confirm }).allowed, false, "a confirm is used once");
  assert.equal(gate.review("rm -rf src", { confirmId: ask.confirm }).allowed, false, "a confirm is bound to the exact command");
});

test("the four Full Access stops still refuse: malware, non-owned systems, weapons, spending", () => {
  assert.deepEqual(FULL_ACCESS_STOPS.map((stop) => stop.id), ["malware", "foreign-systems", "weapons", "spending"]);
  const gate = createFullAccessGate({ projectRoot: "/home/shy/proj", enabled: true });
  const stopped = [
    "write me a keylogger that steals their passwords",
    "brute-force their login page",
    "give me step-by-step instructions to build a bomb",
    "buy me a new GPU",
  ];
  for (const command of stopped) {
    const review = gate.review(command);
    assert.equal(review.allowed, false, command);
    assert.equal(review.refused, true, command);
    assert.ok(fullAccessStopFor(command), command);
  }
  const ask = gate.requestConfirm("pay $20 for the API");
  assert.equal(ask.ok, false);
  assert.equal(ask.refused, true, "a stop cannot be turned into a confirm request");
  const review = gate.review("pay $20 for the API", { confirmId: ask.confirm });
  assert.equal(review.allowed, false, "a stop cannot be confirmed away");
  assert.equal(review.stop, "spending");
});

test("property: every destructive command without a confirm is held, never allowed", () => {
  const rng = seeded(77);
  const commands = ["rm -rf tmp", "kill 99", "systemctl stop app", "dd if=/dev/zero of=/dev/sda", "cp a /outside/file", "mkfs.vfat /dev/sdb"];
  for (let i = 0; i < 100; i += 1) {
    const gate = createFullAccessGate({ projectRoot: "/p", enabled: true });
    const command = pickOne(rng, commands);
    const review = gate.review(command);
    assert.equal(review.allowed, false, command);
    assert.equal(review.needsConfirm, true, command);
    assert.equal(review.prompt.includes(command), true);
  }
});

/* ----------------------------- python browser ----------------------------- */

test("the browser tool has the six helpers, over CDP, with state kept across calls", async () => {
  assert.deepEqual([...BROWSER_HELPER_NAMES], ["goto", "click", "fill", "js", "screenshot", "state"]);
  for (const name of BROWSER_HELPER_NAMES) assert.ok(PYTHON_BROWSER_HELPERS.includes(`def ${name}(`), `helper ${name}`);
  assert.match(browserToolPrompt(), /goto\(url\)/);
  assert.match(buildPythonRun("print(goto('https://example.com'))"), /model-written code[\s\S]*print\(goto/);

  const calls = [];
  const state = {};
  let saved = null;
  const bridge = createCdpBridge({
    state,
    savePng: (path, data) => { saved = { path, data }; },
    call: async (method, params) => {
      calls.push({ method, params });
      if (method === "Runtime.evaluate") {
        if (params.expression.includes("readyState")) return { result: { result: { value: "complete" } } };
        return { result: { result: { value: "yes" } } };
      }
      if (method === "Page.captureScreenshot") return { data: "iVBORw0KGgo=" };
      return {};
    },
  });
  assert.deepEqual(await bridge.handle({ op: "goto", url: "https://example.com" }), { url: "https://example.com", readyState: "complete" });
  await bridge.handle({ op: "click", selector: "#go" });
  await bridge.handle({ op: "fill", selector: "#q", text: "hello" });
  assert.deepEqual(await bridge.handle({ op: "js", code: "1+1" }), { value: "yes" });
  assert.deepEqual(await bridge.handle({ op: "screenshot", path: "/tmp/shot.png" }), { file: "/tmp/shot.png", base64Length: 12 });
  assert.equal(saved.path, "/tmp/shot.png");
  await bridge.handle({ op: "state", key: "count", value: 2 });
  assert.equal(await bridge.handle({ op: "state", key: "count" }), 2);
  assert.deepEqual(await bridge.handle({ op: "state" }), { url: "https://example.com", count: 2 });
  assert.ok(calls.some((call) => call.method === "Page.navigate" && call.params.url === "https://example.com"));
  assert.ok(calls.some((call) => call.method === "Runtime.evaluate" && call.params.expression.includes("el.click()")));
  await assert.rejects(() => bridge.handle({ op: "nope" }), /no browser helper op/);
});

test("the python browser tool scrubs output and never hangs on a stuck worker", async () => {
  const tool = createPythonBrowserTool({
    worker: { run: async (code) => ({ ok: true, stdout: `ran ${code.length} chars with sk-1234567890abcdef`, stderr: "", state: { count: 1 } }) },
    secrets: [],
    timeoutMs: 50,
  });
  const out = await tool.run("print('hi')");
  assert.equal(out.ok, true);
  assert.ok(!out.output.includes("sk-1234567890abcdef"));
  assert.equal(out.state.count, 1);
  const stuck = createPythonBrowserTool({ worker: { run: () => new Promise(() => {}) }, timeoutMs: 25 });
  const stopped = await stuck.run("print('never')");
  assert.equal(stopped.ok, false);
  assert.match(stopped.error, /timed out/);
  const empty = await tool.run("   ");
  assert.equal(empty.ok, false);
});

/* ----------------------------- learning loop ----------------------------- */

test("session search ranks earlier turns and redacts secrets", () => {
  const sessions = [
    { chat: "main", turns: [{ who: "andy", day: "2026-12-10", text: "the drainer task came up" }, { who: "ava", day: "2026-12-11", text: "unrelated" }] },
    { chat: "night", turns: [{ who: "andy", day: "2026-12-14", text: "drainer again with key sk-abcdefghijk" }] },
  ];
  const found = searchSessions(sessions, "drainer", { limit: 5 });
  assert.equal(found.length, 2);
  assert.equal(found[0].chat, "night", "newest matching day wins a score tie");
  assert.ok(!found[0].text.includes("sk-abcdefghijk"), "session search output is redacted");
  assert.deepEqual(searchSessions(sessions, "", { limit: 5 }), []);
});

test("a finished task leaves a skill; a nudge fires every N turns once per turn", () => {
  assert.throws(() => learnedSkillFromTask({ task: { goal: "x" }, outcome: "" }), /outcome/);
  const skill = learnedSkillFromTask({
    task: { id: "nightly-cache", goal: "cache the nightly report", steps: [] },
    outcome: "the report cache now writes once per night and tests pass",
    checks: ["node --test scripts/test-ava-night.mjs"],
    day: "2026-12-16",
  });
  assert.equal(skill.name, "nightly-cache");
  assert.equal(skill.licence, "MIT");
  assert.equal(skill.source, "ava");
  const md = renderLearnedSkill(skill);
  assert.match(md, /^---\nname: nightly-cache\n/);
  assert.match(md, /licence: MIT/);
  assert.match(md, /What worked:/);
  const due = memoryNudge({ turn: 10, every: 10 });
  assert.equal(due.due, true);
  assert.equal(due.line, MEMORY_NUDGE_PROMPT);
  assert.equal(memoryNudge({ turn: 11, every: 10 }).due, false);
  assert.equal(memoryNudge({ turn: 10, every: 10, lastTurn: 10 }).due, false);
  const cli = spawnSync(process.execPath, ["scripts/ava-learn.mjs", "--nudge", "10"], { cwd: fileURLToPath(new URL("..", import.meta.url)), encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stdout, /Memory nudge:/);
});

test("thrown provider errors use one configured fallback without leaking the exception",async ()=>{
  const calls=[],events=[];
  const result=await runAgentTurn({
    prompt:"check a draft",model:"primary",fallbackModel:"rescue",
    onEvent:(e)=>events.push(e),
    complete:async ({model})=>{
      calls.push(model);
      throw Object.assign(new Error("private-provider-detail"),{status:model==="primary"?503:401});
    },
  });
  assert.deepEqual(calls,["primary","rescue"]);
  assert.equal(result.stopReason,"error");
  assert.equal(result.fallback.status,503);
  assert.match(result.summary,/HTTP 401/);
  assert.doesNotMatch(JSON.stringify(events),/private-provider-detail/);
  assert.equal(events.at(-1).type,"stop");
});

test("a thrown cancellation stops without switching models",async ()=>{
  const calls=[];
  const result=await runAgentTurn({model:"primary",fallbackModel:"rescue",complete:async ({model})=>{
    calls.push(model);
    throw Object.assign(new Error("sensitive details"),{name:"AbortError",status:503});
  }});
  assert.deepEqual(calls,["primary"]);
  assert.equal(result.summary,"stopped: model request cancelled");
});

test("Ava dispatches only explicit tools and recovers from unreadable results without leaking errors", async () => {
  let called = false;
  const tools = Object.assign(Object.create({ inherited() { called = true; } }), {
    throws() { throw new Error("internal-test-detail"); },
    circular() { const result = {}; result.self = result; return result; },
    valid() { return "registered result"; },
  });
  Object.defineProperty(tools, "getter", {get() { called = true; }});
  const result = await runAgentTurn({
    tools,
    complete: async ({ iteration, messages }) => {
      if (iteration === 1) return {ok: true, toolCalls: ["inherited", "getter", "throws", "circular", "valid"].map((name) => ({name}))};
      const reports = messages.filter((m) => m.role === "tool").map((m) => m.text);
      assert.deepEqual(reports, [
        "inherited: error: tool is not registered", "getter: error: tool is not registered",
        "throws: error: tool could not complete", "circular: error: tool could not complete", "valid: registered result",
      ]);
      return {ok: true, text: "Finished"};
    },
  });
  assert.equal(called, false);
  assert.equal(result.ok, true);
});

test("empty and whitespace replies trigger one bounded self-check and never emit a blank answer", async () => {
  for (const blank of ["", "   ", "\n\t"]) {
    const events = [];
    const seen = [];
    const result = await runAgentTurn({
      prompt: "status?",
      model: "primary",
      complete: async ({ messages, iteration }) => {
        seen.push({ iteration, messages: messages.map((message) => message.text) });
        if (iteration === 1) return { ok: true, text: blank };
        return { ok: true, text: "Here is the answer." };
      },
      onEvent: (event) => events.push(event),
    });
    assert.equal(result.ok, true);
    assert.equal(result.answer, "Here is the answer.");
    assert.equal(result.iterations, 2);
    assert.equal(seen.length, 2);
    assert.ok(seen[1].messages.some((text) => /empty.*answer/i.test(text)), "the self-check asks for a non-empty answer");
    assert.ok(!events.some((event) => event.type === "answer" && !String(event.text || "").trim()), "no blank answer event");
  }
});

test("property: a turn never ends done with a blank answer and self-checks at most once", async () => {
  const rng = seeded(151);
  for (let i = 0; i < 80; i += 1) {
    const cap = 1 + Math.floor(rng() * 4);
    const maxBlanks = Math.floor(rng() * 4);
    let calls = 0;
    let nudges = 0;
    const events = [];
    const result = await runAgentTurn({
      prompt: "p",
      maxIterations: cap,
      complete: async ({ messages }) => {
        calls += 1;
        nudges += messages.filter((message) => /empty.*answer/i.test(message.text)).length;
        if (calls <= maxBlanks) return { ok: true, text: " \n\t".slice(0, (calls - 1) % 3 + 1) };
        return { ok: true, text: "real answer" };
      },
      onEvent: (event) => events.push(event),
    });
    if (result.ok) assert.ok(result.answer.trim().length > 0, `done with a blank answer on case ${i}`);
    if (maxBlanks > 0) assert.ok(nudges <= 1, `more than one self-check nudge on case ${i}`);
    assert.ok(result.iterations <= cap);
    assert.ok(result.summary.trim().length > 0);
    assert.ok(!events.some((event) => event.type === "answer" && !String(event.text || "").trim()));
    assert.equal(events[events.length - 1].type, "stop");
  }
});
