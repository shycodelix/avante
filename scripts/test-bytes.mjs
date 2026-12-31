#!/usr/bin/env node
/* R-726: whole MIT visionmedia/bytes.js 3.1.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/bytes.js")).href);
const rawModule = await import(pathToFileURL(join(ROOT, "vendor/bytes/index.js")).href);
const raw = rawModule.default;
const { bytes } = adapter;

const PIN = "9ddc13b6c66e0cb293616fba246e05db4b6cef4d";
const LICENSE_SHA = "e3b44af066615de2ea48d18d852d0762f18c0b2efcea714fa48a6f729d405b85";
const PUBLISHED = {
  "History.md": "b335e48648e33bd56c3bcadbdad4c5a8b419099e7369d3dc845c106ddb49fc1c",
  "LICENSE": LICENSE_SHA,
  "Readme.md": "761e5a8818f8de496a4df6632fa30df65b62e00d5db2b297096c63e07d61f740",
  "index.js": "893fcbbbe962dc00e40dc2e4b20e76e92d874dd257345003c6575d940e91a37f",
  "package.json": "99b21c09ce812dc76a06cd87c4753247cb9615c6a8501c5a5a9d9caa22ea2d12",
};
const UNITS = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4, pb: 1024 ** 5 };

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

function explicitFormat(value) {
  if (!Number.isFinite(value)) return null;
  const mag = Math.abs(value);
  let unit = "B";
  if (mag >= UNITS.pb) unit = "PB";
  else if (mag >= UNITS.tb) unit = "TB";
  else if (mag >= UNITS.gb) unit = "GB";
  else if (mag >= UNITS.mb) unit = "MB";
  else if (mag >= UNITS.kb) unit = "KB";
  let str = (value / UNITS[unit.toLowerCase()]).toFixed(2);
  str = str.replace(/(?:\.0*|(\.[^0]+)0+)$/, "$1");
  return str + unit;
}

test("R-726 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/bytes/LICENSE"), true);
  assert.equal(sha256(read("vendor/bytes/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/bytes/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "bytes");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/visionmedia/bytes.js");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.1.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 29717);
  for (const expected of ["index.js", "package.json", "Readme.md", "LICENSE", "History.md", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/bytes/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/bytes/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "bytes");
  assert.ok(licence);
  assert.equal(licence.name, "bytes 3.1.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/visionmedia/bytes.js/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/bytes/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /bytes 3\.1\.2/);
  assert.equal(adapter.BYTES_PROVENANCE.version, "3.1.2");
  assert.equal(adapter.BYTES_PROVENANCE.commit, PIN);
  assert.equal(adapter.BYTES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.BYTES_PROVENANCE.nested, {});
  assert.equal(adapter.default, bytes);
  assert.equal(bytes, raw);
  assert.equal(bytes.format, raw.format);
  assert.equal(bytes.parse, raw.parse);
});

test("R-726 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/bytes/package.json"));
  assert.equal(upstream.name, "bytes");
  assert.equal(upstream.version, "3.1.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["lint", "test", "test-ci", "test-cov"]);
});

test("R-726 adapter: fixed parse, format and rejection", () => {
  assert.equal(bytes("1kb"), 1024);
  assert.equal(bytes("1.5kb"), 1536);
  assert.equal(bytes("1mb"), 1048576);
  assert.equal(bytes("1gb"), 1073741824);
  assert.equal(bytes("1tb"), 1099511627776);
  assert.equal(bytes("1pb"), 1125899906842624);
  assert.equal(bytes("1024b"), 1024);
  assert.equal(bytes("0b"), 0);
  assert.equal(bytes("-1kb"), -1024);
  assert.equal(bytes("1 KB"), 1024);
  assert.equal(bytes("foo"), null);
  assert.equal(bytes.parse(2048), 2048);
  assert.equal(bytes(1024), "1KB");
  assert.equal(bytes(1536), "1.5KB");
  assert.equal(bytes(0), "0B");
  assert.equal(bytes(-1024), "-1KB");
  assert.equal(bytes(1234567), "1.18MB");
  assert.equal(bytes(1024, { unitSeparator: " " }), "1 KB");
  assert.equal(bytes(1024, { fixedDecimals: true }), "1.00KB");
  assert.equal(bytes(1234567, { thousandsSeparator: "," }), "1.18MB");
  assert.equal(bytes(1024, { unit: "kb" }), "1kb");
  for (const value of [NaN, Infinity, -Infinity, null, undefined, {}, []]) assert.equal(bytes(value), null);
});

test("R-726 property: 400 seeded parse and format inputs match raw vendor and explicit model", () => {
  const random = seeded(726);
  const names = Object.keys(UNITS);
  for (let i = 0; i < 400; i += 1) {
    if (random() < 0.5) {
      const value = Math.floor(random() * 100000) / 100;
      const unit = names[Math.floor(random() * names.length)];
      const text = `${value}${random() < 0.5 ? " " : ""}${random() < 0.5 ? unit.toUpperCase() : unit}`;
      const expected = Math.floor(value * UNITS[unit]);
      assert.equal(bytes(text), expected, `parse explicit ${i}`);
      assert.equal(bytes(text), raw(text), `parse raw ${i}`);
      assert.equal(bytes(text), bytes(text), `parse repeatable ${i}`);
    } else {
      const value = Math.floor(random() * 2 * UNITS.pb + 0.5);
      const expected = explicitFormat(value);
      const actual = bytes(value);
      assert.equal(actual, expected, `format explicit ${i}`);
      assert.equal(actual, raw(value), `format raw ${i}`);
      assert.equal(typeof actual, "string", `format string ${i}`);
      const parsed = bytes(actual);
      assert.equal(typeof parsed, "number", `roundtrip number ${i}`);
      const unit = actual.replace(/^-?[\d.]+/, "").toLowerCase();
      const step = UNITS[unit];
      assert.ok(Math.abs(parsed - value) <= 0.005 * step + 1, `roundtrip tolerance ${i}`);
      assert.equal(bytes(value), actual, `format repeatable ${i}`);
    }
  }
});

test("R-726 call-site evaluation: no production bytes adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/bytes.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/bytes|src\/bytes\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-bytes.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-bytes.md"), /nothing can\s+be safely halved/);
});

test("R-726 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/bytes/index.js");
  assert.match(vendor, /module\.exports = bytes/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/bytes.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/bytes\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-bytes.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-bytes.md"), /No browser\s+run was made/);
});

test("R-726 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-bytes-embedded-"));
  try {
    const manifest = build({ out, revision: "r726-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/bytes.js", "vendor/bytes/index.js",
      "vendor/bytes/package.json", "vendor/bytes/LICENSE",
      "vendor/bytes/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/bytes.js")).href);
      assert.equal(embedded.bytes("1kb"), 1024);
      assert.equal(embedded.default(2048), "2KB");
      assert.equal(embedded.BYTES_PROVENANCE.version, "3.1.2");
      assert.equal(embedded.default, embedded.bytes);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
