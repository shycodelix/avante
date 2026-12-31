#!/usr/bin/env node
/* R-770: whole MIT gillstrom/array-min 1.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-min.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-min/index.js")).href)).default;
const { arrayMin } = adapter;

const PIN = "79771784721d7d91d7f84f7353ecd43613068df3";
const LICENSE_SHA = "8949b2ba58a823c693244638c52760970e0782812df926d94c8a26c7c9016e7b";
const PUBLISHED = {
  "index.js": "02849bd167de0b97a8d37b363d4efbf264e6e2107d5cfa459258a47c18b6aa9e",
  "license": "8949b2ba58a823c693244638c52760970e0782812df926d94c8a26c7c9016e7b",
  "package.json": "dc6042565d52b6dcc9cb72e5e846b53ebd47ce1cb438534f98aa4385fd011cef",
  "readme.md": "cb9a784f6345b4a529f2cb03836e0f69703fa6c41115a832c88e6ba1cb5b2ad0"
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

test("R-770 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-min/license"), true);
  assert.equal(sha256(read("vendor/array-min/license")), LICENSE_SHA);
  assert.match(read("vendor/array-min/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-min");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/gillstrom/array-min");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 3647);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-min/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-min/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-min");
  assert.ok(licence);
  assert.equal(licence.name, "array-min 1.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/gillstrom/array-min/blob/79771784721d7d91d7f84f7353ecd43613068df3/license");
  assert.deepEqual(licence.paths, ["vendor/array-min/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-min 1\.1\.0/);
  assert.equal(adapter.ARRAY_MIN_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.ARRAY_MIN_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_MIN_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_MIN_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayMin);
  assert.equal(arrayMin, raw);
});

test("R-770 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-min/package.json"));
  assert.equal(upstream.name, "array-min");
  assert.equal(upstream.version, "1.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-770 adapter: fixed minima, empty arrays, NaN, holes, signed zero, infinities, non-numbers and non-arrays", async () => {
  await (function fixedArrayMin() {
    assert.equal(arrayMin([3, 1, 2]), 1);
    assert.equal(arrayMin([-1, -5, -3]), -5);
    assert.equal(arrayMin([]), Infinity);
    assert.equal(arrayMin([1, 2, Infinity]), 1);
    assert.ok(Number.isNaN(arrayMin([1, NaN, 2])));
    assert.ok(Number.isNaN(arrayMin([, 1])));
    assert.ok(Number.isNaN(arrayMin([1, , 2])));
    assert.ok(Object.is(arrayMin([0, -0]), -0));
    assert.ok(Object.is(arrayMin([-0, 0]), -0));
    assert.equal(arrayMin([0.5, -0.5, 2]), -0.5);
    assert.throws(() => arrayMin("abc"), /Expected an array/);
    assert.throws(() => arrayMin({}), /Expected an array/);
    assert.throws(() => arrayMin([1, "2"]), TypeError);
    assert.throws(() => arrayMin(["1"]), TypeError);
  })();
});

test("R-770 property: 400 seeded arrays and invalid values match raw vendor and explicit validation-and-minimum model", async () => {
  await (function propertyArrayMin() {
    function model(input) {
      if (!Array.isArray(input)) throw new Error("Expected an array");
      for (let i = 0; i < input.length; i += 1) {
        if (!(i in input)) continue;
        if (typeof input[i] !== "number") throw new TypeError("Array values must be numbers");
      }
      let minimum = Infinity;
      for (let i = 0; i < input.length; i += 1) {
        const value = input[i];
        if (typeof value !== "number" || Number.isNaN(value)) return NaN;
        if (value < minimum || (value === 0 && Object.is(value, -0) && Object.is(minimum, 0))) minimum = value;
      }
      return minimum;
    }
    const random = seeded(770);
    const numbers = [-5, -1, -0, 0, 1, 2, 0.5, NaN, Infinity, -Infinity];
    const bad = ["1", null, undefined, {}, true];
    const invalid = ["abc", null, undefined, 42, {}, new Set([1]), new Uint8Array([1, 2])];
    for (let i = 0; i < 400; i += 1) {
      let input;
      const kind = i % 7;
      if (kind === 0) {
        const length = Math.floor(random() * 8);
        input = [];
        for (let j = 0; j < length; j += 1) input.push(numbers[Math.floor(random() * numbers.length)]);
      } else if (kind === 1) {
        const length = 1 + Math.floor(random() * 5);
        input = new Array(length);
        for (let j = 0; j < length; j += 1) if (j % 2 === 0) input[j] = numbers[Math.floor(random() * numbers.length)];
      } else if (kind === 2) {
        const length = 1 + Math.floor(random() * 5);
        input = [];
        for (let j = 0; j < length; j += 1) input.push(numbers[Math.floor(random() * numbers.length)]);
        input[Math.floor(random() * length)] = bad[Math.floor(random() * bad.length)];
      } else if (kind === 3) {
        input = [];
      } else if (kind === 4) {
        input = [numbers[Math.floor(random() * numbers.length)]];
      } else if (kind === 5) {
        input = [0, -0, numbers[Math.floor(random() * numbers.length)]];
      } else {
        input = invalid[Math.floor(random() * invalid.length)];
      }
      let actual, rawOut, expected, aErr, rErr, mErr;
      try { actual = arrayMin(input); } catch (e) { aErr = e; }
      try { rawOut = raw(input); } catch (e) { rErr = e; }
      try { expected = model(input); } catch (e) { mErr = e; }
      if (mErr) {
        assert.ok(aErr && rErr, "both throw " + i);
        assert.equal(aErr.message, mErr.message, "message " + i);
        assert.equal(rErr.message, mErr.message, "raw message " + i);
      } else {
        assert.equal(aErr, undefined, "no adapter error " + i);
        assert.equal(rErr, undefined, "no raw error " + i);
        assert.ok(Object.is(actual, rawOut), "raw parity " + i);
        assert.ok(Object.is(actual, expected), "model parity " + i);
      }
    }
  })();
});

test("R-770 call-site evaluation: no production array-min adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-min.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-min|src\/array-min\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-min.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-min.md"), /nothing can\s+be safely halved/);
});

test("R-770 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-min/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-min.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-min/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-min.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-min.md"), /No browser\s+run was made/);
});

test("R-770 embedded mirror: adapter and vendor numeric array minimum outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-min-embedded-"));
  try {
    const manifest = build({ out, revision: "r770-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-min.js",
      "vendor/array-min/index.js",
      "vendor/array-min/package.json",
      "vendor/array-min/license",
      "vendor/array-min/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-min.js")).href);
      await (function embeddedArrayMin(embedded) {
    assert.equal(embedded.arrayMin([3, 1, 2]), 1);
    assert.equal(embedded.arrayMin([]), Infinity);
    assert.ok(Number.isNaN(embedded.arrayMin([1, NaN])));
    assert.ok(Object.is(embedded.arrayMin([0, -0]), -0));
    assert.throws(() => embedded.arrayMin([1, "2"]), TypeError);
    assert.equal(embedded.default, embedded.arrayMin);
    assert.equal(embedded.ARRAY_MIN_PROVENANCE.version, "1.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
