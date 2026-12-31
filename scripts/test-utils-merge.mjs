#!/usr/bin/env node
/* R-730: whole MIT jaredhanson/utils-merge 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/utils-merge.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/utils-merge/index.js")).href)).default;
const { merge } = adapter;

const PIN = "680a65305312a990751fd32b83bd2c12d67809d4";
const LICENSE_SHA = "6e7d699cdd1e4fa837ba7718ea49841aa67201b449ea8b3f9cf274be15974a64";
const PUBLISHED = {
  ".npmignore": "3841a300f5ce46d39aba5e9e221b3c90d518612606930e8103f3c9ae7e784c0d",
  "LICENSE": LICENSE_SHA,
  "README.md": "f6672db98c83976565016569515c4fe33d8d9f0ea1f41044fcb1c91b1155fda8",
  "index.js": "ec62860d6445addffd574f640451ea92e0558b6df793b2e0f1c7175fc2ff6366",
  "package.json": "6238e6d7e2fddd3e4826014b4e69cb20d332b472999728a7157db454c69121b8",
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

function explicitMerge(a, b) {
  if (a && b) {
    for (const key in b) a[key] = b[key];
  }
  return a;
}

function scenario(mergeFn, seed, kind) {
  const proto = { inherited: `p${seed}` };
  const b = Object.create(proto);
  b[`own${seed % 5}`] = seed;
  b.overlap = `b${seed}`;
  Object.defineProperty(b, "hidden", { value: seed, enumerable: false });
  const a = { base: seed, overlap: "old" };
  const bKeys = Object.keys(b).sort();
  const result = mergeFn(a, b);
  return {
    sameA: result === a,
    result: JSON.stringify(Object.keys(a).sort().map((k) => [k, a[k]])),
    bKeysBefore: JSON.stringify(bKeys),
    bKeysAfter: JSON.stringify(Object.keys(b).sort()),
    bOverlap: b.overlap,
    hasHidden: Object.prototype.hasOwnProperty.call(a, "hidden"),
    kind,
  };
}

test("R-730 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/utils-merge/LICENSE"), true);
  assert.equal(sha256(read("vendor/utils-merge/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/utils-merge/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "utils-merge");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jaredhanson/utils-merge");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 7487);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", ".npmignore", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/utils-merge/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/utils-merge/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "utils-merge");
  assert.ok(licence);
  assert.equal(licence.name, "utils-merge 1.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jaredhanson/utils-merge/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/utils-merge/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /utils-merge 1\.0\.1/);
  assert.equal(adapter.UTILS_MERGE_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.UTILS_MERGE_PROVENANCE.commit, PIN);
  assert.equal(adapter.UTILS_MERGE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.UTILS_MERGE_PROVENANCE.nested, {});
  assert.equal(adapter.default, merge);
  assert.equal(merge, raw);
});

test("R-730 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/utils-merge/package.json"));
  assert.equal(upstream.name, "utils-merge");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-730 adapter: fixed merge, overwrite, inherited keys and falsy inputs", () => {
  const a = { a: 1, overlap: "old" };
  const proto = { inherited: true };
  const b = Object.create(proto);
  b.b = 2;
  b.overlap = "new";
  Object.defineProperty(b, "hidden", { value: 3, enumerable: false });
  const result = merge(a, b);
  assert.equal(result, a);
  assert.deepEqual(a, { a: 1, overlap: "new", b: 2, inherited: true });
  assert.equal(Object.prototype.hasOwnProperty.call(a, "hidden"), false);
  assert.equal(b.b, 2);
  const b2 = { c: 3 };
  merge(a, b2);
  assert.equal(a.c, 3);
  assert.deepEqual(b2, { c: 3 });
  const left = { x: 1 };
  assert.equal(merge(left, null), left);
  assert.equal(merge(left, undefined), left);
  assert.equal(merge(left, 0), left);
  assert.deepEqual(left, { x: 1 });
  assert.equal(merge(null, { y: 1 }), null);
  assert.equal(merge(undefined, { y: 1 }), undefined);
  const shared = { nested: {} };
  const target = {};
  merge(target, shared);
  assert.equal(target.nested, shared.nested);
});

test("R-730 property: 400 seeded object pairs match raw vendor and explicit model", () => {
  const random = seeded(730);
  for (let i = 0; i < 400; i += 1) {
    const seed = i + Math.floor(random() * 100000);
    assert.deepEqual(scenario(merge, seed, "own"), scenario(raw, seed, "own"), `raw parity ${i}`);
    assert.deepEqual(scenario(merge, seed, "own"), scenario(explicitMerge, seed, "own"), `model parity ${i}`);
    const result = scenario(merge, seed, "own");
    assert.equal(result.sameA, true, `returns a ${i}`);
    assert.equal(result.bKeysBefore, result.bKeysAfter, `b unchanged ${i}`);
    assert.equal(result.hasHidden, false, `hidden ignored ${i}`);
    const a = { x: 1 };
    const falsy = [null, undefined, 0, ""][i % 4];
    assert.equal(merge(a, falsy), a, `falsy b ${i}`);
    assert.deepEqual(a, { x: 1 }, `falsy b unchanged ${i}`);
  }
});

test("R-730 call-site evaluation: no production utils-merge adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/utils-merge.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/utils-merge|src\/utils-merge\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-utils-merge.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-utils-merge.md"), /nothing can\s+be safely halved/);
});

test("R-730 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/utils-merge/index.js");
  assert.match(vendor, /module\.exports = function/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/utils-merge.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/utils-merge\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-utils-merge.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-utils-merge.md"), /No browser\s+run was made/);
});

test("R-730 embedded mirror: adapter and vendor merge objects outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-utils-merge-embedded-"));
  try {
    const manifest = build({ out, revision: "r730-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/utils-merge.js", "vendor/utils-merge/index.js",
      "vendor/utils-merge/package.json", "vendor/utils-merge/LICENSE",
      "vendor/utils-merge/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/utils-merge.js")).href);
      const target = { a: 1 };
      assert.equal(embedded.merge(target, { b: 2 }), target);
      assert.deepEqual(target, { a: 1, b: 2 });
      assert.equal(embedded.default, embedded.merge);
      assert.equal(embedded.UTILS_MERGE_PROVENANCE.version, "1.0.1");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
