#!/usr/bin/env node
/* R-769: whole MIT wilmoore/array-head.js 0.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-head.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-head/index.js")).href)).default;
const { arrayHead } = adapter;

const PIN = "bccbb44f14e0b1874fcbabf81686996d79a23cc0";
const LICENSE_SHA = "fe1d4af1658bd7fdcbd408ba2345f6bd81d127051a53e0efda1bdf8af709a081";
const PUBLISHED = {
  ".gitattributes": "e753774a5c6c845d5b43db5e4e133c8b7308c233f036517be1e2ae01cb068790",
  ".npmignore": "0cb85287bd6435b6c453fa0cf96f277b38dd75c5744cb1fae70c6386624490a3",
  "changelog.md": "3bdcc59d8968d147d255b15713d7c25dfeed888424dd65f48a9e452bd4157e8b",
  "index.js": "3bcee9d3cc8d4ee204554011034db8c3bf29be637f0598da62eadb495c6ce2fe",
  "license": "fe1d4af1658bd7fdcbd408ba2345f6bd81d127051a53e0efda1bdf8af709a081",
  "package.json": "121f1ec148a6cfaa16d71a550bdddc1fbb2f3bd69380330906685d7198886d8d",
  "readme.md": "5a951b25835753219901961db08e051d99f4016b1cb9f439d5e04c035b61c79b"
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

test("R-769 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-head/license"), true);
  assert.equal(sha256(read("vendor/array-head/license")), LICENSE_SHA);
  assert.match(read("vendor/array-head/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-head");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/wilmoore/array-head.js");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "0.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 8594);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-head/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-head/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-head");
  assert.ok(licence);
  assert.equal(licence.name, "array-head 0.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/wilmoore/array-head.js/blob/bccbb44f14e0b1874fcbabf81686996d79a23cc0/license");
  assert.deepEqual(licence.paths, ["vendor/array-head/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-head 0\.1\.0/);
  assert.equal(adapter.ARRAY_HEAD_PROVENANCE.version, "0.1.0");
  assert.equal(adapter.ARRAY_HEAD_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_HEAD_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_HEAD_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayHead);
  assert.equal(arrayHead, raw);
});

test("R-769 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-head/package.json"));
  assert.equal(upstream.name, "array-head");
  assert.equal(upstream.version, "0.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["cover","dependency-check","dev","fixpack","release-major","release-minor","release-patch","standard","test"]);
});

test("R-769 adapter: fixed arrays, sparse arrays, strings, String objects, array-like objects, typed arrays, functions, primitives and nullish values", async () => {
  await (function fixedArrayHead() {
    assert.equal(arrayHead([1, 2, 3]), 1);
    assert.equal(arrayHead(["a"]), "a");
    assert.equal(arrayHead([]), undefined);
    assert.equal(arrayHead([, 2]), undefined);
    assert.equal(arrayHead({0: "x", length: 1}), "x");
    assert.equal(arrayHead({0: "x", length: "1"}), undefined);
    assert.equal(arrayHead("abc"), undefined);
    assert.equal(arrayHead(new String("abc")), "a");
    assert.equal(arrayHead(new Uint8Array([7, 8])), 7);
    assert.equal(arrayHead(null), undefined);
    assert.equal(arrayHead(undefined), undefined);
    const fn = function first(a, b) {};
    fn[0] = "fn";
    assert.equal(arrayHead(fn), "fn");
    assert.equal(arrayHead(42), undefined);
    assert.equal(arrayHead(Symbol("x")), undefined);
  })();
});

test("R-769 property: 400 seeded values match raw vendor and explicit object-length model", async () => {
  await (function propertyArrayHead() {
    function model(value) {
      if (value === null || value === undefined) return undefined;
      const isObject = typeof value === "object" || typeof value === "function";
      if (!isObject) return undefined;
      if (typeof value.length !== "number") return undefined;
      return value[0];
    }
    const random = seeded(769);
    const pool = ["a", "b", 0, 1, NaN, undefined, null, true];
    for (let i = 0; i < 400; i += 1) {
      let value;
      const kind = i % 12;
      if (kind === 0) {
        const length = Math.floor(random() * 5);
        value = [];
        for (let j = 0; j < length; j += 1) value.push(pool[Math.floor(random() * pool.length)]);
      } else if (kind === 1) {
        const length = 1 + Math.floor(random() * 4);
        value = new Array(length);
        if (random() < 0.5) value[0] = pool[Math.floor(random() * pool.length)];
      } else if (kind === 2) {
        value = {0: pool[Math.floor(random() * pool.length)], length: Math.floor(random() * 4)};
      } else if (kind === 3) {
        value = {0: "x", length: "1"};
      } else if (kind === 4) {
        value = new Uint8Array([Math.floor(random() * 10), Math.floor(random() * 10)]);
      } else if (kind === 5) {
        value = Math.floor(random() * 100) + "abc";
      } else if (kind === 6) {
        value = new String(Math.floor(random() * 100) + "abc");
      } else if (kind === 7) {
        value = i % 2 === 0 ? null : undefined;
      } else if (kind === 8) {
        value = function f(a, b) {};
        if (i % 2 === 0) value[0] = pool[Math.floor(random() * pool.length)];
      } else if (kind === 9) {
        value = Math.floor(random() * 100);
      } else if (kind === 10) {
        value = i % 2 === 0 ? true : Symbol("s");
      } else {
        value = {0: "noLength"};
      }
      const actual = arrayHead(value);
      const rawOut = raw(value);
      const expected = model(value);
      assert.ok(Object.is(actual, rawOut), "raw parity " + i);
      assert.ok(Object.is(actual, expected), "model parity " + i);
    }
  })();
});

test("R-769 call-site evaluation: no production array-head adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-head.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-head|src\/array-head\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-head.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-head.md"), /nothing can\s+be safely halved/);
});

test("R-769 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-head/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-head.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-head/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-head.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-head.md"), /No browser\s+run was made/);
});

test("R-769 embedded mirror: adapter and vendor first-element access outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-head-embedded-"));
  try {
    const manifest = build({ out, revision: "r769-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-head.js",
      "vendor/array-head/index.js",
      "vendor/array-head/package.json",
      "vendor/array-head/license",
      "vendor/array-head/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-head.js")).href);
      await (function embeddedArrayHead(embedded) {
    assert.equal(embedded.arrayHead([1, 2, 3]), 1);
    assert.equal(embedded.arrayHead({0: "x", length: 1}), "x");
    assert.equal(embedded.arrayHead("abc"), undefined);
    assert.equal(embedded.arrayHead(null), undefined);
    assert.equal(embedded.default, embedded.arrayHead);
    assert.equal(embedded.ARRAY_HEAD_PROVENANCE.version, "0.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
