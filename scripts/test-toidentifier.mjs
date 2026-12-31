#!/usr/bin/env node
/* R-727: whole MIT component/toidentifier 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/toidentifier.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/toidentifier/index.js")).href)).default;
const { toIdentifier } = adapter;

const PIN = "a885785de8dc9eb3f5dba0c38de034ffdb68223f";
const LICENSE_SHA = "a832d679750e49ab433626ab196350b89964b60eb0d3edd3341887c7d5f4c128";
const PUBLISHED = {
  "HISTORY.md": "4839c59f4e7364d7db5746d3f63fb54c0e81aa8b2c7dbd20009438d1d0864cf0",
  "LICENSE": LICENSE_SHA,
  "README.md": "bbc5b74840438ec9d0d189c10c013c3e0ad9e0add6f09cb16034b8f693d73ff8",
  "index.js": "f9f26b0e90e2569b61d02ef2a92718624b8854592b1ede7f2c8879a69cfdba05",
  "package.json": "f34c59f784d43da6e633390d85d14ca60539b4676159444f313c62fcfc3b68dc",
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
  return str
    .split(" ")
    .map((token) => token.slice(0, 1).toUpperCase() + token.slice(1))
    .join("")
    .replace(/[^ _0-9a-z]/gi, "");
}

test("R-727 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/toidentifier/LICENSE"), true);
  assert.equal(sha256(read("vendor/toidentifier/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/toidentifier/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "toidentifier");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/component/toidentifier");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 13398);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "HISTORY.md", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/toidentifier/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/toidentifier/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "toidentifier");
  assert.ok(licence);
  assert.equal(licence.name, "toidentifier 1.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/component/toidentifier/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/toidentifier/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /toidentifier 1\.0\.1/);
  assert.equal(adapter.TO_IDENTIFIER_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.TO_IDENTIFIER_PROVENANCE.commit, PIN);
  assert.equal(adapter.TO_IDENTIFIER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TO_IDENTIFIER_PROVENANCE.nested, {});
  assert.equal(adapter.default, toIdentifier);
  assert.equal(toIdentifier, raw);
});

test("R-727 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/toidentifier/package.json"));
  assert.equal(upstream.name, "toidentifier");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["lint", "test", "test-ci", "test-cov", "version"]);
});

test("R-727 adapter: fixed identifier conversions", () => {
  assert.equal(toIdentifier("foo bar"), "FooBar");
  assert.equal(toIdentifier("foo-bar"), "Foobar");
  assert.equal(toIdentifier("foo_bar"), "Foo_bar");
  assert.equal(toIdentifier("hello world!"), "HelloWorld");
  assert.equal(toIdentifier(""), "");
  assert.equal(toIdentifier("already"), "Already");
  assert.equal(toIdentifier("123 abc"), "123Abc");
  assert.equal(toIdentifier("foo bar baz"), "FooBarBaz");
  assert.equal(toIdentifier("XMLHttpRequest"), "XMLHttpRequest");
  assert.equal(toIdentifier("a.b c-d_e"), "AbCd_e");
});

test("R-727 property: 400 seeded strings match raw vendor and explicit model", () => {
  const random = seeded(727);
  const alphabet = "abcXYZ019 _-.!@#é中";
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 16);
    let value = "";
    for (let j = 0; j < length; j += 1) value += alphabet[Math.floor(random() * alphabet.length)];
    const expected = explicitMatch(value);
    const actual = toIdentifier(value);
    assert.equal(actual, expected, `explicit parity ${i}`);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(typeof actual, "string", `string result ${i}`);
    assert.match(actual, /^[A-Za-z0-9_]*$/, `identifier chars ${i}`);
    assert.equal(toIdentifier(value), actual, `repeatable ${i}`);
    assert.equal(toIdentifier(actual), explicitMatch(actual), `second pass explicit ${i}`);
  }
});

test("R-727 call-site evaluation: no production toidentifier adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/toidentifier.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/toidentifier|src\/toidentifier\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-toidentifier.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-toidentifier.md"), /nothing can\s+be safely halved/);
});

test("R-727 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/toidentifier/index.js");
  assert.match(vendor, /module\.exports = toIdentifier/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/toidentifier.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/toidentifier\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-toidentifier.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-toidentifier.md"), /No browser\s+run was made/);
});

test("R-727 embedded mirror: adapter and vendor convert identifiers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-toidentifier-embedded-"));
  try {
    const manifest = build({ out, revision: "r727-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/toidentifier.js", "vendor/toidentifier/index.js",
      "vendor/toidentifier/package.json", "vendor/toidentifier/LICENSE",
      "vendor/toidentifier/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/toidentifier.js")).href);
      assert.equal(embedded.toIdentifier("foo bar"), "FooBar");
      assert.equal(embedded.default("foo-bar"), "Foobar");
      assert.equal(embedded.TO_IDENTIFIER_PROVENANCE.version, "1.0.1");
      assert.equal(embedded.default, embedded.toIdentifier);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
