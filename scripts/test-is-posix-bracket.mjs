#!/usr/bin/env node
/* R-677: whole MIT jonschlinkert/is-posix-bracket 0.1.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-posix-bracket.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-posix-bracket/index.js")).href);
const { isPosixBracket } = adapter;

const PIN = "0de773f0d2dbc37f8a71667025809225f9a8e38c";
const LICENSE_SHA = "7c780ed6eea810915c06e5db8718d6fa770c251824ea2578562f68b7becfc528";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "afaa4ba31456ff2ea8142759d9151c8c38930a53594e049eafd701a37868377d",
  "index.js": "70511307e78c8733ed06ba86df090173f6be04bb02a8cb28e9b7a3b97daa701e",
  "package.json": "2c63cf83ea967194bba47483bdb5aa009c7f2fe587caba1d2a030863be1288e1",
};
const BRACKET = /\[([:.=+])(?:[^\[\]]|)+\1\]/;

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

function randomPattern(random) {
  const pieces = ["[", "]", ":", ".", "=", "+", "a", "Z", "0", " ", "\\", "^", "-"];
  let text = "";
  const length = Math.floor(random() * 9);
  for (let i = 0; i < length; i += 1) text += pieces[Math.floor(random() * pieces.length)];
  return text;
}

test("R-677 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-posix-bracket/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-posix-bracket/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-posix-bracket/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-posix-bracket");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-posix-bracket");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 17602);
  for (const expected of [
    "index.js", "package.json", "README.md", "LICENSE", "test.js", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-posix-bracket/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-posix-bracket/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-posix-bracket");
  assert.ok(licence);
  assert.equal(licence.name, "is-posix-bracket 0.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-posix-bracket/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-posix-bracket/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-posix-bracket 0\.1\.1/);
  assert.equal(adapter.IS_POSIX_BRACKET_PROVENANCE.version, "0.1.1");
  assert.equal(adapter.IS_POSIX_BRACKET_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_POSIX_BRACKET_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_POSIX_BRACKET_PROVENANCE.nested, {});
  assert.equal(adapter.default, isPosixBracket);
  assert.equal(isPosixBracket, raw.default);
});

test("R-677 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-posix-bracket/package.json"));
  assert.equal(upstream.name, "is-posix-bracket");
  assert.equal(upstream.version, "0.1.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-677 adapter: fixed POSIX bracket, plain class, mismatched delimiter and non-string cases", () => {
  for (const pattern of [
    "[:alpha:]", "[.ch.]", "[=a=]", "x[[:digit:]]y", "[:alpha:]", "[::]", "[..]", "[==]", "[=a=][.b.]",
  ]) {
    assert.equal(isPosixBracket(pattern), true, pattern);
  }
  for (const pattern of [
    "", "[]", "[a-z]", "[.=:]", "[[:]", "a[b]", "[.a=]", "[=a.]", "[:alpha]", "alpha:]", "[:]",
  ]) {
    assert.equal(isPosixBracket(pattern), false, pattern);
  }
  for (const bad of [undefined, null, 1, true, {}, ["[:alpha:]"], () => "[:alpha:]"]) assert.equal(isPosixBracket(bad), false, typeof bad);
});

test("R-677 property: 400 seeded patterns match raw vendor and preserve POSIX bracket invariant", () => {
  const random = seeded(677);
  for (let i = 0; i < 400; i += 1) {
    const input = randomPattern(random);
    const before = input;
    const actual = isPosixBracket(input);
    const expected = raw.default(input);
    assert.equal(actual, expected, `raw parity ${i} for ${JSON.stringify(input)}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(actual, typeof input === "string" && BRACKET.test(input), `explicit predicate ${i}`);
    assert.equal(input, before, `input unchanged ${i}`);
    assert.equal(isPosixBracket(input), actual, `repeatable result ${i}`);
  }
});

test("R-677 call-site evaluation: no production is-posix-bracket adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-posix-bracket.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-posix-bracket|src\/is-posix-bracket\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-posix-bracket.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-posix-bracket.md"), /nothing can\s+be safely halved/);
});

test("R-677 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-posix-bracket/index.js");
  assert.match(vendor, /module\.exports = function isPosixBracket/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-posix-bracket.js");
  assert.match(adapterText, /vendor\/is-posix-bracket\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-posix-bracket.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-posix-bracket.md"), /No browser\s+run was made/);
});

test("R-677 embedded mirror: adapter and vendor CJS detect brackets outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-posix-bracket-embedded-"));
  try {
    const manifest = build({ out, revision: "r677-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-posix-bracket.js", "vendor/is-posix-bracket/index.js",
      "vendor/is-posix-bracket/package.json", "vendor/is-posix-bracket/LICENSE",
      "vendor/is-posix-bracket/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-posix-bracket.js")).href);
      assert.equal(embedded.isPosixBracket("[:alpha:]"), true);
      assert.equal(embedded.default("[a-z]"), false);
      assert.equal(embedded.IS_POSIX_BRACKET_PROVENANCE.version, "0.1.1");
      assert.equal(embedded.default, embedded.isPosixBracket);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
