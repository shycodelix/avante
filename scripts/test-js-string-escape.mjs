#!/usr/bin/env node
/* R-676: whole MIT joliss/js-string-escape 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/js-string-escape.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/js-string-escape/index.js")).href);
const { jsStringEscape } = adapter;

const PIN = "66d3aff579a45fae65c3d9f8740e44009cdbda26";
const LICENSE_SHA = "a883e20a0f4f5d3d5fc883ac9b725b05db26c3ea527a0a494770a92201b6b6ae";
const PUBLISHED = {
  "CHANGELOG.md": "96275079b8a5dfaace22b67fb44d4fa61e397bf6cb122cbcafb0d4e14225c23b",
  "LICENSE": LICENSE_SHA,
  "README.md": "b7a4a0dfea80d0d043748d6ac51075cec27ce7f3b0c22ff74fd29ed47a83a39f",
  "index.js": "5b085545e3a98ac8ab7e50d6c5d2403deeed2e23060b950e99111ed9f138de56",
  "package.json": "7ddced37486c73158097bf8d2f9206ca3c089e62d88f1520cd8ba29a4c058bbf",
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

function randomText(random) {
  const pieces = ["a", "Z", " ", "\t", "\0", "'", "\"", "\\", "\n", "\r", "\u2028", "\u2029", "é", "한", "$", "`"];
  let text = "";
  const length = Math.floor(random() * 8);
  for (let i = 0; i < length; i += 1) text += pieces[Math.floor(random() * pieces.length)];
  return text;
}

test("R-676 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/js-string-escape/LICENSE"), true);
  assert.equal(sha256(read("vendor/js-string-escape/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/js-string-escape/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "js-string-escape");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/joliss/js-string-escape");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 9);
  assert.equal(entry.bytes, 6023);
  for (const expected of [
    "index.js", "package.json", "README.md", "LICENSE", "CHANGELOG.md",
    "test/test.js", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/js-string-escape/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/js-string-escape/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "js-string-escape");
  assert.ok(licence);
  assert.equal(licence.name, "js-string-escape 1.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/joliss/js-string-escape/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/js-string-escape/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /js-string-escape 1\.0\.1/);
  assert.equal(adapter.JS_STRING_ESCAPE_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.JS_STRING_ESCAPE_PROVENANCE.commit, PIN);
  assert.equal(adapter.JS_STRING_ESCAPE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.JS_STRING_ESCAPE_PROVENANCE.nested, {});
  assert.equal(adapter.default, jsStringEscape);
  assert.equal(jsStringEscape, raw.default);
});

test("R-676 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/js-string-escape/package.json"));
  assert.equal(upstream.name, "js-string-escape");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-676 adapter: fixed quotes, backslashes, line terminators, controls and coercion", () => {
  assert.equal(jsStringEscape("abc"), "abc");
  assert.equal(jsStringEscape("a'b"), "a\\'b");
  assert.equal(jsStringEscape("a\"b"), "a\\\"b");
  assert.equal(jsStringEscape("a\\b"), "a\\\\b");
  assert.equal(jsStringEscape("a\nb"), "a\\nb");
  assert.equal(jsStringEscape("a\rb"), "a\\rb");
  assert.equal(jsStringEscape("a\u2028b"), "a\\u2028b");
  assert.equal(jsStringEscape("a\u2029b"), "a\\u2029b");
  assert.equal(jsStringEscape("a\tb"), "a\tb");
  assert.equal(jsStringEscape("\0"), "\0");
  assert.equal(jsStringEscape(null), "null");
  assert.equal(jsStringEscape(undefined), "undefined");
  assert.equal(jsStringEscape(123), "123");
  assert.equal(jsStringEscape({ toString() { return "x\ny"; } }), "x\\ny");
});

test("R-676 property: 400 seeded strings match raw vendor and satisfy escaping invariants", () => {
  const random = seeded(676);
  for (let i = 0; i < 400; i += 1) {
    const input = randomText(random);
    const before = input;
    const actual = jsStringEscape(input);
    const expected = raw.default(input);
    assert.equal(actual, expected, `raw parity ${i} for ${JSON.stringify(input)}`);
    assert.equal(typeof actual, "string", `string result ${i}`);
    assert.equal(input, before, `input unchanged ${i}`);
    assert.doesNotMatch(actual, /[\n\r\u2028\u2029]/, `no raw line terminator ${i}`);
    assert.equal(jsStringEscape(input), actual, `repeatable result ${i}`);
    assert.equal(actual.length >= input.length, true, `escaping never shortens ${i}`);
  }
});

test("R-676 call-site evaluation: no production js-string-escape adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/js-string-escape.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/js-string-escape|src\/js-string-escape\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-js-string-escape.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-js-string-escape.md"), /nothing can\s+be safely halved/);
});

test("R-676 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/js-string-escape/index.js");
  assert.match(vendor, /module\.exports = function/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/js-string-escape.js");
  assert.match(adapterText, /vendor\/js-string-escape\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-js-string-escape.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-js-string-escape.md"), /No browser\s+run was made/);
});

test("R-676 embedded mirror: adapter and vendor CJS escape outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-js-string-escape-embedded-"));
  try {
    const manifest = build({ out, revision: "r676-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/js-string-escape.js", "vendor/js-string-escape/index.js",
      "vendor/js-string-escape/package.json", "vendor/js-string-escape/LICENSE",
      "vendor/js-string-escape/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/js-string-escape.js")).href);
      assert.equal(embedded.jsStringEscape("a\nb\"c"), "a\\nb\\\"c");
      assert.equal(embedded.default("x\\y"), "x\\\\y");
      assert.equal(embedded.JS_STRING_ESCAPE_PROVENANCE.version, "1.0.1");
      assert.equal(embedded.default, embedded.jsStringEscape);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
