#!/usr/bin/env node
/* R-624: whole MIT jshttp/forwarded v0.2.0 vendor tree, separate Node-only
   adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const require = createRequire(import.meta.url);
const raw = require(join(ROOT, "vendor/forwarded/index.js"));
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/forwarded.js")).href);
const { forwarded } = adapter;

const PIN = "93d2f4c185edd14cb023632c0b216a9f08646ff1";
const LICENSE_SHA = "bd47ce7b88c7759630d1e2b9fcfa170a0f1fde522be09e13fb1581a79d090400";
const PUBLISHED = {
  "HISTORY.md": "16a998adf118889eee706826b2d3bc50b0d6ef228d81eb94a64b47b72d95a398",
  "LICENSE": LICENSE_SHA,
  "README.md": "114e825a45563255497909dbdc6b776ae7718698896a8e66d8dc980dcd2c1088",
  "index.js": "4ca8df355d325042545f4a522017926ec460fcb836f10174f2c80bbc4d47aa69",
  "package.json": "550a78f64b6a76bc353d6a10152af5750613d0d910f8478943176c1a6196158a",
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-624 vendor: whole pinned MIT forwarded repo, licence, notices and adapter provenance", () => {
  assert.equal(exists("vendor/forwarded/LICENSE"), true);
  assert.equal(sha256(read("vendor/forwarded/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/forwarded/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "forwarded");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jshttp/forwarded");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.2.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 17212);
  for (const expected of ["index.js", "package.json", "test/test.js", "benchmark/index.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/forwarded/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/forwarded/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "forwarded");
  assert.ok(licence);
  assert.equal(licence.name, "forwarded 0.2.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.copyright, "Copyright (c) 2014-2017 Douglas Christopher Wilson");
  assert.equal(licence.licenceUrl, `https://github.com/jshttp/forwarded/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/forwarded/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /forwarded 0\.2\.0/);
  assert.equal(adapter.FORWARDED_PROVENANCE.version, "0.2.0");
  assert.equal(adapter.FORWARDED_PROVENANCE.commit, PIN);
  assert.equal(adapter.FORWARDED_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FORWARDED_PROVENANCE.nested, {});
});

test("R-624 upstream pin: MIT licence, zero runtime deps/peers/optional and no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/forwarded/package.json"));
  assert.equal(upstream.name, "forwarded");
  assert.equal(upstream.version, "0.2.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.match(upstream.scripts.test, /^mocha /);
});

test("R-624 adapter: fixed forwarded chains, trimming, socket/connection and missing-request error", () => {
  const req = (header, socket = "127.0.0.1") => ({ headers: header === undefined ? {} : { "x-forwarded-for": header }, socket: { remoteAddress: socket } });
  assert.deepEqual(forwarded(req(undefined, "10.0.0.1")), ["10.0.0.1"]);
  assert.deepEqual(forwarded(req("", "10.0.0.1")), ["10.0.0.1"]);
  assert.deepEqual(forwarded(req("1.2.3.4", "10.0.0.1")), ["10.0.0.1", "1.2.3.4"]);
  assert.deepEqual(forwarded(req("1.2.3.4, 5.6.7.8, 9.10.11.12", "10.0.0.1")), ["10.0.0.1", "9.10.11.12", "5.6.7.8", "1.2.3.4"]);
  assert.deepEqual(forwarded(req(" 1.2.3.4 , 5.6.7.8 ", "10.0.0.1")), ["10.0.0.1", "5.6.7.8", "1.2.3.4"]);
  assert.deepEqual(forwarded(req(", , 1.2.3.4, ,", "10.0.0.1")), ["10.0.0.1", "1.2.3.4"]);
  assert.deepEqual(forwarded(req("    ", "10.0.0.1")), ["10.0.0.1"]);
  assert.deepEqual(forwarded(req("1.2.3.4,", "10.0.0.1")), ["10.0.0.1", "1.2.3.4"]);
  assert.deepEqual(forwarded(req("a,b", "10.0.0.1")), ["10.0.0.1", "b", "a"]);
  assert.deepEqual(forwarded({ headers: {}, connection: { remoteAddress: "192.0.2.1" } }), ["192.0.2.1"]);
  assert.deepEqual(forwarded({ headers: { "x-forwarded-for": "192.0.2.2" }, connection: { remoteAddress: "192.0.2.1" } }), ["192.0.2.1", "192.0.2.2"]);
  assert.deepEqual(forwarded({ headers: { "x-forwarded-for": "192.0.2.2" }, socket: { remoteAddress: "192.0.2.1" }, connection: { remoteAddress: "192.0.2.3" } }), ["192.0.2.1", "192.0.2.2"]);
  for (const bad of [null, undefined, 0, ""]) assert.throws(() => forwarded(bad), { name: "TypeError", message: "argument req is required" });
  const request = req("1.2.3.4", "10.0.0.1");
  const first = forwarded(request);
  const second = forwarded(request);
  assert.deepEqual(first, second);
  assert.notEqual(first, second);
});

test("R-624 property: 300 seeded requests match raw vendor output and keep chain invariants", () => {
  const random = seeded(624);
  const alphabet = "abc012.,: -";
  for (let i = 0; i < 300; i += 1) {
    const length = Math.floor(random() * 40);
    let header = "";
    for (let j = 0; j < length; j += 1) header += alphabet[Math.floor(random() * alphabet.length)];
    const socket = `10.0.0.${Math.floor(random() * 255)}`;
    const request = random() < 0.5
      ? { headers: random() < 0.85 ? { "x-forwarded-for": header } : {}, socket: { remoteAddress: socket } }
      : { headers: random() < 0.85 ? { "x-forwarded-for": header } : {}, connection: { remoteAddress: socket } };
    const a = forwarded(request);
    const b = raw(request);
    assert.deepEqual(a, b, JSON.stringify(header));
    assert.ok(Array.isArray(a));
    assert.ok(a.length >= 1);
    assert.equal(a[0], socket);
    for (const item of a) assert.equal(typeof item, "string");
    for (const item of a.slice(1)) assert.equal(item, item.trim());
    assert.deepEqual(forwarded(request), a);
    assert.notEqual(forwarded(request), a);
  }
});

test("R-624 call-site evaluation: no production X-Forwarded-For parser or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/forwarded.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/forwarded|src\/forwarded\.js|x-forwarded-for|require\(["']forwarded["']\)/i.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript parses X-Forwarded-For");
  assert.match(read("docs/absorb-forwarded.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-forwarded.md"), /Nothing can\s+be safely halved/);
});

test("R-624 Node-only boundary: adapter uses createRequire while runtime source is plain CommonJS", () => {
  assert.match(read("packages/avante-engine-sdk/src/forwarded.js"), /from "node:module"/);
  assert.match(read("packages/avante-engine-sdk/src/forwarded.js"), /createRequire\(import\.meta\.url\)/);
  assert.match(read("docs/absorb-forwarded.md"), /no native\s+browser ESM safety claim/);
  const source = read("vendor/forwarded/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bBuffer\.|\bfetch\s*\(|\bprocess\./);
  assert.match(source, /module\.exports\s*=\s*forwarded/);
});

test("R-624 embedded mirror: adapter and CommonJS vendor runtime parse outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-forwarded-embedded-"));
  try {
    const manifest = build({ out, revision: "r624-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/forwarded.js", "vendor/forwarded/index.js", "vendor/forwarded/package.json",
      "vendor/forwarded/LICENSE", "vendor/forwarded/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/forwarded.js")).href);
      assert.deepEqual(embedded.forwarded({ headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" }, socket: { remoteAddress: "10.0.0.1" } }), ["10.0.0.1", "5.6.7.8", "1.2.3.4"]);
      assert.equal(embedded.FORWARDED_PROVENANCE.version, "0.2.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
