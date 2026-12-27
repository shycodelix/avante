#!/usr/bin/env node
/* R-563 (pass 82): the default local-lane transport must use the completion
   turn budget, not the short probe timeout. Every request uses a validated
   loopback base and a mocked fetch; no live traffic is sent. */
import test from "node:test";
import assert from "node:assert/strict";

import {
  LOCAL_DEFAULT_MODEL,
  createLocalLaneClient,
  localLaneFrom,
  probeLocalLane,
  validateLocalLanes,
} from "../packages/avante-engine-sdk/src/local-lane.js";

const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const makeFetch = (delay, calls) => async (url, init = {}) => {
  const href = String(url);
  calls.push({ url: href, method: init.method, headers: init.headers, body: init.body });
  const isProbe = href.endsWith("/models");
  if (!isProbe && delay > 0) {
    await new Promise((resolve, reject) => {
      let timer;
      const onAbort = () => {
        clearTimeout(timer);
        reject(init.signal?.reason || new Error("aborted"));
      };
      timer = setTimeout(() => {
        init.signal?.removeEventListener?.("abort", onAbort);
        resolve();
      }, delay);
      if (init.signal?.aborted) onAbort();
      else init.signal?.addEventListener?.("abort", onAbort, { once: true });
    });
  }
  const body = isProbe
    ? { data: [{ id: LOCAL_DEFAULT_MODEL }] }
    : { model: LOCAL_DEFAULT_MODEL, choices: [{ message: { content: "ok" } }] };
  return { status: 200, async text() { return JSON.stringify(body); } };
};

test("R-563 property: default loopback transport lets a completion use the full turn budget", async () => {
  const originalFetch = globalThis.fetch;
  try {
    const rng = seeded(563);
    const cases = [
      { timeoutMs: 10, delay: 50 },
      { timeoutMs: 12, delay: 70 },
      { timeoutMs: 8, delay: 45 },
    ];
    for (let i = 0; i < 5; i += 1) {
      const timeoutMs = 8 + Math.floor(rng() * 5);
      const delay = Math.floor(timeoutMs * (3 + rng() * 4));
      cases.push({ timeoutMs, delay });
    }
    for (const { timeoutMs, delay } of cases) {
      assert.ok(delay > timeoutMs && delay < timeoutMs * 10, `delay ${delay} sits inside the turn budget for ${timeoutMs}`);
      const calls = [];
      globalThis.fetch = makeFetch(delay, calls);
      const lane = localLaneFrom({ id: "local-r563", baseUrl: "http://127.0.0.1:8091/v1" });
      validateLocalLanes({ lanes: [lane] });
      assert.match(lane.baseUrl, /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/, "validated loopback base");
      const client = createLocalLaneClient({ lanes: [lane], timeoutMs });
      const answer = await client.ask({ prompt: "hi", laneId: "local-r563" });
      assert.equal(answer.ok, true, `timeoutMs=${timeoutMs} delay=${delay} reason=${answer.reason || answer.line}`);
      assert.equal(answer.text, "ok");
      assert.equal(calls.length, 2, "one probe and one completion, no retry");
      assert.equal(calls[0].method, "GET");
      assert.equal(calls[0].url, "http://127.0.0.1:8091/v1/models");
      assert.equal(calls[1].method, "POST");
      assert.equal(calls[1].url, "http://127.0.0.1:8091/v1/chat/completions");
      assert.equal(calls[1].headers["content-type"], "application/json");
      const payload = JSON.parse(calls[1].body);
      assert.equal(payload.model, lane.model);
      assert.equal(payload.stream, false);
      assert.deepEqual(payload.messages, [{ role: "user", content: "hi" }]);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("R-563 invariant: probe and completion timeouts keep their exact messages and transient retry bounds", async () => {
  const lane = localLaneFrom({ id: "local-r563", baseUrl: "http://localhost:8080/v1" });
  validateLocalLanes({ lanes: [lane] });
  const probe = await probeLocalLane(lane, { transport: () => new Promise(() => {}), timeoutMs: 8 });
  assert.equal(probe.ok, false);
  assert.equal(probe.reason, "local lane probe timed out after 8ms");

  const calls = [];
  const client = createLocalLaneClient({
    lanes: [lane],
    timeoutMs: 5,
    transport: async (request) => {
      calls.push({ method: request.method, url: request.url, body: request.body });
      if (request.method === "GET") return { status: 200, json: { data: [{ id: lane.model }] } };
      return new Promise(() => {});
    },
  });
  const answer = await client.ask({ prompt: "hi", laneId: "local-r563" });
  assert.equal(answer.ok, false);
  assert.equal(answer.code, "local_lane_off");
  assert.equal(answer.reason, "local lane turn timed out after 50ms");
  assert.equal(calls.length, 2, "a timeout is not a transient retry");
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url, "http://localhost:8080/v1/models");
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].url, "http://localhost:8080/v1/chat/completions");
  assert.equal(JSON.parse(calls[1].body).model, lane.model);
});
