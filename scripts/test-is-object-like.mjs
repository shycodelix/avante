#!/usr/bin/env node
/* R-706: whole MIT bendrucker/is-object-like 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-object-like.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-object-like/index.js")).href);
const { isObjectLike } = adapter;

const PIN = "b213b92d50044eca24095fb837b76b3f5e720fb5";
const LICENSE_SHA = "f057f36739d53d228a746de4440c1e0c644ecde06d6beab45337d39c9d12a393";
const PUBLISHED = {
  "index.js": "1a27309eeca985a2e051c880a0fa5a85730daceb41904f16ae7ecc5f205aaffb",
  "license": LICENSE_SHA,
  "package.json": "e97226b5e76d13c731b45d35f9cce7ae1113e27cb9b59e3ed4b50dd48f54bdbc",
  "readme.md": "49729e5a68b574551388ef7048913ef02aa9b1f6083d4625546e2d37790ae2ed",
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

function explicitMatch(value) {
  return (typeof value === "object" || typeof value === "function") && value !== null;
}

test("R-706 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-object-like/license"), true);
  assert.equal(sha256(read("vendor/is-object-like/license")), LICENSE_SHA);
  assert.match(read("vendor/is-object-like/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-object-like");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/bendrucker/is-object-like");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 3646);
  for (const expected of ["index.js", "package.json", "readme.md", "license", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-object-like/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-object-like/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-object-like");
  assert.ok(licence);
  assert.equal(licence.name, "is-object-like 1.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/bendrucker/is-object-like/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-object-like/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-object-like 1\.0\.1/);
  assert.equal(adapter.IS_OBJECT_LIKE_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.IS_OBJECT_LIKE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_OBJECT_LIKE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_OBJECT_LIKE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isObjectLike);
  assert.equal(isObjectLike, raw.default);
});

test("R-706 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-object-like/package.json"));
  assert.equal(upstream.name, "is-object-like");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-706 adapter: fixed object-like values and primitives", () => {
  for (const value of [{}, { a: 1 }, [], [1], new Date(), /x/, () => {}, function named() {}, Object.create(null), new Number(1)]) {
    assert.equal(isObjectLike(value), true, Object.prototype.toString.call(value));
  }
  for (const value of [null, undefined, "x", 0, 1, true, false, Symbol("x")]) {
    assert.equal(isObjectLike(value), false, Object.prototype.toString.call(value));
  }
});

test("R-706 property: 400 seeded values match raw vendor and explicit object-like invariants", () => {
  const random = seeded(706);
  const values = [
    {}, { a: 1 }, [], [1], new Date(), /x/, () => {}, function named() {}, Object.create(null), new Number(1),
    null, undefined, "x", 0, 1, true, false, Symbol("x"),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isObjectLike(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isObjectLike(value), actual, `repeatable result ${i}`);
  }
});

test("R-706 call-site evaluation: no production is-object-like adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-object-like.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-object-like|src\/is-object-like\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-object-like.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-object-like.md"), /nothing can\s+be safely halved/);
});

test("R-706 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-object-like/index.js");
  assert.match(vendor, /module\.exports = function isObjectLike/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-object-like.js");
  assert.match(adapterText, /vendor\/is-object-like\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-object-like.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-object-like.md"), /No browser\s+run was made/);
});

test("R-706 embedded mirror: adapter and vendor CJS check values outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-object-like-embedded-"));
  try {
    const manifest = build({ out, revision: "r706-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-object-like.js", "vendor/is-object-like/index.js",
      "vendor/is-object-like/package.json", "vendor/is-object-like/license",
      "vendor/is-object-like/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-object-like.js")).href);
      assert.equal(embedded.isObjectLike([]), true);
      assert.equal(embedded.default(null), false);
      assert.equal(embedded.IS_OBJECT_LIKE_PROVENANCE.version, "1.0.1");
      assert.equal(embedded.default, embedded.isObjectLike);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
