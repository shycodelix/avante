#!/usr/bin/env node
/* R-696: whole MIT arthurvr/is-uppercase 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-uppercase.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-uppercase/index.js")).href);
const { isUppercase } = adapter;

const PIN = "db82b505219172659ed028793c0877d66511a413";
const LICENSE_SHA = "3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8";
const PUBLISHED = {
  "index.js": "087166952fec196db647e5fd3e04578d7a4734f16e689c42531276076de69190",
  "license": LICENSE_SHA,
  "package.json": "e9d69d154159f9142b82664d68c3d88623080aec1e6c3c18fb9f8ada1c396a14",
  "readme.md": "469d9a1ed0c8b2b5d15d0bc8d89de8b7a5dbc4d87b577944d4b8e0384234e1dc",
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

function explicitUppercase(value) {
  if (typeof value !== "string") throw new TypeError("Expected a string");
  return value.toUpperCase() === value;
}

test("R-696 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-uppercase/license"), true);
  assert.equal(sha256(read("vendor/is-uppercase/license")), LICENSE_SHA);
  assert.match(read("vendor/is-uppercase/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-uppercase");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/arthurvr/is-uppercase");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 3936);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-uppercase/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-uppercase/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-uppercase");
  assert.ok(licence);
  assert.equal(licence.name, "is-uppercase 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/arthurvr/is-uppercase/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-uppercase/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-uppercase 1\.0\.0/);
  assert.equal(adapter.IS_UPPERCASE_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_UPPERCASE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_UPPERCASE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_UPPERCASE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isUppercase);
  assert.equal(isUppercase, raw.default);
});

test("R-696 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-uppercase/package.json"));
  assert.equal(upstream.name, "is-uppercase");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-696 adapter: fixed uppercase, lowercase, mixed and TypeError values", () => {
  for (const value of ["A", "ABC", "A1-B_C", "123", "", "É", "Z"]) assert.equal(isUppercase(value), true, JSON.stringify(value));
  for (const value of ["a", "abc", "Abc", "aBc", "é", "z"]) assert.equal(isUppercase(value), false, JSON.stringify(value));
  for (const value of [null, undefined, 0, 1, {}, [], true, false, Symbol("x")]) {
    assert.throws(() => isUppercase(value), TypeError, String(value));
  }
  assert.equal(typeof isUppercase("A"), "boolean");
});

test("R-696 property: 400 seeded values match raw vendor and explicit uppercase invariants", () => {
  const random = seeded(696);
  const chars = ["a", "b", "z", "A", "B", "Z", "0", "1", " ", "-", "_", "é", "É", "ß", "İ", "ı"];
  const values = [null, undefined, 0, 1, {}, [], true, false];
  for (let i = 0; i < 400; i += 1) {
    let value = "";
    if (random() < 0.05) value = values[Math.floor(random() * values.length)];
    else {
      const length = Math.floor(random() * 6);
      for (let j = 0; j < length; j += 1) value += chars[Math.floor(random() * chars.length)];
    }
    let actual;
    let actualError;
    let expected;
    let expectedError;
    try { actual = isUppercase(value); } catch (error) { actualError = error; }
    try { expected = raw.default(value); } catch (error) { expectedError = error; }
    if (expectedError) {
      assert.ok(actualError instanceof expectedError.constructor, `raw error parity ${i}`);
    } else {
      assert.equal(actualError, undefined, `unexpected adapter error ${i}`);
      assert.equal(actual, expected, `raw value parity ${i}`);
    }
    let explicit;
    let explicitError;
    try { explicit = explicitUppercase(value); } catch (error) { explicitError = error; }
    if (explicitError) assert.ok(actualError instanceof explicitError.constructor, `explicit error parity ${i}`);
    else assert.equal(actual, explicit, `explicit parity ${i}`);
    if (actualError === undefined) {
      assert.equal(typeof actual, "boolean", `boolean result ${i}`);
      assert.equal(isUppercase(value), actual, `repeatable result ${i}`);
    }
  }
});

test("R-696 call-site evaluation: no production is-uppercase adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-uppercase.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-uppercase|src\/is-uppercase\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-uppercase.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-uppercase.md"), /nothing can\s+be safely halved/);
});

test("R-696 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-uppercase/index.js");
  assert.match(vendor, /module\.exports = function \(str\)/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-uppercase.js");
  assert.match(adapterText, /vendor\/is-uppercase\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-uppercase.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-uppercase.md"), /No browser\s+run was made/);
});

test("R-696 embedded mirror: adapter and vendor CJS check uppercase outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-uppercase-embedded-"));
  try {
    const manifest = build({ out, revision: "r696-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-uppercase.js", "vendor/is-uppercase/index.js",
      "vendor/is-uppercase/package.json", "vendor/is-uppercase/license",
      "vendor/is-uppercase/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-uppercase.js")).href);
      assert.equal(embedded.isUppercase("ABC"), true);
      assert.equal(embedded.default("Abc"), false);
      assert.equal(embedded.IS_UPPERCASE_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isUppercase);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
