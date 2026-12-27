#!/usr/bin/env node
/* R-562 (pass 81): preserve literal ampersands and already encoded %26 in the
   configured endpoint path for the local-lane probe, local-lane completions and
   the Telegram custom endpoint. Every base is a validated loopback address and
   every request uses an injected transport; no live traffic is sent. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  LOCAL_DEFAULT_MODEL,
  createLocalLaneClient,
  localLaneFrom,
  probeLocalLane,
  validateLocalLanes,
} from "../packages/avante-engine-sdk/src/local-lane.js";
import { createTelegramBotTransport } from "../packages/avante-engine-sdk/src/telegram-bot.js";
import { joinUrl } from "../packages/avante-engine-sdk/src/url-join.js";
import { joinUrl as embeddedJoinUrl } from "../packages/avante-embedded/src/url-join.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const stripTrailingSlashes = (value) => {
  let out = String(value);
  while (out.endsWith("/")) out = out.slice(0, -1);
  return out;
};
const oldLocalUrl = (base, suffix) => `${stripTrailingSlashes(base || "http://127.0.0.1:8091/v1")}/${suffix}`;
const oldTelegramUrl = (base, token, method) => `${stripTrailingSlashes(base || "https://api.telegram.org")}/bot${token}/${method}`;
const seeded = (seed) => {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
};
const assertUrlParts = (actual, expected, label) => {
  const a = new URL(actual);
  const e = new URL(expected);
  assert.equal(a.origin, e.origin, `${label}: origin`);
  assert.equal(a.pathname, e.pathname, `${label}: pathname`);
  assert.equal(a.search, "", `${label}: no query introduced`);
  assert.equal(e.search, "", `${label}: expected has no query`);
  assert.equal(actual, expected, `${label}: exact string`);
  assert.equal(actual.includes("%2526"), false, `${label}: existing %26 is not double encoded`);
};

test("R-562 adapter: literal & stays in the path and existing %26 stays encoded", () => {
  const bases = [
    "http://localhost:8091/r&d",
    "http://localhost:8091/r&d/",
    "http://localhost:8091/r&d//",
    "http://localhost:8091/r%26d",
    "http://localhost:8091/r%26d/",
    "http://localhost:8091/r%26d//",
  ];
  for (const base of bases) {
    const normalized = stripTrailingSlashes(base);
    const expectedModels = `${normalized}/models`;
    const expectedChat = `${normalized}/chat/completions`;
    const expectedTelegram = `${normalized}/bot123:ABC/sendMessage`;
    assert.equal(joinUrl(base, "models"), expectedModels, `direct models ${base}`);
    assert.equal(joinUrl(base, "chat/completions"), expectedChat, `direct chat ${base}`);
    assert.equal(joinUrl(base, "bot123:ABC", "sendMessage"), expectedTelegram, `direct telegram ${base}`);
    assertUrlParts(joinUrl(base, "models"), expectedModels, `direct models ${base}`);
    assertUrlParts(joinUrl(base, "chat/completions"), expectedChat, `direct chat ${base}`);
    assertUrlParts(joinUrl(base, "bot123:ABC", "sendMessage"), expectedTelegram, `direct telegram ${base}`);
    assert.equal(embeddedJoinUrl(base, "models"), expectedModels, `embedded models ${base}`);
    assert.equal(embeddedJoinUrl(base, "chat/completions"), expectedChat, `embedded chat ${base}`);
    assert.equal(embeddedJoinUrl(base, "bot123:ABC", "sendMessage"), expectedTelegram, `embedded telegram ${base}`);
  }
  assert.equal(joinUrl("http://127.0.0.1:8091/v1", "models"), "http://127.0.0.1:8091/v1/models", "default local endpoint unchanged");
  assert.equal(joinUrl("https://api.telegram.org", "bot123:ABC", "sendMessage"), "https://api.telegram.org/bot123:ABC/sendMessage", "default Telegram endpoint unchanged");
  const embedded = readFileSync(join(ROOT, "packages", "avante-embedded", "src", "url-join.js"), "utf8");
  assert.ok(embedded.includes('import urlJoin from "../vendor/url-join/lib/url-join.js";'), "embedded adapter imports the embedded vendor part");
  assert.ok(embedded.includes("const AMP_SENTINEL"), "embedded adapter carries the ampersand guard");
});

test("R-562 property: seeded loopback paths match pre-R-560 probe, completions and Telegram URLs", async () => {
  const hosts = ["http://127.0.0.1:8091", "http://localhost:8080"];
  const paths = ["", "/v1", "/api/v1", "/r&d", "/r%26d", "/api&v1/x", "/api%26v1/x", "/a&b&c", "/a%26b%26c"];
  const slashes = ["", "/", "//"];
  const bases = [];
  for (const host of hosts) for (const path of paths) for (const slash of slashes) bases.push(host + path + slash);
  const rng = seeded(562);
  for (let i = 0; i < 24; i += 1) {
    bases.push(hosts[Math.floor(rng() * hosts.length)] + paths[Math.floor(rng() * paths.length)] + slashes[Math.floor(rng() * slashes.length)]);
  }
  let checked = 0;
  for (const base of bases) {
    const lane = localLaneFrom({ id: "local-r562", baseUrl: base });
    validateLocalLanes({ lanes: [lane] });
    assert.match(lane.baseUrl, /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/, `loopback ${base}`);
    const expectedModels = oldLocalUrl(base, "models");
    const expectedChat = oldLocalUrl(base, "chat/completions");
    const expectedTelegram = oldTelegramUrl(base, "123:ABC", "sendMessage");

    const probeRequests = [];
    const probe = await probeLocalLane(lane, {
      transport: async (request) => {
        probeRequests.push({ url: request.url, method: request.method });
        return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
      },
    });
    assert.equal(probe.ok, true, `probe ok ${base}`);
    assert.equal(probeRequests.length, 1, `one probe request ${base}`);
    assert.equal(probeRequests[0].method, "GET", `probe method ${base}`);
    assertUrlParts(probeRequests[0].url, expectedModels, `probe ${base}`);

    const chatRequests = [];
    const client = createLocalLaneClient({
      lanes: [lane],
      transport: async (request) => {
        chatRequests.push({ url: request.url, method: request.method, body: request.body });
        if (request.method === "GET") return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
        return { status: 200, json: { model: LOCAL_DEFAULT_MODEL, choices: [{ message: { content: "ok" } }] } };
      },
    });
    const answer = await client.ask({ prompt: "hi", laneId: "local-r562" });
    assert.equal(answer.ok, true, `ask ok ${base}`);
    const posts = chatRequests.filter((request) => request.method === "POST");
    assert.equal(posts.length, 1, `one completion request ${base}`);
    assertUrlParts(posts[0].url, expectedChat, `completions ${base}`);
    const body = JSON.parse(posts[0].body);
    assert.equal(body.model, lane.model, `completion model ${base}`);
    assert.equal(body.stream, false, `completion stream ${base}`);

    let telegramRequest = null;
    const transport = createTelegramBotTransport({
      token: "123:ABC",
      base,
      fetchImpl: async (url, init) => {
        telegramRequest = { url, method: init?.method, headers: init?.headers, body: init?.body };
        return { ok: true, status: 200, json: async () => ({ ok: true, result: { message_id: 1 } }) };
      },
    });
    const sent = await transport.sendMessage({ chatId: 7, text: "x" });
    assert.equal(sent.message_id, 1, `telegram result ${base}`);
    assert.ok(telegramRequest, `telegram request ${base}`);
    assert.equal(telegramRequest.method, "POST", `telegram method ${base}`);
    assert.equal(telegramRequest.headers["content-type"], "application/json", `telegram content type ${base}`);
    assert.deepEqual(JSON.parse(telegramRequest.body), { chat_id: 7, text: "x", disable_notification: false }, `telegram payload ${base}`);
    assertUrlParts(telegramRequest.url, expectedTelegram, `telegram ${base}`);

    assert.equal(embeddedJoinUrl(lane.baseUrl, "models"), expectedModels, `embedded probe ${base}`);
    assert.equal(embeddedJoinUrl(lane.baseUrl, "chat/completions"), expectedChat, `embedded completions ${base}`);
    assert.equal(embeddedJoinUrl(stripTrailingSlashes(base), "bot123:ABC", "sendMessage"), expectedTelegram, `embedded telegram ${base}`);
    checked += 1;
  }
  assert.ok(checked >= 70, `checked ${checked} seeded loopback bases`);
});
