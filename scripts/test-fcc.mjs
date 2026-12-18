#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The proofs for the Free Claude Code router.

   Each test names the rule it holds. No live FCC process is needed: a fake
   transport stands in for the router, so a down provider, a missing key and a
   redacted error are all exercised here. The live start is reported separately
   from the doctor report; a plain Linux box uses Python 3.12 without torch.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  classifyFccTask, createFccClient, createFccLimiter, fccEndpointRequest,
  fccFreeGuard, fccMissingKeyLine, fccParseResponse, fccReportLine, fccRouteCandidates, fccSecretValues,
  validateFccConfig,
} from "../packages/avante-engine-sdk/src/fcc.js";
import { createFccSecretStore } from "./lib/fcc-secret-store.mjs";
import { fccDoctor, fccEnv, fccPaths, fccStatus } from "./lib/fcc-runtime.mjs";
import { transcribeVoiceNote } from "./lib/fcc-voice.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const config = validateFccConfig(JSON.parse(readFileSync(join(ROOT, "registry/fcc.json"), "utf8")));
const SECRET = "sk-or-v1-abcdef0123456789abcdef0123456789";
const SECRETS = { openrouter: [SECRET] };

function reply(body, status = 200) {
  return { status, headers: {}, json: body, text: JSON.stringify(body) };
}

function messagesReply(text, model = "open_router/z-ai/glm-5.4") {
  return reply({ model, content: [{ type: "text", text }], usage: { input_tokens: 3, output_tokens: 2 } });
}

function fastClock() {
  let clock = 0;
  return { now: () => clock, sleep: async (ms) => { clock += ms; } };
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

test("config: the fallback order is data and keeps every free lane", () => {
  assert.deepEqual(config.fallbackOrder.coding, [
    "glm-5.3-flash", "deepseek-v4.1-flash", "gpt-6-luna", "muse-ember",
  ]);
  assert.deepEqual(config.fallbackOrder.quick, [
    "deepseek-v4.1-flash", "glm-5.3-flash", "gpt-6-luna", "muse-ember",
  ]);
  assert.deepEqual(config.fallbackOrder.default, [
    "deepseek-v4.1-flash", "gpt-6-luna", "glm-5.3-flash", "muse-ember",
  ]);
  assert.deepEqual(config.fallbackOrder.hard, [
    "glm-5.3-flash", "deepseek-v4.1-flash", "gpt-6-luna", "muse-ember",
  ]);
  assert.equal(config.fallbackOrder.quick[0], "deepseek-v4.1-flash");
  assert.equal(config.fallbackOrder.coding.at(-1), "muse-ember");
  assert.equal(config.fallbackOrder.hard[0], "glm-5.3-flash");
  assert.equal(config.service.host, "127.0.0.1");
  assert.equal(config.service.port, 8082);
  assert.equal(config.routes.length, 4);
  for (const route of config.routes) {
    assert.match(route.hint, /strong|fast|cheap|local/);
    assert.equal(route.tier, "free");
  }
});

test("config: a bad order or a non-loopback host is refused", () => {
  const badHost = structuredClone(config);
  badHost.service.host = "0.0.0.0";
  assert.throws(() => validateFccConfig(badHost), /loopback/);
  const badOrder = structuredClone(config);
  badOrder.fallbackOrder.coding = ["muse-ember", "glm-5.3-flash"];
  assert.throws(() => validateFccConfig(badOrder), /GLM|Muse/);
  const paid = structuredClone(config);
  paid.routes[0].tier = "paid";
  assert.throws(() => validateFccConfig(paid), /free route/);
});

test("invariant: the balanced preset is never changed by this module", () => {
  const models = JSON.parse(readFileSync(join(ROOT, "registry/models.json"), "utf8"));
  const before = JSON.stringify(models);
  const source = readFileSync(join(ROOT, "packages/avante-engine-sdk/src/fcc.js"), "utf8");
  assert.ok(models.efforts?.some((effort) => effort.id === "Balanced"), "registry/models.json has the Balanced effort");
  assert.ok(models.modes?.some((mode) => mode.id === "ensemble"), "the ensemble mode is the balanced default");
  assert.doesNotMatch(source, /from "node:fs"|writeFileSync|readFileSync/, "the router client never reads or writes the model policy");
  const candidates = fccRouteCandidates(config, { task: "coding" });
  assert.equal(candidates[0].id, "glm-5.3-flash");
  assert.equal(JSON.stringify(models), before);
});

test("invariant: FCC is the default lane, every route is free, and a non-free route is refused before a request", async () => {
  assert.ok(config.routes.every((route) => route.tier === "free"));
  assert.ok(fccRouteCandidates(config, { task: "coding" }).every((route) => route.tier === "free"));
  assert.equal(fccFreeGuard(config, "glm-5.3-flash").ok, true);
  const unknown = fccFreeGuard(config, "not-a-route");
  assert.equal(unknown.ok, false);
  assert.match(unknown.line, /not a free route/);
  const paid = structuredClone(config);
  paid.routes[0].tier = "paid";
  const refused = fccFreeGuard(paid, "glm-5.3-flash");
  assert.equal(refused.ok, false);
  assert.match(refused.line, /only free routes are allowed/);
  const transport = fakeTransport(() => messagesReply("should not run"));
  const client = createFccClient({ config, secrets: {}, env: {}, transport, ...fastClock() });
  const turn = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(turn.ok, false);
  assert.equal(turn.code, "missing_key");
  assert.match(turn.line, /no OpenRouter key/);
  assert.equal(transport.calls.length, 0, "the default lane sends no request without a key");
  const keyed = createFccClient({ config, secrets: SECRETS, transport: fakeTransport(() => messagesReply("ok")), ...fastClock() });
  const answered = await keyed.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(answered.ok, true);
  assert.equal(answered.lane, "openrouter");
});

test("invariant: the removed lane name does not appear in any active tracked source", () => {
  const word = ["api", "nex"].join("");
  let hits = [];
  try {
    // Historical records (vendor trees, published patch sets) and docs that
    // state the lane was dropped are not active engine/config code. This repo
    // never edits vendor/, and old patch sets are immutable history.
    hits = execFileSync("git", ["grep", "-il", word, "--", ".", ":!vendor", ":!patches", ":!docs", ":!packages/avante-embedded/docs"], {
      cwd: ROOT,
      encoding: "utf8",
    }).trim().split("\n").filter(Boolean);
  } catch (error) {
    if (error.status !== 1) throw error;
  }
  if (existsSync(join(ROOT, ".env.example")) && readFileSync(join(ROOT, ".env.example"), "utf8").toLowerCase().includes(word)) {
    hits.push(".env.example");
  }
  assert.deepEqual(hits, []);
});

test("runtime: env provider keys reach the FCC client and child without storing them", async () => {
  const env = { HOME: "/tmp/fcc-home", OPENROUTER_API_KEY: SECRET };
  const childEnv = fccEnv(config, {}, env);
  assert.equal(childEnv.OPENROUTER_API_KEY, SECRET);
  assert.equal(childEnv.VOICE_NOTE_ENABLED, "false");
  assert.equal(childEnv.UV_PYTHON, "3.12");
  const transport = fakeTransport(() => messagesReply("ok", "open_router/z-ai/glm-5.4"));
  const client = createFccClient({ config, secrets: {}, env, transport, ...fastClock() });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true);
  assert.equal(transport.calls.length, 1);
  assert.equal(JSON.stringify(result).includes(SECRET), false);
  const arrayTransport = fakeTransport(() => messagesReply("ok", "open_router/z-ai/glm-5.4"));
  const arrayClient = createFccClient({ config, secrets: {}, env: { ...env, OPENROUTER_API_KEY: JSON.stringify([SECRET]) }, transport: arrayTransport, ...fastClock() });
  const arrayResult = await arrayClient.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(arrayResult.ok, true);
});

test("config: FCC pins Python 3.12 and torch stays in the optional voice_local extra", () => {
  const pyproject = readFileSync(join(ROOT, "vendor/free-claude-code/pyproject.toml"), "utf8");
  assert.match(pyproject, /requires-python\s*=\s*">=3\.12,<3\.13"/);
  assert.equal(readFileSync(join(ROOT, "vendor/free-claude-code/.python-version"), "utf8").trim(), "3.12");
  assert.equal(readFileSync(join(ROOT, ".python-version"), "utf8").trim(), "3.12");
  const [mainDeps, extraDeps] = pyproject.split("[project.optional-dependencies]");
  assert.doesNotMatch(mainDeps, /torch/, "torch is not a core dependency");
  assert.match(extraDeps || "", /voice_local\s*=\s*\[[\s\S]*torch/);
  const env = fccEnv(config, SECRETS, { HOME: "/tmp/fcc-home" });
  assert.equal(env.VOICE_NOTE_ENABLED, "false");
  assert.equal(env.UV_PYTHON, "3.12");
  assert.match(readFileSync(join(ROOT, "scripts/lib/fcc-voice.mjs"), "utf8"), /Python 3\.12/);
});

test("doctor: prints uv, python, deps, router port and one health result", async () => {
  const dir = mkdtempSync(join(tmpdir(), "fcc-doctor-"));
  try {
    const bin = join(dir, "vendor/free-claude-code/.venv/bin");
    mkdirSync(bin, { recursive: true });
    const python = join(bin, "python");
    writeFileSync(python, "");
    const spawnImpl = (cmd, args) => {
      if (cmd === "uv" && args[0] === "--version") return { status: 0, stdout: "uv 0.13.15\n", stderr: "" };
      if (cmd === python && args[0] === "--version") return { status: 0, stdout: "Python 3.12.3\n", stderr: "" };
      if (cmd === python && args[0] === "-c") return { status: 0, stdout: "torch=False\n", stderr: "" };
      return { status: 1, stdout: "", stderr: "missing" };
    };
    const statusImpl = async () => ({ ok: true, pid: 4321, status: 200, running: true });
    const report = await fccDoctor(config, { root: dir, env: { HOME: dir }, spawnImpl, statusImpl });
    assert.equal(report.ok, true);
    const text = report.lines.join("\n");
    assert.match(text, /^uv: present \(uv 0\.13\.15\)/m);
    assert.match(text, /^python: 3\.12\.3/m);
    assert.match(text, /^deps: resolved .*torch not installed/m);
    assert.match(text, /^router: up at http:\/\/127\.0\.0\.1:8082/m);
    assert.match(text, /^health: HTTP 200 from http:\/\/127\.0\.0\.1:8082\/health/m);
    const down = await fccDoctor(config, {
      root: dir,
      env: { HOME: dir },
      spawnImpl,
      statusImpl: async () => ({ ok: false, running: false, status: 0 }),
    });
    assert.equal(down.ok, false);
    assert.match(down.lines.join("\n"), /^router: down at/m);
    assert.match(down.lines.join("\n"), /^health: no response from/m);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("task: a code prompt is coding, a typo is quick", () => {
  assert.equal(classifyFccTask("fix src/app.js"), "coding");
  assert.equal(classifyFccTask("quick typo fix in the header"), "quick");
  assert.equal(classifyFccTask("what is the weather"), "default");
});

test("endpoints: all four shapes build the right URL and body", () => {
  const base = "http://127.0.0.1:8082";
  const messages = fccEndpointRequest(config, { endpoint: "messages", model: "open_router/z-ai/glm-5.4", prompt: "hi", system: "be brief" });
  assert.equal(messages.url, `${base}/v1/messages`);
  assert.equal(JSON.parse(messages.body).system, "be brief");
  const chat = fccEndpointRequest(config, { endpoint: "chat", model: "open_router/gpt-6-luna", prompt: "hi" });
  assert.equal(chat.url, `${base}/v1/chat/completions`);
  assert.equal(JSON.parse(chat.body).stream, false);
  const responses = fccEndpointRequest(config, { endpoint: "responses", model: "open_router/gpt-6-luna", prompt: "hi" });
  assert.equal(responses.url, `${base}/v1/responses`);
  assert.equal(JSON.parse(responses.body).stream, true, "FCC's Responses adapter is streaming-only");
  const gemini = fccEndpointRequest(config, { endpoint: "gemini", model: "open_router/gpt-6-luna", prompt: "hi" });
  assert.equal(gemini.url, `${base}/v1/models/open_router/gpt-6-luna:generateContent`);
  assert.ok(Array.isArray(JSON.parse(gemini.body).contents));
});

test("endpoints: each reply shape gives text, model and usage", () => {
  assert.equal(fccParseResponse("messages", messagesReply("hello")).text, "hello");
  assert.equal(fccParseResponse("chat", reply({ model: "m", choices: [{ message: { content: "hey" } }] })).text, "hey");
  assert.equal(fccParseResponse("gemini", reply({ modelVersion: "g", candidates: [{ content: { parts: [{ text: "yo" }] } }] })).text, "yo");
  const sse = [
    "event: response.output_text.delta",
    'data: {"type":"response.output_text.delta","delta":"rea"}',
    'data: {"type":"response.output_text.delta","delta":"dy","model":"open_router/gpt-6-luna"}',
    "data: [DONE]",
  ].join("\n");
  const parsed = fccParseResponse("responses", { status: 200, text: sse });
  assert.equal(parsed.text, "ready");
  assert.equal(parsed.model, "open_router/gpt-6-luna");
});

test("fallback: a down provider moves to the next route once, in order", async () => {
  const oneTry = structuredClone(config);
  oneTry.limits.maxAttemptsPerModel = 1;
  const transport = fakeTransport((request) => {
    const body = JSON.parse(request.body);
    if (body.model.includes("glm")) return reply({ error: { message: "upstream 503" } }, 503);
    return messagesReply("fixed", "open_router/deepseek/deepseek-v4.1-flash-1017");
  });
  const client = createFccClient({ config: oneTry, secrets: SECRETS, transport, ...fastClock() });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true);
  assert.equal(result.route, "deepseek-v4.1-flash");
  assert.deepEqual(result.attempts.map((attempt) => attempt.route), ["glm-5.3-flash", "deepseek-v4.1-flash"]);
  assert.equal(result.attempts.length, 2, "one try per model, no loop");
  assert.equal(transport.calls.length, 2);
});

test("fallback: a retryable failure retries the same model, then moves on", async () => {
  const transport = fakeTransport((request, count) => {
    const body = JSON.parse(request.body);
    if (body.model.includes("glm") && count === 1) return reply({ error: { message: "busy" } }, 429);
    if (body.model.includes("glm")) return messagesReply("fixed", "open_router/z-ai/glm-5.4");
    return reply({ error: { message: "unexpected" } }, 500);
  });
  const client = createFccClient({ config, secrets: SECRETS, transport, ...fastClock() });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.attempts.map((attempt) => attempt.route), ["glm-5.3-flash", "glm-5.3-flash"]);
});

test("fallback: every route down ends with one plain line and a bounded attempt list", async () => {
  const transport = fakeTransport(() => reply({ error: { message: "down" } }, 500));
  const client = createFccClient({ config, secrets: SECRETS, transport, ...fastClock() });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, false);
  assert.equal(result.code, "all_failed");
  assert.equal(result.line.split("\n").length, 1);
  assert.equal(result.attempts.length, config.routes.length * config.limits.maxAttemptsPerModel);
  assert.ok(result.attempts.length <= 8);
});

test("missing key: one plain line with the connect step, and the turn carries on", async () => {
  const transport = fakeTransport(() => messagesReply("should not run"));
  const client = createFccClient({ config, secrets: {}, env: {}, transport });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, false);
  assert.equal(result.code, "missing_key");
  assert.match(result.line, /no OpenRouter key/);
  assert.match(result.line, /key set openrouter/);
  assert.equal(result.line.split("\n").length, 1);
  assert.equal(transport.calls.length, 0, "no request is sent without a key");
  assert.ok(fccMissingKeyLine(config, config.routes[0]).includes("the turn continues without a model"));
});

test("router down: a refused connection is one line, never a throw and never a wait", async () => {
  const transport = async () => { throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }); };
  const client = createFccClient({ config, secrets: SECRETS, transport });
  const started = Date.now();
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.ok, false);
  assert.equal(result.code, "router_down");
  assert.match(result.line, /router is down/);
  assert.match(result.line, /start it with/);
  assert.equal(result.attempts.length, 1);
  assert.ok(Date.now() - started < 2000, "an unstarted router does not block the turn");
});

test("invariant: a secret never leaves the store, the prompt, the report or an error", async () => {
  const transport = fakeTransport((request) => {
    assert.equal(request.body.includes(SECRET), false, "the key is not in the request body");
    return reply({ error: { message: `bad key ${SECRET}` } }, 401);
  });
  const client = createFccClient({ config, secrets: SECRETS, transport, ...fastClock() });
  const result = await client.turn({ prompt: `use ${SECRET} to fix src/app.js`, task: "coding" });
  const seen = JSON.stringify(result);
  assert.equal(seen.includes(SECRET), false);
  assert.equal(result.line.includes(SECRET), false);
  assert.deepEqual(client.secretLeaks(seen), []);
  assert.deepEqual(fccSecretValues(SECRETS), [SECRET]);
});

test("report: the model named is the model the router used, not the one requested", async () => {
  const transport = fakeTransport(() => messagesReply("ok", "open_router/some-other-model"));
  const client = createFccClient({ config, secrets: SECRETS, transport });
  const result = await client.turn({ prompt: "fix src/app.js", task: "coding" });
  assert.equal(result.requestedModel, "open_router/z-ai/glm-5.4");
  assert.equal(result.model, "open_router/some-other-model");
  assert.match(fccReportLine(result), /open_router\/some-other-model/);
  assert.doesNotMatch(fccReportLine(result), /glm-5\.4/);
});

test("limits: the rate window and the concurrency bulkhead hold", async () => {
  let clock = 0;
  const limiter = createFccLimiter({
    rateLimit: 2,
    rateWindowMs: 1000,
    maxConcurrency: 2,
    now: () => clock,
    sleep: async (ms) => { clock += ms; },
  });
  const starts = [];
  await Promise.all(Array.from({ length: 6 }, (_, index) => limiter.run(async () => {
    starts.push(clock);
    await new Promise((done) => setImmediate(done));
  })));
  assert.equal(starts.length, 6);
  for (let i = 2; i < starts.length; i += 1) {
    assert.ok(starts[i] - starts[i - 2] >= 1000, "no more than two starts in one window");
  }
  assert.equal(limiter.stats().active, 0);
});

test("limits: concurrency never exceeds the bulkhead", async () => {
  const limiter = createFccLimiter({ rateLimit: 100, rateWindowMs: 1, maxConcurrency: 2 });
  let active = 0;
  let peak = 0;
  await Promise.all(Array.from({ length: 6 }, () => limiter.run(async () => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((done) => setTimeout(done, 5));
    active -= 1;
  })));
  assert.equal(peak, 2);
});

test("picker: router models, key state and local servers show as one-line hints", async () => {
  const transport = fakeTransport((request) => {
    if (request.url.includes("1234")) return reply({ data: [{ id: "qwen3-coder-30b" }] });
    if (request.url.includes("11434")) return reply({ models: [{ name: "llama3.2:3b" }] });
    if (request.url.includes(":8080")) return { status: 0, error: "down" };
    if (request.url.endsWith("/health")) return reply({ status: "ok" });
    if (request.url.endsWith("/v1/models")) return reply({ data: [{ id: "open_router/z-ai/glm-5.4", owned_by: "open_router" }] });
    return { status: 0, error: "down" };
  });
  const client = createFccClient({ config, secrets: SECRETS, transport });
  const picker = await client.picker();
  assert.equal(picker.router.up, true);
  assert.equal(picker.models[0].available, true);
  assert.ok(picker.models.every((model) => model.hint && model.line.includes(model.name)));
  assert.equal(picker.local.find((entry) => entry.id === "lmstudio").up, true);
  assert.equal(picker.local.find((entry) => entry.id === "llamacpp").up, false);
  assert.ok(picker.localModels.some((model) => model.id === "qwen3-coder-30b" && model.local));
  assert.ok(picker.localModels.some((model) => model.id === "llama3.2:3b"));
  assert.ok(picker.providers[0].line.includes("key ready"));
});

test("picker: a down router still lists the routes and says it is down", async () => {
  const transport = async () => { throw new Error("ECONNREFUSED"); };
  const client = createFccClient({ config, secrets: {}, env: {}, transport });
  const picker = await client.picker();
  assert.equal(picker.router.up, false);
  assert.equal(picker.models.length, config.routes.length);
  assert.ok(picker.lines[0].includes("router is down"));
  assert.ok(picker.providers.every((provider) => provider.line.includes("no key")));
});

test("secrets: the store is outside the repo, 0600, and lists counts only", () => {
  const dir = mkdtempSync(join(tmpdir(), "fcc-secrets-"));
  try {
    const store = createFccSecretStore({ file: join(dir, "fcc.json") });
    assert.equal(store.keys("openrouter").length, 0);
    const out = store.set("openrouter", [SECRET, "sk-or-v1-second-key-000000"]);
    assert.equal(out.keys, 2);
    assert.equal(statSync(store.path).mode & 0o777, 0o600);
    assert.deepEqual(store.list(), [{ id: "openrouter", keys: 2 }]);
    assert.equal(JSON.stringify(store.list()).includes(SECRET), false);
    assert.throws(() => createFccSecretStore({ file: join(ROOT, "secrets.json") }), /inside the repository/);
    assert.throws(() => store.set("openrouter", [SECRET, SECRET]), /repeated/);
    assert.equal(store.remove("openrouter").removed, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("runtime: FCC gets loopback, no messaging, the coding order and JSON key arrays", () => {
  const env = fccEnv(config, SECRETS, { HOME: "/tmp/fcc-home" });
  assert.equal(env.HOST, "127.0.0.1");
  assert.equal(env.PORT, "8082");
  assert.equal(env.MESSAGING_PLATFORM, "none");
  assert.equal(env.PROXY_AUTH_ENABLED, "false");
  assert.equal(env.MODEL, "open_router/z-ai/glm-5.4");
  assert.deepEqual(JSON.parse(env.MODEL_FALLBACKS).map((entry) => entry.model), [
    "open_router/deepseek/deepseek-v4.1-flash-1017", "open_router/gpt-6-luna", "open_router/meta/muse-ember-1.1:free",
  ]);
  assert.deepEqual(JSON.parse(env.OPENROUTER_API_KEY), [SECRET]);
  assert.equal(env.LM_STUDIO_BASE_URL, "http://127.0.0.1:1234/v1");
  assert.equal(fccPaths({ HOME: "/tmp/fcc-home" }).pid, "/tmp/fcc-home/.avante/fcc/fcc.pid");
});

test("runtime: status is one line and never throws when the router is down", async () => {
  const down = structuredClone(config);
  down.service.port = 59999;
  const status = await fccStatus(down, { HOME: mkdtempSync(join(tmpdir(), "fcc-home-")) });
  assert.equal(status.ok, false);
  assert.equal(status.line.split("\n").length, 1);
  assert.match(status.line, /start it with/);
});

test("invariant: the vendor licence and the AGPL worker header are intact", () => {
  const licence = readFileSync(join(ROOT, "vendor/free-claude-code/LICENSE"));
  assert.equal(createHash("sha256").update(licence).digest("hex"), config.vendor.licenceSha256);
  assert.match(licence.toString("utf8").slice(0, 400), /GNU AFFERO GENERAL PUBLIC LICENSE/);
  const worker = readFileSync(join(ROOT, "vendor/free-claude-code/avante_voice_worker.py"), "utf8");
  assert.match(worker, /SPDX-License-Identifier: AGPL-3\.0-only/);
  assert.match(worker, /from free_claude_code\.messaging\.transcription import TranscriptionService/);
});

test("voice: a missing file or worker gives one plain line, never a throw", async () => {
  const missing = await transcribeVoiceNote("/tmp/does-not-exist.ogg", { root: ROOT });
  assert.equal(missing.ok, false);
  assert.equal(missing.line.split("\n").length, 1);
  assert.match(missing.line, /no audio file/);
});

test("voice: the worker is a separate process and the engine never sends a message", () => {
  const source = readFileSync(join(ROOT, "scripts/lib/fcc-voice.mjs"), "utf8");
  assert.doesNotMatch(source, /sendMessage\(|bot\.send|telegram\.Bot|send_message/i);
  assert.match(source, /spawnImpl/);
});
