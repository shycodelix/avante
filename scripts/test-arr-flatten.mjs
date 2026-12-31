#!/usr/bin/env node
/* R-746: whole MIT jonschlinkert/arr-flatten 1.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/arr-flatten.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/arr-flatten/index.js")).href)).default;
const { flatten } = adapter;

const PIN = "2f47651a69aa1603b70a3895084952a95791fa7b";
const LICENSE_SHA = "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150";
const PUBLISHED = {
  "LICENSE": "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150",
  "README.md": "85197f06375662bdce0f9e1b7626be08e934849eaa9510a6097565d9faf82271",
  "index.js": "69d5763ad59ce6caba72556398e4468c90de09cfae19b05008804014820819f1",
  "package.json": "f5a7e9d8661929555f8f83686b6ad8499b07a2c0769e71381d119b001183bbda"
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

test("R-746 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/arr-flatten/LICENSE"), true);
  assert.equal(sha256(read("vendor/arr-flatten/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/arr-flatten/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "arr-flatten");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/arr-flatten");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 33);
  assert.equal(entry.bytes, 19140);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/arr-flatten/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/arr-flatten/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "arr-flatten");
  assert.ok(licence);
  assert.equal(licence.name, "arr-flatten 1.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonschlinkert/arr-flatten/blob/2f47651a69aa1603b70a3895084952a95791fa7b/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/arr-flatten/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /arr-flatten 1\.1\.0/);
  assert.equal(adapter.ARR_FLATTEN_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.ARR_FLATTEN_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARR_FLATTEN_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARR_FLATTEN_PROVENANCE.nested, {});
  assert.equal(adapter.default, flatten);
  assert.equal(flatten, raw);
});

test("R-746 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/arr-flatten/package.json"));
  assert.equal(upstream.name, "arr-flatten");
  assert.equal(upstream.version, "1.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-746 adapter: fixed deep nesting, empty arrays, nulls, sparse arrays, strings and errors", async () => {
  await (function fixedArrFlatten() {
    const input = [1, [2, [3, [4]]], 5, [], [[6]]];
    const result = flatten(input);
    assert.deepEqual(result, [1, 2, 3, 4, 5, 6]);
    assert.notEqual(result, input);
    assert.deepEqual(input, [1, [2, [3, [4]]], 5, [], [[6]]]);
    assert.deepEqual(flatten([]), []);
    assert.deepEqual(flatten([[]]), []);
    assert.deepEqual(flatten([null, undefined, [null, [undefined]]]), [null, undefined, null, undefined]);
    assert.deepEqual(flatten([1, , 3]), [1, undefined, 3]);
    assert.deepEqual(flatten("abc"), ["a", "b", "c"]);
    assert.throws(() => flatten(null), TypeError);
  })();
});

test("R-746 property: 400 seeded nested arrays match raw vendor and explicit flatten model", async () => {
  await (function propertyArrFlatten() {
    function model(value) {
      const out = [];
      function walk(arr) {
        for (let i = 0; i < arr.length; i += 1) {
          const item = arr[i];
          if (Array.isArray(item)) walk(item);
          else out.push(item);
        }
      }
      walk(value);
      return out;
    }
    const random = seeded(746);
    function leaf() {
      const kind = Math.floor(random() * 4);
      if (kind === 0) return Math.floor(random() * 20);
      if (kind === 1) return "s" + Math.floor(random() * 10);
      if (kind === 2) return null;
      return undefined;
    }
    function branch(depth) {
      if (depth === 0 || random() < 0.35) return leaf();
      const arr = [];
      const len = 1 + Math.floor(random() * 3);
      for (let i = 0; i < len; i += 1) arr.push(branch(depth - 1));
      return arr;
    }
    for (let i = 0; i < 400; i += 1) {
      const input = [];
      const len = 1 + Math.floor(random() * 4);
      for (let j = 0; j < len; j += 1) input.push(branch(3));
      const original = structuredClone(input);
      const expected = model(input);
      const actual = flatten(input);
      assert.deepEqual(actual, raw(input), "raw parity " + i);
      assert.deepEqual(actual, expected, "model parity " + i);
      assert.deepEqual(input, original, "input unchanged " + i);
      assert.notEqual(actual, input, "new array " + i);
    }
  })();
});

test("R-746 call-site evaluation: no production arr-flatten adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/arr-flatten.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/arr-flatten|src\/arr-flatten\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-arr-flatten.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-arr-flatten.md"), /nothing can\s+be safely halved/);
});

test("R-746 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/arr-flatten/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/arr-flatten.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/arr-flatten/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-arr-flatten.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-arr-flatten.md"), /No browser\s+run was made/);
});

test("R-746 embedded mirror: adapter and vendor nested array flattening outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-arr-flatten-embedded-"));
  try {
    const manifest = build({ out, revision: "r746-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/arr-flatten.js",
      "vendor/arr-flatten/index.js",
      "vendor/arr-flatten/package.json",
      "vendor/arr-flatten/LICENSE",
      "vendor/arr-flatten/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/arr-flatten.js")).href);
      await (function embeddedArrFlatten(embedded) {
    assert.deepEqual(embedded.flatten([1, [2, [3]], 4]), [1, 2, 3, 4]);
    assert.deepEqual(embedded.flatten([[], []]), []);
    assert.equal(embedded.default, embedded.flatten);
    assert.equal(embedded.ARR_FLATTEN_PROVENANCE.version, "1.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
