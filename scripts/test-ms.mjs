#!/usr/bin/env node
/* R-651: whole MIT vercel/ms v2.1.3 vendor tree,
   separate Node-only adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ms.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/ms/index.js")).href);
const { ms } = adapter;

const PIN = "1c6264b795492e8fdecbc82cb8802fcfbfc08d26";
const LICENSE_SHA = "1662fae9b5314d11cf51284e2dcd1f006a354f7343f08712a730fcff9a359801";
const PUBLISHED = {
  "license.md": LICENSE_SHA,
  "readme.md": "8bf6c4f414b123ea2a9375b91982882d01d8561ce7d12e3bb4f448c23359f040",
  "package.json": "1a6b4d9739790c0b94ab96c8cc0507e281c164c311ff4fbf5e57fb8d26290b40",
  "index.js": "e5f0b6a946a9b2b356a28557728410717df54ea2f599edb619f9839df6b7b0e9",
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

const MULTIPLIERS = {
  "": 1, ms: 1, msec: 1, msecs: 1, millisecond: 1, milliseconds: 1,
  s: 1000, sec: 1000, secs: 1000, second: 1000, seconds: 1000,
  m: 60000, min: 60000, mins: 60000, minute: 60000, minutes: 60000,
  h: 3600000, hr: 3600000, hrs: 3600000, hour: 3600000, hours: 3600000,
  d: 86400000, day: 86400000, days: 86400000,
  w: 604800000, week: 604800000, weeks: 604800000,
  y: 31557600000, yr: 31557600000, yrs: 31557600000, year: 31557600000, years: 31557600000,
};

test("R-651 vendor: whole pinned MIT ms repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/ms/license.md"), true);
  assert.equal(sha256(read("vendor/ms/license.md")), LICENSE_SHA);
  assert.match(read("vendor/ms/license.md"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ms");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/vercel/ms");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.1.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 83444);
  for (const expected of ["index.js", "tests.js", "package.json", "readme.md", ".github/workflows/ci.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/ms/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/ms/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "ms");
  assert.ok(licence);
  assert.equal(licence.name, "ms 2.1.3");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/vercel/ms/blob/${PIN}/license.md`);
  assert.deepEqual(licence.paths, ["vendor/ms/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /ms 2\.1\.3/);
  assert.equal(adapter.MS_PROVENANCE.version, "2.1.3");
  assert.equal(adapter.MS_PROVENANCE.commit, PIN);
  assert.equal(adapter.MS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.MS_PROVENANCE.nested, {});
  assert.equal(adapter.default, ms);
  assert.equal(ms, raw.default);
});

test("R-651 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/ms/package.json"));
  assert.equal(upstream.name, "ms");
  assert.equal(upstream.version, "2.1.3");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "./index");
  assert.equal(upstream.type, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-651 adapter: fixed millisecond parsing, formatting and errors", () => {
  const cases = [
    ["100", 100], ["1m", 60000], ["1h", 3600000], ["2d", 172800000], ["3w", 1814400000],
    ["1s", 1000], ["100ms", 100], ["1.5h", 5400000], ["1   s", 1000], ["1.5H", 5400000],
    [".5ms", 0.5], ["-100ms", -100], ["-1.5h", -5400000], ["-.5h", -1800000],
    ["53 milliseconds", 53], ["17 msecs", 17], ["1 sec", 1000], ["1 min", 60000], ["1 hr", 3600000],
    ["2 days", 172800000], ["1.5 hours", 5400000], ["-100 milliseconds", -100],
    ["-1.5 hours", -5400000], ["-.5 hr", -1800000], ["1y", 31557600000], ["1 week", 604800000],
  ];
  for (const [input, expected] of cases) {
    assert.equal(ms(input), expected, input);
    assert.equal(ms(input), raw.default(input), `raw parity ${input}`);
  }
  assert.equal(ms(0), "0ms");
  assert.equal(ms(0, { long: true }), "0 ms");
  assert.equal(ms(1), "1ms");
  assert.equal(ms(100), "100ms");
  assert.equal(ms(1000), "1s");
  assert.equal(ms(60000), "1m");
  assert.equal(ms(3600000), "1h");
  assert.equal(ms(86400000), "1d");
  assert.equal(ms(-60000), "-1m");
  assert.equal(ms(1000, { long: true }), "1 second");
  assert.equal(ms(60000, { long: true }), "1 minute");
  assert.equal(ms(3600000, { long: true }), "1 hour");
  assert.equal(ms(86400000, { long: true }), "1 day");
  assert.equal(ms(1500, { long: true }), "2 seconds");
  assert.equal(ms(90000, { long: true }), "2 minutes");
  assert.equal(isNaN(ms("☃")), true);
  assert.equal(isNaN(ms("10-.5")), true);
  assert.equal(ms("1".repeat(101)), undefined);
  for (const bad of ["", NaN, Infinity, -Infinity, null, undefined, {}, []]) {
    assert.throws(() => ms(bad), /val is not a non-empty string or a valid number/, String(bad));
  }
});

test("R-651 property: 400 seeded inputs match raw vendor and parse/format invariants", () => {
  const random = seeded(651);
  const units = Object.keys(MULTIPLIERS);
  for (let i = 0; i < 250; i += 1) {
    const n = (random() * 200 - 100);
    const rounded = Math.round(n * 1000) / 1000;
    const numberText = random() < 0.2 ? String(rounded).replace(/^(-?)0\./, "$1.") : String(rounded);
    const unit = units[Math.floor(random() * units.length)];
    const spaces = ["", " ", "  ", "   "][Math.floor(random() * 4)];
    const upper = random() < 0.3 ? unit.toUpperCase() : unit;
    const value = `${numberText}${spaces}${upper}`;
    const actual = ms(value);
    assert.equal(actual, raw.default(value), `raw parity string ${JSON.stringify(value)}`);
    assert.equal(actual, Number(numberText) * MULTIPLIERS[unit.toLowerCase()], `multiplier invariant ${JSON.stringify(value)}`);
  }
  for (let i = 250; i < 400; i += 1) {
    const magnitude = 10 ** (random() * 10 - 1);
    const value = (random() < 0.3 ? -1 : 1) * magnitude;
    const long = random() < 0.5;
    const options = { long };
    const actual = ms(value, options);
    assert.equal(actual, raw.default(value, options), `raw parity number ${value} long=${long}`);
    assert.equal(typeof actual, "string");
    assert.ok(actual.length > 0);
    assert.doesNotMatch(actual, /undefined|NaN/);
    if (long) assert.match(actual, /^-?\d+(?:\.\d+)? (?:ms|second|seconds|minute|minutes|hour|hours|day|days)$/);
    else assert.match(actual, /^-?\d+(?:\.\d+)?(?:ms|s|m|h|d)$/);
  }
  const invalids = ["☃", "10-.5", "abc", "1e3x", "1 2", "ms", "1".repeat(101)];
  for (const value of invalids) {
    const actual = ms(value);
    assert.equal(actual, raw.default(value));
    assert.ok(actual === undefined || Number.isNaN(actual), `invalid ${JSON.stringify(value)}`);
  }
});

test("R-651 call-site evaluation: no production ms adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/ms.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/ms|src\/ms\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-ms.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-ms.md"), /nothing can be safely halved/);
});

test("R-651 Node-only boundary: vendor is CommonJS, no browser export, docs claim no browser safety", () => {
  const vendor = read("vendor/ms/index.js");
  assert.match(vendor, /module\.exports = function/);
  assert.doesNotMatch(vendor, /^\s*export\s/m);
  assert.match(read("vendor/ms/package.json"), /"main": "\.\/index"/);
  assert.doesNotMatch(read("vendor/ms/package.json"), /"type"\s*:/);
  assert.doesNotMatch(read("vendor/ms/package.json"), /"browser"\s*:/);
  assert.match(read("docs/absorb-ms.md"), /Node-only/);
  assert.match(read("docs/absorb-ms.md"), /Browser safety is not\s+claimed/);
});

test("R-651 embedded mirror: adapter and vendor CJS parse durations outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ms-embedded-"));
  try {
    const manifest = build({ out, revision: "r651-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/ms.js", "vendor/ms/index.js", "vendor/ms/package.json",
      "vendor/ms/license.md", "vendor/ms/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ms.js")).href);
      for (const [input, expected] of [["1m", 60000], ["1h", 3600000], ["2 days", 172800000], ["-1.5h", -5400000]]) {
        assert.equal(embedded.ms(input), expected, input);
      }
      assert.equal(embedded.ms(1000), "1s");
      assert.equal(embedded.ms(1000, { long: true }), "1 second");
      assert.throws(() => embedded.ms(""), /val is not a non-empty string or a valid number/);
      assert.equal(embedded.MS_PROVENANCE.version, "2.1.3");
      assert.equal(embedded.default, embedded.ms);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
