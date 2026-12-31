#!/usr/bin/env node
/* R-739: whole MIT jonschlinkert/array-unique 0.3.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-unique.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-unique/index.js")).href)).default;
const { arrayUnique } = adapter;

const PIN = "5dd2bcce28a0bb1e02d163003a775d6982675012";
const LICENSE_SHA = "73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a";
const PUBLISHED = {
  "LICENSE": "73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a",
  "README.md": "0620ba115978744ea20385728d27eca51b627f276a0e4e0ec189a1575cad058e",
  "index.js": "d410ca4ad30538690d81144f2b67f0b92db90482d3aea2a293446c559517ceb2",
  "package.json": "9fb64ddadb8f8a5ac27dfe0a4a2a8a18ded418f8f692dbbdf20fdf48b8b500e1"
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

test("R-739 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-unique/LICENSE"), true);
  assert.equal(sha256(read("vendor/array-unique/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/array-unique/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-unique");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/array-unique");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.3.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 24);
  assert.equal(entry.bytes, 23931);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-unique/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-unique/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-unique");
  assert.ok(licence);
  assert.equal(licence.name, "array-unique 0.3.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonschlinkert/array-unique/blob/5dd2bcce28a0bb1e02d163003a775d6982675012/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/array-unique/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-unique 0\.3\.2/);
  assert.equal(adapter.ARRAY_UNIQUE_PROVENANCE.version, "0.3.2");
  assert.equal(adapter.ARRAY_UNIQUE_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_UNIQUE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_UNIQUE_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayUnique);
  assert.equal(arrayUnique, raw);
});

test("R-739 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-unique/package.json"));
  assert.equal(upstream.name, "array-unique");
  assert.equal(upstream.version, "0.3.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-739 adapter: fixed in-place dedupe, immutable copy, strict equality and error cases", async () => {
  await (function fixedArrayUnique() {
    const input = [1, 2, 1, 3, 2];
    const result = arrayUnique(input);
    assert.equal(result, input);
    assert.deepEqual(result, [1, 2, 3]);
    assert.equal(arrayUnique([]).length, 0);
    assert.throws(() => arrayUnique("abc"), /array-unique expects an array/);
    assert.throws(() => arrayUnique(null), /array-unique expects an array/);
    assert.equal(arrayUnique([NaN, NaN]).length, 2);
    const zeros = arrayUnique([0, -0]);
    assert.equal(zeros.length, 1);
    assert.equal(Object.is(zeros[0], 0), true);
    const object = { id: 1 };
    assert.deepEqual(arrayUnique([object, object, { id: 1 }]), [object, { id: 1 }]);
    const original = [3, 3, 1, 2, 1];
    const copy = arrayUnique.immutable(original);
    assert.deepEqual(copy, [3, 1, 2]);
    assert.deepEqual(original, [3, 3, 1, 2, 1]);
    assert.notEqual(copy, original);
  })();
});

test("R-739 property: 400 seeded arrays match raw vendor and explicit dedupe model", async () => {
  await (function propertyArrayUnique() {
    const random = seeded(739);
    for (let i = 0; i < 400; i += 1) {
      const length = 1 + Math.floor(random() * 12);
      const input = [];
      for (let j = 0; j < length; j += 1) {
        input.push(random() < 0.5 ? Math.floor(random() * 8) : "k" + Math.floor(random() * 6));
      }
      const expected = [];
      for (const value of input) if (!expected.some((item) => item === value)) expected.push(value);
      const a = arrayUnique(input.slice());
      const r = raw(input.slice());
      assert.deepEqual(a, r, "raw parity " + i);
      assert.deepEqual(a, expected, "model parity " + i);
      const original = input.slice();
      const immutable = arrayUnique.immutable(input);
      const rawImmutable = raw.immutable(input.slice());
      assert.deepEqual(immutable, expected, "immutable model " + i);
      assert.deepEqual(immutable, rawImmutable, "immutable raw " + i);
      assert.deepEqual(input, original, "immutable leaves input " + i);
      assert.notEqual(immutable, input, "immutable copies " + i);
    }
  })();
});

test("R-739 call-site evaluation: no production array-unique adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-unique.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-unique|src\/array-unique\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-unique.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-unique.md"), /nothing can\s+be safely halved/);
});

test("R-739 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-unique/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-unique.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-unique/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-unique.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-unique.md"), /No browser\s+run was made/);
});

test("R-739 embedded mirror: adapter and vendor array deduplication outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-unique-embedded-"));
  try {
    const manifest = build({ out, revision: "r739-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-unique.js",
      "vendor/array-unique/index.js",
      "vendor/array-unique/package.json",
      "vendor/array-unique/LICENSE",
      "vendor/array-unique/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-unique.js")).href);
      await (function embeddedArrayUnique(embedded) {
    assert.deepEqual(embedded.arrayUnique([1, 2, 1, 3]), [1, 2, 3]);
    const original = [1, 1, 2];
    assert.deepEqual(embedded.arrayUnique.immutable(original), [1, 2]);
    assert.deepEqual(original, [1, 1, 2]);
    assert.equal(embedded.default, embedded.arrayUnique);
    assert.equal(embedded.ARRAY_UNIQUE_PROVENANCE.version, "0.3.2");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
