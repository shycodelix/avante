#!/usr/bin/env node
/* R-693: whole MIT jonschlinkert/arr-union 3.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/arr-union.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/arr-union/index.js")).href);
const { arrUnion } = adapter;

const PIN = "ede857f5d5082467534e372fd3da45ce5e782e93";
const LICENSE_SHA = "3672fb6ef1c214578dfee689643516c2685f61ab08d130517ca8ea24f383a840";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "1186490d6a51ffbbaa0075d2fc009063ea9b8e3ff088c4e7da9d9827ceec710b",
  "index.js": "745740f6cbcf395196ce54675aae5c282839eedaa34f7785b4ba1c1626c8422e",
  "package.json": "d757674b8b78e9730d3c3e2843b81db48709cd91203b9b7e31436288c52eb66d",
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
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function explicitUnion(init, ...rest) {
  if (!Array.isArray(init)) throw new TypeError("first argument must be an array");
  for (const value of rest) {
    if (!value) continue;
    const items = Array.isArray(value) ? value : [value];
    for (const item of items) if (init.indexOf(item) < 0) init.push(item);
  }
  return init;
}

test("R-693 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/arr-union/LICENSE"), true);
  assert.equal(sha256(read("vendor/arr-union/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/arr-union/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "arr-union");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/arr-union");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 36);
  assert.equal(entry.bytes, 20232);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/arr-union/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/arr-union/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "arr-union");
  assert.ok(licence);
  assert.equal(licence.name, "arr-union 3.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/arr-union/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/arr-union/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /arr-union 3\.1\.0/);
  assert.equal(adapter.ARR_UNION_PROVENANCE.version, "3.1.0");
  assert.equal(adapter.ARR_UNION_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARR_UNION_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARR_UNION_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrUnion);
  assert.equal(arrUnion, raw.default);
});

test("R-693 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/arr-union/package.json"));
  assert.equal(upstream.name, "arr-union");
  assert.equal(upstream.version, "3.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-693 adapter: fixed unions, mutation, falsy args, strict equality and TypeError", () => {
  const init = ["a", "b", "a"];
  const result = arrUnion(init, ["b", "c"], "d", 0, false, null, undefined, "");
  assert.equal(result, init, "returns and mutates the first array");
  assert.deepEqual(result, ["a", "b", "a", "c", "d"]);
  assert.deepEqual(arrUnion([1, "1"], [1, "1", 2]), [1, "1", 2]);
  assert.deepEqual(arrUnion([], { a: 1 }, [{ a: 1 }]), [{ a: 1 }, { a: 1 }]);
  const a = { id: 1 };
  const b = { id: 1 };
  assert.deepEqual(arrUnion([a], [b, a]), [a, b]);
  assert.deepEqual(arrUnion([NaN], [NaN, NaN]), [NaN, NaN, NaN]);
  assert.throws(() => arrUnion("not-array"), TypeError);
  assert.throws(() => arrUnion(null, [1]), TypeError);
});

test("R-693 property: 400 seeded unions match raw vendor and explicit reference union", () => {
  const random = seeded(693);
  const objectA = { id: "A" };
  const objectB = { id: "B" };
  const pool = ["a", "b", "c", 0, 1, "1", null, undefined, false, true, "", NaN, objectA, objectB];
  const argPool = [["a", "b"], ["c", 1], "x", 0, false, null, undefined, "", objectA, [objectB, "a"], { id: "C" }];
  for (let i = 0; i < 400; i += 1) {
    const init = [];
    const n = Math.floor(random() * 5);
    for (let j = 0; j < n; j += 1) init.push(pool[Math.floor(random() * pool.length)]);
    const args = [];
    const m = Math.floor(random() * 4);
    for (let j = 0; j < m; j += 1) {
      const arg = argPool[Math.floor(random() * argPool.length)];
      args.push(Array.isArray(arg) ? arg.slice() : arg);
    }
    const adapterInit = init.slice();
    const rawInit = init.slice();
    const explicitInit = init.slice();
    const actual = arrUnion.apply(null, [adapterInit, ...args.map((v) => (Array.isArray(v) ? v.slice() : v))]);
    const expected = raw.default.apply(null, [rawInit, ...args.map((v) => (Array.isArray(v) ? v.slice() : v))]);
    const reference = explicitUnion(explicitInit, ...args.map((v) => (Array.isArray(v) ? v.slice() : v)));
    assert.equal(actual, adapterInit, `mutates first array ${i}`);
    assert.deepStrictEqual(actual, expected, `raw parity ${i}`);
    assert.deepStrictEqual(actual, reference, `explicit parity ${i}`);
    assert.deepStrictEqual(adapterInit, rawInit, `same mutation ${i}`);
    assert.deepStrictEqual(adapterInit, explicitInit, `same explicit mutation ${i}`);
  }
});

test("R-693 call-site evaluation: no production arr-union adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/arr-union.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/arr-union|src\/arr-union\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-arr-union.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-arr-union.md"), /nothing can\s+be safely halved/);
});

test("R-693 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/arr-union/index.js");
  assert.match(vendor, /module\.exports = function union/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/arr-union.js");
  assert.match(adapterText, /vendor\/arr-union\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-arr-union.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-arr-union.md"), /No browser\s+run was made/);
});

test("R-693 embedded mirror: adapter and vendor CJS union arrays outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-arr-union-embedded-"));
  try {
    const manifest = build({ out, revision: "r693-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/arr-union.js", "vendor/arr-union/index.js",
      "vendor/arr-union/package.json", "vendor/arr-union/LICENSE",
      "vendor/arr-union/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/arr-union.js")).href);
      assert.deepEqual(embedded.arrUnion(["a"], ["a", "b"]), ["a", "b"]);
      assert.deepEqual(embedded.default([1], "1"), [1, "1"]);
      assert.equal(embedded.ARR_UNION_PROVENANCE.version, "3.1.0");
      assert.equal(embedded.default, embedded.arrUnion);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
