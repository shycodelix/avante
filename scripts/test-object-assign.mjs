#!/usr/bin/env node
/* R-665: whole MIT sindresorhus/object-assign v4.1.1 vendor tree,
   separate Node-only ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/object-assign.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/object-assign/index.js")).href)).default;
const { assign } = adapter;

const PIN = "a89774b252c91612203876984bbd6addbe3b5a0e";
const LICENSE_SHA = "6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c";
const PUBLISHED = {
  "index.js": "e02cb9714ef6e561e971fe400644330212f07ca86120587199470d8b759a4b7c",
  "license": LICENSE_SHA,
  "package.json": "5990bbffa235fc675debd925d50f6c3f48a2b4526d8c9f7555cadec9029d0d7f",
  "readme.md": "3261c0b6a6fb04216942dcf3d71e57fe0be681c1a816b1a5941dac9f81cf862d",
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

function randomSource(random) {
  const pick = Math.floor(random() * 7);
  if (pick === 0) return null;
  if (pick === 1) return undefined;
  if (pick === 2) return ["", "str", "한글"][Math.floor(random() * 3)];
  if (pick === 3) return Math.floor(random() * 100) - 50;
  const source = {};
  const count = Math.floor(random() * 5);
  for (let i = 0; i < count; i += 1) {
    const key = ["a", "b", "c", "d", "e", "0", "1"][Math.floor(random() * 7)];
    const valueKind = Math.floor(random() * 4);
    source[key] = valueKind === 0 ? Math.floor(random() * 1000) : valueKind === 1 ? `v${i}` : valueKind === 2 ? null : random() < 0.5;
  }
  if (random() < 0.4) {
    const sym = Symbol.for(`k${Math.floor(random() * 3)}`);
    source[sym] = `sym${Math.floor(random() * 20)}`;
  }
  return source;
}

test("R-665 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/object-assign/license"), true);
  assert.equal(sha256(read("vendor/object-assign/license")), LICENSE_SHA);
  assert.match(read("vendor/object-assign/license"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "object-assign");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/object-assign");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 10384);
  for (const expected of [
    "index.js", "test.js", "bench.js", "package.json", "readme.md",
    ".editorconfig", ".travis.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/object-assign/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/object-assign/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "object-assign");
  assert.ok(licence);
  assert.equal(licence.name, "object-assign 4.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/object-assign/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/object-assign/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /object-assign 4\.1\.1/);
  assert.equal(adapter.OBJECT_ASSIGN_PROVENANCE.version, "4.1.1");
  assert.equal(adapter.OBJECT_ASSIGN_PROVENANCE.commit, PIN);
  assert.equal(adapter.OBJECT_ASSIGN_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.OBJECT_ASSIGN_PROVENANCE.nested, {});
  assert.equal(adapter.default, assign);
  assert.equal(assign, raw);
});

test("R-665 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/object-assign/package.json"));
  assert.equal(upstream.name, "object-assign");
  assert.equal(upstream.version, "4.1.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, undefined, "main defaults to index.js");
  assert.deepEqual(upstream.files, ["index.js"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["bench", "test"]);
});

test("R-665 adapter: fixed assignment order, symbols, ignored null sources, errors and source immutability", () => {
  assert.deepEqual(assign({}, { a: 1 }, { b: 2, a: 3 }), { a: 3, b: 2 });
  const target = { a: 1 };
  const result = assign(target, { b: 2 }, null, undefined, { a: 4 });
  assert.equal(result, target);
  assert.deepEqual(target, { a: 4, b: 2 });
  const sym = Symbol("s");
  const source = { a: 1, [sym]: 2 };
  const copied = assign({}, source);
  assert.equal(copied.a, 1);
  assert.equal(copied[sym], 2);
  assert.deepEqual(Object.keys(assign({}, "abc")), ["0", "1", "2"]);
  const inherited = Object.create({ inherited: 1 });
  inherited.own = 2;
  Object.defineProperty(inherited, "hidden", { value: 3, enumerable: false });
  const fromInherited = assign({}, inherited);
  assert.deepEqual(fromInherited, { own: 2 });
  assert.equal(Object.hasOwn(fromInherited, "inherited"), false);
  assert.equal(Object.hasOwn(fromInherited, "hidden"), false);
  for (const bad of [null, undefined]) assert.throws(() => assign(bad, { a: 1 }), TypeError);
  const snapshot = { a: 1, b: { nested: true } };
  const copy = assign({}, snapshot);
  assert.deepEqual(copy, snapshot);
  assert.equal(copy.b, snapshot.b);
  assert.deepEqual(snapshot, { a: 1, b: { nested: true } });
});

test("R-665 property: 400 seeded assignments match raw vendor and preserve copy invariants", () => {
  const random = seeded(665);
  for (let i = 0; i < 400; i += 1) {
    const sources = Array.from({ length: Math.floor(random() * 4) + 1 }, () => randomSource(random));
    const initial = random() < 0.5 ? {} : { keep: "base", a: "base" };
    const actualTarget = { ...initial };
    const expectedTarget = { ...initial };
    const actual = assign(actualTarget, ...sources);
    const expected = raw(expectedTarget, ...sources);
    assert.equal(actual, actualTarget, `target identity ${i}`);
    assert.deepEqual(actual, expected, `raw parity ${i}`);
    assert.deepEqual(Object.keys(actual), Object.keys(expected), `string key order ${i}`);
    assert.deepEqual(Object.getOwnPropertySymbols(actual), Object.getOwnPropertySymbols(expected), `symbol keys ${i}`);
    assert.equal(Object.getPrototypeOf(actual), Object.prototype, `plain prototype ${i}`);
    assert.equal(actual.keep, initial.keep, `initial left-only key ${i}`);
    const sourceSnapshots = sources.map((source) => {
      if (source === null || source === undefined || typeof source !== "object") return null;
      return {
        keys: Object.keys(source),
        symbols: Object.getOwnPropertySymbols(source),
        values: Object.keys(source).map((key) => source[key]),
      };
    });
    for (let s = 0; s < sources.length; s += 1) {
      const source = sources[s];
      if (!sourceSnapshots[s]) continue;
      assert.deepEqual(Object.keys(source), sourceSnapshots[s].keys, `source keys unchanged ${i}/${s}`);
      assert.deepEqual(Object.getOwnPropertySymbols(source), sourceSnapshots[s].symbols, `source symbols unchanged ${i}/${s}`);
      assert.deepEqual(Object.keys(source).map((key) => source[key]), sourceSnapshots[s].values, `source values unchanged ${i}/${s}`);
    }
  }
});

test("R-665 call-site evaluation: no production object-assign adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/object-assign.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/object-assign|src\/object-assign\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-object-assign.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-object-assign.md"), /nothing can\s+be safely halved/);
});

test("R-665 Node-only ESM boundary: adapter uses Node CJS interop, browser safety not claimed", () => {
  const vendor = read("vendor/object-assign/index.js");
  assert.match(vendor, /module\.exports = shouldUseNative\(\)/);
  const adapterText = read("packages/avante-engine-sdk/src/object-assign.js");
  assert.match(adapterText, /vendor\/object-assign\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(adapterText, /Node-only ESM adapter/);
  assert.match(read("vendor/object-assign/package.json"), /"files": \[/);
  assert.match(read("docs/absorb-object-assign.md"), /Node-only ESM\s+adapter/);
  assert.match(read("docs/absorb-object-assign.md"), /No browser\s+run was made/);
});

test("R-665 embedded mirror: adapter and vendor object-assign copy outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-object-assign-embedded-"));
  try {
    const manifest = build({ out, revision: "r665-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/object-assign.js", "vendor/object-assign/index.js", "vendor/object-assign/package.json",
      "vendor/object-assign/license", "vendor/object-assign/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/object-assign.js")).href);
      assert.deepEqual(embedded.assign({}, { a: 1 }, { b: 2 }), { a: 1, b: 2 });
      assert.equal(embedded.assign({ a: 1 }, null, { a: 2 }).a, 2);
      assert.equal(embedded.OBJECT_ASSIGN_PROVENANCE.version, "4.1.1");
      assert.equal(embedded.default, embedded.assign);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
