#!/usr/bin/env node
/* R-725: whole MIT scottcorgan/tiny-emitter 2.1.0 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/tiny-emitter.js")).href);
const rawModule = await import(pathToFileURL(join(ROOT, "vendor/tiny-emitter/index.js")).href);
const raw = rawModule.default;
const { TinyEmitter } = adapter;

const PIN = "a6026cc94da5d2d164104dd30586eee6bb4fb29c";
const LICENSE_SHA = "aada4c7da6a5be46beadf9d4f40d7dba9e222e57180d46289b2bb9112e65daae";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "b4074bc7d14d45afaae333524ee6c13ab6d3d70e0d060cc5a76465a1523954a2",
  "dist/tinyemitter.js": "4f4dff67182b96fdccceb032995bd97beb6e9c618cb2a58a70462049978181e6",
  "dist/tinyemitter.min.js": "04f25915b53af871f06e21c997f56cf4de99cbcbec5f4420b2da0b7cf3962e3d",
  "index.d.ts": "1b2e33985f50c790cb3adaaaf667f30447ce33306e5915d903f5451858567bc4",
  "index.js": "3e3679233f20177d63d253e7c2645024fef51731d05df15621c62a48ba98e0d3",
  "instance.js": "f2a82269c2b45696db0fd325229893b08fc6482fedfc1f06fb35a3c219ce0885",
  "package.json": "f5328afd1e742ba9b107e316e5fc4c74ec81201bafad8eb8e6dc456ef6d628de",
  "test/index.js": "b385fc0a89114e43bcda947462cf6ad2339b873d9e10588e37e2d744580ffc0f",
  "yarn.lock": "aff89d07e447f16f9aed95e34185d655cc615b4d258b9c347d308a500102461f",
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
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-725 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/tiny-emitter/LICENSE"), true);
  assert.equal(sha256(read("vendor/tiny-emitter/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/tiny-emitter/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "tiny-emitter");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/scottcorgan/tiny-emitter");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 77940);
  for (const expected of ["index.js", "instance.js", "package.json", "dist/tinyemitter.js", "dist/tinyemitter.min.js", "index.d.ts", "test/index.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/tiny-emitter/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/tiny-emitter/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "tiny-emitter");
  assert.ok(licence);
  assert.equal(licence.name, "tiny-emitter 2.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/scottcorgan/tiny-emitter/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/tiny-emitter/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /tiny-emitter 2\.1\.0/);
  assert.equal(adapter.TINY_EMITTER_PROVENANCE.version, "2.1.0");
  assert.equal(adapter.TINY_EMITTER_PROVENANCE.commit, PIN);
  assert.equal(adapter.TINY_EMITTER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TINY_EMITTER_PROVENANCE.nested, {});
  assert.equal(adapter.default, TinyEmitter);
  assert.equal(TinyEmitter, raw);
  assert.equal(rawModule.TinyEmitter, raw);
});

test("R-725 upstream pin: MIT licence, zero runtime deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/tiny-emitter/package.json"));
  assert.equal(upstream.name, "tiny-emitter");
  assert.equal(upstream.version, "2.1.0");
  assert.equal(upstream.main, "index.js");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "bundle", "minify", "size", "test", "test-node"]);
});

test("R-725 adapter: fixed emitter chaining, context, once, off and snapshot behavior", () => {
  const emitter = new TinyEmitter();
  const calls = [];
  const ctx = { id: "ctx" };
  const a = function (...args) { calls.push(["a", this, ...args]); };
  const b = function (...args) { calls.push(["b", this, ...args]); };
  assert.equal(emitter.on("evt", a, ctx), emitter);
  assert.equal(emitter.once("evt", b, ctx), emitter);
  assert.equal(emitter.emit("evt", 1, 2), emitter);
  assert.deepEqual(calls, [["a", ctx, 1, 2], ["b", ctx, 1, 2]]);
  calls.length = 0;
  assert.equal(emitter.emit("evt", 3), emitter);
  assert.deepEqual(calls, [["a", ctx, 3]]);
  assert.equal(emitter.off("evt", a), emitter);
  calls.length = 0;
  assert.equal(emitter.emit("evt", 4), emitter);
  assert.deepEqual(calls, []);
  assert.equal(emitter.emit("missing", 5), emitter);

  const once = new TinyEmitter();
  const onceCalls = [];
  const original = (value) => onceCalls.push(value);
  once.once("x", original);
  once.emit("x", 1);
  once.emit("x", 2);
  assert.deepEqual(onceCalls, [1]);
  once.on("x", original);
  once.off("x", original);
  once.emit("x", 3);
  assert.deepEqual(onceCalls, [1]);

  const snapshot = new TinyEmitter();
  const order = [];
  const late = () => order.push("late");
  snapshot.on("s", () => { order.push("first"); snapshot.on("s", late); });
  snapshot.emit("s");
  assert.deepEqual(order, ["first"]);
  snapshot.emit("s");
  assert.deepEqual(order, ["first", "first", "late"]);
});

test("R-725 property: 400 seeded listener/once/off operations match a model", () => {
  const random = seeded(725);
  for (let i = 0; i < 400; i += 1) {
    const emitter = new TinyEmitter();
    const event = `evt-${i % 7}`;
    const ctx = { i };
    const payload = Math.floor(random() * 1000);
    const calls = [];
    const first = function (value) { calls.push(["first", this === ctx ? ctx.i : -1, value]); };
    const second = function (value) { calls.push(["second", this === ctx ? ctx.i : -1, value]); };
    assert.equal(emitter.on(event, first, ctx), emitter);
    assert.equal(emitter.once(event, second, ctx), emitter);
    for (let pass = 0; pass < 3; pass += 1) {
      calls.length = 0;
      emitter.emit(event, payload);
      const expected = [["first", i, payload]];
      if (pass === 0) expected.push(["second", i, payload]);
      assert.deepEqual(calls, expected, `seeded ${i} pass ${pass}`);
    }
    assert.equal(emitter.off(event, first), emitter);
    calls.length = 0;
    emitter.emit(event, payload);
    assert.deepEqual(calls, [], `removed listener ${i}`);
  }
});

test("R-725 call-site evaluation: no production tiny-emitter adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/tiny-emitter.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/tiny-emitter|src\/tiny-emitter\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-tiny-emitter.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-tiny-emitter.md"), /nothing can\s+be safely halved/);
});

test("R-725 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/tiny-emitter/index.js");
  assert.match(vendor, /module\.exports = E/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/tiny-emitter.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/tiny-emitter\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-tiny-emitter.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-tiny-emitter.md"), /No browser\s+run was made/);
});

test("R-725 embedded mirror: adapter and vendor emit events outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-tiny-emitter-embedded-"));
  try {
    const manifest = build({ out, revision: "r725-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/tiny-emitter.js", "vendor/tiny-emitter/index.js",
      "vendor/tiny-emitter/package.json", "vendor/tiny-emitter/LICENSE",
      "vendor/tiny-emitter/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/tiny-emitter.js")).href);
      const emitter = new embedded.TinyEmitter();
      const seen = [];
      emitter.once("x", (value) => seen.push(value));
      emitter.emit("x", 7);
      emitter.emit("x", 8);
      assert.deepEqual(seen, [7]);
      assert.equal(embedded.default, embedded.TinyEmitter);
      assert.equal(embedded.TINY_EMITTER_PROVENANCE.version, "2.1.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
