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
  assertNoSilentSwitch,
  createLocalLaneClient,
  lanePickLine,
  localLaneFrom,
  machineChipRow,
  modelPicker,
  pickerEntry,
  probeLocalLane,
  routeJob,
  runOnMachine,
  sendRow,
  validateLocalLanes,
} from "../packages/avante-engine-sdk/src/local-lane.js";
import { pickLane } from "../packages/avante-engine-sdk/src/policy.js";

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
  assert.equal(doc.lanes.length, 1);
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
  const result = await client.ask({ prompt: "hello", pinned: "local-qwen4" });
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
  const picker = modelPicker({ lanes: [LOCAL_LANE_DEFAULT], policy, current: "local-qwen4", effort: "Medium" });
  const local = picker.entries.find((entry) => entry.id === "local-qwen4");
  assert.equal(local.name, "Qwen4 35B A3B (local)");
  assert.equal(local.tag, "local");
  assert.ok(LOCAL_HINTS.includes(local.hint));
  assert.equal(local.effort, "Medium");
  assert.equal(sendRow(local), "Qwen4 35B A3B (local) · local · light · Medium");
  assert.match(picker.sendRow, /local/);
  assert.match(picker.sendRow, /Medium$/);
  const cloud = picker.entries.find((entry) => entry.id === "z-ai/glm-5.4");
  assert.ok(["fast code", "reasoning", "light"].includes(cloud.hint));
  assert.match(cloud.tag, /^cloud/);
  assert.equal(picker.selected, "local-qwen4");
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
    lane: { id: "local-qwen4", name: "Qwen4 35B A3B (local)", type: "local" },
    reasons: ["light chat goes to the light lane"],
  });
  assert.match(localLine, /^Qwen4 35B A3B \(local\) — local — why: light chat/);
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
  assert.equal(chat.hint, "light");
  assert.equal(chat.lanes[0].id, "local-light");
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
