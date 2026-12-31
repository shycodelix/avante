#!/usr/bin/env node
/* R-767: whole MIT sindresorhus/in-range 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/in-range.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/in-range/index.js")).href)).default;
const { inRange } = adapter;

const PIN = "babef63474651323161b92ffae35166dcb3d204c";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "46d7d2050ec94d5160c2e80e6c23e678626c183ea3f8778bfdd78a637d9c1ec6",
  "index.js": "9ff18df599e0065199dfd3a4bf345381bda732e244114bc23fa05e1a0b184998",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "c02018db90648d799a7d23fe983b26158dbe57d33e2c7b396f974c21b3d806ed",
  "readme.md": "8e5003529a624f155d0229d2d0aaf10cb066bbbd354d5ddf76e1a2c2f30b5f95"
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
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-767 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/in-range/license"), true);
  assert.equal(sha256(read("vendor/in-range/license")), LICENSE_SHA);
  assert.match(read("vendor/in-range/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "in-range");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/in-range");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 6274);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/in-range/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/in-range/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "in-range");
  assert.ok(licence);
  assert.equal(licence.name, "in-range 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/in-range/blob/babef63474651323161b92ffae35166dcb3d204c/license");
  assert.deepEqual(licence.paths, ["vendor/in-range/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /in-range 3\.0\.0/);
  assert.equal(adapter.IN_RANGE_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IN_RANGE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IN_RANGE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IN_RANGE_PROVENANCE.nested, {});
  assert.equal(adapter.default, inRange);
  assert.equal(inRange, raw);
});

test("R-767 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/in-range/package.json"));
  assert.equal(upstream.name, "in-range");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-767 adapter: fixed inclusive bounds, reversed bounds, defaults, BigInt pairs, NaN, infinities and errors", async () => {
  await (function fixedInRange() {
    assert.equal(inRange(5, {start: 0, end: 10}), true);
    assert.equal(inRange(0, {start: 0, end: 10}), true);
    assert.equal(inRange(10, {start: 0, end: 10}), true);
    assert.equal(inRange(-1, {start: 0, end: 10}), false);
    assert.equal(inRange(11, {start: 0, end: 10}), false);
    assert.equal(inRange(5, {start: 10, end: 0}), true);
    assert.equal(inRange(0, {start: 10, end: 0}), true);
    assert.equal(inRange(11, {start: 10, end: 0}), false);
    assert.equal(inRange(5, {end: 10}), true);
    assert.equal(inRange(-1, {end: 10}), false);
    assert.equal(inRange(5n, {start: 0, end: 10}), true);
    assert.equal(inRange(5n, {start: 0n, end: 10n}), true);
    assert.equal(inRange(11n, {start: 0n, end: 10n}), false);
    assert.equal(inRange(5, {start: 10n, end: 0n}), true);
    assert.equal(inRange(NaN, {start: 0, end: 10}), false);
    assert.equal(inRange(5, {start: NaN, end: 10}), false);
    assert.equal(inRange(5, {start: 0, end: NaN}), false);
    assert.equal(inRange(Infinity, {start: 0, end: Infinity}), true);
    assert.equal(inRange(-Infinity, {start: -Infinity, end: 0}), true);
    assert.throws(() => inRange("5", {start: 0, end: 10}), TypeError);
    assert.throws(() => inRange(5, {start: "0", end: 10}), TypeError);
    assert.throws(() => inRange(5, {start: 0}), TypeError);
    assert.throws(() => inRange(5), TypeError);
    assert.throws(() => inRange(5, null), TypeError);
  })();
});

test("R-767 property: 400 seeded numeric, BigInt and invalid pairs match raw vendor and explicit interval model", async () => {
  await (function propertyInRange() {
    function model(number, options) {
      if (options === undefined || options === null) throw new TypeError("Expected options object");
      const {start = 0, end} = options;
      const isNumberOrBigInt = (value) => typeof value === "number" || typeof value === "bigint";
      if (!isNumberOrBigInt(number) || !isNumberOrBigInt(start) || !isNumberOrBigInt(end)) {
        throw new TypeError("Expected each argument to be either a number or a BigInt");
      }
      if ([number, start, end].some((value) => typeof value === "number" && Number.isNaN(value))) return false;
      const low = start < end ? start : end;
      const high = end > start ? end : start;
      return number >= low && number <= high;
    }
    const random = seeded(767);
    const gen = () => {
      const kind = Math.floor(random() * 7);
      if (kind === 0) return Math.floor(random() * 41) - 20;
      if (kind === 1) return (Math.floor(random() * 41) - 20) + 0.5;
      if (kind === 2) return BigInt(Math.floor(random() * 41) - 20);
      if (kind === 3) return NaN;
      if (kind === 4) return Math.floor(random() * 2) === 0 ? Infinity : -Infinity;
      if (kind === 5) return random() < 0.5 ? 0 : -0;
      return Math.floor(random() * 3);
    };
    for (let i = 0; i < 400; i += 1) {
      let number, start, end, options;
      if (i % 19 === 0) {
        const bad = i % 3 === 0 ? "5" : (i % 3 === 1 ? null : undefined);
        if (i % 5 === 0) { number = bad; start = 0; end = 10; }
        else if (i % 5 === 1) { number = 5; start = bad; end = 10; }
        else { number = 5; start = 0; end = bad; }
        options = i % 2 === 0 ? {start, end} : {start, end: 10};
        if (i % 5 === 2) options = {start, end: bad};
      } else {
        number = gen();
        start = gen();
        end = gen();
        const mode = i % 3;
        if (mode === 0) options = {end};
        else if (mode === 1) options = {start, end};
        else options = {start: i % 2 === 0 ? undefined : start, end};
      }
      let actual, rawOut, expected, aErr, rErr, mErr;
      try { actual = inRange(number, options); } catch (e) { aErr = e; }
      try { rawOut = raw(number, options); } catch (e) { rErr = e; }
      try { expected = model(number, options); } catch (e) { mErr = e; }
      if (mErr) {
        assert.ok(aErr && rErr, "both throw " + i);
        assert.equal(aErr.message, mErr.message, "message " + i);
        assert.equal(rErr.message, mErr.message, "raw message " + i);
      } else {
        assert.equal(aErr, undefined, "no adapter error " + i);
        assert.equal(rErr, undefined, "no raw error " + i);
        assert.equal(actual, rawOut, "raw parity " + i);
        assert.equal(actual, expected, "model parity " + i);
        assert.equal(typeof actual, "boolean", "boolean " + i);
      }
    }
  })();
});

test("R-767 call-site evaluation: no production in-range adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/in-range.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/in-range|src\/in-range\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-in-range.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-in-range.md"), /nothing can\s+be safely halved/);
});

test("R-767 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/in-range/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/in-range.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/in-range/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-in-range.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-in-range.md"), /No browser\s+run was made/);
});

test("R-767 embedded mirror: adapter and vendor inclusive range checks outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-in-range-embedded-"));
  try {
    const manifest = build({ out, revision: "r767-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/in-range.js",
      "vendor/in-range/index.js",
      "vendor/in-range/package.json",
      "vendor/in-range/license",
      "vendor/in-range/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/in-range.js")).href);
      await (function embeddedInRange(embedded) {
    assert.equal(embedded.inRange(5, {start: 0, end: 10}), true);
    assert.equal(embedded.inRange(-1, {start: 0, end: 10}), false);
    assert.equal(embedded.inRange(5n, {start: 0, end: 10}), true);
    assert.equal(embedded.inRange(5, {start: 10, end: 0}), true);
    assert.throws(() => embedded.inRange("5", {start: 0, end: 10}), TypeError);
    assert.equal(embedded.default, embedded.inRange);
    assert.equal(embedded.IN_RANGE_PROVENANCE.version, "3.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
