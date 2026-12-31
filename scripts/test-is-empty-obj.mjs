#!/usr/bin/env node
/* R-760: whole MIT IonicaBizau/is-empty-obj 1.0.15 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-empty-obj.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-empty-obj/lib/index.js")).href)).default;
const { isEmptyObj } = adapter;

const PIN = "ec6319fdb2f1d623a0b8ab09e9ad219c4c5cdcd3";
const LICENSE_SHA = "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489";
const PUBLISHED = {
  "LICENSE": "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489",
  "README.md": "3d4370cbc8fc35f5461a4c08e473a0da36533dd18e92f00872f278a41599394e",
  "lib/index.js": "0b8c94d734d8bf0630b7237ab120a59cdd3348f97ad25179debea93c185abe90",
  "package.json": "800a1a4388f19d9649cec62963e2bce26d647d8951f908633a26f4b04a389e58"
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

test("R-760 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-empty-obj/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-empty-obj/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-empty-obj/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-empty-obj");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/IonicaBizau/is-empty-obj");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.15");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 9972);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-empty-obj/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "lib/index.js": "0".repeat(64) } } }), [
    "vendor/is-empty-obj/lib/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-empty-obj");
  assert.ok(licence);
  assert.equal(licence.name, "is-empty-obj 1.0.15");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/IonicaBizau/is-empty-obj/blob/ec6319fdb2f1d623a0b8ab09e9ad219c4c5cdcd3/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/is-empty-obj/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-empty-obj 1\.0\.15/);
  assert.equal(adapter.IS_EMPTY_OBJ_PROVENANCE.version, "1.0.15");
  assert.equal(adapter.IS_EMPTY_OBJ_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_EMPTY_OBJ_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_EMPTY_OBJ_PROVENANCE.nested, {});
  assert.equal(adapter.default, isEmptyObj);
  assert.equal(isEmptyObj, raw);
});

test("R-760 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-empty-obj/package.json"));
  assert.equal(upstream.name, "is-empty-obj");
  assert.equal(upstream.version, "1.0.15");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-760 adapter: fixed objects, values, arrays, holes, strings, inherited keys, nullish, dates and null-prototype error", async () => {
  await (function fixedIsEmptyObj() {
    assert.equal(isEmptyObj({}), true);
    assert.equal(isEmptyObj({ a: 1 }), false);
    assert.equal(isEmptyObj({ a: undefined }), false);
    assert.equal(isEmptyObj([]), true);
    assert.equal(isEmptyObj([1]), false);
    assert.equal(isEmptyObj([, , ]), true);
    assert.equal(isEmptyObj("abc"), false);
    assert.equal(isEmptyObj(""), true);
    assert.equal(isEmptyObj(Object.create({ a: 1 })), true);
    assert.equal(isEmptyObj(null), true);
    assert.equal(isEmptyObj(undefined), true);
    assert.equal(isEmptyObj(new Date(0)), true);
    const nonEnumerable = {};
    Object.defineProperty(nonEnumerable, "x", { value: 1, enumerable: false });
    assert.equal(isEmptyObj(nonEnumerable), true);
    const nullProto = Object.create(null);
    nullProto.x = 1;
    assert.throws(() => isEmptyObj(nullProto), TypeError);
  })();
});

test("R-760 property: 400 seeded objects, arrays, strings and nullish inputs match raw vendor and explicit key model", async () => {
  await (function propertyIsEmptyObj() {
    function model(value) {
      for (const key in value) {
        if (Object.prototype.hasOwnProperty.call(value, key)) return false;
      }
      return true;
    }
    const random = seeded(760);
    const keyPool = ["a", "b", "c", "d", "x", "toString"];
    for (let i = 0; i < 400; i += 1) {
      let value;
      const kind = i % 7;
      if (kind === 0) {
        value = {};
        const count = Math.floor(random() * 5);
        for (let j = 0; j < count; j += 1) value[keyPool[Math.floor(random() * keyPool.length)]] = Math.floor(random() * 20);
      } else if (kind === 1) {
        value = [];
        const count = Math.floor(random() * 5);
        for (let j = 0; j < count; j += 1) value.push(Math.floor(random() * 20));
      } else if (kind === 2) {
        value = "";
        const count = Math.floor(random() * 7);
        for (let j = 0; j < count; j += 1) value += "abc "[Math.floor(random() * 4)];
      } else if (kind === 3) {
        value = i % 2 === 0 ? null : undefined;
      } else if (kind === 4) {
        const proto = {};
        const count = 1 + Math.floor(random() * 3);
        for (let j = 0; j < count; j += 1) proto[keyPool[Math.floor(random() * keyPool.length)]] = "p" + j;
        value = Object.create(proto);
        if (i % 2 === 0) value.own = Math.floor(random() * 10);
      } else if (kind === 5) {
        value = {};
        const count = 1 + Math.floor(random() * 2);
        for (let j = 0; j < count; j += 1) Object.defineProperty(value, "hidden" + j, { value: j, enumerable: false });
      } else {
        value = i % 2 === 0 ? new Date(0) : {};
      }
      const expected = model(value);
      const actual = isEmptyObj(value);
      assert.equal(actual, raw(value), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      assert.equal(typeof actual, "boolean", "boolean " + i);
    }
  })();
});

test("R-760 call-site evaluation: no production is-empty-obj adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-empty-obj.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-empty-obj|src\/is-empty-obj\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-empty-obj.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-empty-obj.md"), /nothing can\s+be safely halved/);
});

test("R-760 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-empty-obj/lib/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-empty-obj.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/is-empty-obj/lib/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-empty-obj.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-empty-obj.md"), /No browser\s+run was made/);
});

test("R-760 embedded mirror: adapter and vendor empty-object checks outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-empty-obj-embedded-"));
  try {
    const manifest = build({ out, revision: "r760-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-empty-obj.js",
      "vendor/is-empty-obj/lib/index.js",
      "vendor/is-empty-obj/package.json",
      "vendor/is-empty-obj/LICENSE",
      "vendor/is-empty-obj/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-empty-obj.js")).href);
      await (function embeddedIsEmptyObj(embedded) {
    assert.equal(embedded.isEmptyObj({}), true);
    assert.equal(embedded.isEmptyObj({ a: 1 }), false);
    assert.equal(embedded.isEmptyObj([]), true);
    assert.equal(embedded.isEmptyObj("abc"), false);
    assert.equal(embedded.default, embedded.isEmptyObj);
    assert.equal(embedded.IS_EMPTY_OBJ_PROVENANCE.version, "1.0.15");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
