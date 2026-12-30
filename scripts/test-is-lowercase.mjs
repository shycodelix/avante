#!/usr/bin/env node
/* R-695: whole MIT arthurvr/is-lowercase 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-lowercase.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-lowercase/index.js")).href);
const { isLowercase } = adapter;

const PIN = "24778ad53f6352a0e468ff4967f5078faeb2a4b8";
const LICENSE_SHA = "3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8";
const PUBLISHED = {
  "index.js": "5159ad58d593da9d525d4f1b7b4f57389dec55d6fa5998b59c66f1f2a285323c",
  "license": LICENSE_SHA,
  "package.json": "23ce874b28d1c66deb05c7e55f8b7c9a07a654fca9bc5f86340827fe8f1e4132",
  "readme.md": "76466db1fd152a88e5def44a0d8803730a9ebf10d3fe79f62e90e96096826f6a",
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

function explicitLowercase(value) {
  if (typeof value !== "string") throw new TypeError("Expected a string");
  return value.toLowerCase() === value;
}

test("R-695 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-lowercase/license"), true);
  assert.equal(sha256(read("vendor/is-lowercase/license")), LICENSE_SHA);
  assert.match(read("vendor/is-lowercase/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-lowercase");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/arthurvr/is-lowercase");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 3983);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-lowercase/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-lowercase/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-lowercase");
  assert.ok(licence);
  assert.equal(licence.name, "is-lowercase 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/arthurvr/is-lowercase/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-lowercase/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-lowercase 1\.0\.0/);
  assert.equal(adapter.IS_LOWERCASE_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_LOWERCASE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_LOWERCASE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_LOWERCASE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isLowercase);
  assert.equal(isLowercase, raw.default);
});

test("R-695 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-lowercase/package.json"));
  assert.equal(upstream.name, "is-lowercase");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-695 adapter: fixed lowercase, uppercase, mixed and TypeError values", () => {
  for (const value of ["a", "abc", "a1-b_c", "123", "", "é", "ß"]) assert.equal(isLowercase(value), true, JSON.stringify(value));
  for (const value of ["A", "ABC", "aBc", "Abc", "É", "Z"]) assert.equal(isLowercase(value), false, JSON.stringify(value));
  for (const value of [null, undefined, 0, 1, {}, [], true, false, Symbol("x")]) {
    assert.throws(() => isLowercase(value), TypeError, String(value));
  }
  assert.equal(typeof isLowercase("a"), "boolean");
});

test("R-695 property: 400 seeded values match raw vendor and explicit lowercase invariants", () => {
  const random = seeded(695);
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
    try { actual = isLowercase(value); } catch (error) { actualError = error; }
    try { expected = raw.default(value); } catch (error) { expectedError = error; }
    if (expectedError) {
      assert.ok(actualError instanceof expectedError.constructor, `raw error parity ${i}`);
    } else {
      assert.equal(actualError, undefined, `unexpected adapter error ${i}`);
      assert.equal(actual, expected, `raw value parity ${i}`);
    }
    let explicit;
    let explicitError;
    try { explicit = explicitLowercase(value); } catch (error) { explicitError = error; }
    if (explicitError) assert.ok(actualError instanceof explicitError.constructor, `explicit error parity ${i}`);
    else assert.equal(actual, explicit, `explicit parity ${i}`);
    if (actualError === undefined) {
      assert.equal(typeof actual, "boolean", `boolean result ${i}`);
      assert.equal(isLowercase(value), actual, `repeatable result ${i}`);
    }
  }
});

test("R-695 call-site evaluation: no production is-lowercase adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-lowercase.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-lowercase|src\/is-lowercase\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-lowercase.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-lowercase.md"), /nothing can\s+be safely halved/);
});

test("R-695 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-lowercase/index.js");
  assert.match(vendor, /module\.exports = function \(str\)/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-lowercase.js");
  assert.match(adapterText, /vendor\/is-lowercase\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-lowercase.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-lowercase.md"), /No browser\s+run was made/);
});

test("R-695 embedded mirror: adapter and vendor CJS check lowercase outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-lowercase-embedded-"));
  try {
    const manifest = build({ out, revision: "r695-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-lowercase.js", "vendor/is-lowercase/index.js",
      "vendor/is-lowercase/package.json", "vendor/is-lowercase/license",
      "vendor/is-lowercase/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-lowercase.js")).href);
      assert.equal(embedded.isLowercase("abc"), true);
      assert.equal(embedded.default("Abc"), false);
      assert.equal(embedded.IS_LOWERCASE_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isLowercase);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
