#!/usr/bin/env node
/* R-720: whole MIT kevva/is-gzip 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-gzip.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-gzip/index.js")).href)).default;
const { isGzip } = adapter;

const PIN = "13dab7c877787bd5cff9de5482b1736f00df99c6";
const LICENSE_SHA = "69dee148a2cc470554dfa7142e830662062394d0fe67cddd379aba90dc60d6b3";
const PUBLISHED = {
  "index.js": "a6eec63129dd7e0102e9a25204078ce9dde0f6eb9ee6233ffcbc2370b5b8fa7f",
  "license": LICENSE_SHA,
  "package.json": "782406c2a1dcf780944deb80072d0dde257f1f373d4cdbb19a28637fc550e7b2",
  "readme.md": "521b3543f5ea022c4882ab4d31fd628eba09515e0021282465fb18543f24eea7",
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

function explicitMatch(buffer) {
  if (!buffer || buffer.length < 3) return false;
  return buffer[0] === 0x1f && buffer[1] === 0x8b && buffer[2] === 0x08;
}

test("R-720 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-gzip/license"), true);
  assert.equal(sha256(read("vendor/is-gzip/license")), LICENSE_SHA);
  assert.match(read("vendor/is-gzip/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-gzip");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/kevva/is-gzip");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 5622);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "fixture.tar.gz", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-gzip/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-gzip/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-gzip");
  assert.ok(licence);
  assert.equal(licence.name, "is-gzip 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/kevva/is-gzip/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-gzip/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-gzip 2\.0\.0/);
  assert.equal(adapter.IS_GZIP_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.IS_GZIP_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_GZIP_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_GZIP_PROVENANCE.nested, {});
  assert.equal(adapter.default, isGzip);
  assert.equal(isGzip, raw);
});

test("R-720 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-gzip/package.json"));
  assert.equal(upstream.name, "is-gzip");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-720 adapter: fixed gzip headers and rejection", () => {
  for (const value of [[0x1f, 0x8b, 0x08], new Uint8Array([0x1f, 0x8b, 0x08]), [0x1f, 0x8b, 0x08, 0x00], [0x1f, 0x8b, 0x08, 0xff]]) {
    assert.equal(isGzip(value), true, JSON.stringify(Array.from(value)));
  }
  for (const value of [[0x1f, 0x8b], [], new Uint8Array([0x1f, 0x8b]), [0x1f, 0x8b, 0x00], [0x00, 0x8b, 0x08], null, undefined, {}, "abc", 0, 1]) {
    assert.equal(isGzip(value), false, JSON.stringify(value));
  }
});

test("R-720 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(720);
  const values = [
    [0x1f, 0x8b, 0x08], new Uint8Array([0x1f, 0x8b, 0x08]), [0x1f, 0x8b, 0x08, 0x00],
    [0x1f, 0x8b], [], new Uint8Array([0x1f, 0x8b]), [0x1f, 0x8b, 0x00],
    [0x00, 0x8b, 0x08], [0x1f, 0x00, 0x08], [0x1f, 0x8b, 0x09], "abc", "x",
    null, undefined, 0, 1, true, false, {}, { length: 3, 0: 0x1f, 1: 0x8b, 2: 0x08 },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    const actual = isGzip(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isGzip(value), actual, `repeatable result ${i}`);
    const after = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    assert.deepEqual(after, before, `input not mutated ${i}`);
  }
});

test("R-720 call-site evaluation: no production is-gzip adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-gzip.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-gzip|src\/is-gzip\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-gzip.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-gzip.md"), /nothing can\s+be safely halved/);
});

test("R-720 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-gzip/index.js");
  assert.match(vendor, /buf\[0\] === 0x1F/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-gzip.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-gzip\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-gzip.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-gzip.md"), /No browser\s+run was made/);
});

test("R-720 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-gzip-embedded-"));
  try {
    const manifest = build({ out, revision: "r720-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-gzip.js", "vendor/is-gzip/index.js",
      "vendor/is-gzip/package.json", "vendor/is-gzip/license",
      "vendor/is-gzip/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-gzip.js")).href);
      assert.equal(embedded.isGzip([0x1f, 0x8b, 0x08]), true);
      assert.equal(embedded.default([0x1f, 0x8b]), false);
      assert.equal(embedded.IS_GZIP_PROVENANCE.version, "2.0.0");
      assert.equal(embedded.default, embedded.isGzip);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
