#!/usr/bin/env node
/* R-560 (pass 79): absorb the whole MIT jfromaniello/url-join 6.0.1 repository
   and replace hand-written local lane and Telegram URL joining with one
   adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  LOCAL_DEFAULT_MODEL,
  LOCAL_LANE_DEFAULT,
  createLocalLaneClient,
  localLaneFrom,
  probeLocalLane,
} from "../packages/avante-engine-sdk/src/local-lane.js";
import { createTelegramBotTransport } from "../packages/avante-engine-sdk/src/telegram-bot.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/url-join.js").catch(() => null);
const vendor = await import("../vendor/url-join/lib/url-join.js").catch(() => null);
const UPSTREAM_FILES = [
  ".github/dependabot.yml", ".github/workflows/main.yml", ".gitignore",
  "CHANGELOG.md", "LICENSE", "README.md", "bin/changelog.js",
  "lib/url-join.d.ts", "lib/url-join.js", "package-lock.json", "package.json", "test/tests.js",
];
const stripTrailingSlashes = (value) => {
  let out = String(value);
  while (out.endsWith("/")) out = out.slice(0, -1);
  return out;
};
const oldLocalUrl = (base, suffix) => `${stripTrailingSlashes(base || LOCAL_LANE_DEFAULT.baseUrl)}/${suffix}`;
const oldTelegramUrl = (base, token, method) => `${stripTrailingSlashes(base || "https://api.telegram.org")}/bot${token}/${method}`;

test("R-560 vendor: url-join whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "url-join vendor module imports");
  assert.ok(adapter && typeof adapter.joinUrl === "function", "url-join adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "url-join");
  assert.ok(entry, "url-join is registered");
  assert.equal(registry.repos.length, 136);
  assert.equal(entry.repo, "https://github.com/jfromaniello/url-join");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "55fbbcea22334cbd6dbc1638cfdaaa7fb6d9c46a");
  assert.equal(entry.version, "6.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "08e017f066892c56857a93c2168b37222091ad080ca9384972fd5040daf174f4");
  assert.equal(entry.licenseSha256, sha256("vendor/url-join/LICENSE"));
  assert.equal(entry.folder, "vendor/url-join");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 13);
  assert.equal(entry.count, Object.keys(entry.files).length);
  for (const file of [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "url-join", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "url-join", "package.json"));
  assert.equal(pkg.name, "url-join");
  assert.equal(pkg.version, "6.0.1");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `url-join has no ${hook} hook`);
  }
  const provenance = read("vendor", "url-join", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "url-join", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "url-join", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(licences.entries.length, 197);
  assert.ok(licences.entries.some((item) => item.id === "url-join" && item.licence === "MIT" && item.paths.includes("vendor/url-join/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("url-join 6.0.1"));
  assert.ok(read("docs", "absorb-url-join.md").includes("vendor/url-join"));
});

test("R-560 property: adapter matches old local lane and Telegram URL joining on seeded inputs and raw vendor", () => {
  assert.ok(adapter && typeof adapter.joinUrl === "function", "adapter exists");
  const hosts = ["http://127.0.0.1:8091", "http://localhost:8080", "https://api.telegram.org", "http://localhost"];
  const paths = ["", "/v1", "/api/v1", "/bot"];
  const tails = ["", "/", "//"];
  const methods = ["models", "chat/completions", "sendMessage", "getUpdates"];
  const rng = seeded(560);
  const samples = [];
  for (const host of hosts) for (const path of paths) for (const tail of tails) samples.push(host + path + tail);
  for (let i = 0; i < 400; i += 1) samples.push(hosts[Math.floor(rng() * hosts.length)] + paths[Math.floor(rng() * paths.length)] + tails[Math.floor(rng() * tails.length)]);
  for (const base of samples) {
    const normalized = localLaneFrom({ baseUrl: base }).baseUrl;
    assert.equal(adapter.joinUrl(normalized, "models"), oldLocalUrl(normalized, "models"), `local models ${base}`);
    assert.equal(adapter.joinUrl(normalized, "chat/completions"), oldLocalUrl(normalized, "chat/completions"), `local chat ${base}`);
    const root = stripTrailingSlashes(base);
    const token = `${Math.floor(rng() * 1e9)}:${["ABC", "def", "x_y-z"][Math.floor(rng() * 3)]}`;
    const method = methods[Math.floor(rng() * methods.length)];
    assert.equal(adapter.joinUrl(root, `bot${token}`, method), oldTelegramUrl(base, token, method), `telegram ${base} ${method}`);
    assert.equal(adapter.joinUrl(root, `bot${token}`, method), vendor.default(root, `bot${token}`, method));
  }
  assert.equal(adapter.joinUrl("http://127.0.0.1:8091/v1", "models"), "http://127.0.0.1:8091/v1/models");
  assert.equal(adapter.joinUrl("https://api.telegram.org", "bot123:ABC", "sendMessage"), "https://api.telegram.org/bot123:ABC/sendMessage");
});

test("R-560 call site: local-lane.js and telegram-bot.js import the adapter, delete the old templates, and keep request URLs", async () => {
  const local = read("packages", "avante-engine-sdk", "src", "local-lane.js");
  const telegram = read("packages", "avante-engine-sdk", "src", "telegram-bot.js");
  assert.ok(local.includes('import { joinUrl } from "./url-join.js";'), "local-lane.js imports the adapter");
  assert.equal(local.includes("url: `${lane.baseUrl}/models`"), false, "old probe template is deleted");
  assert.equal(local.includes("url: `${lane.baseUrl}/chat/completions`"), false, "old completion template is deleted");
  assert.ok(local.includes('joinUrl(lane.baseUrl, "models")'), "probe uses the adapter");
  assert.ok(local.includes('joinUrl(lane.baseUrl, "chat/completions")'), "completion uses the adapter");
  assert.ok(telegram.includes('import { joinUrl } from "./url-join.js";'), "telegram-bot.js imports the adapter");
  assert.equal(telegram.includes("`${root}/bot${key}/${method}`"), false, "old Telegram template is deleted");
  assert.ok(telegram.includes("joinUrl(root, `bot${key}`, method)"), "Telegram call uses the adapter");

  const seen = [];
  const good = await probeLocalLane(LOCAL_LANE_DEFAULT, {
    transport: async (request) => {
      seen.push(request.url);
      return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
    },
  });
  assert.equal(good.ok, true);
  assert.equal(seen[0], "http://127.0.0.1:8091/v1/models");

  const urls = [];
  const client = createLocalLaneClient({
    lanes: [localLaneFrom()],
    transport: async (request) => {
      urls.push(request.url);
      if (request.url.endsWith("/models")) return { status: 200, json: { data: [{ id: LOCAL_DEFAULT_MODEL }] } };
      return { status: 200, json: { model: LOCAL_DEFAULT_MODEL, choices: [{ message: { content: "ok" } }] } };
    },
  });
  const answer = await client.ask({ prompt: "hi" });
  assert.equal(answer.ok, true);
  assert.ok(urls.includes("http://127.0.0.1:8091/v1/chat/completions"), "local completion URL is unchanged");

  let telegramUrl = "";
  const transport = createTelegramBotTransport({
    token: "123:ABC",
    base: "https://api.telegram.org/",
    fetchImpl: async (url) => {
      telegramUrl = url;
      return { ok: true, status: 200, json: async () => ({ ok: true, result: {} }) };
    },
  });
  await transport.sendMessage({ chatId: 1, text: "x" });
  assert.equal(telegramUrl, "https://api.telegram.org/bot123:ABC/sendMessage");
  const embeddedAdapter = read("packages", "avante-embedded", "src", "url-join.js");
  assert.ok(embeddedAdapter.includes('import urlJoin from "../vendor/url-join/lib/url-join.js";'), "embedded adapter imports the embedded vendor part");
  assert.ok(embeddedAdapter.includes("export function joinUrl(...parts)"), "embedded adapter exports joinUrl");
});
