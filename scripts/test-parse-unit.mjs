#!/usr/bin/env node
/* R-764: whole MIT mattdesl/parse-unit 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/parse-unit.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/parse-unit/index.js")).href)).default;
const { parseUnit } = adapter;

const PIN = "d6e30cd1e8d6c01c6fce70a924789398aa277bfc";
const LICENSE_SHA = "91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697";
const PUBLISHED = {
  ".npmignore": "ec2e9580b6612d7f6252be41178a16ea3423030a70f8b2964823d7955c3dbcfa",
  "LICENSE.md": "91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697",
  "README.md": "0d09f92c606f8d15f5cc1a456f6f1f6da41ef85ee5d1beebf3fccbb87c2821ba",
  "index.js": "c0bec62ef14a0a63f441f94553119c3a45343897b40dc075347e726211f69294",
  "package.json": "4c36a3dea3d339261380881839e2501961e6e07a56f5db6f3bee8a96fe07420c"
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

test("R-764 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/parse-unit/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/parse-unit/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/parse-unit/LICENSE.md"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "parse-unit");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/mattdesl/parse-unit");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 8);
  assert.equal(entry.bytes, 4128);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/parse-unit/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/parse-unit/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "parse-unit");
  assert.ok(licence);
  assert.equal(licence.name, "parse-unit 1.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/mattdesl/parse-unit/blob/d6e30cd1e8d6c01c6fce70a924789398aa277bfc/LICENSE.md");
  assert.deepEqual(licence.paths, ["vendor/parse-unit/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /parse-unit 1\.0\.1/);
  assert.equal(adapter.PARSE_UNIT_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.PARSE_UNIT_PROVENANCE.commit, PIN);
  assert.equal(adapter.PARSE_UNIT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.PARSE_UNIT_PROVENANCE.nested, {});
  assert.equal(adapter.default, parseUnit);
  assert.equal(parseUnit, raw);
});

test("R-764 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/parse-unit/package.json"));
  assert.equal(upstream.name, "parse-unit");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-764 adapter: fixed numbers, units, exponent forms, spaces, empty and invalid strings, non-strings and reused output arrays", async () => {
  await (function fixedParseUnit() {
    assert.deepEqual(parseUnit("12px"), [12, "px"]);
    assert.deepEqual(parseUnit("12.5em"), [12.5, "em"]);
    assert.deepEqual(parseUnit("-3.5rem"), [-3.5, "rem"]);
    assert.deepEqual(parseUnit("+2 vh"), [2, "vh"]);
    assert.deepEqual(parseUnit("10%"), [10, "%"]);
    assert.deepEqual(parseUnit(" 4px"), [4, "4px"]);
    assert.deepEqual(parseUnit("1e3px"), [1000, "e3px"]);
    assert.deepEqual(parseUnit("abc"), [NaN, "abc"]);
    assert.deepEqual(parseUnit(""), [NaN, ""]);
    assert.deepEqual(parseUnit(12), [12, ""]);
    const outA = [9, "old"];
    const retA = parseUnit("3px", outA);
    assert.equal(retA, outA);
    assert.deepEqual(outA, [3, "px"]);
    const outB = [9, "old"];
    const retB = parseUnit("4rem", outB);
    assert.equal(retB, outB);
    assert.deepEqual(outB, [4, "rem"]);
  })();
});

test("R-764 property: 400 seeded values and output modes match raw vendor and explicit unit-parser model", async () => {
  await (function propertyParseUnit() {
    function model(value, out) {
      const target = out || [0, ""];
      const text = String(value);
      const numeric = /^\s*([+-]?(?:Infinity|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?))/.exec(text);
      const number = numeric ? Number(numeric[1]) : NaN;
      let i = 0;
      while (i < text.length && /[0-9.\-+]/.test(text[i])) i += 1;
      while (i < text.length && /\s/.test(text[i])) i += 1;
      let j = i;
      while (j < text.length && !/[\n\r\u2028\u2029]/.test(text[j])) j += 1;
      target[0] = number;
      target[1] = text.slice(i, j);
      return target;
    }
    const random = seeded(764);
    const numbers = ["0", "1", "12", "12.5", ".5", "5.", "1e2", "1e-2", "+2", "-3.5"];
    const units = ["px", "em", "%", "rem", "", "vh", "x-y", ",2"];
    const pool = [12, 0, -3.5, null, undefined, true, false, [1, 2], {}, NaN, Infinity, -Infinity, "", "abc", " 4px", "+ 1", "1e", "1e3px", "\n1"];
    for (let i = 0; i < 400; i += 1) {
      let value;
      if (i % 3 === 0) value = pool[Math.floor(random() * pool.length)];
      else if (i % 3 === 1) value = numbers[Math.floor(random() * numbers.length)] + (i % 2 === 0 ? " " : "") + units[Math.floor(random() * units.length)];
      else {
        const chars = "0123456789.-+ eEpx%\n";
        const length = Math.floor(random() * 12);
        value = "";
        for (let k = 0; k < length; k += 1) value += chars[Math.floor(random() * chars.length)];
      }
      const passOut = i % 3 !== 0;
      const outA = passOut ? [] : undefined;
      const outR = passOut ? [] : undefined;
      const outM = passOut ? [] : undefined;
      const actual = passOut ? parseUnit(value, outA) : parseUnit(value);
      const rawOut = passOut ? raw(value, outR) : raw(value);
      const expected = passOut ? model(value, outM) : model(value);
      assert.equal(actual, passOut ? outA : actual, "adapter output identity " + i);
      assert.deepEqual(actual, rawOut, "raw parity " + i);
      assert.deepEqual(actual, expected, "model parity " + i);
      if (passOut) {
        assert.equal(rawOut, outR, "raw output identity " + i);
        assert.equal(expected, outM, "model output identity " + i);
      }
    }
  })();
});

test("R-764 call-site evaluation: no production parse-unit adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/parse-unit.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/parse-unit|src\/parse-unit\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-parse-unit.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-parse-unit.md"), /nothing can\s+be safely halved/);
});

test("R-764 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/parse-unit/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/parse-unit.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/parse-unit/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-parse-unit.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-parse-unit.md"), /No browser\s+run was made/);
});

test("R-764 embedded mirror: adapter and vendor number and unit parsing outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-parse-unit-embedded-"));
  try {
    const manifest = build({ out, revision: "r764-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/parse-unit.js",
      "vendor/parse-unit/index.js",
      "vendor/parse-unit/package.json",
      "vendor/parse-unit/LICENSE.md",
      "vendor/parse-unit/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/parse-unit.js")).href);
      await (function embeddedParseUnit(embedded) {
    assert.deepEqual(embedded.parseUnit("12px"), [12, "px"]);
    assert.deepEqual(embedded.parseUnit("abc"), [NaN, "abc"]);
    assert.deepEqual(embedded.parseUnit(12), [12, ""]);
    const out = [0, "old"];
    assert.equal(embedded.parseUnit("3rem", out), out);
    assert.deepEqual(out, [3, "rem"]);
    assert.equal(embedded.default, embedded.parseUnit);
    assert.equal(embedded.PARSE_UNIT_PROVENANCE.version, "1.0.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
