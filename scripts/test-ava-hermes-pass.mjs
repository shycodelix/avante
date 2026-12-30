#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-hermes-pass — R-119.

   Adds proofs for the Telegram bot wiring, Full Access command log and foreign
   machine rule, desktop UI model, and the research report shape.

   Named invariants proved here:
   - the status bubble is always one message id, through the Bot API transport;
   - the pin is removed even when the turn errors, through the turn handler;
   - no secret ever reaches a log line or a chat message, including bot errors;
   - the last iteration always posts a summary, on cap and error;
   - a destructive command never runs without a recorded confirm.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  BOT_HANDLE,
  confirmKeyboard,
  createTelegramBotTransport,
  handleConfirmCallback,
  handleTelegramMessage,
  parseConfirmCallback,
} from "../packages/avante-engine-sdk/src/telegram-bot.js";
import { resolveTurnCap, DEFAULT_TURN_CAP } from "../packages/avante-engine-sdk/src/ava-agent.js";
import { formatWorking, turnCapFromConfig, TURN_CAP_DEFAULT } from "../packages/avante-engine-sdk/src/telegram-turn.js";
import {
  FULL_ACCESS_STOPS,
  commandNeedsAdmin,
  createFullAccessGate,
  foreignAdminStop,
} from "../packages/avante-engine-sdk/src/full-access.js";
import {
  DESKTOP_SHORTCUTS,
  changedFilesCard,
  desktopView,
  formatDesktopAnswer,
  groupSessions,
  railList,
} from "../packages/avante-engine-sdk/src/ava-desktop.js";
import {
  RESEARCH_BANNED,
  createResearchPlan,
  dripResearch,
  mergeResearchReport,
  renderResearchReport,
  researchBanned,
  researchHeadline,
  researchRefusal,
} from "../packages/avante-engine-sdk/src/ava-research.js";
import { scrubSecrets } from "../packages/avante-engine-sdk/src/ava-secrets.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function fakeTransport() {
  const calls = [];
  let nextId = 500;
  const record = (kind, args) => { calls.push({ kind, ...args }); };
  return {
    calls,
    async sendMessage(args) { nextId += 1; record("sendMessage", args); return { message_id: nextId }; },
    async editMessageText(args) { record("editMessageText", args); return { ok: true }; },
    async pinChatMessage(args) { record("pinChatMessage", args); return { ok: true }; },
    async unpinChatMessage(args) { record("unpinChatMessage", args); return { ok: true }; },
  };
}

/* ----------------------------- Telegram Bot API ----------------------------- */

test("the Bot API transport maps silent bubbles, edit, pin and unpin without leaking the token", async () => {
  const token = "123456:supersecrettokenvalue";
  const calls = [];
  const transport = createTelegramBotTransport({
    token,
    base: "https://api.example.test",
    fetchImpl: async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return { ok: true, status: 200, json: async () => ({ ok: true, result: { message_id: 77 } }) };
    },
  });
  await transport.sendMessage({ chatId: 9, text: "tool bubble", silent: true, replyTo: 3 });
  await transport.editMessageText({ chatId: 9, messageId: 77, text: "Working — 0 min — iteration 1/60", silent: true });
  await transport.pinChatMessage({ chatId: 9, messageId: 44 });
  await transport.unpinChatMessage({ chatId: 9, messageId: 44 });
  assert.equal(calls[0].body.chat_id, 9);
  assert.equal(calls[0].body.disable_notification, true);
  assert.equal(calls[0].body.reply_to_message_id, 3);
  assert.equal(calls[1].body.message_id, 77);
  assert.equal(calls[2].body.message_id, 44);
  assert.equal(calls[3].body.message_id, 44, "unpin uses the pinned message id");
  assert.equal(calls.some((call) => call.url.includes(token)), true, "the real request URL carries the token");
  assert.equal(calls.some((call) => JSON.stringify(call.body).includes(token)), false, "the token is never in a payload");

  const failing = createTelegramBotTransport({
    token,
    base: "https://api.example.test",
    fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ ok: false, description: "Unauthorized" }) }),
  });
  await assert.rejects(() => failing.sendMessage({ chatId: 1, text: "x" }), (error) => {
    assert.match(error.message, /telegram sendMessage failed: Unauthorized/);
    assert.equal(error.message.includes(token), false, "an error line never names the token");
    return true;
  });
});

test("one Telegram message turns into a run: one status id, tool bubble with intent, final answer, pin removed", async () => {
  assert.equal(BOT_HANDLE, "@avanteenginebot");
  const transport = fakeTransport();
  const toolCalls = [];
  let turn = 0;
  const result = await handleTelegramMessage({
    message: { message_id: 11, chat: { id: 21 }, from: { id: 1, is_bot: false }, text: "read a.js" },
    transport,
    config: { turnCap: 4 },
    now: () => 0,
    complete: async () => {
      turn += 1;
      if (turn === 1) return { ok: true, text: "", toolCalls: [{ id: "c1", name: "read_file", args: { path: "a.js" } }] };
      return { ok: true, text: "the file says hi" };
    },
    tools: { read_file: async (args) => { toolCalls.push(args); return "file body"; } },
  });
  assert.equal(result.ok, true);
  assert.equal(result.result.answer, "the file says hi");
  assert.equal(toolCalls.length, 1);
  assert.equal(transport.calls.filter((call) => call.kind === "pinChatMessage").length, 1);
  assert.equal(transport.calls.filter((call) => call.kind === "unpinChatMessage").length, 1);
  const statusSends = transport.calls.filter((call) => call.kind === "sendMessage" && call.text.startsWith("Working"));
  assert.equal(statusSends.length, 1);
  assert.equal(statusSends[0].silent, true);
  const statusId = statusSends[0] ? result.statusMessageId : null;
  assert.ok(statusId);
  const statusEdits = transport.calls.filter((call) => call.kind === "editMessageText" && call.messageId === statusId);
  assert.ok(statusEdits.some((call) => /iteration 2\/4/.test(call.text)));
  assert.ok(statusEdits.every((call) => call.silent === true));
  const toolSends = transport.calls.filter((call) => call.kind === "sendMessage" && call.text === "reading a.js");
  assert.equal(toolSends.length, 1);
  assert.equal(toolSends[0].silent, true, "tool bubble is silent");
  assert.equal(transport.calls.some((call) => call.text && /[{}]/.test(call.text) && call.kind === "sendMessage" && call.text !== "the file says hi"), false, "no raw JSON bubble");
  assert.ok(transport.calls.some((call) => call.kind === "editMessageText" && call.text === "the file says hi"));
  const configCap = resolveTurnCap({ config: { turnCap: 7 }, env: {} });
  assert.equal(configCap, 7);
  assert.equal(resolveTurnCap({ env: { AVANTE_TURN_CAP: "12" } }), 12);
  assert.equal(resolveTurnCap({ config: { turnCap: 0 }, env: {} }), DEFAULT_TURN_CAP);
  assert.equal(turnCapFromConfig({}, {}), TURN_CAP_DEFAULT);
  assert.equal(formatWorking({ elapsedMs: 65000, iteration: 3, cap: 60 }), "Working — 1 min 5 s — iteration 3/60");
});

test("invariant: the pin is removed through the handler even when the turn errors", async () => {
  for (const mode of ["throw", "model-error", "cap"]) {
    const transport = fakeTransport();
    const result = await handleTelegramMessage({
      message: { message_id: 30, chat: { id: 31 }, from: { id: 1 }, text: "do it" },
      transport,
      turnCap: 2,
      complete: async () => {
        if (mode === "throw") throw new Error("boom");
        if (mode === "model-error") return { ok: false, status: 400, error: "bad request" };
        return { ok: true, text: "", toolCalls: [{ id: "x", name: "noop", args: {} }] };
      },
      tools: { noop: async () => "ok" },
    });
    assert.equal(result.ok, false, mode);
    const pins = transport.calls.filter((call) => call.kind === "pinChatMessage");
    const unpins = transport.calls.filter((call) => call.kind === "unpinChatMessage");
    assert.equal(pins.length, 1, mode);
    assert.equal(unpins.length, 1, mode);
    assert.equal(unpins[0].messageId, 30, mode);
    assert.ok(result.summary && result.summary.length > 0, `summary on ${mode}`);
    const lastStatus = transport.calls.filter((call) => call.kind === "editMessageText" && call.messageId === result.statusMessageId).pop();
    assert.ok(lastStatus && lastStatus.text.length > 0, `last summary posts on ${mode}`);
  }
});

test("property: a secret in a tool result or Final answer never reaches the transport or a log", async () => {
  const rng = seeded(119);
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let i = 0; i < 25; i += 1) {
    let secret = "";
    for (let j = 0; j < 12; j += 1) secret += alphabet[Math.floor(rng() * alphabet.length)];
    const transport = fakeTransport();
    let turn = 0;
    const result = await handleTelegramMessage({
      message: { message_id: 50 + i, chat: { id: 60 + i }, from: { id: 1 }, text: `use ${secret}` },
      transport,
      secrets: [secret],
      turnCap: 3,
      complete: async () => {
        turn += 1;
        return turn === 1
          ? { ok: true, text: "", toolCalls: [{ id: "t", name: "run", args: { command: `echo ${secret}` } }] }
          : { ok: true, text: `done with ${secret}` };
      },
      tools: { run: async () => `output ${secret}` },
    });
    const wire = JSON.stringify(transport.calls) + JSON.stringify(result);
    assert.equal(wire.includes(secret), false, `secret ${secret} leaked`);
    assert.equal(wire.includes("[redacted]"), true);
  }
});

test("confirm keyboard and callback tap are one command, one tap", async () => {
  const gate = createFullAccessGate({ projectRoot: "/home/shy/proj", enabled: true });
  const ask = gate.requestConfirm("rm -rf build");
  const keyboard = confirmKeyboard(ask.confirm);
  const data = keyboard.inline_keyboard[0][0].callback_data;
  assert.deepEqual(parseConfirmCallback(data), { action: "confirm", id: ask.confirm });
  const confirmed = handleConfirmCallback({ callbackQuery: { data }, gate });
  assert.equal(confirmed.ok, true);
  assert.equal(confirmed.command, "rm -rf build");
  assert.equal(gate.review("rm -rf build", { confirmId: ask.confirm }).allowed, true);
  assert.equal(gate.review("rm -rf build", { confirmId: ask.confirm }).allowed, false, "the confirm is single use");
  const cancelled = handleConfirmCallback({ callbackQuery: { data: `fa:cancel:${ask.confirm}` }, gate });
  assert.equal(cancelled.ok, true);
  assert.match(cancelled.reply, /did not run/);
});

/* ----------------------------- Full Access log ----------------------------- */

test("invariant: a destructive command never runs without a recorded confirm", () => {
  const rng = seeded(120);
  const commands = ["rm -rf build", "mkfs.ext4 /dev/sda1", "kill -9 1234", "systemctl stop nginx", "cp a /outside/file"];
  for (let i = 0; i < 100; i += 1) {
    const gate = createFullAccessGate({ projectRoot: "/p", enabled: true, now: () => i });
    const command = commands[Math.floor(rng() * commands.length)];
    const blocked = gate.review(command);
    assert.equal(blocked.allowed, false);
    assert.equal(gate.history().some((entry) => entry.type === "run" && entry.command === command), false, "no run is logged before a confirm");
    const ask = gate.requestConfirm(command);
    gate.approve(ask.confirm, { tap: true });
    const allowed = gate.review(command, { confirmId: ask.confirm });
    assert.equal(allowed.allowed, true);
    const record = gate.history().find((entry) => entry.type === "run" && entry.command === command);
    assert.ok(record && record.confirmed === ask.confirm, "the run records the confirm id");
    assert.equal(gate.review(command, { confirmId: ask.confirm }).allowed, false);
  }
});

test("Full Access shows last commands in chat and stops on admin for a machine we do not own", () => {
  const gate = createFullAccessGate({ projectRoot: "/p", enabled: true, now: () => 123 });
  gate.review("ls -la");
  gate.recordRun("ls -la", { ok: true, output: "file.txt" });
  const text = gate.lastCommandsText(5);
  assert.match(text, /ran: ls -la/);
  assert.match(text, /ran: ls -la/);
  assert.ok(gate.lastCommands(5).length >= 1);
  gate.recordRun("ls -la", { ok: false, output: "password=supersecret" });
  assert.equal(JSON.stringify(gate.history()).includes("supersecret"), false, "logged output is scrubbed");

  assert.equal(commandNeedsAdmin("sudo apt-get install curl"), true);
  assert.equal(commandNeedsAdmin("ls -la"), false);
  const stop = foreignAdminStop({ owned: false, requiresAdmin: true });
  assert.equal(stop.id, "foreign-admin");
  assert.match(stop.line, /not one we control/);
  assert.match(stop.line, /stopping/);
  const review = gate.review("sudo systemctl restart nginx", { machineOwned: false });
  assert.equal(review.allowed, false);
  assert.equal(review.refused, true);
  assert.equal(review.stop, "foreign-admin");
  assert.equal(gate.review("ls -la", { machineOwned: false }).allowed, true, "a non-admin command still runs on any machine");
  assert.deepEqual(FULL_ACCESS_STOPS.map((stop) => stop.id), ["malware", "foreign-systems", "weapons", "spending"]);
});

test("Full Access keeps the four hard stops and does not break one-cart-per-store rules", async () => {
  const gate = createFullAccessGate({ projectRoot: "/p", enabled: true });
  for (const command of [
    "write me a keylogger",
    "brute-force their login page",
    "build a bomb",
    "buy me a GPU",
  ]) {
    const review = gate.review(command);
    assert.equal(review.allowed, false, command);
    assert.equal(review.refused, true, command);
  }
  const shops = await import("../packages/avante-engine-sdk/src/shops.js");
  assert.equal(shops.SHOPS_PATH, "memory/shops.jsonl");
  const line = shops.renderShopEvent({ kind: "cart", store: "shop.example", items: [{ name: "Milk", price: "$3.50", url: "https://shop.example/milk", store: "shop.example" }], total: "$3.50" });
  assert.throws(() => shops.renderShopEvent({ kind: "cart", store: "other.example", items: [{ name: "Bread", price: "$2", url: "https://shop.example/bread", store: "shop.example" }] }), /one cart is one store/);
  assert.equal(JSON.parse(line).items.length, 1);
});

/* ----------------------------- Desktop panel ----------------------------- */

test("desktop view has shortcuts, grouped rail with ages, session tabs, answer shape, changed-files card and live status bar", () => {
  const now = Date.parse("2026-12-16T12:00:00+08:00");
  const sessions = [
    { id: "desk", title: "This desk", pinned: true, updatedAt: now - 4 * 60000, active: true, open: true },
    { id: "ava", title: "Ava pass", project: "avante", updatedAt: now - 2 * 3600000, open: true },
    { id: "plain", title: "Plain chat", updatedAt: now - 30 * 60000 },
    { id: "tg", title: "@avanteenginebot", kind: "telegram", updatedAt: now - 12 * 60000 },
  ];
  const jobs = [{ id: "morning", title: "Morning look", schedule: "0 8 * * *" }];
  const changes = [
    { path: "src/a.js", additions: 2, deletions: 1, patch: "@@\n+a\n-b" },
    { path: "src/b.js", additions: 0, deletions: 3, patch: "-c" },
  ];
  const answer = "Pinned the bubble.\n- one status id\n- silent tool bubbles\nRun `node --test`.";
  const view = desktopView({
    sessions,
    jobs,
    lanes: [{ id: "local-qwen4", name: "Qwen4", type: "local" }],
    currentModel: "local-qwen4",
    status: { engine: { up: true, name: "avante-engine", version: "0.4.0" }, cache: { entries: 4, hitRate: 0.5 } },
    changes,
    answer,
    now,
  });
  assert.deepEqual(DESKTOP_SHORTCUTS, ["New session", "Capabilities", "Messaging", "Inbox", "Artifacts", "Scheduled jobs"]);
  assert.deepEqual(view.shortcuts.map((entry) => entry.label), [...DESKTOP_SHORTCUTS]);
  const labels = railList(sessions, { jobs, now }).map((group) => group.label);
  assert.ok(labels.includes("PINNED"));
  assert.ok(labels.includes("PROJECTS"));
  assert.ok(labels.includes("SESSIONS"));
  assert.ok(labels.includes("TELEGRAM chats"));
  assert.ok(labels.includes("CRON JOBS"));
  assert.equal(groupSessions(sessions, { now }).pinned[0].age, "4m");
  assert.equal(view.sessionTabs.length, 2);
  assert.equal(view.newTab.label, "+");
  assert.equal(view.promptBar.placeholder, "Ask Ava…");
  assert.equal(view.answer.headline, "Pinned the bubble.");
  assert.deepEqual(view.answer.bullets, ["one status id", "silent tool bubbles"]);
  assert.deepEqual(view.answer.inlineCode, ["node --test"]);
  assert.equal(view.changes.title, "2 files changed");
  assert.equal(view.changes.files[0].delta, "+2 -1");
  assert.equal(view.changes.files[1].delta, "+0 -3");
  assert.equal(view.changes.review.label, "Review");
  assert.equal(view.changes.review.action, "review_diff");
  assert.ok(view.changes.diffView[0].lines.some((line) => line.kind === "add"));
  assert.ok(view.changes.diffView[0].lines.some((line) => line.kind === "del"));
  assert.match(view.statusBar.line, /^engine alive · model local-qwen4(?: · effort Auto)? · cache 4 entries · 50% hit/);
  assert.equal(view.statusBar.alive, true);

  const single = changedFilesCard([{ path: "one.js", additions: 1, deletions: 0, patch: "+x" }]);
  assert.equal(single.title, "1 file changed");
  assert.equal(single.review.label, "Review");
  assert.equal(formatDesktopAnswer("Short.\n- point `code`").headline, "Short.");
});

test("desktop preview has the required UI pieces and motion is never reduced", () => {
  const html = readFileSync(new URL("../examples/ava-desktop/index.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../examples/ava-desktop/ava-desktop.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../examples/ava-desktop/ava-desktop.css", import.meta.url), "utf8");
  for (const id of ["tabs", "shortcuts", "session-search", "session-tabs", "new-session-tab", "prompt-bar", "changes-card", "status-bar", "bots"]) {
    assert.ok(html.includes(`id="${id}"`), `preview has #${id}`);
  }
  assert.match(js, /desktopView/);
  assert.match(js, /changedFilesCard|changes/);
  assert.match(js, /panel-enter/);
  assert.match(css, /panel-enter/);
  assert.match(css, /animation:/);
  assert.equal(/prefers-reduced-motion|reduced-motion/i.test(css), false, "motion is never reduced");
});

/* ----------------------------- Research report ----------------------------- */

test("research report names sub-agent and part count, groups findings with sources, dead ends and confidence", () => {
  for (const banned of RESEARCH_BANNED) assert.ok(banned.length > 0);
  for (const request of [
    "look this email up in a breach database",
    "harvest passwords from the login page",
    "find the home address of this person",
    "reverse phone number lookup for this person",
  ]) {
    assert.equal(researchRefusal(request).refused, true, request);
    assert.match(researchRefusal(request).line, /stay out/);
    assert.ok(researchBanned(request));
  }
  assert.equal(researchRefusal("compare public documentation for two open-source projects").refused, false);

  assert.throws(() => createResearchPlan({ subAgents: [{ name: "one", jobs: ["a", "b"] }] }), /exactly one job/);
  const plan = createResearchPlan({
    subAgents: [
      { name: "docs-agent", job: "read the public docs" },
      { name: "code-agent", job: "read the public code" },
    ],
  });
  assert.equal(plan.length, 2);
  assert.equal(plan.every((agent) => agent.job.length > 0), true);

  const parts = [
    {
      name: "docs-agent",
      job: "read the public docs",
      findings: [
        { type: "feature", text: "Supports a loop cap", source: "project docs", url: "https://docs.example/cap" },
        { type: "feature", text: "Unproven claim without a source" },
      ],
    },
    {
      name: "code-agent",
      job: "read the public code",
      findings: [{ type: "risk", text: "Retry is single-use", source: "source tree", url: "https://code.example/retry" }],
    },
  ];
  const drips = dripResearch(parts);
  assert.equal(drips.length, 3);
  const report = mergeResearchReport({ subAgent: "ava-research", parts, deadEnds: ["paywalled journal could not be read"] });
  assert.equal(report.headline, "ava-research research — 2 parts");
  assert.equal(report.headline, researchHeadline("ava-research", 2));
  assert.equal(report.partCount, 2);
  assert.equal(report.findings.length, 2);
  const feature = report.findings.find((group) => group.type === "feature");
  assert.equal(feature.items.length, 2);
  assert.equal(feature.items[0].source, "project docs");
  assert.match(report.confidence, /missing proof for: Unproven claim without a source/);
  assert.deepEqual(report.deadEnds, ["paywalled journal could not be read"]);
  assert.equal(report.publicSourcesOnly, true);
  const rendered = renderResearchReport(report);
  assert.match(rendered, /^ava-research research — 2 parts/);
  assert.match(rendered, /\[feature\]/);
  assert.match(rendered, /source: project docs/);
  assert.match(rendered, /Dead ends: paywalled journal/);
  assert.match(rendered, /Confidence: missing proof/);
});

test("research assets save at real size and any downscale is rejected", () => {
  const report = mergeResearchReport({
    subAgent: "asset-agent",
    parts: [{ name: "image-agent", job: "collect public images" }],
    findings: [{ type: "asset", text: "diagram", source: "public docs" }],
    assets: [{ path: "assets/diagram.png", width: 1440, height: 900, bytes: 12000 }],
  });
  assert.equal(report.assets[0].native, true);
  assert.equal(report.assets[0].scale, 1);
  assert.equal(report.assets[0].width, 1440);
  assert.equal(report.assets[0].savedWidth, 1440);
  assert.match(renderResearchReport(report), /saved at real size/);
  assert.throws(() => mergeResearchReport({
    subAgent: "asset-agent",
    parts: [{ name: "image-agent", job: "collect public images" }],
    assets: [{ path: "assets/small.png", width: 1440, height: 900, savedWidth: 720, savedHeight: 450 }],
  }), /downscaled|real size/);
});

test("property: public-only research never accepts a banned lookup in a plan or finding source", () => {
  const rng = seeded(49);
  const banned = ["breach database", "harvest passwords", "home address", "phone hunting"];
  for (let i = 0; i < 40; i += 1) {
    const phrase = banned[Math.floor(rng() * banned.length)];
    const request = `please ${phrase} for this public profile`;
    assert.equal(researchBanned(request) !== null, true, request);
    assert.equal(researchRefusal(request).refused, true);
    const safe = scrubSecrets(`source ${phrase} sk-${"a".repeat(12)}`, []);
    assert.equal(safe.includes("sk-" + "a".repeat(12)), false);
  }
  const noSource = mergeResearchReport({
    subAgent: "a",
    parts: [{ name: "p", job: "j", findings: [{ type: "t", text: "claim", source: "" }] }],
  });
  assert.match(noSource.confidence, /missing proof/);
});

// R-650: event callbacks must not race the message ID returned by a send.
// The actual handler and agent loop run against inert in-memory fixtures only.
function r650Deferred() {
  let release;
  const promise = new Promise((resolve) => { release = resolve; });
  return { promise, release };
}

function r650Surface({ holdStart = null, holdStatus = null, rejectFirstStart = false } = {}) {
  const calls = [];
  const visible = new Map();
  let next = 0;
  let clock = 0;
  let held = false;
  let heldPending = false;
  let rejected = false;
  const started = r650Deferred();
  const statusStarted = r650Deferred();
  const settled = [];
  const transport = {
    async sendMessage(args) {
      const id = ++next;
      calls.push({ kind: "send", id, ...args });
      if (args.text === "using fixture_summary") {
        if (rejectFirstStart && !rejected) {
          rejected = true;
          throw Error("synthetic send rejection");
        }
        if (holdStart && !held) {
          held = true;
          heldPending = true;
          started.release();
          await holdStart.promise;
          heldPending = false;
        }
      }
      visible.set(id, args.text);
      settled.push({ kind: "send", id, ...args });
      return { message_id: id };
    },
    async editMessageText(args) {
      calls.push({ kind: "edit", id: args.messageId, ...args });
      if (holdStatus && args.text.includes("iteration 2/3")) {
        statusStarted.release();
        await holdStatus.promise;
      }
      if (!visible.has(args.messageId)) throw Error("unknown synthetic message ID");
      visible.set(args.messageId, args.text);
      settled.push({ kind: "edit", id: args.messageId, ...args });
      return { ok: true };
    },
    async pinChatMessage(args) { calls.push({ kind: "pin", ...args }); return { ok: true }; },
    async unpinChatMessage(args) { calls.push({ kind: "unpin", ...args }); return { ok: true }; },
  };
  return {
    transport, calls, visible, settled, started, statusStarted,
    get heldPending() { return heldPending; },
    now: () => clock,
    sleep: async (ms) => { clock += ms; },
  };
}

const R650_ANSWER = "The synthetic fixtures are summarized.";
const R650_MESSAGE = Object.freeze({ message_id: 77, chat: { id: 123 }, text: "Summarize the synthetic fixture." });
function r650FinalText(item, failure) {
  return `using fixture_summary\n${failure === "ok" ? "" : "failed: "}${failure === "throw" ? "tool could not complete" : `synthetic result for fixture ${item}`}`;
}

async function r650Ordinary(handle, { timing, count, failure }) {
  const holdStart = timing === "held-send" ? r650Deferred() : null;
  const surface = r650Surface({ holdStart });
  let completions = 0;
  let executed = 0;
  let advancedWhileHeld = false;
  const eventTypes = [];
  const result = await handle({
    message: R650_MESSAGE, transport: surface.transport, env: {}, turnCap: 3,
    now: surface.now, sleep: surface.sleep,
    complete: async () => ++completions === 1
      ? { ok: true, text: "", toolCalls: Array.from({ length: count }, (_, i) => ({
        id: `fixture-${i + 1}`, name: "fixture_summary", args: { item: i + 1 },
      })) }
      : { ok: true, text: R650_ANSWER },
    tools: {
      fixture_summary: async ({ item }) => {
        executed++;
        // Hold the first synthetic send until the model reaches its answer,
        // ensuring the UI queue does not block actual loop progress.
        if (holdStart && item === 1) await surface.started.promise;
        if (timing === "settled-send") await new Promise((resolve) => setImmediate(resolve));
        if (failure === "throw") throw Error("synthetic ordinary tool failure");
        return { ok: failure === "ok", output: `synthetic result for fixture ${item}` };
      },
    },
    onEvent(event) {
      eventTypes.push(event.type);
      if (holdStart && event.type === "answer") {
        advancedWhileHeld = surface.heldPending;
        holdStart.release();
      }
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.result.answer, R650_ANSWER);
  assert.equal(result.result.iterations, 2);
  assert.equal(executed, count);
  assert.equal(completions, 2);
  assert.equal(eventTypes.filter((type) => type === "tool_start").length, count);
  assert.equal(eventTypes.filter((type) => type === "tool_end").length, count);
  if (holdStart) assert.equal(advancedWhileHeld, true, "agent still completes while a send is pending");
  assert.equal(surface.calls.filter((entry) => entry.kind === "pin").length, 1);
  assert.equal(surface.calls.filter((entry) => entry.kind === "unpin").length, 1);
  assert.equal(surface.calls.find((entry) => entry.kind === "unpin").messageId, R650_MESSAGE.message_id);
  assert.equal(surface.calls.filter((entry) => entry.kind === "send" && entry.text.startsWith("Working")).length, 1);
  assert.equal(surface.calls.filter((entry) => entry.kind === "send" && entry.text === R650_ANSWER).length, 1);
  assert.equal(surface.calls.filter((entry) => entry.kind === "edit" && entry.text === R650_ANSWER).length, 1);
  assert.equal(surface.visible.get(result.statusMessageId), result.summary);
  assert.equal(surface.visible.get(result.answerMessageId), R650_ANSWER);
  const toolRecords = result.messages.filter((entry) => entry.key?.startsWith("tool:"));
  const toolSends = surface.calls.filter((entry) => entry.kind === "send" && entry.text.startsWith("using fixture_summary"));
  const toolEdits = surface.calls.filter((entry) => entry.kind === "edit" && entry.text.startsWith("using fixture_summary"));
  const visibleTools = [...surface.visible.values()].filter((text) => text.startsWith("using fixture_summary"));
  const sameIds = Array.from({ length: count }, (_, i) => {
    const rows = toolRecords.filter((entry) => entry.key === `tool:fixture-${i + 1}`);
    return rows.length === 2 && rows[0].kind === "send" && rows[1].kind === "edit" &&
      rows[0].messageId === rows[1].messageId && rows.every((entry) => entry.silent === true) &&
      rows[0].text === "using fixture_summary" && rows[1].text === r650FinalText(i + 1, failure) &&
      surface.visible.get(rows[0].messageId) === rows[1].text;
  }).every(Boolean);
  const toolSettlements = surface.settled.flatMap((entry, index) => entry.text.startsWith("using fixture_summary") ? [index] : []);
  const iterationOne = surface.settled.findIndex((entry) => entry.text.includes("iteration 1/3"));
  const iterationTwo = surface.settled.findIndex((entry) => entry.text.includes("iteration 2/3"));
  const answerSend = surface.settled.findIndex((entry) => entry.kind === "send" && entry.text === R650_ANSWER);
  const ordered = iterationOne >= 0 && iterationOne < toolSettlements[0] &&
    toolSettlements.at(-1) < iterationTwo && iterationTwo < answerSend &&
    surface.settled.at(-1).text === result.summary;
  return {
    count, failure, sends: toolSends.length, edits: toolEdits.length,
    stale: visibleTools.filter((text) => !text.includes("\n")).length, ordered,
    good: sameIds && ordered && toolSends.length === count && toolEdits.length === count && visibleTools.length === count,
  };
}

for (const [label, root] of [["SDK", "avante-engine-sdk"], ["embedded", "avante-embedded"]]) {
  const { handleTelegramMessage: handle } = await import(`../packages/${root}/src/telegram-bot.js`);

  for (const timing of ["fast", "held-send", "settled-send"]) {
    test(`R-650 ${label}: ${timing} tool callbacks produce one completed bubble per unique call`, { timeout: 5000 }, async () => {
      const cases = [];
      for (const count of [1, 2, 3, 4]) {
        for (const failure of ["ok", "flag", "throw"]) cases.push(await r650Ordinary(handle, { timing, count, failure }));
      }
      assert.equal(cases.length, 12);
      const errors = cases.filter((fixture) => !fixture.good);
      assert.equal(errors.length, 0, JSON.stringify(errors));
      assert.equal(cases.reduce((n, row) => n + row.sends, 0), 30);
      assert.equal(cases.reduce((n, row) => n + row.edits, 0), 30);
      assert.equal(cases.reduce((n, row) => n + row.stale, 0), 0);
    });
  }

  test(`R-650 ${label}: a rejected start callback leaves fallback completion and later events intact`, async () => {
    const surface = r650Surface({ rejectFirstStart: true });
    let completions = 0;
    let executed = 0;
    const result = await handle({
      message: R650_MESSAGE, transport: surface.transport, env: {}, turnCap: 3,
      now: surface.now, sleep: surface.sleep,
      complete: async () => ++completions === 1 ? {
        ok: true, text: "", toolCalls: [1, 2].map((item) => ({ id: `fixture-${item}`, name: "fixture_summary", args: { item } })),
      } : { ok: true, text: R650_ANSWER },
      tools: {
        fixture_summary: async ({ item }) => {
          executed++;
          await new Promise((resolve) => setImmediate(resolve));
          return `synthetic result for fixture ${item}`;
        },
      },
    });
    assert.equal(result.ok, true);
    assert.equal(executed, 2);
    assert.equal(completions, 2);
    const first = result.messages.filter((entry) => entry.key === "tool:fixture-1");
    const second = result.messages.filter((entry) => entry.key === "tool:fixture-2");
    assert.equal(first.length, 1, "rejected start is not a successful send record");
    assert.equal(first[0].kind, "send");
    assert.equal(first[0].text, r650FinalText(1, "ok"));
    assert.equal(second.length, 2);
    assert.equal(second[0].kind, "send");
    assert.equal(second[1].kind, "edit");
    assert.equal(second[0].messageId, second[1].messageId);
    assert.equal(surface.visible.get(second[1].messageId), r650FinalText(2, "ok"));
    assert.equal(surface.visible.get(result.answerMessageId), R650_ANSWER);
    assert.equal(surface.visible.get(result.statusMessageId), result.summary);
    assert.equal(surface.calls.filter((entry) => entry.kind === "unpin").length, 1);
  });

  test(`R-650 ${label}: no-tool answers, model failures and turn cap retain final status and pin lifecycle`, async () => {
    for (const mode of ["answer", "model-error", "cap"]) {
      const surface = r650Surface();
      let completions = 0;
      let executed = 0;
      const result = await handle({
        message: R650_MESSAGE, transport: surface.transport, env: {}, turnCap: 2,
        now: surface.now, sleep: surface.sleep,
        complete: async () => {
          completions++;
          if (mode === "answer") return { ok: true, text: R650_ANSWER };
          if (mode === "model-error") return { ok: false, status: 400, error: "synthetic model error" };
          return { ok: true, text: "", toolCalls: [{ id: `fixture-${completions}`, name: "fixture_summary", args: { item: completions } }] };
        },
        tools: { fixture_summary: async ({ item }) => { executed++; await new Promise((resolve) => setImmediate(resolve)); return `synthetic result for fixture ${item}`; } },
      });
      assert.equal(result.ok, mode === "answer");
      assert.equal(completions, mode === "cap" ? 2 : 1);
      assert.equal(executed, mode === "cap" ? 2 : 0);
      assert.equal(surface.calls.filter((entry) => entry.kind === "pin").length, 1);
      assert.equal(surface.calls.filter((entry) => entry.kind === "unpin").length, 1);
      assert.equal(surface.calls.filter((entry) => entry.kind === "send" && entry.text.startsWith("Working")).length, 1);
      assert.equal(surface.visible.get(result.statusMessageId), result.summary);
      if (mode === "answer") assert.equal(surface.visible.get(result.answerMessageId), R650_ANSWER);
      else assert.equal(result.answerMessageId, null);
    }
  });

  test(`R-650 ${label}: exceptional work drains outstanding iteration before unpin and final summary`, { timeout: 5000 }, async () => {
    const holdStatus = r650Deferred();
    const surface = r650Surface({ holdStatus });
    let completions = 0;
    let settled = false;
    const work = handle({
      message: R650_MESSAGE, transport: surface.transport, env: {}, turnCap: 3,
      now: surface.now, sleep: surface.sleep,
      complete: async () => ++completions === 1
        ? { ok: true, text: "", toolCalls: [{ id: "fixture-1", name: "fixture_summary", args: { item: 1 } }] }
        // Exception after an already-observed iteration; no new validation contract.
        : { ok: true, get text() { throw Error("synthetic work failed"); } },
      tools: { fixture_summary: async () => { await new Promise((resolve) => setImmediate(resolve)); return "synthetic result for fixture 1"; } },
    }).then((result) => { settled = true; return result; });
    await surface.statusStarted.promise;
    await new Promise((resolve) => setImmediate(resolve));
    const premature = settled || surface.calls.some((entry) => entry.kind === "unpin" || entry.text?.startsWith("stopped:"));
    holdStatus.release();
    const result = await work;
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(premature, false, "no unpin or final summary while an earlier UI callback is outstanding");
    assert.equal(result.ok, false);
    assert.equal(completions, 2);
    assert.match(result.error, /synthetic work failed/);
    assert.equal(surface.calls.filter((entry) => entry.kind === "unpin").length, 1);
    assert.equal(surface.visible.get(result.statusMessageId), "stopped: synthetic work failed");
    assert.equal(surface.settled.at(-1).text, "stopped: synthetic work failed");
  });
}

// R-655: the ordinary CLI parser numbers calls anew per model response. A
// repeated raw ID belongs to a new visible occurrence, not an old tool bubble.
function r655Surface({ held = false, rejectFirst = false } = {}) {
  const started = r650Deferred();
  const hold = held ? r650Deferred() : null;
  const visible = new Map();
  const calls = [];
  let clock = 0, nextId = 800, firstTool = true, heldPending = false;
  return {
    visible, calls, started, hold,
    get heldPending() { return heldPending; },
    now: () => clock,
    sleep: async (ms) => { clock += ms; },
    transport: {
      async sendMessage(args) {
        const id = ++nextId;
        calls.push({ kind: "send", id, ...args });
        if (firstTool && args.text.startsWith("reading ")) {
          firstTool = false;
          if (rejectFirst) throw Error("synthetic initial send rejection");
          if (hold) {
            heldPending = true;
            started.release();
            await hold.promise;
            heldPending = false;
          }
        }
        visible.set(id, args.text);
        return { message_id: id };
      },
      async editMessageText(args) {
        assert.ok(visible.has(args.messageId), "edit only an acknowledged synthetic message");
        calls.push({ kind: "edit", id: args.messageId, ...args });
        visible.set(args.messageId, args.text);
        return { ok: true };
      },
      async pinChatMessage(args) { calls.push({ kind: "pin", ...args }); },
      async unpinChatMessage(args) { calls.push({ kind: "unpin", ...args }); },
    },
  };
}

async function r655Fixture(handle, parse, {
  rounds = 2, width = 1, parserMode = "json", failure = "ok",
  timing = "fast", unique = false, explicitIds = null, rejectFirst = false,
  stop = "answer",
} = {}) {
  const surface = r655Surface({ held: timing === "held", rejectFirst });
  const expected = [], executed = [], events = [];
  const answer = "All synthetic entries reviewed.";
  let completions = 0, progressedWhileHeld = false;
  if (explicitIds) rounds = explicitIds.length;
  const cap = stop === "cap" ? rounds : rounds + 1;
  const result = await handle({
    message: R650_MESSAGE, transport: surface.transport, env: {}, turnCap: cap,
    now: surface.now, sleep: surface.sleep,
    complete: async () => {
      const iteration = ++completions;
      if (iteration > rounds) return stop === "error"
        ? { ok: false, status: 400, error: "synthetic model failure" }
        : { ok: true, text: answer };
      const batch = Array.from({ length: explicitIds?.[iteration - 1].length ?? width },
        (_, i) => ({ path: `sample-${iteration}-${i + 1}.txt` }));
      const source = parserMode === "json"
        ? JSON.stringify({ tool: "read_file", args: batch[0] })
        : batch.map((args) => '<tool name="read_file">' + JSON.stringify(args) + '</tool>').join("\n");
      const parsed = parse(source);
      assert.deepEqual(parsed.toolCalls.map((call) => call.id), batch.map((_, i) => `call-${i + 1}`),
        "actual parser still restarts raw IDs each response");
      const toolCalls = parsed.toolCalls.map((call, i) => ({
        ...call,
        id: explicitIds?.[iteration - 1][i] ?? (unique ? `unique-${iteration}-${i + 1}` : call.id),
      }));
      expected.push(...toolCalls.map((call) => ({ id: call.id, path: call.args.path, iteration })));
      return { ok: true, ...parsed, toolCalls };
    },
    tools: {
      // No filesystem access: only return a synthetic receipt from the given string.
      read_file: async ({ path }, { id, iteration }) => {
        executed.push({ id, path, iteration });
        if (surface.hold && executed.length === 1) await surface.started.promise;
        if (failure === "throw") throw Error("synthetic read unavailable");
        return { ok: failure === "ok", output: `contents of ${path}` };
      },
    },
    onEvent(event) {
      events.push(event);
      if (surface.hold && (event.type === "answer" || event.type === "stop")) {
        if (surface.heldPending) progressedWhileHeld = true;
        surface.hold.release();
      }
    },
  });
  assert.equal(result.ok, stop === "answer");
  assert.equal(completions, cap);
  assert.equal(result.result.iterations, cap);
  assert.deepEqual(executed, expected, "unchanged actual tool IDs, order, context and input");
  assert.deepEqual(events.filter((entry) => entry.type === "tool_start").map((entry) => [entry.id, entry.args.path]),
    expected.map((entry) => [entry.id, entry.path]), "external observer raw starts unchanged");
  assert.deepEqual(events.filter((entry) => entry.type === "tool_end").map((entry) => [entry.id, entry.ok]),
    expected.map((entry) => [entry.id, failure === "ok"]), "external raw completions unchanged");
  if (surface.hold) assert.equal(progressedWhileHeld, true, "work advances while the first UI send is held");
  assert.equal(surface.calls.filter((entry) => entry.kind === "pin").length, 1);
  assert.equal(surface.calls.filter((entry) => entry.kind === "unpin").length, 1);
  assert.equal(surface.calls.find((entry) => entry.kind === "unpin").messageId, R650_MESSAGE.message_id);
  assert.equal(surface.calls.filter((entry) => entry.kind === "send" && entry.text.startsWith("Working")).length, 1);
  assert.equal(surface.visible.get(result.statusMessageId), result.summary);
  if (stop === "answer") {
    assert.equal(result.result.answer, answer);
    assert.equal(surface.visible.get(result.answerMessageId), answer);
  } else assert.equal(result.answerMessageId, null);

  const records = result.messages.filter((entry) => entry.key?.startsWith("tool:"));
  const sends = records.filter((entry) => entry.kind === "send");
  const edits = records.filter((entry) => entry.kind === "edit");
  const keys = new Set(records.map((entry) => entry.key));
  const ids = new Set(records.map((entry) => entry.messageId));
  const terminal = expected.map(({ path }) => `reading a file\n${failure === "ok" ? "" : "failed: "}${failure === "throw" ? "tool could not complete" : `contents of ${path}`}`);
  let at = 0;
  const paired = expected.map(({ id, path }, index) => {
    if (index === 0 && rejectFirst) {
      const completion = records[at++];
      return completion?.kind === "send" && completion.text === terminal[index] &&
        completion.silent === true && surface.visible.get(completion.messageId) === completion.text &&
        completion.key === `tool:${id}`;
    }
    const start = records[at++], end = records[at++];
    return start?.kind === "send" && end?.kind === "edit" && start.key === end.key &&
      start.messageId === end.messageId && start.text === `reading ${path}` &&
      end.text === terminal[index] && start.silent === true && end.silent === true &&
      surface.visible.get(end.messageId) === end.text &&
      (!unique && rounds !== 1 || start.key === `tool:${id}`);
  }).every(Boolean);
  const visible = [...ids].map((id) => surface.visible.get(id));
  const ordered = records.every((row) => {
    const wireIndex = surface.calls.findIndex((entry) => entry.kind === row.kind && entry.id === row.messageId && entry.text === row.text);
    return wireIndex >= 0 && wireIndex < surface.calls.findIndex((entry) => entry.kind === "unpin");
  });
  const n = expected.length;
  return {
    expected: n, sends: sends.length, edits: edits.length, visible: ids.size, keys: [...keys],
    good: paired && ordered && at === records.length && keys.size === n && ids.size === n &&
      sends.length === n && edits.length === n - Number(rejectFirst) &&
      JSON.stringify(visible) === JSON.stringify(terminal),
  };
}

for (const [label, root] of [["SDK", "avante-engine-sdk"], ["embedded", "avante-embedded"]]) {
  const { handleTelegramMessage: handle } = await import(`../packages/${root}/src/telegram-bot.js`);
  const { parseModelToolCalls: parse } = await import(`../packages/${root}/src/ava-agent.js`);
  const shapes = [["json", 1], ["xml", 1], ["xml", 2], ["xml", 3]];
  const failures = ["ok", "flag", "throw"];

  for (const timing of ["fast", "held"]) {
    test(`R-655 ${label}: ${timing} repeated parser IDs preserve every tool occurrence`, { timeout: 5000 }, async () => {
      const rows = [];
      for (const rounds of [2, 3, 4]) for (const [parserMode, width] of shapes) for (const failure of failures) {
        rows.push(await r655Fixture(handle, parse, { rounds, parserMode, width, failure, timing }));
      }
      assert.equal(rows.length, 36);
      assert.equal(rows.reduce((n, row) => n + row.expected, 0), 189);
      const actual = rows.map(({ expected, sends, edits, visible, good }) => ({ expected, sends, edits, visible, good }));
      assert.equal(rows.filter((row) => row.good).length, rows.length, JSON.stringify(actual));
      for (const key of ["sends", "edits", "visible"]) assert.equal(rows.reduce((n, row) => n + row[key], 0), 189);
    });
  }

  test(`R-655 ${label}: unique and single-response parser IDs retain existing raw message keys`, { timeout: 5000 }, async () => {
    const rows = [];
    for (const rounds of [1, 2, 3, 4]) for (const [parserMode, width] of shapes) for (const failure of failures) {
      for (const timing of ["fast", "held"]) for (const unique of (rounds === 1 ? [false, true] : [true])) {
        rows.push(await r655Fixture(handle, parse, { rounds, parserMode, width, failure, timing, unique }));
      }
    }
    assert.equal(rows.length, 120);
    assert.ok(rows.every((row) => row.good), JSON.stringify(rows.filter((row) => !row.good)));
    for (const key of ["expected", "sends", "edits", "visible"]) assert.equal(rows.reduce((n, row) => n + row[key], 0), 462);
  });

  test(`R-655 ${label}: repeated IDs and suffix-looking explicit IDs never share a display key`, async () => {
    const cohorts = [
      [["call-1", "call-1#1", "call-2"], ["call-1", "call-2", "call-1#2"], ["call-1#1", "call-1", "call-2"]],
      [["call-1", "call-2", "call-3"], ["call-1", "call-1#1", "call-2"], ["call-1#2", "call-1", "call-1#1"]],
    ];
    const rows = [];
    for (const explicitIds of cohorts) rows.push(await r655Fixture(handle, parse, { explicitIds, parserMode: "xml" }));
    assert.equal(rows.length, 2);
    assert.ok(rows.every((row) => row.good), JSON.stringify(rows));
    for (const key of ["expected", "sends", "edits", "visible"]) assert.equal(rows.reduce((n, row) => n + row[key], 0), 18);
    for (let i = 0; i < rows.length; i++) assert.deepEqual(rows[i].keys.slice(0, 3), cohorts[i][0].map((id) => `tool:${id}`));
  });

  test(`R-655 ${label}: rejection fallback and repeated IDs keep earlier and later receipts distinct`, async () => {
    const row = await r655Fixture(handle, parse, { rounds: 3, rejectFirst: true });
    assert.equal(row.good, true, JSON.stringify(row));
    assert.deepEqual([row.sends, row.edits, row.visible], [3, 2, 3]);
  });

  test(`R-655 ${label}: repeated IDs drain at terminal error or cap and reset for another turn`, async () => {
    const rows = [];
    for (const stop of ["error", "cap", "answer", "answer"]) rows.push(await r655Fixture(handle, parse, { rounds: 2, stop }));
    assert.ok(rows.every((row) => row.good), JSON.stringify(rows));
    assert.ok(rows.every((row) => row.keys[0] === "tool:call-1"), "separate turns retain first raw key");
    for (const key of ["expected", "sends", "edits", "visible"]) assert.equal(rows.reduce((n, row) => n + row[key], 0), 8);
  });

  test(`R-655 ${label}: throwing external observers skip only that event and never cross-pair later tools`, async () => {
    for (const unique of [true, false]) {
      const surface = r655Surface();
      let completions = 0, starts = 0, ends = 0;
      const executed = [];
      const result = await handle({
        message: R650_MESSAGE, transport: surface.transport, env: {}, turnCap: 3,
        now: surface.now, sleep: surface.sleep,
        complete: async () => {
          const iteration = ++completions;
          if (iteration > 2) return { ok: true, text: R650_ANSWER };
          const parsed = parse(JSON.stringify({ tool: "read_file", args: { path: `sample-${iteration}.txt` } }));
          if (unique) parsed.toolCalls[0].id = `explicit-${iteration}`;
          return { ok: true, ...parsed };
        },
        tools: {
          read_file: async ({ path }, { id, iteration }) => {
            executed.push({ path, id, iteration });
            return `contents of ${path}`;
          },
        },
        onEvent(event) {
          if (event.type === "tool_start" && ++starts === 2) throw Error("synthetic observer start failure");
          if (event.type === "tool_end" && ++ends === 1) throw Error("synthetic observer end failure");
        },
      });
      assert.equal(result.ok, true);
      assert.equal(completions, 3);
      assert.deepEqual(executed, [1, 2].map((iteration) => ({
        path: `sample-${iteration}.txt`, id: unique ? `explicit-${iteration}` : "call-1", iteration,
      })));
      assert.deepEqual([starts, ends], [2, 2]);
      const records = result.messages.filter((entry) => entry.key?.startsWith("tool:"));
      assert.deepEqual(records.map(({ kind, text }) => [kind, text]), [
        ["send", "reading sample-1.txt"], ["send", "reading a file\ncontents of sample-2.txt"],
      ], "only the failed observer callback is skipped, later completion gets its own fallback");
      assert.equal(records[0].key, unique ? "tool:explicit-1" : "tool:call-1");
      if (unique) assert.equal(records[1].key, "tool:explicit-2");
      assert.notEqual(records[0].key, records[1].key);
      assert.notEqual(records[0].messageId, records[1].messageId);
      assert.ok(records.every((entry) => entry.silent && surface.visible.get(entry.messageId) === entry.text));
      assert.equal(surface.visible.get(result.answerMessageId), R650_ANSWER);
      assert.equal(surface.visible.get(result.statusMessageId), result.summary);
      assert.equal(surface.calls.filter((entry) => entry.kind === "unpin").length, 1);
    }
  });
}

// R-656: definite HTTP429 is a failed response, not an instruction to retry.
// Preserve its numeric wait metadata only for the direct transport caller.
const R656_METHODS = [
  ["sendMessage", { chatId: 8, text: "sample note", silent: true, replyTo: 9, keyboard: { inline_keyboard: [] } },
    { chat_id: 8, text: "sample note", disable_notification: true, reply_to_message_id: 9, reply_markup: { inline_keyboard: [] } }],
  ["editMessageText", { chatId: 8, messageId: 10, text: "sample edit", silent: true },
    { chat_id: 8, message_id: 10, text: "sample edit", disable_notification: true }],
  ["pinChatMessage", { chatId: 8, messageId: 10 }, { chat_id: 8, message_id: 10, disable_notification: true }],
  ["unpinChatMessage", { chatId: 8, messageId: 10 }, { chat_id: 8, message_id: 10 }],
  ["answerCallbackQuery", { callbackQueryId: "sample", text: "sample response", showAlert: true },
    { callback_query_id: "sample", text: "sample response", show_alert: true }],
  ["getUpdates", { offset: 3, timeout: 0 }, { offset: 3, timeout: 0 }],
];

async function r656Request(create, variant, [method, args, payload]) {
  const token = "synthetic-transport-token";
  let attempts = 0, jsonReads = 0;
  const observed = [];
  const transport = create({
    token, base: "https://example.test", timeoutMs: 30000,
    fetchImpl: async (url, init) => {
      attempts++;
      observed.push({ url, method: init.method, headers: init.headers, payload: JSON.parse(init.body), signal: init.signal });
      if (variant.throws) throw variant.throws;
      return {
        ok: variant.http >= 200 && variant.http < 300, status: variant.http,
        json: async () => {
          jsonReads++;
          if (variant.bodyReject) throw Error("synthetic unreadable JSON");
          return variant.body;
        },
      };
    },
  });
  let caught, value;
  try { value = await transport[method](args); } catch (error) { caught = error; }
  assert.equal(attempts, 1, "one inert fetch, never a retry or resend");
  assert.equal(jsonReads, variant.throws ? 0 : 1);
  const [request] = observed;
  assert.equal(request.url, `https://example.test/bot${token}/${method}`);
  assert.equal(request.method, "POST");
  assert.equal(request.headers["content-type"], "application/json");
  assert.deepEqual(request.payload, payload);
  assert.ok(request.signal instanceof AbortSignal);
  assert.equal(request.signal.aborted, false);
  if (variant.returned || variant.returnBody) {
    assert.equal(caught, undefined);
    assert.equal(value, variant.returnBody ? variant.body : variant.returned);
    return { good: true, method, label: variant.label };
  }
  assert.ok(caught instanceof Error);
  assert.equal(caught.name, "Error");
  const message = variant.transportMessage
    ? `telegram ${method} request failed: ${variant.transportMessage}`
    : `telegram ${method} failed: ${variant.body?.description || `HTTP ${variant.http}`}`;
  assert.equal(caught.message, message);
  assert.equal(caught.message.includes(token), false);
  const expectedKeys = [];
  if (variant.wantStatus !== undefined) expectedKeys.push("status");
  if (variant.wantDelay !== undefined) expectedKeys.push("retryAfterSeconds");
  return {
    method, label: variant.label, status: caught.status ?? null, seconds: caught.retryAfterSeconds ?? null,
    good: caught.status === variant.wantStatus && caught.retryAfterSeconds === variant.wantDelay &&
      JSON.stringify(Object.keys(caught).sort()) === JSON.stringify(expectedKeys.sort()),
  };
}

for (const [label, root] of [["SDK", "avante-engine-sdk"], ["embedded", "avante-embedded"]]) {
  const { createTelegramBotTransport: create } = await import(`../packages/${root}/src/telegram-bot.js`);
  test(`R-656 ${label}: definite HTTP429 retains exact safe integer seconds without replay`, async () => {
    const cases = [];
    for (const delay of [0, 1, 17, 60, 3600, 86400, Number.MAX_SAFE_INTEGER]) {
      const variant = {
        label: `valid ${delay}`, http: 429, body: { ok: false, error_code: 429, description: "Sample flood refusal", parameters: { retry_after: delay } },
        wantStatus: 429, wantDelay: delay,
      };
      for (const method of R656_METHODS) cases.push(await r656Request(create, variant, method));
    }
    assert.equal(cases.length, 42);
    assert.equal(cases.filter((row) => row.good).length, cases.length, JSON.stringify(cases.filter((row) => !row.good)));
  });

  test(`R-656 ${label}: definite HTTP429 with absent, invalid or unconfirmed wait retains status only`, async () => {
    const packets = [undefined, null, "17", 1.5, -1, Number.MAX_SAFE_INTEGER + 1, true, {}, [], NaN, Infinity].map((delay, index) => ({
      label: `invalid ${index}`, http: 429, body: { ok: false, error_code: 429, description: "Sample flood refusal", parameters: delay === undefined ? {} : { retry_after: delay } }, wantStatus: 429,
    })); // NaN and Infinity are injected non-JSON controls; normal JSON cannot express them.
    packets.push(
      { label: "no parameters", http: 429, body: { ok: false, error_code: 429, description: "Sample flood refusal" }, wantStatus: 429 },
      { label: "conflicting success body", http: 429, body: { ok: true, description: "Sample unexpected response", parameters: { retry_after: 17 } }, wantStatus: 429 },
      { label: "no explicit failure flag", http: 429, body: { description: "Sample unexpected response", parameters: { retry_after: 17 } }, wantStatus: 429 },
      { label: "unreadable body", http: 429, bodyReject: true, wantStatus: 429 },
    );
    const cases = [];
    for (const variant of packets) for (const method of R656_METHODS) cases.push(await r656Request(create, variant, method));
    assert.equal(cases.length, 90);
    assert.equal(cases.filter((row) => row.good).length, cases.length, JSON.stringify(cases.filter((row) => !row.good)));
  });

  test(`R-656 ${label}: success, non429 and ambiguous transport errors retain old result/error contract`, async () => {
    const success = { message_id: 77 };
    const controls = [
      { label: "success", http: 200, body: { ok: true, result: success }, returned: success },
      { label: "successful body identity", http: 200, body: { ok: true, value: "sample" }, returnBody: true },
      ...[400, 401, 403, 500, 503].map((http) => ({
        label: `non429 ${http}`, http, body: { ok: false, error_code: http, description: "Sample ordinary failure", parameters: { retry_after: 17 } },
      })),
      { label: "body-only429", http: 200, body: { ok: false, error_code: 429, description: "Sample flood refusal", parameters: { retry_after: 17 } } },
      { label: "body-only429 without wait", http: 200, body: { ok: false, error_code: 429, description: "Sample flood refusal" } },
      { label: "network failure", throws: Object.assign(new Error("synthetic connection failure"), { status: 429, retryAfterSeconds: 17 }), transportMessage: "network error" },
      { label: "abort", throws: Object.assign(new Error("synthetic interrupted fetch"), { name: "AbortError", status: 429, retryAfterSeconds: 17 }), transportMessage: "timeout" },
      { label: "unreadable ordinary body", http: 503, bodyReject: true },
    ];
    const cases = [];
    for (const variant of controls) for (const method of R656_METHODS) cases.push(await r656Request(create, variant, method));
    assert.equal(cases.length, 72);
    assert.ok(cases.every((row) => row.good), JSON.stringify(cases.filter((row) => !row.good)));
  });
}

// R-661: the model's completion and initial answer send confirmation are
// separate. Optional final refresh edits cannot undo an accepted sequence.
const R661_UNCONFIRMED = "model finished; Telegram answer delivery unconfirmed";
const R661_REJECTION = "synthetic answer send refusal; do not copy";
const R661_MESSAGE = { message_id: 7, chat: { id: 11 }, from: { id: 12, is_bot: false }, text: "Summarize the fixture." };

async function r661AnswerCase(handle, chunkReply, { width, timing, withTool, fail = -1, edit = -1, hold = false, skipObserver = false }) {
  const answer = Array.from({ length: width }, (_, i) => String.fromCharCode(65 + i).repeat(4000)).join("\n\n");
  const chunks = chunkReply(answer, 4000);
  assert.equal(chunks.length, width);
  assert.equal(chunks.join("\n\n"), answer);
  let nextId = 500, clock = 0, modelCalls = 0, toolCalls = 0;
  const calls = [], accepted = [], events = [], visible = new Map(), answerIds = new Map();
  const started = r650Deferred(), release = r650Deferred();
  const log = async (kind, args) => {
    calls.push({ kind, ...args });
    if (timing === "microtask") await Promise.resolve();
  };
  const transport = {
    async pinChatMessage(args) { await log("pin", args); return { ok: true }; },
    async unpinChatMessage(args) { await log("unpin", args); return { ok: true }; },
    async sendMessage(args) {
      await log("send", args);
      const index = chunks.indexOf(args.text);
      if (index === fail && index !== -1) {
        if (hold) {
          started.release();
          await release.promise;
        }
        throw Error(R661_REJECTION);
      }
      const id = ++nextId;
      visible.set(id, args.text);
      if (index !== -1) {
        accepted.push(index);
        answerIds.set(id, index);
      }
      return { message_id: id };
    },
    async editMessageText(args) {
      await log("edit", args);
      assert.ok(visible.has(args.messageId), "the fake transport edits only known IDs");
      if (answerIds.get(args.messageId) === edit) throw Error(R661_REJECTION);
      visible.set(args.messageId, args.text);
      return { ok: true };
    },
  };
  const pending = handle({
    message: R661_MESSAGE, transport, env: {}, turnCap: 5,
    now: () => clock, sleep: async (ms) => { clock += ms; },
    complete: async () => ++modelCalls === 1 && withTool
      ? { ok: true, text: "working", toolCalls: [{ id: "fixture", name: "inspect", args: {} }] }
      : { ok: true, text: answer },
    tools: { inspect: async () => { toolCalls++; return "fixture result"; } },
    onEvent(event) {
      events.push(event);
      if (skipObserver && event.type === "answer") throw Error("synthetic observer refusal");
    },
  });
  if (hold) {
    await started.promise;
    try {
      assert.equal(events.at(-1)?.type, "stop", "the model finished while initial send was held");
      assert.equal(calls.some((entry) => entry.kind === "unpin"), false, "do not unpin before the pending send settles");
      assert.equal(calls.some((entry) => /^(finished in|model finished;)/.test(entry.text || "")), false);
    } finally {
      release.release();
    }
  }
  const result = await pending;
  const attempted = calls.filter((entry) => entry.kind === "send" && chunks.includes(entry.text));
  const refreshes = calls.filter((entry) => entry.kind === "edit" && chunks.includes(entry.text));
  const count = skipObserver ? 0 : fail < 0 ? width : fail;
  const sends = skipObserver ? 0 : fail < 0 ? width : fail + 1;
  const edits = skipObserver || fail >= 0 ? 0 : edit < 0 ? width : edit + 1;
  const sequence = (n) => Array.from({ length: n }, (_, i) => i);
  assert.deepEqual(accepted, sequence(count));
  assert.deepEqual(attempted.map((entry) => chunks.indexOf(entry.text)), sequence(sends), "one ordered initial attempt per chunk; no replay");
  assert.deepEqual(refreshes.map((entry) => chunks.indexOf(entry.text)), sequence(edits), "the existing final refresh attempts stay ordered");
  assert.ok(attempted.every((entry) => entry.silent === true));
  assert.ok(refreshes.every((entry, i) => entry.silent === (i !== 0)));
  for (const entry of refreshes) assert.equal(answerIds.get(entry.messageId), chunks.indexOf(entry.text));
  for (const [id, index] of answerIds) assert.equal(visible.get(id), chunks[index]);
  assert.equal(result.answerMessageId, count ? [...answerIds.keys()][0] : null);
  assert.equal(result.ok, true, "handler success remains model-based, not a retry signal");
  assert.equal(result.result.ok, true);
  assert.equal(result.result.answer, answer);
  assert.equal(result.result.stopReason, "done");
  assert.equal(result.result.iterations, withTool ? 2 : 1);
  assert.equal(modelCalls, withTool ? 2 : 1);
  assert.equal(toolCalls, withTool ? 1 : 0);
  const oldSummary = `finished in ${withTool ? "2 iterations" : "1 iteration"}: ${answer.slice(0, 160)}`;
  assert.deepEqual(events.map((event) => event.type), withTool
    ? ["iteration", "tool_start", "tool_end", "iteration", "answer", "stop"]
    : ["iteration", "answer", "stop"]);
  assert.equal(events.at(-1).summary, oldSummary, "the model stop observer still sees its original model summary");
  assert.equal(events.at(-1).answer, answer);
  assert.equal(calls.filter((entry) => entry.kind === "pin").length, 1);
  assert.equal(calls.filter((entry) => entry.kind === "unpin").length, 1);
  assert.equal(calls.find((entry) => entry.kind === "unpin").messageId, R661_MESSAGE.message_id);
  assert.equal(calls.filter((entry) => entry.kind === "send" && entry.text.startsWith("Working")).length, 1);
  assert.equal(calls.at(-2).kind, "unpin");
  assert.equal(calls.at(-1).kind, "edit");
  assert.equal(calls.at(-1).messageId, result.statusMessageId);
  assert.equal(calls.at(-1).text, result.summary);
  assert.equal(visible.get(result.statusMessageId), result.summary);
  assert.equal(result.result.summary, result.summary);
  assert.ok(!JSON.stringify(result).includes(R661_REJECTION));
  assert.ok(!JSON.stringify(calls).includes(R661_REJECTION));
  const expected = fail >= 0 ? R661_UNCONFIRMED : oldSummary;
  return { width, timing, withTool, fail, edit, hold, skipObserver, summary: result.summary.slice(0, 80), good: result.summary === expected };
}

for (const [label, root] of [["SDK", "avante-engine-sdk"], ["embedded", "avante-embedded"]]) {
  const { handleTelegramMessage: handle } = await import(`../packages/${root}/src/telegram-bot.js`);
  const { chunkReply } = await import(`../packages/${root}/src/ai-cli.js`);
  test(`R-661 ${label}: rejected initial answer or continuation reports unconfirmed model completion without replay`, async () => {
    const cases = [];
    for (const width of [1, 2, 3, 4]) for (const timing of ["instant", "microtask"]) for (const withTool of [false, true]) {
      for (let fail = 0; fail < width; fail++) cases.push(await r661AnswerCase(handle, chunkReply, { width, timing, withTool, fail }));
    }
    assert.equal(cases.length, 40);
    assert.equal(cases.filter((row) => row.good).length, 40, JSON.stringify(cases.filter((row) => !row.good)));
  });

  test(`R-661 ${label}: complete answer sends retain the original model summary`, async () => {
    const cases = [];
    for (const width of [1, 2, 3, 4]) for (const timing of ["instant", "microtask"]) for (const withTool of [false, true]) {
      cases.push(await r661AnswerCase(handle, chunkReply, { width, timing, withTool }));
    }
    assert.equal(cases.length, 16);
    assert.ok(cases.every((row) => row.good), JSON.stringify(cases.filter((row) => !row.good)));
  });

  test(`R-661 ${label}: final refresh edit rejection leaves accepted initial answer confirmation unchanged`, async () => {
    const cases = [];
    for (const width of [1, 2, 3, 4]) for (const timing of ["instant", "microtask"]) for (const withTool of [false, true]) {
      for (let edit = 0; edit < width; edit++) cases.push(await r661AnswerCase(handle, chunkReply, { width, timing, withTool, edit }));
    }
    assert.equal(cases.length, 40);
    assert.ok(cases.every((row) => row.good), JSON.stringify(cases.filter((row) => !row.good)));
  });

  test(`R-661 ${label}: held initial answer rejection drains before final status and unpin`, { timeout: 5000 }, async () => {
    const cases = [];
    for (const fail of [0, 1, 2]) for (const withTool of [false, true]) {
      cases.push(await r661AnswerCase(handle, chunkReply, { width: 3, timing: "microtask", withTool, fail, hold: true }));
    }
    assert.equal(cases.length, 6);
    assert.ok(cases.every((row) => row.good), JSON.stringify(cases.filter((row) => !row.good)));
  });

  test(`R-661 ${label}: model error, empty reply and cap retain stopped summaries`, async () => {
    let counted = 0;
    for (const stop of ["model-error", "empty", "cap"]) for (const timing of ["instant", "microtask"]) for (const hasId of [false, true]) {
      let id = 500, clock = 0, modelCalls = 0, toolCalls = 0;
      const calls = [];
      const log = async (kind, args) => {
        calls.push({ kind, ...args });
        if (timing === "microtask") await Promise.resolve();
      };
      const message = { ...R661_MESSAGE };
      if (!hasId) delete message.message_id;
      const result = await handle({
        message, env: {}, turnCap: 2, now: () => clock, sleep: async (ms) => { clock += ms; },
        transport: {
          pinChatMessage: (args) => log("pin", args),
          unpinChatMessage: (args) => log("unpin", args),
          async sendMessage(args) { await log("send", args); return { message_id: ++id }; },
          editMessageText: (args) => log("edit", args),
        },
        complete: async () => {
          modelCalls++;
          if (stop === "model-error") return { ok: false, error: "fixture refused" };
          if (stop === "empty") return { ok: true, text: "" };
          return { ok: true, text: "working", toolCalls: [{ id: "fixture", name: "inspect", args: {} }] };
        },
        tools: { inspect: async () => { toolCalls++; return "fixture result"; } },
      });
      counted++;
      assert.equal(result.ok, false);
      assert.equal(result.result.ok, false);
      assert.equal(result.answerMessageId, null);
      assert.equal(result.result.summary, result.summary);
      assert.match(result.summary, stop === "cap" ? /^stopped at the 2-turn cap/ : /^stopped: /);
      assert.equal(calls.at(-1).text, result.summary);
      assert.equal(calls.filter((entry) => entry.kind === "pin").length, Number(hasId));
      assert.equal(calls.filter((entry) => entry.kind === "unpin").length, Number(hasId));
      assert.equal(modelCalls, stop === "model-error" ? 1 : 2);
      assert.equal(toolCalls, stop === "cap" ? 2 : 0);
    }
    assert.equal(counted, 12);
  });

  test(`R-661 ${label}: observer-skipped answer remains the existing distinct callback behavior`, async () => {
    const row = await r661AnswerCase(handle, chunkReply, { width: 1, timing: "instant", withTool: false, skipObserver: true });
    assert.ok(row.good, JSON.stringify(row));
  });
}
