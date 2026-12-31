#!/usr/bin/env node
/* R-721: whole MIT sindresorhus/is-jpg 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-jpg.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-jpg/index.js")).href)).default;
const { isJpg } = adapter;

const PIN = "a1f9fc4dfaed76e043b54cfdf84361e2a1e7a354";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "31c953ff32a88af4e94e46bedd26c6745bfbee0649f844b65c07a2aecfe6efc8",
  "license": LICENSE_SHA,
  "package.json": "e354903442f847d889daa8e73883b3bbbac8da022afac7db80cecedb39efc522",
  "readme.md": "578c97e80bde526f001c4e7859f88c6c6ccbe2d356d8af84f42f1ed277569993",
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
  return buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
}

test("R-721 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-jpg/license"), true);
  assert.equal(sha256(read("vendor/is-jpg/license")), LICENSE_SHA);
  assert.match(read("vendor/is-jpg/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-jpg");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-jpg");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 16);
  assert.equal(entry.bytes, 247375);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "fixture.jpg", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-jpg/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-jpg/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-jpg");
  assert.ok(licence);
  assert.equal(licence.name, "is-jpg 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-jpg/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-jpg/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-jpg 3\.0\.0/);
  assert.equal(adapter.IS_JPG_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_JPG_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_JPG_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_JPG_PROVENANCE.nested, {});
  assert.equal(adapter.default, isJpg);
  assert.equal(isJpg, raw);
});

test("R-721 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-jpg/package.json"));
  assert.equal(upstream.name, "is-jpg");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-721 adapter: fixed JPEG headers and rejection", () => {
  for (const value of [[255, 216, 255], new Uint8Array([255, 216, 255]), [0xff, 0xd8, 0xff, 0x00], [255, 216, 255, 1, 2]]) {
    assert.equal(isJpg(value), true, JSON.stringify(Array.from(value)));
  }
  for (const value of [[255, 216], [], new Uint8Array([255, 216]), [255, 216, 254], [255, 215, 255], [0, 216, 255], null, undefined, {}, "abc", 0, 1]) {
    assert.equal(isJpg(value), false, JSON.stringify(value));
  }
});

test("R-721 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(721);
  const values = [
    [255, 216, 255], new Uint8Array([255, 216, 255]), [0xff, 0xd8, 0xff, 0x00],
    [255, 216], [], new Uint8Array([255, 216]), [255, 216, 254],
    [255, 215, 255], [0, 216, 255], [254, 216, 255], "abc", "x",
    null, undefined, 0, 1, true, false, {}, { length: 3, 0: 255, 1: 216, 2: 255 },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    const actual = isJpg(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isJpg(value), actual, `repeatable result ${i}`);
    const after = value && (Array.isArray(value) || ArrayBuffer.isView(value)) ? Array.from(value) : value;
    assert.deepEqual(after, before, `input not mutated ${i}`);
  }
});

test("R-721 call-site evaluation: no production is-jpg adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-jpg.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-jpg|src\/is-jpg\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-jpg.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-jpg.md"), /nothing can\s+be safely halved/);
});

test("R-721 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-jpg/index.js");
  assert.match(vendor, /buffer\[0\] === 255/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-jpg.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-jpg\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-jpg.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-jpg.md"), /No browser\s+run was made/);
});

test("R-721 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-jpg-embedded-"));
  try {
    const manifest = build({ out, revision: "r721-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-jpg.js", "vendor/is-jpg/index.js",
      "vendor/is-jpg/package.json", "vendor/is-jpg/license",
      "vendor/is-jpg/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-jpg.js")).href);
      assert.equal(embedded.isJpg([255, 216, 255]), true);
      assert.equal(embedded.default([255, 216]), false);
      assert.equal(embedded.IS_JPG_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.isJpg);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
