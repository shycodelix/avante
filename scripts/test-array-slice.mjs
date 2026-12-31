#!/usr/bin/env node
/* R-747: whole MIT jonschlinkert/array-slice 1.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-slice.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-slice/index.js")).href)).default;
const { arraySlice } = adapter;

const PIN = "984db8fff30ec5f71f3ce308c320cf3e1fd89c41";
const LICENSE_SHA = "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150";
const PUBLISHED = {
  "LICENSE": "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150",
  "README.md": "9bd987136f202a7d2fcd3b3018acf4f1adc55515ad9313eb32cfd1aeb3d7f2ed",
  "index.js": "997b404151a13ba8251bf5a0a1f097629844f12e0e854b1c4a781a20b56d7db4",
  "package.json": "456b16091f29b8d2343819f68f2dc4f890bd234cd9a2e27b30e28990663b076f"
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

test("R-747 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-slice/LICENSE"), true);
  assert.equal(sha256(read("vendor/array-slice/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/array-slice/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-slice");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/array-slice");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 13324);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-slice/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-slice/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-slice");
  assert.ok(licence);
  assert.equal(licence.name, "array-slice 1.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonschlinkert/array-slice/blob/984db8fff30ec5f71f3ce308c320cf3e1fd89c41/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/array-slice/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-slice 1\.1\.0/);
  assert.equal(adapter.ARRAY_SLICE_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.ARRAY_SLICE_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_SLICE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_SLICE_PROVENANCE.nested, {});
  assert.equal(adapter.default, arraySlice);
  assert.equal(arraySlice, raw);
});

test("R-747 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-slice/package.json"));
  assert.equal(upstream.name, "array-slice");
  assert.equal(upstream.version, "1.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-747 adapter: fixed start, end, negative, null, out-of-range, sparse and error cases", async () => {
  await (function fixedArraySlice() {
    assert.deepEqual(arraySlice([1, 2, 3, 4], 1, 3), [2, 3]);
    assert.deepEqual(arraySlice([1, 2, 3], -1), [3]);
    assert.deepEqual(arraySlice([1, 2, 3], 0, -1), [1, 2]);
    assert.deepEqual(arraySlice([1, 2, 3]), [1, 2, 3]);
    assert.deepEqual(arraySlice([1, 2, 3], null, 2), [1, 2]);
    assert.deepEqual(arraySlice([1, 2, 3], 2, 1), []);
    assert.deepEqual(arraySlice([1, 2, 3], -10, 10), [1, 2, 3]);
    assert.deepEqual(arraySlice([1, 2, 3], 5, 10), []);
    assert.deepEqual(arraySlice([1, 2, 3], 1, undefined), [2, 3]);
    assert.deepEqual(arraySlice([1, , 3], 0, 3), [1, undefined, 3]);
    const input = [1, 2, 3];
    arraySlice(input, 0, 2);
    assert.deepEqual(input, [1, 2, 3]);
    assert.throws(() => arraySlice(null, 0, 1), TypeError);
  })();
});

test("R-747 property: 400 seeded slices match raw vendor and explicit index model", async () => {
  await (function propertyArraySlice() {
    function model(arr, start, end) {
      const len = arr.length;
      function idx(len, pos, fallback) {
        if (pos == null) return fallback || 0;
        if (pos < 0) return Math.max(len + pos, 0);
        return Math.min(pos, len);
      }
      let s = idx(len, start);
      const e = idx(len, end, len);
      const out = [];
      while (s < e) out.push(arr[s++]);
      return out;
    }
    const random = seeded(747);
    const positions = [undefined, null, -10, -3, -1, 0, 1, 2, 5, 10];
    for (let i = 0; i < 400; i += 1) {
      const len = Math.floor(random() * 9);
      const input = [];
      for (let j = 0; j < len; j += 1) {
        const kind = Math.floor(random() * 3);
        input.push(kind === 0 ? Math.floor(random() * 20) : kind === 1 ? "v" + Math.floor(random() * 10) : undefined);
      }
      const start = positions[Math.floor(random() * positions.length)];
      const end = positions[Math.floor(random() * positions.length)];
      const original = structuredClone(input);
      const expected = model(input, start, end);
      const actual = arraySlice(input, start, end);
      assert.deepEqual(actual, raw(input, start, end), "raw parity " + i);
      assert.deepEqual(actual, expected, "model parity " + i);
      assert.deepEqual(input, original, "input unchanged " + i);
    }
  })();
});

test("R-747 call-site evaluation: no production array-slice adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-slice.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-slice|src\/array-slice\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-slice.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-slice.md"), /nothing can\s+be safely halved/);
});

test("R-747 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-slice/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-slice.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-slice/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-slice.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-slice.md"), /No browser\s+run was made/);
});

test("R-747 embedded mirror: adapter and vendor array slicing outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-slice-embedded-"));
  try {
    const manifest = build({ out, revision: "r747-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-slice.js",
      "vendor/array-slice/index.js",
      "vendor/array-slice/package.json",
      "vendor/array-slice/LICENSE",
      "vendor/array-slice/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-slice.js")).href);
      await (function embeddedArraySlice(embedded) {
    assert.deepEqual(embedded.arraySlice([1, 2, 3, 4], 1, 3), [2, 3]);
    assert.deepEqual(embedded.arraySlice([1, 2, 3], -1), [3]);
    assert.equal(embedded.default, embedded.arraySlice);
    assert.equal(embedded.ARRAY_SLICE_PROVENANCE.version, "1.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
