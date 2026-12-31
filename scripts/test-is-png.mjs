#!/usr/bin/env node
/* R-724: whole MIT sindresorhus/is-png 3.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-png.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-png/index.js")).href)).default;
const { isPng } = adapter;

const PIN = "b410a545b1d1767a7499958289f6eb70eeb267c2";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "1ace3b4568ee1538f0a4923d370468cf6ce9ff7d5bbf145ed7e8894e211dfe59",
  "index.js": "6f46f5f6e0742515f6d9615b90399789a5eb8a280c4d4ca767abe9853ae12741",
  "license": LICENSE_SHA,
  "package.json": "7770e5fc082a42cbaa04cc7906b63d4bfd8e666f0b38b9cc56d3371bfba46c34",
  "readme.md": "35bb7ba5744750cae3a61d7c1d944bda8374624212de772a6569d4382934c286",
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

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
function explicitMatch(buffer) {
  if (!buffer || buffer.length < 8) return false;
  return PNG.every((byte, index) => buffer[index] === byte);
}

test("R-724 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-png/license"), true);
  assert.equal(sha256(read("vendor/is-png/license")), LICENSE_SHA);
  assert.match(read("vendor/is-png/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-png");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-png");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 119380);
  for (const expected of ["index.d.ts", "index.js", "package.json", "readme.md", "license", "fixture.png", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-png/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-png/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-png");
  assert.ok(licence);
  assert.equal(licence.name, "is-png 3.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-png/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-png/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-png 3\.0\.1/);
  assert.equal(adapter.IS_PNG_PROVENANCE.version, "3.0.1");
  assert.equal(adapter.IS_PNG_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_PNG_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_PNG_PROVENANCE.nested, {});
  assert.equal(adapter.default, isPng);
  assert.equal(isPng, raw);
});

test("R-724 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-png/package.json"));
  assert.equal(upstream.name, "is-png");
  assert.equal(upstream.version, "3.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-724 adapter: fixed PNG signature and rejection", () => {
  for (const value of [PNG, new Uint8Array(PNG), [...PNG, 0], [...PNG, 0xff, 0x00]]) {
    assert.equal(isPng(value), true, JSON.stringify(Array.from(value)));
  }
  for (const value of [PNG.slice(0, 7), [], new Uint8Array(PNG.slice(0, 7)), null, undefined, {}, "abcdefgh", 0, 1]) {
    assert.equal(isPng(value), false, JSON.stringify(value));
  }
  for (let index = 0; index < PNG.length; index += 1) {
    const wrong = [...PNG];
    wrong[index] ^= 0x01;
    assert.equal(isPng(wrong), false, `wrong byte at ${index}`);
  }
});

test("R-724 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(724);
  const wrongByte = [...PNG];
  wrongByte[4] ^= 0x01;
  const values = [
    PNG, new Uint8Array(PNG), [...PNG, 0], [...PNG, 0xff],
    PNG.slice(0, 7), [], new Uint8Array(PNG.slice(0, 7)), wrongByte,
    [...PNG.slice(0, 7), 0x00], [0x00, ...PNG.slice(1)], "abcdefgh", "x",
    null, undefined, 0, 1, true, false, {},
    { length: 8, 0: 0x89, 1: 0x50, 2: 0x4e, 3: 0x47, 4: 0x0d, 5: 0x0a, 6: 0x1a, 7: 0x0a },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    const actual = isPng(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isPng(value), actual, `repeatable result ${i}`);
    const after = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    assert.deepEqual(after, before, `input not mutated ${i}`);
  }
});

test("R-724 call-site evaluation: no production is-png adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-png.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-png|src\/is-png\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-png.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-png.md"), /nothing can\s+be safely halved/);
});

test("R-724 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-png/index.js");
  assert.match(vendor, /buffer\[0\] === 0x89/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-png.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-png\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-png.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-png.md"), /No browser\s+run was made/);
});

test("R-724 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-png-embedded-"));
  try {
    const manifest = build({ out, revision: "r724-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-png.js", "vendor/is-png/index.js",
      "vendor/is-png/package.json", "vendor/is-png/license",
      "vendor/is-png/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-png.js")).href);
      assert.equal(embedded.isPng(PNG), true);
      assert.equal(embedded.default([0x89, 0x50]), false);
      assert.equal(embedded.IS_PNG_PROVENANCE.version, "3.0.1");
      assert.equal(embedded.default, embedded.isPng);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
