#!/usr/bin/env node
/* R-757: whole MIT sindresorhus/array-equal 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-equal.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-equal/index.js")).href)).default;
const { arrayEqual } = adapter;

const PIN = "78dc254249db512fee04c32b733cffd3bf768164";
const LICENSE_SHA = "e6dde063cd9b9be71024a4e304edf09256b6b846a9c3bc10adc710eff45fcec9";
const PUBLISHED = {
  "index.d.ts": "bb03b1de0e99f87de7f057d1fe7e48bc8fddaefcb61e09504acac8c7f23c6342",
  "index.js": "e96c697605a5df147451a6ebb48dd6de2398cedc86b11b48d232cfc8e60dec23",
  "license": "e6dde063cd9b9be71024a4e304edf09256b6b846a9c3bc10adc710eff45fcec9",
  "package.json": "71eaf01da7cb58074aa4406c53b8195785ec62b8cde1596a8e22758a7f864890",
  "readme.md": "8dc30c85be975c59f330d45d4cad37073ca61e34b3d8e670021730f295e1bfab"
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

test("R-757 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-equal/license"), true);
  assert.equal(sha256(read("vendor/array-equal/license")), LICENSE_SHA);
  assert.match(read("vendor/array-equal/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-equal");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/array-equal");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 5414);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-equal/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-equal/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-equal");
  assert.ok(licence);
  assert.equal(licence.name, "array-equal 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/array-equal/blob/78dc254249db512fee04c32b733cffd3bf768164/license");
  assert.deepEqual(licence.paths, ["vendor/array-equal/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-equal 2\.0\.0/);
  assert.equal(adapter.ARRAY_EQUAL_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.ARRAY_EQUAL_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_EQUAL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_EQUAL_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayEqual);
  assert.equal(arrayEqual, raw);
});

test("R-757 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-equal/package.json"));
  assert.equal(upstream.name, "array-equal");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-757 adapter: fixed equal arrays, differences, lengths, same reference, NaN, holes, extra keys and errors", async () => {
  await (function fixedArrayEqual() {
    assert.equal(arrayEqual([1, 2], [1, 2]), true);
    assert.equal(arrayEqual([1, 2], [1, 3]), false);
    assert.equal(arrayEqual([1], [1, 2]), false);
    assert.equal(arrayEqual([], []), true);
    const same = [1, 2];
    assert.equal(arrayEqual(same, same), true);
    assert.equal(arrayEqual([NaN], [NaN]), false);
    assert.equal(arrayEqual([1, , 3], [1, undefined, 3]), true);
    assert.equal(arrayEqual([null], [undefined]), false);
    const extra = [1];
    extra.extra = true;
    assert.equal(arrayEqual(extra, [1]), true);
    assert.equal(arrayEqual(null, null), true);
    assert.throws(() => arrayEqual(null, []), TypeError);
    assert.throws(() => arrayEqual([], null), TypeError);
  })();
});

test("R-757 property: 400 seeded array pairs match raw vendor and explicit strict-element model", async () => {
  await (function propertyArrayEqual() {
    function model(a, b) {
      if (a === b) return true;
      const length = a.length;
      if (length !== b.length) return false;
      for (let index = 0; index < length; index += 1) {
        if (a[index] !== b[index]) return false;
      }
      return true;
    }
    const random = seeded(757);
    const shared = { id: 7 };
    function value() {
      const kind = Math.floor(random() * 6);
      if (kind === 0) return Math.floor(random() * 10);
      if (kind === 1) return "v" + Math.floor(random() * 10);
      if (kind === 2) return null;
      if (kind === 3) return undefined;
      if (kind === 4) return NaN;
      return shared;
    }
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 9);
      const a = [];
      for (let j = 0; j < length; j += 1) a.push(value());
      let b;
      const variant = i % 4;
      if (variant === 0) b = a;
      else if (variant === 1) b = a.slice();
      else if (variant === 2) {
        b = a.slice();
        if (b.length > 0) b[Math.floor(random() * b.length)] = value();
      } else {
        b = a.slice();
        if (i % 2 === 0) b.pop();
        else b.push(value());
      }
      const expected = model(a, b);
      const actual = arrayEqual(a, b);
      assert.equal(actual, raw(a, b), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      assert.equal(typeof actual, "boolean", "boolean " + i);
    }
  })();
});

test("R-757 call-site evaluation: no production array-equal adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-equal.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-equal|src\/array-equal\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-equal.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-equal.md"), /nothing can\s+be safely halved/);
});

test("R-757 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-equal/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-equal.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-equal/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-equal.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-equal.md"), /No browser\s+run was made/);
});

test("R-757 embedded mirror: adapter and vendor array equality checks outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-equal-embedded-"));
  try {
    const manifest = build({ out, revision: "r757-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-equal.js",
      "vendor/array-equal/index.js",
      "vendor/array-equal/package.json",
      "vendor/array-equal/license",
      "vendor/array-equal/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-equal.js")).href);
      await (function embeddedArrayEqual(embedded) {
    assert.equal(embedded.arrayEqual([1, 2], [1, 2]), true);
    assert.equal(embedded.arrayEqual([1, 2], [2, 1]), false);
    assert.equal(embedded.arrayEqual([], []), true);
    assert.equal(embedded.default, embedded.arrayEqual);
    assert.equal(embedded.ARRAY_EQUAL_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
