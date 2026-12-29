#!/usr/bin/env node
/* R-640: whole MIT sindresorhus/p-defer v4.0.1 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/p-defer.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/p-defer/index.js")).href);
const { pDefer } = adapter;

const PIN = "0f829029b6aae3f5699b1ea8838d3eea65fc98c2";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "991f61f619544ffbd61a0d2a5b14b5b7b6b0e55752dfb3d49ce13b7e8a924ebf",
  "package.json": "dc0512a451bc9542b082699753e588beca56bc94cbf67ea9ba0f73aa16ffb950",
  "index.js": "500e5f4e58a2abd443371579881f26fd57843d1334a09a469a372191884cfae2",
  "index.d.ts": "68f02ba57c531227ef5804dd57f2e940b10c544c96dadd3c0ef958ba4b6fdbc1",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-640 vendor: whole pinned MIT p-defer repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/p-defer/license"), true);
  assert.equal(sha256(read("vendor/p-defer/license")), LICENSE_SHA);
  assert.match(read("vendor/p-defer/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "p-defer");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/p-defer");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 5991);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/p-defer/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/p-defer/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "p-defer");
  assert.ok(licence);
  assert.equal(licence.name, "p-defer 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/p-defer/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/p-defer/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /p-defer 4\.0\.1/);
  assert.equal(adapter.P_DEFER_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.P_DEFER_PROVENANCE.commit, PIN);
  assert.equal(adapter.P_DEFER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.P_DEFER_PROVENANCE.nested, {});
  assert.equal(adapter.default, pDefer);
});

test("R-640 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/p-defer/package.json"));
  assert.equal(upstream.name, "p-defer");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-640 adapter: fixed deferred resolve, reject and independence behavior", async () => {
  const deferred = pDefer();
  assert.deepEqual(Object.keys(deferred).sort(), ["promise", "reject", "resolve"]);
  assert.equal(deferred.promise instanceof Promise, true);
  assert.equal(typeof deferred.resolve, "function");
  assert.equal(typeof deferred.reject, "function");
  deferred.resolve("first");
  deferred.resolve("second");
  assert.equal(await deferred.promise, "first");

  const failing = pDefer();
  const error = new Error("expected");
  failing.reject(error);
  failing.reject(new Error("ignored"));
  await assert.rejects(failing.promise, (actual) => actual === error);

  const first = pDefer();
  const second = pDefer();
  assert.notEqual(first.promise, second.promise);
  first.resolve(1);
  second.resolve(2);
  assert.deepEqual(await Promise.all([first.promise, second.promise]), [1, 2]);

  const destructured = pDefer();
  const { resolve, promise } = destructured;
  resolve("detached");
  assert.equal(await promise, "detached");

  const delayed = pDefer();
  const order = [];
  const observer = delayed.promise.then((value) => order.push(value));
  await Promise.resolve();
  assert.deepEqual(order, []);
  delayed.resolve("later");
  await observer;
  assert.deepEqual(order, ["later"]);
});

test("R-640 property: 400 seeded inputs match raw vendor and settlement invariants", async () => {
  const random = seeded(640);
  const values = [0, 1, -1, "text", "", null, undefined, { a: 1 }, [1, 2], true, false];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const deferred = pDefer();
    const rawDeferred = raw.default();
    assert.equal(typeof deferred.resolve, typeof rawDeferred.resolve);
    assert.equal(typeof deferred.reject, typeof rawDeferred.reject);
    assert.equal(deferred.promise instanceof Promise, rawDeferred.promise instanceof Promise);
    if (random() < 0.5) {
      deferred.resolve(value);
      deferred.resolve("ignored");
      assert.equal(await deferred.promise, value);
    } else {
      const error = random() < 0.5 ? new Error(`failure-${i}`) : value;
      deferred.reject(error);
      deferred.reject("ignored");
      const caught = await deferred.promise.then(
        () => assert.fail("promise should reject"),
        (actual) => actual,
      );
      assert.equal(caught, error);
    }
    const other = pDefer();
    assert.notEqual(other.promise, deferred.promise);
    other.resolve(i);
    assert.equal(await other.promise, i);
  }
});

test("R-640 call-site evaluation: no production deferred-promise adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/p-defer.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/p-defer|src\/p-defer\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-p-defer.md"), /0\s+existing production call sites were changed/);
  assert.match(read("docs/absorb-p-defer.md"), /nothing can be safely\s+halved/);
});

test("R-640 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/p-defer.js", "vendor/p-defer/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/p-defer/index.js"), /export default function pDefer/);
  assert.match(read("docs/absorb-p-defer.md"), /No\s+browser build or browser run was made here/);
});

test("R-640 embedded mirror: adapter and vendor ESM create deferreds outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-p-defer-embedded-"));
  try {
    const manifest = build({ out, revision: "r640-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/p-defer.js", "vendor/p-defer/index.js", "vendor/p-defer/package.json",
      "vendor/p-defer/license", "vendor/p-defer/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/p-defer.js")).href);
      const deferred = embedded.pDefer();
      deferred.resolve("embedded");
      assert.equal(await deferred.promise, "embedded");
      assert.equal(embedded.P_DEFER_PROVENANCE.version, "4.0.1");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
