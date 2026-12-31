#!/usr/bin/env node
/* R-762: whole MIT mattdesl/array-range 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-range.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-range/index.js")).href)).default;
const { arrayRange } = adapter;

const PIN = "d8b6fbdfc29caf846be02229325dfb4967f1dcd6";
const LICENSE_SHA = "91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697";
const PUBLISHED = {
  ".npmignore": "ec2e9580b6612d7f6252be41178a16ea3423030a70f8b2964823d7955c3dbcfa",
  "LICENSE.md": "91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697",
  "README.md": "f85d4f726451fe5f12e3cc3568fd9ee34d3d06e4f1100c3af6f11c94ded4bcbd",
  "index.js": "43adc1f5d00dbb8dfb559d61ba74294b172b9d54f63bc2302224fb01703b0f75",
  "package.json": "08162e89406cf675ea0b90c7ba288e1796e67b19b64a15b133e55645ddf46a6f"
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

test("R-762 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-range/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/array-range/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/array-range/LICENSE.md"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-range");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/mattdesl/array-range");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 8);
  assert.equal(entry.bytes, 5135);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-range/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-range/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-range");
  assert.ok(licence);
  assert.equal(licence.name, "array-range 1.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/mattdesl/array-range/blob/d8b6fbdfc29caf846be02229325dfb4967f1dcd6/LICENSE.md");
  assert.deepEqual(licence.paths, ["vendor/array-range/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-range 1\.0\.1/);
  assert.equal(adapter.ARRAY_RANGE_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.ARRAY_RANGE_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_RANGE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_RANGE_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayRange);
  assert.equal(arrayRange, raw);
});

test("R-762 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-range/package.json"));
  assert.equal(upstream.name, "array-range");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-762 adapter: fixed ranges, single argument, non-integers, negatives, empty ranges and errors", async () => {
  await (function fixedArrayRange() {
    assert.deepEqual(arrayRange(4), [0, 1, 2, 3]);
    assert.deepEqual(arrayRange(2, 5), [2, 3, 4]);
    assert.deepEqual(arrayRange(0, 0), []);
    assert.deepEqual(arrayRange(-3, 2), [-3, -2, -1, 0, 1]);
    assert.deepEqual(arrayRange(2, 5.9), [2, 3, 4]);
    assert.deepEqual(arrayRange(-2.9, 2.9), [-2, -1, 0, 1]);
    assert.deepEqual(arrayRange(), []);
    assert.deepEqual(arrayRange("2", "5"), []);
    assert.deepEqual(arrayRange("2", 5), [2, 3, 4]);
    assert.deepEqual(arrayRange(3, "9"), [0, 1, 2]);
    assert.deepEqual(arrayRange(null, 4), [0, 1, 2, 3]);
    assert.deepEqual(arrayRange(3, undefined), [0, 1, 2]);
    assert.throws(() => arrayRange(3, 1), /array length must be positive/);
    assert.throws(() => arrayRange(5, 0), /array length must be positive/);
  })();
});

test("R-762 property: 400 seeded argument lists match raw vendor and explicit integer-range model", async () => {
  await (function propertyArrayRange() {
    function model(start, end) {
      let n0 = typeof start === "number", n1 = typeof end === "number";
      if (n0 && !n1) { end = start; start = 0; } else if (!n0 && !n1) { start = 0; end = 0; }
      start = start | 0; end = end | 0;
      const length = end - start;
      if (length < 0) throw new Error("array length must be positive");
      const out = [];
      for (let i = 0, c = start; i < length; i += 1, c += 1) out.push(c);
      return out;
    }
    const random = seeded(762);
    const pool = [undefined, null, "2", "5", "x", "", true, false];
    const gen = () => {
      const kind = Math.floor(random() * 5);
      if (kind === 0) return Math.floor(random() * 41) - 20;
      if (kind === 1) return (Math.floor(random() * 41) - 20) + 0.5;
      return pool[Math.floor(random() * pool.length)];
    };
    for (let i = 0; i < 400; i += 1) {
      const count = i % 7 === 0 ? 0 : (i % 5 === 0 ? 1 : 2);
      const args = [];
      for (let j = 0; j < count; j += 1) args.push(gen());
      let actual, expected, rawOut, aErr, mErr, rErr;
      try { actual = arrayRange(...args); } catch (e) { aErr = e; }
      try { rawOut = raw(...args); } catch (e) { rErr = e; }
      try { expected = model(...args); } catch (e) { mErr = e; }
      if (mErr) {
        assert.ok(aErr && rErr, "both throw " + i);
        assert.equal(aErr.message, mErr.message, "message " + i);
        assert.equal(rErr.message, mErr.message, "raw message " + i);
      } else {
        assert.equal(aErr, undefined, "no adapter error " + i);
        assert.equal(rErr, undefined, "no raw error " + i);
        assert.deepEqual(actual, rawOut, "raw parity " + i);
        assert.deepEqual(actual, expected, "model parity " + i);
      }
    }
  })();
});

test("R-762 call-site evaluation: no production array-range adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-range.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-range|src\/array-range\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-range.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-range.md"), /nothing can\s+be safely halved/);
});

test("R-762 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-range/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-range.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-range/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-range.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-range.md"), /No browser\s+run was made/);
});

test("R-762 embedded mirror: adapter and vendor integer-range array generation outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-range-embedded-"));
  try {
    const manifest = build({ out, revision: "r762-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-range.js",
      "vendor/array-range/index.js",
      "vendor/array-range/package.json",
      "vendor/array-range/LICENSE.md",
      "vendor/array-range/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-range.js")).href);
      await (function embeddedArrayRange(embedded) {
    assert.deepEqual(embedded.arrayRange(4), [0, 1, 2, 3]);
    assert.deepEqual(embedded.arrayRange(2, 5), [2, 3, 4]);
    assert.deepEqual(embedded.arrayRange(), []);
    assert.throws(() => embedded.arrayRange(3, 1), /array length must be positive/);
    assert.equal(embedded.default, embedded.arrayRange);
    assert.equal(embedded.ARRAY_RANGE_PROVENANCE.version, "1.0.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
