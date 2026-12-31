#!/usr/bin/env node
/* R-735: whole MIT sindresorhus/merge-descriptors 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/merge-descriptors.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/merge-descriptors/index.js")).href)).default;
const { mergeDescriptors } = adapter;

const PIN = "b497f611ec85031e00c2f3cdbb327a550028a7bf";
const LICENSE_SHA = "70b126abc64d7ea06e1243349073935caa16fa47a41a571773ccf0b350b1d574";
const PUBLISHED = {
  "index.d.ts": "d92e6cda77f261bb7f8b5dc0837b7453c3c3779516f3598e0d2ca5c1db684193",
  "index.js": "ab8b36ec38b7c0e870e702af942c3f694c9915dbdb63e4d1b1cb774df8ba9d74",
  "license": "70b126abc64d7ea06e1243349073935caa16fa47a41a571773ccf0b350b1d574",
  "package.json": "36d6d2cd304c06d5b690625af7ecc07995d5e220eba014ee3818af8c51421fed",
  "readme.md": "d9c4917499701480df5eaac3e8565a42b794be919009723133a2f0300cfede73"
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

test("R-735 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/merge-descriptors/license"), true);
  assert.equal(sha256(read("vendor/merge-descriptors/license")), LICENSE_SHA);
  assert.match(read("vendor/merge-descriptors/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "merge-descriptors");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/merge-descriptors");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 8446);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/merge-descriptors/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/merge-descriptors/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "merge-descriptors");
  assert.ok(licence);
  assert.equal(licence.name, "merge-descriptors 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/merge-descriptors/blob/b497f611ec85031e00c2f3cdbb327a550028a7bf/license");
  assert.deepEqual(licence.paths, ["vendor/merge-descriptors/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /merge-descriptors 2\.0\.0/);
  assert.equal(adapter.MERGE_DESCRIPTORS_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.MERGE_DESCRIPTORS_PROVENANCE.commit, PIN);
  assert.equal(adapter.MERGE_DESCRIPTORS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.MERGE_DESCRIPTORS_PROVENANCE.nested, {});
  assert.equal(adapter.default, mergeDescriptors);
  assert.equal(mergeDescriptors, raw);
});

test("R-735 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/merge-descriptors/package.json"));
  assert.equal(upstream.name, "merge-descriptors");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-735 adapter: fixed descriptor copy, non-enumerable, getter, overwrite and errors", async () => {
  await (function fixedMergeDescriptors() {
    const source = {};
    Object.defineProperty(source, "visible", { value: 1, enumerable: true, writable: true, configurable: true });
    Object.defineProperty(source, "hidden", { value: 2, enumerable: false, writable: true, configurable: true });
    Object.defineProperty(source, "getter", { get() { return 3; }, enumerable: true, configurable: true });
    const dest = { visible: 9 };
    const result = mergeDescriptors(dest, source);
    assert.equal(result, dest);
    assert.equal(dest.visible, 1);
    assert.equal(dest.hidden, 2);
    assert.equal(dest.getter, 3);
    assert.deepEqual(Object.getOwnPropertyDescriptor(dest, "hidden"), { value: 2, writable: true, enumerable: false, configurable: true });
    assert.equal(typeof Object.getOwnPropertyDescriptor(dest, "getter").get, "function");
    const kept = { visible: 9 };
    mergeDescriptors(kept, source, false);
    assert.equal(kept.visible, 9);
    assert.equal(kept.hidden, 2);
    assert.throws(() => mergeDescriptors(null, source), /destination.* argument is required/);
    assert.throws(() => mergeDescriptors({}, null), /source.* argument is required/);
    const sym = Symbol("s");
    const withSym = { [sym]: 1 };
    const plain = {};
    mergeDescriptors(plain, withSym);
    assert.equal(Object.prototype.hasOwnProperty.call(plain, sym), false);
  })();
});

test("R-735 property: 400 seeded descriptor merges match raw vendor and explicit model", async () => {
  await (function propertyMergeDescriptors() {
    function explicitMerge(destination, source, overwrite = true) {
      if (!destination) throw new TypeError("destination required");
      if (!source) throw new TypeError("source required");
      for (const name of Object.getOwnPropertyNames(source)) {
        if (!overwrite && Object.prototype.hasOwnProperty.call(destination, name)) continue;
        Object.defineProperty(destination, name, Object.getOwnPropertyDescriptor(source, name));
      }
      return destination;
    }
    function scenario(fn, seed, overwrite) {
      const source = {};
      const dest = {};
      const names = ["k" + (seed % 7), "overlap", "hidden" + (seed % 3), "get" + (seed % 4)];
      for (const name of names) {
        const value = seed + name.length;
        if (name.startsWith("get")) Object.defineProperty(source, name, { get() { return value; }, enumerable: true, configurable: true });
        else Object.defineProperty(source, name, { value, enumerable: !name.startsWith("hidden"), writable: true, configurable: true });
      }
      Object.defineProperty(dest, "overlap", { value: -seed, enumerable: true, writable: true, configurable: true });
      const result = fn(dest, source, overwrite);
      const snap = {};
      for (const key of Object.getOwnPropertyNames(result).sort()) {
        const d = Object.getOwnPropertyDescriptor(result, key);
        snap[key] = { value: "value" in d ? d.value : undefined, get: typeof d.get === "function" ? d.get() : undefined, enumerable: d.enumerable, writable: d.writable, configurable: d.configurable };
      }
      return { same: result === dest, snap: JSON.stringify(snap), overwrite };
    }
    const random = seeded(735);
    for (let i = 0; i < 400; i += 1) {
      const seed = i + Math.floor(random() * 100000);
      const overwrite = i % 2 === 0;
      const a = scenario(mergeDescriptors, seed, overwrite);
      const r = scenario(raw, seed, overwrite);
      const m = scenario(explicitMerge, seed, overwrite);
      assert.deepEqual(a, r, "raw parity " + i);
      assert.deepEqual(a, m, "model parity " + i);
    }
  })();
});

test("R-735 call-site evaluation: no production merge-descriptors adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/merge-descriptors.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/merge-descriptors|src\/merge-descriptors\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-merge-descriptors.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-merge-descriptors.md"), /nothing can\s+be safely halved/);
});

test("R-735 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/merge-descriptors/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/merge-descriptors.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/merge-descriptors\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-merge-descriptors.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-merge-descriptors.md"), /No browser\s+run was made/);
});

test("R-735 embedded mirror: adapter and vendor property descriptor merging outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-merge-descriptors-embedded-"));
  try {
    const manifest = build({ out, revision: "r735-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/merge-descriptors.js", "vendor/merge-descriptors/index.js",
      "vendor/merge-descriptors/package.json", "vendor/merge-descriptors/license",
      "vendor/merge-descriptors/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/merge-descriptors.js")).href);
      await (function embeddedMergeDescriptors(embedded) {
    const dest = {};
    embedded.mergeDescriptors(dest, { a: 1 });
    assert.deepEqual(dest, { a: 1 });
    assert.equal(embedded.default, embedded.mergeDescriptors);
    assert.equal(embedded.MERGE_DESCRIPTORS_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
