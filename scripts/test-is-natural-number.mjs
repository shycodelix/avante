#!/usr/bin/env node
/* R-691: whole MIT shinnn/is-natural-number.js 4.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-natural-number.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-natural-number/index.js")).href);
const { isNaturalNumber } = adapter;

const PIN = "a19fa22c16d1f2b9fafafbcf887efc3cbcd1ae81";
const LICENSE_SHA = "4ceea53e36c7ff67a946e9905e50b41f350ef7b107c59afec9b91cbe97fbcaea";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "cc6e2779c2d4fe4cec1694afa531326a3ea3fa5214734f399f602a35a3aeb887",
  "index.js": "148a60f1befbff7fd045400fdd2630a34a9c7e88baf3d69bad30f64eddb85eab",
  "index.jsnext.js": "22afb5e6a438a40dce7e3ba8b8a2190da3d1a52f2b5f3ef01702c29b879c0c9d",
  "package.json": "9170a51c5342b4a707c55517d66f7459ee82efa50169f1d9a1d98b345fbf6acb",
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

function explicitPredicate(value, option) {
  if (option) {
    if (typeof option !== "object") throw new TypeError();
    if ("includeZero" in option) {
      if (typeof option.includeZero !== "boolean") throw new TypeError();
      if (option.includeZero && value === 0) return true;
    }
  }
  return Number.isSafeInteger(value) && value >= 1;
}

test("R-691 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-natural-number/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-natural-number/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-natural-number/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-natural-number");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/shinnn/is-natural-number.js");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 10237);
  for (const expected of ["index.js", "index.jsnext.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-natural-number/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-natural-number/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-natural-number");
  assert.ok(licence);
  assert.equal(licence.name, "is-natural-number 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/shinnn/is-natural-number.js/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-natural-number/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-natural-number 4\.0\.1/);
  assert.equal(adapter.IS_NATURAL_NUMBER_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.IS_NATURAL_NUMBER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_NATURAL_NUMBER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_NATURAL_NUMBER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isNaturalNumber);
  assert.equal(isNaturalNumber, raw.default);
});

test("R-691 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-natural-number/package.json"));
  assert.equal(upstream.name, "is-natural-number");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["coverage", "pretest", "test"]);
});

test("R-691 adapter: fixed naturals, non-naturals, includeZero and TypeError cases", () => {
  for (const value of [1, 2, 42, Number.MAX_SAFE_INTEGER]) assert.equal(isNaturalNumber(value), true, String(value));
  for (const value of [0, -1, 1.5, Infinity, -Infinity, NaN, "1", null, undefined, {}, []]) {
    assert.equal(isNaturalNumber(value), false, String(value));
  }
  assert.equal(isNaturalNumber(0, { includeZero: true }), true);
  assert.equal(isNaturalNumber(0, { includeZero: false }), false);
  assert.equal(isNaturalNumber(0, {}), false);
  assert.equal(isNaturalNumber(1, { includeZero: true }), true);
  assert.equal(isNaturalNumber(1.5, { includeZero: true }), false);
  for (const [value, option] of [[1, "yes"], [1, 1], [0, { includeZero: "yes" }], [0, { includeZero: 1 }]]) {
    assert.throws(() => isNaturalNumber(value, option), TypeError);
  }
  assert.equal(typeof isNaturalNumber(1), "boolean");
});

test("R-691 property: 400 seeded values match raw vendor and explicit invariants", () => {
  const random = seeded(691);
  const values = [0, 1, 2, 42, -1, -42, 1.5, -0.5, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1, Infinity, -Infinity, NaN, "1", "0", "", null, undefined, {}, []];
  const options = [undefined, undefined, {}, { includeZero: true }, { includeZero: false }, "bad", { includeZero: "bad" }];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const option = options[Math.floor(random() * options.length)];
    let actual;
    let actualError;
    let expected;
    let expectedError;
    try { actual = isNaturalNumber(value, option); } catch (error) { actualError = error; }
    try { expected = raw.default(value, option); } catch (error) { expectedError = error; }
    if (expectedError) {
      assert.ok(actualError instanceof expectedError.constructor, `raw error parity ${i}`);
    } else {
      assert.equal(actualError, undefined, `unexpected adapter error ${i}`);
      assert.equal(actual, expected, `raw value parity ${i}`);
    }
    let explicit;
    let explicitError;
    try { explicit = explicitPredicate(value, option); } catch (error) { explicitError = error; }
    if (explicitError) assert.ok(actualError instanceof explicitError.constructor, `explicit error parity ${i}`);
    else assert.equal(actual, explicit, `explicit predicate parity ${i}`);
    if (actualError === undefined) assert.equal(typeof actual, "boolean", `boolean result ${i}`);
  }
});

test("R-691 call-site evaluation: no production is-natural-number adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-natural-number.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-natural-number|src\/is-natural-number\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-natural-number.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-natural-number.md"), /nothing can\s+be safely halved/);
});

test("R-691 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-natural-number/index.js");
  assert.match(vendor, /module\.exports = function isNaturalNumber/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-natural-number.js");
  assert.match(adapterText, /vendor\/is-natural-number\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-natural-number.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-natural-number.md"), /No browser\s+run was made/);
});

test("R-691 embedded mirror: adapter and vendor CJS check natural numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-natural-number-embedded-"));
  try {
    const manifest = build({ out, revision: "r691-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-natural-number.js", "vendor/is-natural-number/index.js",
      "vendor/is-natural-number/package.json", "vendor/is-natural-number/LICENSE",
      "vendor/is-natural-number/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-natural-number.js")).href);
      assert.equal(embedded.isNaturalNumber(7), true);
      assert.equal(embedded.default(0), false);
      assert.equal(embedded.default(0, { includeZero: true }), true);
      assert.equal(embedded.IS_NATURAL_NUMBER_PROVENANCE.version, "4.0.1");
      assert.equal(embedded.default, embedded.isNaturalNumber);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
