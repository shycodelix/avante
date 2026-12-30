#!/usr/bin/env node
/* R-682: whole MIT sindresorhus/array-find-index 1.0.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-find-index.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/array-find-index/index.js")).href);
const { findIndex } = adapter;

const PIN = "983f4c827ad22fa0353182b1ddcbfaecd4412859";
const LICENSE_SHA = "6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c";
const PUBLISHED = {
  "index.js": "f0401d794cda27d9da1eedc08818407c0f92b8afe5e363ea4325cc93daf8eefa",
  "license": LICENSE_SHA,
  "package.json": "881204a5a2364fbad562ddfe80b74f7af27ad4ebb67d0b4d060e7fdb5ca6c317",
  "readme.md": "b04b9b8a714758cab86d844eba105e2538bea07089f2313b984ca7e83679b267",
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

function randomValue(random) {
  const mode = Math.floor(random() * 6);
  switch (mode) {
    case 0: return Math.floor(random() * 9);
    case 1: return `s${Math.floor(random() * 4)}`;
    case 2: return null;
    case 3: return undefined;
    case 4: return random() < 0.5;
    default: return Number.NaN;
  }
}

function expectedIndex(arr, predicate, ctx) {
  for (let i = 0; i < arr.length; i += 1) {
    if (predicate.call(ctx, arr[i], i, arr)) return i;
  }
  return -1;
}

test("R-682 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-find-index/license"), true);
  assert.equal(sha256(read("vendor/array-find-index/license")), LICENSE_SHA);
  assert.match(read("vendor/array-find-index/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-find-index");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/array-find-index");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 4065);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-find-index/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-find-index/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-find-index");
  assert.ok(licence);
  assert.equal(licence.name, "array-find-index 1.0.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/array-find-index/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/array-find-index/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-find-index 1\.0\.2/);
  assert.equal(adapter.ARRAY_FIND_INDEX_PROVENANCE.version, "1.0.2");
  assert.equal(adapter.ARRAY_FIND_INDEX_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_FIND_INDEX_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_FIND_INDEX_PROVENANCE.nested, {});
  assert.equal(adapter.default, findIndex);
  assert.equal(findIndex, raw.default);
});

test("R-682 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-find-index/package.json"));
  assert.equal(upstream.name, "array-find-index");
  assert.equal(upstream.version, "1.0.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-682 adapter: fixed arrays, empty arrays, context, sparse arrays, throws and stop-after-match", () => {
  assert.equal(findIndex([1, 2, 3], (x) => x === 2), 1);
  assert.equal(findIndex([], () => true), -1);
  assert.equal(findIndex([1, 2, 3], (x) => x > 9), -1);
  assert.equal(findIndex([1], function () { return this.ok; }, { ok: true }), 0);
  assert.throws(() => findIndex([1], null), TypeError);
  const sparse = new Array(3);
  sparse[2] = 5;
  assert.equal(findIndex(sparse, (x) => x === undefined), 0);
  assert.equal(findIndex(sparse, (x) => x === 5), 2);
  const calls = [];
  assert.equal(findIndex([1, 2, 3], (x) => { calls.push(x); return x === 2; }), 1);
  assert.deepEqual(calls, [1, 2]);
});

test("R-682 property: 400 seeded arrays match raw vendor and explicit first-match invariants", () => {
  const random = seeded(682);
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 8);
    const arr = [];
    for (let j = 0; j < length; j += 1) arr.push(randomValue(random));
    const target = randomValue(random);
    const indexTarget = Math.floor(random() * 9) - 1;
    const mode = Math.floor(random() * 5);
    let predicate;
    if (mode === 0) predicate = (x) => x === target;
    else if (mode === 1) predicate = (x, idx) => idx === indexTarget;
    else if (mode === 2) predicate = () => false;
    else if (mode === 3) predicate = () => true;
    else predicate = (x, idx, list) => idx === list.length - 1 && (x === target || Number.isNaN(x));
    const ctx = { tag: i };
    const before = arr.slice();
    const actual = findIndex(arr, predicate, ctx);
    const expected = expectedIndex(arr, predicate, ctx);
    assert.equal(actual, expected, `explicit parity ${i}`);
    assert.equal(actual, raw.default(arr, predicate, ctx), `raw parity ${i}`);
    assert.equal(Number.isInteger(actual), true, `integer result ${i}`);
    assert.equal(actual >= -1 && actual < arr.length, true, `range ${i}`);
    assert.deepEqual(arr, before, `input preserved ${i}`);
    assert.equal(findIndex(arr, predicate, ctx), actual, `repeatable result ${i}`);
  }
});

test("R-682 call-site evaluation: no production array-find-index adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-find-index.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-find-index|src\/array-find-index\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-find-index.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-find-index.md"), /nothing can\s+be safely halved/);
});

test("R-682 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-find-index/index.js");
  assert.match(vendor, /module\.exports = function/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-find-index.js");
  assert.match(adapterText, /vendor\/array-find-index\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-find-index.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-find-index.md"), /No browser\s+run was made/);
});

test("R-682 embedded mirror: adapter and vendor CJS find indexes outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-find-index-embedded-"));
  try {
    const manifest = build({ out, revision: "r682-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-find-index.js", "vendor/array-find-index/index.js",
      "vendor/array-find-index/package.json", "vendor/array-find-index/license",
      "vendor/array-find-index/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-find-index.js")).href);
      assert.equal(embedded.findIndex([1, 2, 3], (x) => x === 3), 2);
      assert.equal(embedded.default([], () => true), -1);
      assert.equal(embedded.ARRAY_FIND_INDEX_PROVENANCE.version, "1.0.2");
      assert.equal(embedded.default, embedded.findIndex);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
