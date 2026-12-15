#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   APINEX free-lane proofs.

   APINEX is an OpenAI-compatible gateway with a free category whose model ids
   start with `free/`. It is one more lane in the FCC router's order, next to
   the OpenRouter free lanes; local models stay last. These tests use a fake
   transport, so no live key and no live request is needed.

   The invariants named here:
   - only free/ model ids are ever sent to APINEX (the paid wallet is never used);
   - the APINEX key never appears in a prompt, body, log line, result or error;
   - a 429 or allowance error moves on once and is cached briefly (no loop);
   - a missing or unreachable APINEX lane never blocks a turn;
   - the model named in the report is the model that answered;
   - the pick order (GLM first for coding, DeepSeek first for quick, GPT 6 Luna
     fallback, Kimi K3 / DeepSeek V4 Pro for hard work, Muse Spark last) holds
     without changing the balanced policy pick.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  createFccClient,
  fccApinexBaseUrl,
  fccApinexGuard,
  fccApinexStatusLine,
  fccMissingKeyLine,
  fccReportLine,
  fccRouteCandidates,
  fccSecretValues,
  validateFccConfig,
} from "../packages/avante-engine-sdk/src/fcc.js";
import { modelListReply, nextLane, pickLane, rankLanes } from "../packages/avante-engine-sdk/src/policy.js";
import { fccEnv } from "./lib/fcc-runtime.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const config = validateFccConfig(JSON.parse(readFileSync(join(ROOT, "registry/fcc.json"), "utf8")));
const registry = JSON.parse(readFileSync(join(ROOT, "registry/models.json"), "utf8"));
const OPENROUTER_SECRET = "sk-or-v1-abcdef0123456789abcdef0123456789";
const APINEX_SECRET = "sk-apx-0123456789abcdef0123456789abcdef";
const APINEX_BASE = "https://apinex.test/v1";
const SECRETS = { openrouter: [OPENROUTER_SECRET] };

function reply(body, status = 200, headers = {}) {
  return { status, headers, json: body, text: JSON.stringify(body) };
}

function messagesReply(text, model) {
  return reply({ model, content: [{ type: "text", text }], usage: { input_tokens: 3, output_tokens: 2 } });
}

function chatReply(text, model) {
  return reply({ model, choices: [{ message: { content: text } }], usage: { prompt_tokens: 3, completion_tokens: 2 } });
}

function fakeTransport(handler) {
  const calls = [];
  const transport = async (request) => {
    calls.push(request);
    return handler(request, calls.length);
  };
  transport.calls = calls;
  return transport;
}

function fakeClock() {
  let clock = 1000;
  return {
    now: () => clock,
    sleep: async (ms) => { clock += ms; },
    advance: (ms) => { clock += ms; },
  };
}

const APINEX_ENV = { APINEX_API_KEY: APINEX_SECRET, APINEX_BASE_URL: APINEX_BASE };

test("order: APINEX and OpenRouter free lanes share the set order, Muse Spark last, local last", () => {
  const coding = config.fallbackOrder.coding;
  assert.deepEqual(coding.slice(0, 2), ["glm-5.3-flash", "apinex-glm-5.3-flash"]);
  assert.deepEqual(coding.slice(2, 4), ["deepseek-v4.1-flash", "apinex-deepseek-v4.1-flash"]);
  assert.equal(coding[4], "deepseek-v4.1-flash-1017");
  assert.deepEqual(coding.slice(5, 7), ["gpt-6-luna", "apinex-gpt-6-luna"]);
  assert.ok(coding.includes("apinex-kimi-k3"));
  assert.ok(coding.includes("apinex-deepseek-v4-pro"));
  assert.equal(coding.at(-1), "apinex-muse-spark");
  assert.equal(config.fallbackOrder.hard[0], "apinex-kimi-k3");
  assert.equal(config.fallbackOrder.hard[1], "apinex-deepseek-v4-pro");
  assert.equal(config.fallbackOrder.quick[0], "deepseek-v4.1-flash");
  assert.equal(config.fallbackOrder.quick[2], "deepseek-v4.1-flash-1017");
  const openDeepseek = config.routes.find((route) => route.id === "deepseek-v4.1-flash");
  assert.equal(openDeepseek.policyModel, "deepseek/deepseek-v4.1-flash-1214");
  assert.equal(openDeepseek.fccModel, "open_router/deepseek/deepseek-v4.1-flash-1214");
  const fallbackDeepseek = config.routes.find((route) => route.id === "deepseek-v4.1-flash-1017");
  assert.equal(fallbackDeepseek.policyModel, "deepseek/deepseek-v4.1-flash-1017");
  assert.equal(fallbackDeepseek.fccModel, "open_router/deepseek/deepseek-v4.1-flash-1017");
  for (const task of ["coding", "quick", "default", "hard"]) {
    assert.equal(config.fallbackOrder[task].at(-1), "apinex-muse-spark", `${task} ends with Muse Spark`);
    for (const local of config.localProviders) assert.equal(config.fallbackOrder[task].includes(local.id), false, `${local.id} stays out of the remote order`);
  }
  for (const route of config.routes.filter((entry) => entry.providerId === "apinex")) {
    assert.ok(route.fccModel.startsWith("free/"), `${route.id} uses a free/ id`);
    assert.ok(route.policyModel.startsWith("free/"), `${route.id} policy id is free/`);
  }
  assert.equal(config.apinex.models.length, 15);
  assert.ok(config.apinex.models.every((model) => model.startsWith("free/")));
  assert.ok(config.apinex.models.includes("free/deepseek-v4.1-flash"));
  assert.equal(config.apinex.models.some((model) => model.includes("1214")), false, "APINEX lists 1017 only; no guessed 1214 id");
  assert.equal(config.apinex.requestsPerMinute, 15);
  assert.ok(config.apinex.allowanceCacheMs > 0 && config.apinex.allowanceCacheMs <= 120000, "allowance cache is short");
  assert.equal(fccApinexBaseUrl(config, {}), "https://api.apinex.bond/v1");
  assert.equal(fccApinexBaseUrl(config, { APINEX_BASE_URL: `${APINEX_BASE}/` }), APINEX_BASE);
  assert.equal(fccRouteCandidates(config, { task: "coding" })[0].id, "glm-5.3-flash");
  assert.equal(fccRouteCandidates(config, { task: "quick" })[0].id, "deepseek-v4.1-flash");
});

test("invariant: the balanced preset and coding/deep defaults stay the same; 1214 takes the quick slot and 1017 stays a fallback", () => {
  const coding = pickLane(registry, { prompt: "fix lib/a.js", mode: "ensemble" });
  assert.equal(coding.lane.id, "z-ai/glm-5.4");
  const quick = pickLane(registry, { prompt: "hello there", mode: "budget" });
  assert.equal(quick.lane.id, "deepseek/deepseek-v4.1-flash-1214");
  const deep = pickLane(registry, { prompt: "explain the architecture of the whole repo", mode: "budget" });
  assert.equal(deep.lane.id, "kimi-k3.1-pro");
  assert.deepEqual(registry.modes.map((mode) => mode.id), ["ensemble", "budget", "manual"]);
  assert.deepEqual(registry.efforts.map((effort) => effort.id), ["Auto", "Low", "Balanced", "High"]);
  const text = rankLanes(registry, { role: "text" }).map((lane) => lane.id);
  assert.deepEqual(text.slice(0, 3), ["deepseek/deepseek-v4.1-flash-1214", "free/deepseek-v4.1-flash", "deepseek/deepseek-v4.1-flash-1017"]);
  assert.equal(nextLane(registry, "free/deepseek-v4.1-flash", { role: "text" }).id, "deepseek/deepseek-v4.1-flash-1017");
  const model = modelListReply(registry);
  for (const id of ["deepseek/deepseek-v4.1-flash-1214", "deepseek/deepseek-v4.1-flash-1017", "free/glm-5.3-flash", "free/deepseek-v4.1-flash", "free/gpt-6-luna", "free/kimi-k3", "free/deepseek-v4-pro-0813", "free/muse-spark-1.3"]) {
    assert.ok(model.includes(id), `/model lists ${id}`);
  }
});

// OpenRouter /api/v1/models ids checked 2026-12-16; APINEX's list is the
// recorded free/ list in registry/fcc.json (live /v1/models returned HTTP 403).
const OPENROUTER_CATALOGUE = new Set([
  "z-ai/glm-5.4",
  "deepseek/deepseek-v4.1-flash-1214",
  "deepseek/deepseek-v4.1-flash-1017",
  "openai/gpt-6-luna",
  "moonshotai/kimi-k3.1-pro",
  "anthropic/claude-opus-5.5",
  "meta/muse-ember-1.1:free",
  "recursive/flint-v1.1:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
]);
const OPENROUTER_ALIAS = {
  "gpt-6-luna": "openai/gpt-6-luna",
  "kimi-k3.1-pro": "moonshotai/kimi-k3.1-pro",
  "claude-opus-5.5": "anthropic/claude-opus-5.5",
};

test("invariant: every registry model id exists in its lane's list or is marked unverified", () => {
  const apinex = new Set(config.apinex.models);
  for (const lane of registry.models) {
    if (lane.id.startsWith("free/")) {
      assert.ok(apinex.has(lane.id) || /unverified/i.test(lane.probed || ""), `${lane.id} is in the APINEX free/ list or marked unverified`);
      continue;
    }
    const catalogueId = OPENROUTER_ALIAS[lane.id] || lane.id;
    assert.ok(
      OPENROUTER_CATALOGUE.has(catalogueId) || /unverified/i.test(lane.probed || "") || lane.verified === false,
      `${catalogueId} is in the OpenRouter model list or marked unverified`,
    );
  }
  assert.ok(registry.models.some((lane) => lane.id === "deepseek/deepseek-v4.1-flash-1214"));
});

test("guard: a non-free APINEX model id is refused before any request is sent", async () => {
  const paid = fccApinexGuard(config, "paid/gpt-6-luna");
  assert.equal(paid.ok, false);
  assert.equal(paid.code, "non_free_model");
  assert.equal(paid.line.split("\n").length, 1);
  assert.match(paid.line, /refused APINEX model paid\/gpt-6-luna/);
  assert.match(paid.line, /free\//);
  assert.match(paid.line, /no request was sent/);
  assert.equal(fccApinexGuard(config, "free/glm-5.3-flash").ok, true);
  assert.equal(fccApinexGuard(config, "").ok, false);

  const bad = structuredClone(config);
  bad.routes.find((route) => route.id === "apinex-glm-5.3-flash").fccModel = "paid/glm-5.3-pro";
  assert.throws(() => validateFccConfig(bad), /APINEX model must start with free\//);
  const badModels = structuredClone(config);
  badModels.apinex.models.push("paid/glm-5.3-pro");
  assert.throws(() => validateFccConfig(badModels), /must start with free\//);

  const guardConfig = structuredClone(config);
  const transport = fakeTransport(() => messagesReply("should not run", "free/glm-5.3-flash"));
  const client = createFccClient({ config: guardConfig, secrets: SECRETS, env: APINEX_ENV, transport, ...fakeClock() });
  client.config.routes.find((route) => route.id === "apinex-glm-5.3-flash").fccModel = "glm-5.3-pro";
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding", model: "glm-5.3-flash" });
  assert.equal(result.ok, true, "the next free lane answers");
  assert.equal(result.lane, "openrouter");
  const apinexCalls = transport.calls.filter((call) => call.url.startsWith(APINEX_BASE));
  assert.equal(apinexCalls.length, 0, "no APINEX request is sent for a non-free id");

  const only = structuredClone(config);
  const refusedTransport = fakeTransport(() => messagesReply("should not run", "free/glm-5.3-flash"));
  const refusedClient = createFccClient({ config: only, secrets: {}, env: APINEX_ENV, transport: refusedTransport, ...fakeClock() });
  refusedClient.config.routes.find((route) => route.id === "apinex-glm-5.3-flash").fccModel = "glm-5.3-pro";
  const refused = await refusedClient.turn({ prompt: "fix src/app.js", task: "coding", model: "apinex-glm-5.3-flash" });
  assert.equal(refused.ok, false);
  assert.equal(refused.code, "non_free_model");
  assert.equal(refused.line.split("\n").length, 1);
  assert.match(refused.line, /refused APINEX model glm-5\.3-pro/);
  assert.equal(refusedTransport.calls.length, 0, "the guard refuses before any request");
});

test("invariant: the APINEX key never appears in a prompt, body, log line, result or error", async () => {
  const transport = fakeTransport((request) => {
    if (request.url.startsWith(APINEX_BASE)) {
      assert.equal(request.headers.authorization, `Bearer ${APINEX_SECRET}`, "Bearer auth is used in the header only");
      assert.equal(request.body.includes(APINEX_SECRET), false, "the key is not in the request body");
      return reply({ error: { message: `bad key ${APINEX_SECRET} allowance` } }, 401);
    }
    assert.equal(request.body.includes(APINEX_SECRET), false, "the key is not in an OpenRouter prompt");
    return reply({ error: { message: `bad key ${APINEX_SECRET}` } }, 401);
  });
  const client = createFccClient({ config, secrets: SECRETS, env: APINEX_ENV, transport, ...fakeClock() });
  const result = await client.turn({ prompt: `use ${APINEX_SECRET} to fix src/app.js`, task: "coding" });
  assert.equal(result.ok, false);
  const seen = JSON.stringify(result);
  assert.equal(seen.includes(APINEX_SECRET), false, "result holds no key");
  assert.equal(result.line.includes(APINEX_SECRET), false, "report line holds no key");
  assert.deepEqual(client.secretLeaks(seen), []);
  assert.ok(fccSecretValues({ ...SECRETS, ...APINEX_ENV }).includes(APINEX_SECRET));
  for (const call of transport.calls) {
    assert.equal(call.url.includes(APINEX_SECRET), false, "the key is not in a URL");
    assert.equal(String(call.body || "").includes(APINEX_SECRET), false, "the key is not in a body");
  }
});

test("allowance: a 429 moves to the next lane once, never retries APINEX, and caches briefly", async () => {
  const clock = fakeClock();
  let apinexAttempts = 0;
  const transport = fakeTransport((request) => {
    const body = request.body ? JSON.parse(request.body) : {};
    if (request.url.startsWith(APINEX_BASE)) {
      apinexAttempts += 1;
      if (body.model === "free/glm-5.3-flash" && apinexAttempts === 1) return reply({ error: { message: "free allowance exhausted" } }, 429);
      if (request.url.endsWith("/chat/completions")) return chatReply("fixed after the cache", body.model);
      return messagesReply("unexpected APINEX model " + body.model, body.model);
    }
    if (body.model === "open_router/z-ai/glm-5.4") return reply({ error: { message: "bad request" } }, 400);
    if (body.model === "open_router/deepseek/deepseek-v4.1-flash-1214") {
      return messagesReply("fixed by deepseek", "open_router/deepseek/deepseek-v4.1-flash-1214");
    }
    return reply({ error: { message: "unexpected" } }, 500);
  });
  const client = createFccClient({ config, secrets: SECRETS, env: APINEX_ENV, transport, now: clock.now, sleep: clock.sleep });
  const first = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(first.ok, true);
  assert.equal(first.route, "deepseek-v4.1-flash");
  assert.equal(first.lane, "openrouter");
  const apinexCalls = transport.calls.filter((call) => call.url.startsWith(APINEX_BASE));
  assert.equal(apinexCalls.length, 1, "APINEX is called once, not retried despite maxAttempts > 1");
  assert.equal(JSON.parse(apinexCalls[0].body).model, "free/glm-5.3-flash");
  assert.deepEqual(first.attempts.map((attempt) => attempt.route), ["glm-5.3-flash", "apinex-glm-5.3-flash", "deepseek-v4.1-flash"]);
  assert.match(first.fallbackLine, /APINEX rate limit\/allowance hit/);
  assert.match(first.fallbackLine, /used deepseek-v4\.1-flash/);
  assert.match(first.line, /^model: open_router\/deepseek\/deepseek-v4\.1-flash-1214/);
  assert.equal(first.line.includes("\n"), false, "the fallback notice is one plain line");
  assert.equal(first.model, "open_router/deepseek/deepseek-v4.1-flash-1214", "the report names the answering model");
  assert.match(fccReportLine(first), /open_router\/deepseek\/deepseek-v4\.1-flash-1214/);

  // Second turn during the cache window: APINEX is skipped with no request.
  const callsBefore = transport.calls.length;
  const second = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(second.ok, true);
  assert.equal(second.route, "deepseek-v4.1-flash");
  assert.equal(transport.calls.filter((call) => call.url.startsWith(APINEX_BASE)).length, 1, "no APINEX retry storm during the cache");
  assert.ok(transport.calls.slice(callsBefore).every((call) => !call.url.startsWith(APINEX_BASE)));
  assert.ok(second.skipped.some((entry) => entry.error === "allowance_cached"));
  assert.match(second.fallbackLine, /APINEX allowance cached/);

  // After the short cache expires, APINEX is tried again.
  clock.advance(config.apinex.allowanceCacheMs + 1);
  const third = await client.turn({ prompt: "fix src/app.js", task: "coding", endpoint: "chat" });
  assert.equal(third.ok, true);
  assert.equal(transport.calls.filter((call) => call.url.startsWith(APINEX_BASE)).length, 2, "APINEX is tried after the cache expires");
});

test("allowance: a non-429 allowance error also falls back once and caches", async () => {
  const clock = fakeClock();
  const transport = fakeTransport((request) => {
    const body = JSON.parse(request.body);
    if (request.url.startsWith(APINEX_BASE)) return reply({ error: { message: "daily free-tier quota reached" } }, 402);
    if (body.model === "open_router/z-ai/glm-5.4") return reply({ error: { message: "down" } }, 400);
    return messagesReply("answer", "open_router/deepseek/deepseek-v4.1-flash-1214");
  });
  const client = createFccClient({ config, secrets: SECRETS, env: APINEX_ENV, transport, now: clock.now, sleep: clock.sleep });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true);
  assert.equal(result.route, "deepseek-v4.1-flash");
  assert.equal(transport.calls.filter((call) => call.url.startsWith(APINEX_BASE)).length, 1);
  assert.match(result.fallbackLine, /APINEX rate limit\/allowance hit/);
});

test("invariant: a missing APINEX key gives one plain line and never blocks a turn", async () => {
  const transport = fakeTransport((request) => {
    assert.equal(request.url.startsWith(APINEX_BASE), false, "no APINEX request without a key");
    return messagesReply("answered", "open_router/z-ai/glm-5.4");
  });
  const client = createFccClient({ config, secrets: SECRETS, env: {}, transport, ...fakeClock() });
  const missing = fccMissingKeyLine(config, config.routes.find((route) => route.id === "apinex-glm-5.3-flash"));
  assert.match(missing, /no APINEX key/);
  assert.match(missing, /key set apinex/);
  assert.equal(missing.split("\n").length, 1);
  const status = await client.apinexStatus();
  assert.equal(status.key, false);
  assert.equal(status.up, false);
  assert.equal(status.line.split("\n").length, 1);
  assert.match(status.line, /apinex: down \(no APINEX key\)/);
  assert.match(status.line, /free\/glm-5\.3-flash/);
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true, "the turn carries on with OpenRouter");
  assert.equal(result.route, "glm-5.3-flash");
  assert.equal(result.lane, "openrouter");
  assert.match(result.fallbackLine, /no APINEX key; used glm-5\.3-flash/);
  assert.equal(transport.calls.length, 1);
  assert.ok(result.skipped.some((entry) => entry.route.startsWith("apinex-") && entry.error === "missing_key"));
});

test("invariant: an unreachable APINEX lane moves on once and never blocks a turn", async () => {
  const transport = fakeTransport((request) => {
    const body = JSON.parse(request.body);
    if (request.url.startsWith(APINEX_BASE)) throw Object.assign(new Error("connect ETIMEDOUT"), { code: "ETIMEDOUT" });
    if (body.model === "open_router/z-ai/glm-5.4") return reply({ error: { message: "down" } }, 400);
    return messagesReply("fixed", "open_router/deepseek/deepseek-v4.1-flash-1214");
  });
  const client = createFccClient({ config, secrets: SECRETS, env: APINEX_ENV, transport, ...fakeClock() });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true);
  assert.equal(result.route, "deepseek-v4.1-flash");
  assert.equal(transport.calls.filter((call) => call.url.startsWith(APINEX_BASE)).length, 1, "an unreachable APINEX lane is not retried");
  assert.equal(result.attempts.find((attempt) => attempt.route === "apinex-glm-5.3-flash").error, "lane_down");
});

test("invariant: 1017 answers when 1214 is down and the APINEX free lane has no key", async () => {
  const oneTry = structuredClone(config);
  oneTry.limits.maxAttemptsPerModel = 1;
  const transport = fakeTransport((request) => {
    const body = JSON.parse(request.body);
    assert.equal(request.url.startsWith(APINEX_BASE), false, "no APINEX request without a key");
    if (body.model === "open_router/deepseek/deepseek-v4.1-flash-1214") return reply({ error: { message: "down" } }, 500);
    if (body.model === "open_router/deepseek/deepseek-v4.1-flash-1017") {
      return messagesReply("1017 fallback", "open_router/deepseek/deepseek-v4.1-flash-1017");
    }
    return reply({ error: { message: "unexpected " + body.model } }, 500);
  });
  const client = createFccClient({ config: oneTry, secrets: SECRETS, env: {}, transport, ...fakeClock() });
  const result = await client.turn({ prompt: "quick typo fix", task: "quick" });
  assert.equal(result.ok, true);
  assert.equal(result.route, "deepseek-v4.1-flash-1017");
  assert.equal(result.model, "open_router/deepseek/deepseek-v4.1-flash-1017");
  assert.deepEqual(result.attempts.map((attempt) => attempt.route), ["deepseek-v4.1-flash", "deepseek-v4.1-flash-1017"]);
  assert.ok(result.skipped.some((entry) => entry.route === "apinex-deepseek-v4.1-flash" && entry.error === "missing_key"));
});

test("apinex-only key: when OpenRouter has no key, the APINEX free lane answers", async () => {
  const transport = fakeTransport((request) => {
    assert.ok(request.url.startsWith(APINEX_BASE), `unexpected non-APINEX URL ${request.url}`);
    assert.equal(request.headers.authorization, `Bearer ${APINEX_SECRET}`);
    const body = JSON.parse(request.body);
    assert.equal(body.model, "free/glm-5.3-flash");
    return messagesReply("apinex answer", "free/glm-5.3-flash");
  });
  const client = createFccClient({ config, secrets: {}, env: APINEX_ENV, transport, ...fakeClock() });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true);
  assert.equal(result.route, "apinex-glm-5.3-flash");
  assert.equal(result.lane, "apinex");
  assert.equal(result.model, "free/glm-5.3-flash");
  assert.equal(transport.calls.length, 1, "missing OpenRouter keys do not stop the APINEX lane");
});

test("status: up/down, the model it would use, and allowance left only when the gateway reports it", async () => {
  const clock = fakeClock();
  const transport = fakeTransport((request) => {
    assert.equal(request.method, "GET");
    assert.equal(request.url, `${APINEX_BASE}/models`);
    assert.equal(request.headers.authorization, `Bearer ${APINEX_SECRET}`);
    if (request.headers.authorization && transport.calls.length === 1) {
      return reply({ data: [{ id: "free/glm-5.3-flash" }] }, 200, { "x-ratelimit-remaining": "42", "x-free-allowance-reset": "soon" });
    }
    return reply({ data: [] }, 200, {});
  });
  const client = createFccClient({ config, secrets: {}, env: APINEX_ENV, transport, now: clock.now, sleep: clock.sleep });
  const up = await client.apinexStatus();
  assert.equal(up.up, true);
  assert.equal(up.model, "free/glm-5.3-flash");
  assert.equal(up.route, "apinex-glm-5.3-flash");
  assert.equal(up.allowance, 42);
  assert.equal(up.line.split("\n").length, 1);
  assert.match(up.line, /^apinex: up/);
  assert.match(up.line, /would use free\/glm-5\.3-flash/);
  assert.match(up.line, /allowance left: 42/);

  const unreported = await client.apinexStatus();
  assert.equal(unreported.allowance, null);
  assert.match(unreported.line, /allowance left: not reported/);

  // `/model` shows the same status line with the APINEX picker lanes.
  const list = modelListReply(registry, { statusLines: [up.line] });
  assert.match(list, /free\/glm-5\.3-flash — code-lead — free/);
  assert.match(list, /apinex: up · would use free\/glm-5\.3-flash · allowance left: 42/);

  // 429 on the status probe marks the lane rate-limited and cached; a second
  // status call within the window does not probe again.
  const limitedTransport = fakeTransport(() => reply({ error: { message: "rate limited" } }, 429, { "x-ratelimit-remaining": "0" }));
  const limitedClient = createFccClient({ config, secrets: {}, env: APINEX_ENV, transport: limitedTransport, now: clock.now, sleep: clock.sleep });
  const limited = await limitedClient.apinexStatus();
  assert.equal(limited.up, true);
  assert.equal(limited.rateLimited, true);
  assert.equal(limited.allowance, 0);
  assert.match(limited.line, /rate\/allowance limited \(cached \d+s\); next lane used/);
  const cached = await limitedClient.apinexStatus();
  assert.equal(limitedTransport.calls.length, 1, "cached status does not retry the gateway");
  assert.equal(cached.rateLimited, true);
  clock.advance(config.apinex.allowanceCacheMs + 1);
  await limitedClient.apinexStatus();
  assert.equal(limitedTransport.calls.length, 2, "status probes again after the short cache");

  const body = await createFccClient({
    config,
    secrets: {},
    env: APINEX_ENV,
    transport: fakeTransport(() => reply({ allowance: { remaining: 7 } }, 200, {})),
    ...fakeClock(),
  }).apinexStatus();
  assert.equal(body.allowance, 7);

  const down = await createFccClient({
    config,
    secrets: {},
    env: APINEX_ENV,
    transport: fakeTransport(() => { throw new Error("ECONNREFUSED"); }),
    ...fakeClock(),
  }).apinexStatus();
  assert.equal(down.up, false);
  assert.match(down.line, /^apinex: down/);
  assert.match(down.line, /the turn continues on the next lane/);
  assert.equal(fccApinexStatusLine({ key: false, model: "free/glm-5.3-flash" }).split("\n").length, 1);
});

test("picker: APINEX status and free lanes show, and local servers stay last", async () => {
  const transport = fakeTransport((request) => {
    if (request.url === `${APINEX_BASE}/models`) {
      return reply({ data: [{ id: "free/glm-5.3-flash" }] }, 200, { "x-ratelimit-remaining": "15" });
    }
    if (request.url.startsWith("http://127.0.0.1")) return { status: 0, error: "down" };
    if (request.url.endsWith("/health")) return reply({ status: "ok" });
    if (request.url.endsWith("/v1/models")) return reply({ data: [{ id: "open_router/z-ai/glm-5.4", owned_by: "open_router" }] });
    return { status: 0, error: "down" };
  });
  const client = createFccClient({ config, secrets: SECRETS, env: APINEX_ENV, transport, ...fakeClock() });
  const picker = await client.picker();
  assert.equal(picker.apinex.up, true);
  assert.equal(picker.apinex.allowance, 15);
  assert.ok(picker.lines.some((line) => line.startsWith("apinex: up")));
  const apinexModel = picker.models.find((model) => model.id === "apinex-glm-5.3-flash");
  assert.equal(apinexModel.where, "apinex");
  assert.equal(apinexModel.available, true);
  const lastRemote = Math.max(...picker.models.map((model) => picker.lines.indexOf(model.line)));
  const firstLocal = Math.min(...picker.local.map((entry) => picker.lines.indexOf(entry.line)));
  assert.ok(firstLocal > lastRemote, "local servers are listed after every remote lane");
});

test("invariant: the paid wallet is never used and the APINEX key never reaches the FCC child", () => {
  const text = readFileSync(join(ROOT, "registry/fcc.json"), "utf8");
  assert.doesNotMatch(text, /\bcard\b|\bpaid wallet\b|\bpaid balance\b/i, "the FCC registry holds no card or balance path");
  assert.ok(config.routes.every((route) => !/paid|opus|claude/i.test(route.fccModel)), "no paid model id is in the route table");
  assert.ok(config.routes.filter((route) => route.providerId === "apinex").every((route) => route.fccModel.startsWith("free/")));
  const env = fccEnv(config, SECRETS, { HOME: "/tmp/fcc-home", APINEX_API_KEY: APINEX_SECRET, APINEX_BASE_URL: APINEX_BASE });
  assert.equal(env.APINEX_API_KEY, undefined, "the APINEX key is not passed to the FCC child");
  assert.equal(JSON.stringify(env).includes(APINEX_SECRET), false);
  assert.equal(env.MODEL, "open_router/z-ai/glm-5.4");
  const fallbacks = JSON.parse(env.MODEL_FALLBACKS).map((entry) => entry.model);
  assert.ok(fallbacks.every((model) => !model.startsWith("free/")), "FCC's own fallback loop does not include APINEX lanes");
  assert.deepEqual(fallbacks, [
    "open_router/deepseek/deepseek-v4.1-flash-1214",
    "open_router/deepseek/deepseek-v4.1-flash-1017",
    "open_router/gpt-6-luna",
    "open_router/meta/muse-ember-1.1:free",
  ]);
});
