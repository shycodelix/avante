#!/usr/bin/env node
/* R-702: whole MIT arthurvr/is-alphanumeric 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-alphanumeric.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-alphanumeric/index.js")).href);
const { isAlphanumeric } = adapter;

const PIN = "9bbcc4a6bfe90f565483f74846cafa48efbd0eec";
const LICENSE_SHA = "3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8";
const PUBLISHED = {
  "index.js": "3a571efca8171855023fa319ac42bb8c8e7a77746aa014c4ca3a6126f16b603e",
  "license": LICENSE_SHA,
  "package.json": "168e0172e60bb0839b00ea6a52e19d881610ad159d4b10ba87777141b6e3da67",
  "readme.md": "0bf2e95892e700229f4c6e2ff65bdc8b71006643f37c5fd716f9f9f5b89299ed",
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

function explicitMatch(str) {
  if (typeof str !== "string") throw new TypeError("Expected a string");
  return !/[^0-9a-z\xDF-\xFF]/.test(str.toLowerCase());
}

test("R-702 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-alphanumeric/license"), true);
  assert.equal(sha256(read("vendor/is-alphanumeric/license")), LICENSE_SHA);
  assert.match(read("vendor/is-alphanumeric/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-alphanumeric");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/arthurvr/is-alphanumeric");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 4379);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-alphanumeric/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-alphanumeric/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-alphanumeric");
  assert.ok(licence);
  assert.equal(licence.name, "is-alphanumeric 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/arthurvr/is-alphanumeric/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-alphanumeric/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-alphanumeric 1\.0\.0/);
  assert.equal(adapter.IS_ALPHANUMERIC_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_ALPHANUMERIC_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ALPHANUMERIC_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ALPHANUMERIC_PROVENANCE.nested, {});
  assert.equal(adapter.default, isAlphanumeric);
  assert.equal(isAlphanumeric, raw.default);
});

test("R-702 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-alphanumeric/package.json"));
  assert.equal(upstream.name, "is-alphanumeric");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-702 adapter: fixed alphanumeric values, punctuation and non-string throws", () => {
  for (const value of ["abc", "ABC", "abc123", "123", "", "café", "\xDF", "\xFF"]) {
    assert.equal(isAlphanumeric(value), true, JSON.stringify(value));
  }
  for (const value of ["abc 123", "abc-123", "a_b", "hello!", "é\u20ac", "123\n"]) {
    assert.equal(isAlphanumeric(value), false, JSON.stringify(value));
  }
  for (const value of [null, undefined, 123, {}, [], true]) {
    assert.throws(() => isAlphanumeric(value), { name: "TypeError", message: "Expected a string" });
    assert.throws(() => raw.default(value), { name: "TypeError", message: "Expected a string" });
  }
});

test("R-702 property: 400 seeded values match raw vendor and explicit alphanumeric invariants", () => {
  const random = seeded(702);
  const alphabet = ["a", "Z", "0", "9", " ", "-", "_", "\xDF", "\xE9", "\xFF", "!", "é", "\u20ac", "\n"];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 8);
    let value = "";
    for (let j = 0; j < length; j += 1) value += alphabet[Math.floor(random() * alphabet.length)];
    const actual = isAlphanumeric(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isAlphanumeric(value), actual, `repeatable result ${i}`);
  }
});

test("R-702 call-site evaluation: no production is-alphanumeric adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-alphanumeric.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-alphanumeric|src\/is-alphanumeric\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-alphanumeric.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-alphanumeric.md"), /nothing can\s+be safely halved/);
});

test("R-702 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-alphanumeric/index.js");
  assert.match(vendor, /module\.exports = function \(str\)/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-alphanumeric.js");
  assert.match(adapterText, /vendor\/is-alphanumeric\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-alphanumeric.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-alphanumeric.md"), /No browser\s+run was made/);
});

test("R-702 embedded mirror: adapter and vendor CJS check strings outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-alphanumeric-embedded-"));
  try {
    const manifest = build({ out, revision: "r702-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-alphanumeric.js", "vendor/is-alphanumeric/index.js",
      "vendor/is-alphanumeric/package.json", "vendor/is-alphanumeric/license",
      "vendor/is-alphanumeric/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-alphanumeric.js")).href);
      assert.equal(embedded.isAlphanumeric("abc123"), true);
      assert.equal(embedded.default("a-b"), false);
      assert.equal(embedded.IS_ALPHANUMERIC_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isAlphanumeric);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
