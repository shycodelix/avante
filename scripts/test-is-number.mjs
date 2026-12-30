#!/usr/bin/env node
/* R-644: whole MIT jonschlinkert/is-number v7.0.0 vendor tree,
   separate Node-only ESM interop adapter, call-site evaluation, seeded predicates and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-number.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-number/index.js")).href);
const { isNumber } = adapter;

const PIN = "98e8ff1da1a89f93d1397a24d7413ed15421c139";
const LICENSE_SHA = "35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "8e676a0587ba350889df0a5fb883aeab26609ee36432e29441f55af3a0cb16ba",
  "index.js": "04255e482e181687823a95b207802ddd32e746c65dce4c95a5176fc192735960",
  "package.json": "51c133f4e41df982aef69027249ff9d7262645029f437d079adc7c83328fb620",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

function invariant(value) {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed !== "" && Number.isFinite(Number(trimmed));
  }
  return false;
}

test("R-644 vendor: whole pinned MIT is-number repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/is-number/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-number/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-number/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-number");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-number");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "7.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 16);
  assert.equal(entry.bytes, 25209);
  for (const expected of ["index.js", "test.js", "package.json", "README.md", ".travis.yml", "benchmark/index.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-number/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/is-number/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-number");
  assert.ok(licence);
  assert.equal(licence.name, "is-number 7.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-number/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-number/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-number 7\.0\.0/);
  assert.equal(adapter.IS_NUMBER_PROVENANCE.version, "7.0.0");
  assert.equal(adapter.IS_NUMBER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_NUMBER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_NUMBER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isNumber);
});

test("R-644 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/is-number/package.json"));
  assert.equal(upstream.name, "is-number");
  assert.equal(upstream.version, "7.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "index.js");
  assert.equal(upstream.type, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-644 adapter: fixed true and false fixtures match upstream semantics", () => {
  const trues = [
    0xff, 5e3, 0, 0.1, -0.1, -1.1, 37, 3.14, 1, 1.1, 10, 10.1, 100, -100,
    "0.1", "-0.1", "-1.1", "0", "012", "0xff", "1", "1.1", "10", "10.10", "100", "5e3", "   56\r\n  ",
    Math.LN2, parseInt("012"), parseFloat("012"), Math.abs(1), Math.acos(1), Math.asin(1), Math.atan(1),
    Math.atan2(1, 2), Math.ceil(1), Math.cos(1), Math.E, Math.exp(1), Math.floor(1), Math.LN10, Math.log(1),
    Math.LOG10E, Math.LOG2E, Math.max(1, 2), Math.min(1, 2), Math.PI, Math.pow(1, 2), Math.pow(5, 5),
    Math.random(1), Math.round(1), Math.sin(1), Math.sqrt(1), Math.SQRT1_2, Math.SQRT2, Math.tan(1),
    Number.MAX_VALUE, Number.MIN_VALUE, "0.0", "0x0", "0e+5", "000", "0.0e-5", "0.0E5",
    +"", +1, +3.14, +37, +5, +[], +false, +Math.LN2, +true, +null, +new Date(), -0, " -0 ", "\t0x10\n",
  ];
  for (const value of trues) assert.equal(isNumber(value), true, `expected true for ${String(value)}`);

  const falses = [
    "   ", "\r\n\t", "", "3a", "abc", "false", "null", "true", "undefined", +"abc", +/foo/, +[1, 2, 4],
    +Infinity, +Math.sin, +NaN, +undefined, +{ a: 1 }, +{}, /foo/, [1, 2, 3], [1], [], true, false,
    +function () {}, function () {}, Infinity, -Infinity, Math.sin, NaN, new Date(), null, undefined, {},
    "Infinity", "-Infinity", "NaN", "0x", "1px", "1,2", " 1 2 ", Symbol("1"),
  ];
  for (const value of falses) assert.equal(isNumber(value), false, `expected false for ${String(value)}`);
});

test("R-644 property: 400 seeded inputs match raw vendor and finite-number invariants", () => {
  const random = seeded(644);
  const baseStrings = [
    "0.1", "-0.1", "-1.1", "0", "012", "0xff", "0x0", "0xZZ", "1", "1.1", "10.10", "100", "5e3",
    " 56\r\n", "   ", "", "abc", "1px", "Infinity", "-Infinity", "NaN", "1e309", "1e-400", "0.0E5", "1,2", "1 2", "\t0\n",
  ];
  const fixedValues = [0, -0, 0.1, -1.1, 37, 5e3, 0xff, Math.PI, Number.MAX_VALUE, Number.MIN_VALUE, NaN, Infinity, -Infinity];
  for (let i = 0; i < 400; i += 1) {
    const pick = Math.floor(random() * 7);
    let value;
    if (pick === 0) value = (random() - 0.5) * 10 ** Math.floor(random() * 20 - 10);
    else if (pick === 1) value = fixedValues[Math.floor(random() * fixedValues.length)];
    else if (pick === 2) value = baseStrings[Math.floor(random() * baseStrings.length)];
    else if (pick === 3) {
      const sign = random() < 0.5 ? "-" : "";
      const exponent = random() < 0.5 ? `e${random() < 0.5 ? "+" : "-"}${Math.floor(random() * 20)}` : "";
      const prefix = random() < 0.5 ? "0x" : "";
      const body = prefix ? Math.floor(random() * 0xffff).toString(16) : `${Math.floor(random() * 1000)}.${Math.floor(random() * 1000)}`;
      const pad = random() < 0.4 ? " \t\r\n" : "";
      value = `${pad}${sign}${body}${exponent}${pad}`;
    } else if (pick === 4) value = [0, 1, "", "1"][Math.floor(random() * 4)];
    else if (pick === 5) value = [null, undefined, true, false, [], {}, () => 1, /1/][Math.floor(random() * 8)];
    else value = random() < 0.5 ? "Infinity" : "NaN";
    const actual = isNumber(value);
    assert.equal(actual, raw.default(value), `raw parity for ${String(value)}`);
    assert.equal(actual, invariant(value), `invariant for ${String(value)}`);
    assert.equal(typeof actual, "boolean");
  }
});

test("R-644 call-site evaluation: no production number-check adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-number.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-number|src\/is-number\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-number.md"), /0 existing production call sites were changed/);
  assert.match(read("docs/absorb-is-number.md"), /nothing can be safely halved/);
});

test("R-644 Node-only boundary: vendor is CommonJS, no browser export, docs claim no browser safety", () => {
  const vendor = read("vendor/is-number/index.js");
  assert.match(vendor, /module\.exports = function/);
  assert.doesNotMatch(vendor, /^\s*export\s/m);
  assert.match(read("vendor/is-number/package.json"), /"main": "index\.js"/);
  assert.doesNotMatch(read("vendor/is-number/package.json"), /"type"\s*:/);
  assert.doesNotMatch(read("vendor/is-number/package.json"), /"browser"\s*:/);
  assert.match(read("docs/absorb-is-number.md"), /Node-only/);
  assert.match(read("docs/absorb-is-number.md"), /Browser safety is\s+not claimed/);
});

test("R-644 embedded mirror: adapter and vendor CJS check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-number-embedded-"));
  try {
    const manifest = build({ out, revision: "r644-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-number.js", "vendor/is-number/index.js", "vendor/is-number/package.json",
      "vendor/is-number/LICENSE", "vendor/is-number/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-number.js")).href);
      for (const yes of [0, 0.1, -1.1, 37, "5e3", " 012 ", "0xff"]) assert.equal(embedded.isNumber(yes), true, String(yes));
      for (const no of [NaN, Infinity, -Infinity, "", "   ", "abc", "Infinity", null, undefined, true, [], {}, () => 1]) assert.equal(embedded.isNumber(no), false, String(no));
      assert.equal(embedded.IS_NUMBER_PROVENANCE.version, "7.0.0");
      assert.equal(embedded.default, embedded.isNumber);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
