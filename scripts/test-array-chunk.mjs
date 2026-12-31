#!/usr/bin/env node
/* R-768: whole MIT hzlmn/array-chunk 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-chunk.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-chunk/index.js")).href)).default;
const { arrayChunk } = adapter;

const PIN = "b09446548e27ed18c1ab73276762c8dec9bd04ee";
const LICENSE_SHA = "62d724031843a6f3e35e6498a271dd51f630c00752dfded4f757d35bb6e7f594";
const PUBLISHED = {
  "index.js": "4f4b50b501923c8236fcc82ce2823d5a92a9e3c10e5c3400e894e77df31d74ee",
  "license": "62d724031843a6f3e35e6498a271dd51f630c00752dfded4f757d35bb6e7f594",
  "package.json": "323e0008f9615d6c1652f57e7ff67f1d75da6dfdf7f21d4bb3518cecfbe9185b",
  "readme.md": "3cf7da51ff422a74d0fd92b0a255bcb728a605d1d03a8da9aebc6fe182f39031"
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

test("R-768 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-chunk/license"), true);
  assert.equal(sha256(read("vendor/array-chunk/license")), LICENSE_SHA);
  assert.match(read("vendor/array-chunk/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-chunk");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/hzlmn/array-chunk");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 17124);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-chunk/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-chunk/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-chunk");
  assert.ok(licence);
  assert.equal(licence.name, "array-chunk 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/hzlmn/array-chunk/blob/b09446548e27ed18c1ab73276762c8dec9bd04ee/license");
  assert.deepEqual(licence.paths, ["vendor/array-chunk/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-chunk 1\.0\.0/);
  assert.equal(adapter.ARRAY_CHUNK_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.ARRAY_CHUNK_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_CHUNK_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_CHUNK_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayChunk);
  assert.equal(arrayChunk, raw);
});

test("R-768 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-chunk/package.json"));
  assert.equal(upstream.name, "array-chunk");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["lint","test"]);
});

test("R-768 adapter: fixed chunk sizes, defaults, typed arrays, empty arrays, invalid inputs and extra arguments", async () => {
  await (function fixedArrayChunk() {
    assert.deepEqual(arrayChunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(arrayChunk([1, 2, 3]), [[1], [2], [3]]);
    assert.deepEqual(arrayChunk([], 2), []);
    assert.deepEqual(arrayChunk(new Uint8Array([1, 2, 3]), 2), [[1, 2], [3]]);
    assert.deepEqual(arrayChunk([1, 2], 0), [[1], [2]]);
    assert.deepEqual(arrayChunk([1, 2, 3, 4, 5], "2"), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(arrayChunk([1, 2, 3, 4, 5], 2.5), [[1, 2, 3, 4, 5]]);
    assert.deepEqual(arrayChunk([1, 2, 3, 4, 5], -2), [[1, 2], [3, 4], [5]]);
    assert.throws(() => arrayChunk("abc"), TypeError);
    assert.throws(() => arrayChunk(null, 2), TypeError);
    assert.throws(() => arrayChunk([1], 2, 3), Error);
  })();
});

test("R-768 property: 400 seeded arguments match raw vendor and explicit chunking model", async () => {
  await (function propertyArrayChunk() {
    function model() {
      const arr = arguments[0], size = arguments[1];
      if (!Array.isArray(arr) && !ArrayBuffer.isView(arr)) throw new TypeError("must be an array");
      if (arguments.length > 2) throw new Error("uncorrect length");
      const step = size || 1;
      const out = [];
      let group;
      for (let i = 0; i < arr.length; i += 1) {
        if (i % step == 0) { group = []; out.push(group); }
        group.push(arr[i]);
      }
      return out;
    }
    const random = seeded(768);
    const sizes = [undefined, 0, 1, 2, 3, "2", -2, 2.5, Infinity, NaN, null, true];
    const invalid = [undefined, null, "abc", 42, {}, new Set([1]), true];
    for (let i = 0; i < 400; i += 1) {
      let arr;
      const kind = i % 6;
      if (kind === 0) {
        const length = Math.floor(random() * 8);
        arr = [];
        for (let j = 0; j < length; j += 1) arr.push(Math.floor(random() * 20));
      } else if (kind === 1) {
        const length = Math.floor(random() * 6);
        arr = new Array(length);
        for (let j = 0; j < length; j += 1) if (j % 2 === 0 || j === 0) arr[j] = Math.floor(random() * 20);
      } else if (kind === 2) {
        arr = new Uint8Array([Math.floor(random() * 20), Math.floor(random() * 20), Math.floor(random() * 20)]);
      } else if (kind === 3) {
        arr = [];
      } else if (kind === 4) {
        arr = new DataView(new ArrayBuffer(2));
      } else {
        arr = invalid[Math.floor(random() * invalid.length)];
      }
      const count = i % 11 === 0 ? 3 : (i % 7 === 0 ? 1 : 2);
      const args = [arr];
      if (count >= 2) args.push(sizes[Math.floor(random() * sizes.length)]);
      if (count === 3) args.push("extra");
      let actual, rawOut, expected, aErr, rErr, mErr;
      try { actual = arrayChunk(...args); } catch (e) { aErr = e; }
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

test("R-768 call-site evaluation: no production array-chunk adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-chunk.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-chunk|src\/array-chunk\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-chunk.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-chunk.md"), /nothing can\s+be safely halved/);
});

test("R-768 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-chunk/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-chunk.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-chunk/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-chunk.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-chunk.md"), /No browser\s+run was made/);
});

test("R-768 embedded mirror: adapter and vendor array chunking outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-chunk-embedded-"));
  try {
    const manifest = build({ out, revision: "r768-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-chunk.js",
      "vendor/array-chunk/index.js",
      "vendor/array-chunk/package.json",
      "vendor/array-chunk/license",
      "vendor/array-chunk/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-chunk.js")).href);
      await (function embeddedArrayChunk(embedded) {
    assert.deepEqual(embedded.arrayChunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(embedded.arrayChunk([1, 2, 3]), [[1], [2], [3]]);
    assert.deepEqual(embedded.arrayChunk([], 2), []);
    assert.throws(() => embedded.arrayChunk("abc"), TypeError);
    assert.equal(embedded.default, embedded.arrayChunk);
    assert.equal(embedded.ARRAY_CHUNK_PROVENANCE.version, "1.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
