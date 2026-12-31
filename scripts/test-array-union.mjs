#!/usr/bin/env node
/* R-763: whole MIT sindresorhus/array-union 3.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-union.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-union/index.js")).href)).default;
const { arrayUnion } = adapter;

const PIN = "c9e401d946d70eb46149ad67973c911c6ad2a335";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "fee5b431900c13231f41fe847902cafa0c3ff03c396889a60ea637bdd1ed3b02",
  "index.js": "14b162e29845fdbb9e3472662c0f318b93ba74953fe05a10778c2c58b42975b5",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "bf4cfdff540b9fc91d75b555b5966fe63be689185153481d53ca045cfbc5c786",
  "readme.md": "6946fb92c12aa5bc2802f15f16bb7ed17e21f74be6e31d78ded62901dd497d6a"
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

test("R-763 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-union/license"), true);
  assert.equal(sha256(read("vendor/array-union/license")), LICENSE_SHA);
  assert.match(read("vendor/array-union/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-union");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/array-union");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 6008);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-union/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-union/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-union");
  assert.ok(licence);
  assert.equal(licence.name, "array-union 3.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/array-union/blob/c9e401d946d70eb46149ad67973c911c6ad2a335/license");
  assert.deepEqual(licence.paths, ["vendor/array-union/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-union 3\.0\.1/);
  assert.equal(adapter.ARRAY_UNION_PROVENANCE.version, "3.0.1");
  assert.equal(adapter.ARRAY_UNION_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_UNION_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_UNION_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayUnion);
  assert.equal(arrayUnion, raw);
});

test("R-763 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-union/package.json"));
  assert.equal(upstream.name, "array-union");
  assert.equal(upstream.version, "3.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-763 adapter: fixed unions, duplicates, nested arrays, sparse arrays, mixed types, NaN, negative zero and no arguments", async () => {
  await (function fixedArrayUnion() {
    assert.deepEqual(arrayUnion([1, 2], [2, 3]), [1, 2, 3]);
    assert.deepEqual(arrayUnion(["a", "a"], ["b"]), ["a", "b"]);
    assert.deepEqual(arrayUnion([1], [2], [3, 1]), [1, 2, 3]);
    assert.deepEqual(arrayUnion([[1, 2]], [2, 3]), [[1, 2], 2, 3]);
    assert.deepEqual(arrayUnion([NaN], [NaN, 1]), [NaN, 1]);
    assert.deepEqual(arrayUnion([, 1], [2]), [1, 2]);
    assert.deepEqual(arrayUnion([undefined], [undefined, null]), [undefined, null]);
    assert.deepEqual(arrayUnion([-0], [0]), [0]);
    assert.deepEqual(arrayUnion(1, [2, 1]), [1, 2]);
    assert.deepEqual(arrayUnion(), []);
  })();
});

test("R-763 property: 400 seeded argument lists match raw vendor and explicit flatten-dedupe model", async () => {
  await (function propertyArrayUnion() {
    function model(...args) {
      const flat = [];
      for (const arg of args) {
        if (Array.isArray(arg)) {
          for (let i = 0; i < arg.length; i += 1) if (Object.prototype.hasOwnProperty.call(arg, i)) flat.push(arg[i]);
        } else flat.push(arg);
      }
      const out = [];
      for (const item of flat) {
        let found = false;
        for (const seen of out) {
          if (seen === item || (seen !== seen && item !== item)) { found = true; break; }
        }
        if (!found) out.push(item === 0 ? 0 : item);
      }
      return out;
    }
    const random = seeded(763);
    const pool = ["a", "b", 0, 1, 2, NaN, undefined, null, true, false];
    const pick = () => pool[Math.floor(random() * pool.length)];
    const makeItem = () => {
      if (Math.floor(random() * 10) === 0) return [pick(), pick()];
      return pick();
    };
    const makeArg = () => {
      const kind = Math.floor(random() * 4);
      if (kind === 0) return makeItem();
      const length = Math.floor(random() * 5);
      const arr = new Array(length);
      for (let k = 0; k < length; k += 1) {
        if (kind === 1 && k === 0) continue;
        arr[k] = kind === 2 && k === 1 ? [pick(), pick()] : makeItem();
      }
      return arr;
    };
    for (let i = 0; i < 400; i += 1) {
      const count = i % 9 === 0 ? 0 : 1 + Math.floor(random() * 3);
      const args = [];
      for (let j = 0; j < count; j += 1) args.push(makeArg());
      const actual = arrayUnion(...args);
      const rawOut = raw(...args);
      const expected = model(...args);
      assert.deepEqual(actual, rawOut, "raw parity " + i);
      assert.deepEqual(actual, expected, "model parity " + i);
    }
  })();
});

test("R-763 call-site evaluation: no production array-union adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-union.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-union|src\/array-union\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-union.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-union.md"), /nothing can\s+be safely halved/);
});

test("R-763 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-union/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-union.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-union/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-union.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-union.md"), /No browser\s+run was made/);
});

test("R-763 embedded mirror: adapter and vendor array union and dedupe outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-union-embedded-"));
  try {
    const manifest = build({ out, revision: "r763-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-union.js",
      "vendor/array-union/index.js",
      "vendor/array-union/package.json",
      "vendor/array-union/license",
      "vendor/array-union/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-union.js")).href);
      await (function embeddedArrayUnion(embedded) {
    assert.deepEqual(embedded.arrayUnion([1, 2], [2, 3]), [1, 2, 3]);
    assert.deepEqual(embedded.arrayUnion([[1, 2]], [2, 3]), [[1, 2], 2, 3]);
    assert.deepEqual(embedded.arrayUnion(), []);
    assert.equal(embedded.default, embedded.arrayUnion);
    assert.equal(embedded.ARRAY_UNION_PROVENANCE.version, "3.0.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
