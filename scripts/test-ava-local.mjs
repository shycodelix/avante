#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-local — piece 5: the local model lane and the picker.

   Invariants proved here:
   - the local lane never hangs offline: a probe timeout is bounded and the
     line is `local lane off`, falling through to free lanes at once;
   - a local lane never needs a card or a cloud key;
   - a model the person pinned is never silently swapped for another.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  LOCAL_ANY_KEY,
  LOCAL_DEFAULT_BASE_URL,
  LOCAL_DEFAULT_CONTEXT,
  LOCAL_DEFAULT_MODEL,
  LOCAL_HINTS,
  LOCAL_LANE_DEFAULT,
  LOCAL_LANE_PRESETS,
  assertNoSilentSwitch,
  createLocalLaneClient,
  lanePickLine,
  localLaneFrom,
  machineChipRow,
  machineSelector,
  modelPicker,
  pickerEntry,
  probeLocalLane,
  routeJob,
  runOnMachine,
  sendRow,
  validateLocalLanes,
} from "../packages/avante-engine-sdk/src/local-lane.js";
import { pickLane } from "../packages/avante-engine-sdk/src/policy.js";
import { FULL_ACCESS_DEFAULT, fullAccessFromEnv, fullAccessSwitch } from "../packages/avante-engine-sdk/src/full-access.js";
import { desktopView } from "../packages/avante-engine-sdk/src/ava-desktop.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const okTransport = async (request) => {
  if (request.url.endsWith("/models")) return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
  return { status: 200, json: { model: LOCAL_DEFAULT_MODEL, choices: [{ message: { content: "local answer" } }] } };
};

test("a local lane has provider type local and every field with documented defaults", () => {
  const doc = validateLocalLanes(JSON.parse(readFileSync(new URL("../registry/local-lanes.json", import.meta.url), "utf8")));
  assert.equal(doc.lanes.length, 4);
  assert.equal(LOCAL_LANE_PRESETS.length, 4);
  assert.deepEqual(doc.lanes.map((row) => row.id), LOCAL_LANE_PRESETS.map((row) => row.id));
  assert.deepEqual(doc.lanes.map((row) => row.name), [
    "Qwen4 Basalt (local)",
    "Qwen4 Light (local)",
    "Qwen4 X-High (local)",
    "Qwen4 Uncensored (local)",
  ]);
  assert.equal(doc.lanes.find((row) => row.id === "local-qwen4-basalt").hint, "fast code");
  assert.equal(doc.lanes.find((row) => row.id === "local-qwen4-xhigh").effort, "High");
  const lane = doc.lanes[0];
  assert.equal(lane.type, "local");
  assert.equal(lane.baseUrl, "http://127.0.0.1:8091/v1");
  assert.equal(lane.baseUrl, LOCAL_DEFAULT_BASE_URL);
  assert.equal(lane.model, "Qwen4-35B-A3B");
  assert.equal(lane.model, LOCAL_DEFAULT_MODEL);
  assert.equal(lane.contextLength, 32768);
  assert.equal(lane.contextLength, LOCAL_DEFAULT_CONTEXT);
  assert.equal(lane.vision, false);
  assert.equal(lane.apiKey, "local");
  assert.equal(LOCAL_ANY_KEY, "local");
  assert.equal(localLaneFrom({}).type, "local");
  assert.equal(localLaneFrom({ vision: true, apiKey: "anything" }).vision, true);
  assert.equal(localLaneFrom({ apiKey: "anything" }).apiKey, "anything", "any key text is accepted");
  assert.throws(() => validateLocalLanes({ lanes: [{ ...lane, type: "cloud" }] }), /provider type must be "local"/);
  assert.throws(() => validateLocalLanes({ lanes: [{ ...lane, baseUrl: "https://api.example.com/v1" }] }), /localhost/);
  assert.deepEqual([...LOCAL_HINTS], ["light", "reasoning", "fast code"]);
  assert.equal(LOCAL_LANE_DEFAULT.vision, false);
});

test("the health probe is GET /v1/models, and a failed or stuck probe says local lane off", async () => {
  let seen = null;
  const good = await probeLocalLane(LOCAL_LANE_DEFAULT, {
    transport: async (request) => {
      seen = request;
      return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
    },
  });
  assert.equal(good.ok, true);
  assert.equal(seen.method, "GET");
  assert.equal(seen.url, "http://127.0.0.1:8091/v1/models");
  assert.equal(seen.headers.authorization, "Bearer local");

  const down = await probeLocalLane(LOCAL_LANE_DEFAULT, { transport: async () => { throw new Error("connect ECONNREFUSED"); } });
  assert.equal(down.ok, false);
  assert.equal(down.line, "local lane off");

  const started = Date.now();
  const stuck = await probeLocalLane(LOCAL_LANE_DEFAULT, { transport: () => new Promise(() => {}), timeoutMs: 30 });
  assert.equal(stuck.ok, false);
  assert.equal(stuck.line, "local lane off");
  assert.ok(Date.now() - started < 1000, "a stuck probe is cut off by its timeout");
});

test("the local lane never needs a card or cloud key, and runs on the person's own computer", async () => {
  let requestBody = null;
  const client = createLocalLaneClient({ lanes: [localLaneFrom({ apiKey: "" })], transport: okTransport });
  assert.equal(client.lanes[0].apiKey, "local", "an empty key falls back to any text");
  const direct = createLocalLaneClient({
    lanes: [localLaneFrom()],
    transport: async (request) => {
      if (request.url.endsWith("/models")) return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
      requestBody = JSON.parse(request.body);
      return { status: 200, json: { model: LOCAL_DEFAULT_MODEL, choices: [{ message: { content: "ok" } }] } };
    },
  });
  const answer = await direct.ask({ prompt: "hi" });
  assert.equal(answer.ok, true);
  assert.equal(answer.local, true);
  assert.match(answer.runsOn, /person's own computer/);
  assert.equal(answer.lane.type, "local");
  assert.equal(requestBody.model, LOCAL_DEFAULT_MODEL);
  assert.ok(!("instructions" in requestBody));
  void client;
});

test("when the local lane is off it says local lane off and falls through to free lanes at once", async () => {
  const calls = [];
  const fallback = async (request) => {
    calls.push(request);
    return { ok: true, text: "free lane answer", line: "free lane glm" };
  };
  const client = createLocalLaneClient({
    lanes: [localLaneFrom()],
    transport: async () => { throw new Error("ECONNREFUSED"); },
    timeoutMs: 30,
    fallback,
  });
  const started = Date.now();
  const result = await client.ask({ prompt: "hello", pinned: LOCAL_LANE_DEFAULT.id });
  assert.equal(result.fellThrough, true);
  assert.equal(result.localLine, "local lane off");
  assert.match(result.line, /^local lane off; free lane glm/);
  assert.equal(result.text, "free lane answer");
  assert.equal(calls.length, 1, "fell through once, no retry loop");
  assert.ok(Date.now() - started < 1000);

  const noFallback = createLocalLaneClient({ lanes: [localLaneFrom()], transport: async () => { throw new Error("down"); }, timeoutMs: 20 });
  const off = await noFallback.ask({ prompt: "hello" });
  assert.equal(off.ok, false);
  assert.equal(off.line, "local lane off");
  assert.equal(off.code, "local_lane_off");
});

test("one transient local completion failure is retried once before any fallback", async () => {
  let posts = 0;
  let fallbackCalls = 0;
  const client = createLocalLaneClient({
    lanes: [localLaneFrom()],
    transport: async (request) => {
      if (request.url.endsWith("/models")) return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
      posts += 1;
      if (posts === 1) return { status: 503, text: "busy", json: {} };
      return { status: 200, json: { model: LOCAL_DEFAULT_MODEL, choices: [{ message: { content: "local retry answer" } }] } };
    },
    fallback: async () => { fallbackCalls += 1; return { ok: true, text: "free" }; },
  });
  const result = await client.ask({ prompt: "hello", pinned: LOCAL_LANE_DEFAULT.id });
  assert.equal(result.ok, true);
  assert.equal(result.local, true);
  assert.equal(result.text, "local retry answer");
  assert.equal(posts, 2, "one retry, then the local lane answered");
  assert.equal(fallbackCalls, 0, "no cloud fallback when the retry succeeded");
  let bad = 0;
  const noRetry = createLocalLaneClient({
    lanes: [localLaneFrom()],
    transport: async (request) => {
      if (request.url.endsWith("/models")) return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
      bad += 1;
      return { status: 400, text: "bad", json: {} };
    },
  });
  const off = await noRetry.ask({ prompt: "hello" });
  assert.equal(off.ok, false);
  assert.equal(off.line, "local lane off");
  assert.equal(bad, 1, "a 4xx is not retried");
});

test("property: an offline local lane never hangs and always falls through once", async () => {
  const rng = seeded(123);
  for (let i = 0; i < 50; i += 1) {
    const delay = Math.floor(rng() * 25);
    let fallbackCalls = 0;
    const client = createLocalLaneClient({
      lanes: [localLaneFrom()],
      timeoutMs: 25,
      transport: () => new Promise((_, reject) => setTimeout(() => reject(new Error(`down-${i}`)), delay)),
      fallback: async () => { fallbackCalls += 1; return { ok: true, text: "free", line: "free" }; },
    });
    const started = Date.now();
    const result = await client.ask({ prompt: "hi" });
    assert.equal(result.localLine, "local lane off");
    assert.equal(result.fellThrough, true);
    assert.equal(fallbackCalls, 1);
    assert.ok(Date.now() - started < 1000);
  }
});

test("the model picker shows name, local tag, use hint and an effort on the send row", () => {
  const policy = JSON.parse(readFileSync(new URL("../registry/models.json", import.meta.url), "utf8"));
  const picker = modelPicker({ lanes: [LOCAL_LANE_DEFAULT], policy, current: LOCAL_LANE_DEFAULT.id, effort: "Medium" });
  const local = picker.entries.find((entry) => entry.id === LOCAL_LANE_DEFAULT.id);
  assert.equal(local.name, "Qwen4 Basalt (local)");
  assert.equal(local.tag, "local");
  assert.ok(LOCAL_HINTS.includes(local.hint));
  assert.equal(local.effort, "Medium");
  assert.equal(sendRow(local), "Qwen4 Basalt (local) · local · fast code · Medium");
  assert.match(local.why, /person's own computer/);
  assert.match(picker.selectedWhy, /person's own computer/);
  assert.match(picker.sendRow, /local/);
  assert.match(picker.sendRow, /Medium$/);
  const cloud = picker.entries.find((entry) => entry.id === "z-ai/glm-5.4");
  assert.match(cloud.why, /fills the code-lead job/);
  assert.ok(["fast code", "reasoning", "light"].includes(cloud.hint));
  assert.match(cloud.tag, /^cloud/);
  assert.equal(picker.selected, "local-qwen4-basalt");
  assert.ok(picker.lines.some((line) => line.includes("*") && line.includes("local")));
  assert.equal(pickerEntry(LOCAL_LANE_DEFAULT).tag, "local");
});

test("the Ava lane picker shows lane name, local or cloud, and why it was picked", () => {
  const policy = JSON.parse(readFileSync(new URL("../registry/models.json", import.meta.url), "utf8"));
  const cloudPick = pickLane(policy, { prompt: "fix src/a.js", mode: "budget" });
  const cloudLine = lanePickLine(cloudPick);
  assert.match(cloudLine, /cloud/);
  assert.match(cloudLine, /why: /);
  assert.match(cloudLine, /code-lead/);
  const localLine = lanePickLine({
    ok: true,
    lane: { id: "local-qwen4-basalt", name: "Qwen4 Basalt (local)", type: "local" },
    reasons: ["light chat goes to the fast code lane"],
  });
  assert.match(localLine, /^Qwen4 Basalt \(local\) — local — why: light chat/);
  assert.match(lanePickLine({ ok: false, reason: "no lane" }), /^lane: none/);
});

test("a model the person pinned is never silently swapped", () => {
  const ok = assertNoSilentSwitch({ pinned: "local-qwen4", resolved: "local-qwen4" });
  assert.equal(ok.ok, true);
  const switched = assertNoSilentSwitch({ pinned: "local-qwen4", resolved: "z-ai/glm-5.4" });
  assert.equal(switched.ok, false);
  assert.equal(switched.code, "model_switched");
  assert.match(switched.line, /nothing|not swapped/);
});

test("property: a pinned local lane either answers as itself or refuses, never another model", async () => {
  const rng = seeded(321);
  for (let i = 0; i < 60; i += 1) {
    const lanes = [localLaneFrom({ id: `local-${i}`, model: `model-${i}` })];
    const up = rng() < 0.5;
    const client = createLocalLaneClient({
      lanes,
      timeoutMs: 20,
      transport: up
        ? async (request) => request.url.endsWith("/models")
          ? { status: 200, json: { data: [{ id: `model-${i}` }] } }
          : { status: 200, json: { model: `model-${i}`, choices: [{ message: { content: `answer-${i}` } }] } }
        : async () => { throw new Error("offline"); },
      fallback: async () => ({ ok: true, text: "free", line: "free" }),
    });
    const result = await client.ask({ prompt: "hello", pinned: `local-${i}` });
    if (result.ok && result.local) assert.equal(result.lane.id, `local-${i}`);
    if (result.fellThrough) assert.equal(result.localLine, "local lane off");
    const unknown = await client.ask({ prompt: "hello", pinned: "not-a-lane" });
    assert.equal(unknown.ok, false);
    assert.match(unknown.line, /nothing else was swapped in/);
  }
});

test("job routing: light chat and small edits to the light lane, coding and complex to coding lanes", () => {
  const lanes = [
    localLaneFrom({ id: "local-code", hint: "fast code" }),
    localLaneFrom({ id: "local-think", hint: "reasoning" }),
    localLaneFrom({ id: "local-light", hint: "light" }),
  ];
  const chat = routeJob("what is the status of the night run?", { lanes });
  assert.equal(chat.kind, "light");
  assert.equal(chat.hint, "fast code");
  assert.equal(chat.lanes[0].id, "local-code");
  const typo = routeJob("fix the typo in README.md", { lanes });
  assert.equal(typo.kind, "light");
  const code = routeJob("refactor src/router.js and src/app.js and fix the failing tests", { lanes });
  assert.equal(code.kind, "coding");
  assert.equal(code.hint, "fast code");
  assert.equal(code.lanes[0].id, "local-code");
  const deep = routeJob("design the architecture for the whole repo and explain why", { lanes });
  assert.equal(deep.kind, "coding");
  assert.deepEqual(deep.order, ["fast code", "reasoning", "light"]);
  assert.match(code.line, /coding work goes to the fast code lane/);
});

test("the machine chip row says This computer, and a disconnected computer says so and does not pretend", async () => {
  const row = machineChipRow({ machines: [
    { id: "laptop", name: "Travel laptop", connected: false },
    { id: "this", name: "This computer", connected: true, thisComputer: true },
  ], selected: "this" });
  assert.equal(row.chips[0].label, "This computer");
  assert.equal(row.chips[0].selected, true);
  assert.equal(row.row, "This computer · Travel laptop (disconnected)");
  assert.match(row.line, /Travel laptop — disconnected; commands cannot run there/);
  let ran = false;
  const result = await runOnMachine({ id: "laptop", name: "Travel laptop", connected: false }, async () => { ran = true; return "nope"; });
  assert.equal(result.ok, false);
  assert.equal(result.ran, false);
  assert.equal(ran, false, "a disconnected machine never runs the command");
  assert.match(result.line, /disconnected; the command did not run/);
  const good = await runOnMachine({ id: "this", name: "This computer", connected: true }, async () => "ok");
  assert.equal(good.ok, true);
  assert.equal(good.result, "ok");
});

test("the picker lists all four local lanes and the chosen Basalt lane says why", () => {
  const doc = validateLocalLanes(JSON.parse(readFileSync(new URL("../registry/local-lanes.json", import.meta.url), "utf8")));
  const policy = JSON.parse(readFileSync(new URL("../registry/models.json", import.meta.url), "utf8"));
  const picker = modelPicker({ lanes: doc.lanes, policy, current: "local-qwen4-basalt", effort: "Medium" });
  const localEntries = picker.entries.filter((entry) => entry.tag === "local");
  assert.deepEqual(localEntries.map((entry) => entry.name), [
    "Qwen4 Basalt (local)",
    "Qwen4 Light (local)",
    "Qwen4 X-High (local)",
    "Qwen4 Uncensored (local)",
  ]);
  assert.equal(picker.selected, "local-qwen4-basalt");
  assert.match(picker.selectedWhy, /person's own computer/);
  assert.match(picker.sendRow, /^Qwen4 Basalt \(local\) · local · fast code · Medium$/);
  assert.ok(picker.lines.some((line) => line.startsWith("*") && line.includes("Basalt") && line.includes("why:")));
  assert.equal(picker.entries.every((entry) => entry.why && entry.effort && entry.hint), true);
  assert.equal(picker.entries.filter((entry) => entry.tag === "local").every((entry) => entry.providerType === "local"), true);
  assert.equal(picker.entries.filter((entry) => entry.tag !== "local").every((entry) => entry.providerType === "cloud"), true);
});

test("invariant: Basalt is the default local lane in the picker and in routing", () => {
  assert.equal(LOCAL_LANE_DEFAULT.id, "local-qwen4-basalt");
  assert.equal(LOCAL_LANE_DEFAULT.name, "Qwen4 Basalt (local)");
  const policy = JSON.parse(readFileSync(new URL("../registry/models.json", import.meta.url), "utf8"));
  const picker = modelPicker({ lanes: LOCAL_LANE_PRESETS, policy });
  assert.equal(picker.selected, "local-qwen4-basalt");
  const light = routeJob("what is the status of the night run?", { lanes: LOCAL_LANE_PRESETS });
  assert.equal(light.kind, "light");
  assert.equal(light.lanes[0].id, "local-qwen4-basalt");
  const coding = routeJob("refactor src/router.js and src/app.js and fix the tests", { lanes: LOCAL_LANE_PRESETS });
  assert.equal(coding.kind, "coding");
  assert.equal(coding.lanes[0].id, "local-qwen4-basalt");
});

test("env example and defaults: full access and pentest builder are approved on by default", () => {
  const text = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(text, /^AVANTE_FULL_ACCESS=1$/m);
  assert.match(text, /^AVANTE_PENTEST_BUILDER=1$/m);
  assert.equal(FULL_ACCESS_DEFAULT, true);
  assert.equal(fullAccessFromEnv({}), true);
  assert.equal(fullAccessFromEnv({ AVANTE_FULL_ACCESS: "1" }), true);
  assert.equal(fullAccessFromEnv({ AVANTE_FULL_ACCESS: "0" }), false);
  assert.equal(fullAccessFromEnv({ AVANTE_FULL_ACCESS: "false" }), false);
});

test("invariant: the full-access switch is on by default, can be turned off, and its status line shows while on", () => {
  const on = fullAccessSwitch();
  assert.equal(on.enabled, true);
  assert.equal(on.enabled, on.default);
  assert.match(on.status, /^Full Access: on/);
  assert.match(on.status, /confirm tap/);
  const off = fullAccessSwitch({ enabled: false });
  assert.equal(off.enabled, false);
  assert.match(off.status, /^Full Access: off/);
  const viewOff = desktopView({ lanes: [], currentModel: "local-qwen4-basalt", fullAccess: false });
  assert.equal(viewOff.fullAccess.enabled, false);
  assert.equal(viewOff.composer.fullAccess.enabled, false);
  assert.equal(/full access on/.test(viewOff.statusBar.line), false);
  const viewDefault = desktopView({ lanes: [], currentModel: "local-qwen4-basalt" });
  assert.equal(viewDefault.fullAccess.enabled, true);
  assert.match(viewDefault.statusBar.line, / · full access on$/);
  assert.match(viewDefault.composer.fullAccess.status, /^Full Access: on/);
});

test("invariant: a disconnected machine is never reported as connected, and the default is this machine only", async () => {
  const solo = machineSelector({});
  assert.equal(solo.default, "this machine only");
  assert.equal(solo.selected, "this");
  assert.equal(solo.chips.length, 1);
  assert.equal(solo.chips[0].label, "This computer");
  assert.equal(solo.chips[0].connected, true);
  assert.match(solo.line, /this machine only/);

  const row = machineSelector({ machines: [
    { id: "this", name: "This computer", connected: true, thisComputer: true },
    { id: "desk", name: "Freebuff Desktop", connected: false },
  ], selected: "desk" });
  const desk = row.chips.find((chip) => chip.id === "desk");
  assert.equal(desk.connected, false);
  assert.match(desk.line, /disconnected; commands cannot run there/);
  assert.match(row.line, /^Freebuff Desktop is disconnected; commands cannot run there$/);
  let ran = false;
  const result = await runOnMachine({ id: "desk", name: "Freebuff Desktop", connected: false }, async () => { ran = true; });
  assert.equal(result.ran, false);
  assert.equal(ran, false);
  const view = desktopView({ lanes: [], currentModel: "local-qwen4-basalt", machines: [{ id: "this", name: "This computer", connected: true, thisComputer: true }] });
  assert.equal(view.machine.chips[0].connected, true);
  assert.match(view.machine.line, /this machine only/);
});

test("property: when every local lane probe fails, health is one local lane off line and never loops", async () => {
  const lanes = LOCAL_LANE_PRESETS.map((row) => localLaneFrom(row));
  for (let i = 0; i < 20; i += 1) {
    let calls = 0;
    const client = createLocalLaneClient({
      lanes,
      timeoutMs: 20,
      transport: () => { calls += 1; return new Promise(() => {}); },
    });
    const started = Date.now();
    const health = await client.health();
    assert.equal(health.ok, false);
    assert.equal(health.line, "local lane off");
    assert.equal(calls, lanes.length, "one probe per lane, no retry loop");
    assert.ok(Date.now() - started < 1000, "health never hangs");
  }
});
