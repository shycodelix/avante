#!/usr/bin/env node
/* R-568 (pass 85): absorb the whole MIT sindresorhus/p-map 7.1.2 repository
   and replace the hand-written bounded pool in media-compute.js with one
   adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/p-map.js").catch(() => null);
const vendor = await import("../vendor/p-map/index.js").catch(() => null);
const UPSTREAM_FILES = [
  ".editorconfig", ".gitattributes", ".github/security.md", ".github/workflows/main.yml",
  ".gitignore", ".npmrc", "assert-in-range.js", "count-array-work.js", "index.d.ts",
  "index.js", "index.test-d.ts", "license", "package.json", "readme.md",
  "test-multiple-pmapskips-performance.js", "test-pmap-iterable-performance.js", "test.js",
];

test("R-568 vendor: p-map whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "p-map vendor module imports");
  assert.ok(adapter && typeof adapter.mapPool === "function", "p-map adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "p-map");
  assert.ok(entry, "p-map is registered");
  assert.equal(registry.repos.length, 143);
  assert.equal(entry.repo, "https://github.com/sindresorhus/p-map");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "0efc93a561d6b6953153eca1b610d3cf3488a95d");
  assert.equal(entry.version, "7.1.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.licenseSha256, sha256("vendor/p-map/license"));
  assert.equal(entry.folder, "vendor/p-map");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 18);
  assert.equal(entry.count, Object.keys(entry.files).length);
  assert.equal(entry.bytes, 381736);
  for (const file of [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "p-map", file)), `${file} exists`);
  }
  assert.deepEqual(Object.keys(entry.files).sort(), [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"].sort(), "whole upstream tree plus provenance only");
  const pkg = JSON.parse(read("vendor", "p-map", "package.json"));
  assert.equal(pkg.name, "p-map");
  assert.equal(pkg.version, "7.1.2");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `p-map has no ${hook} hook`);
  }
  const provenance = read("vendor", "p-map", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "p-map", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "p-map", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(licences.entries.length, 204);
  assert.ok(licences.entries.some((item) => item.id === "p-map" && item.licence === "MIT" && item.paths.includes("vendor/p-map/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("p-map 7.1.2"));
  assert.ok(read("docs", "absorb-p-map.md").includes("vendor/p-map"));
});

test("R-568 property: seeded adapter results match raw vendor and preserve order and concurrency", async () => {
  assert.ok(adapter && typeof adapter.mapPool === "function", "adapter exists");
  assert.ok(vendor && typeof vendor.default === "function", "vendor exists");
  const rng = seeded(568);
  for (let caseIndex = 0; caseIndex < 16; caseIndex += 1) {
    const count = 1 + Math.floor(rng() * 12);
    const items = Array.from({ length: count }, (_, id) => ({ id, value: Math.floor(rng() * 1000) }));
    const fractional = caseIndex % 3 === 0 ? 0.7 : 0;
    const limit = 1 + Math.floor(rng() * 4) + fractional;
    const lanes = Math.max(1, Math.floor(limit));
    let active = 0;
    let peak = 0;
    const work = async (item, index) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 1 + (item.id % 3)));
      active -= 1;
      return `${index}:${item.value}`;
    };
    const actual = await adapter.mapPool(items, limit, work);
    const expected = items.map((item, index) => `${index}:${item.value}`);
    assert.deepEqual(actual, expected, "adapters keep input order and pass value and index");
    assert.ok(peak <= lanes, `case ${caseIndex}: peak ${peak} exceeds floor(limit) ${lanes}`);
    assert.equal(peak, Math.min(lanes, items.length), `case ${caseIndex}: pool uses its bounded lanes`);
    const raw = await vendor.default(items, async (item, index) => `${index}:${item.value}`, { concurrency: lanes });
    assert.deepEqual(actual, raw, "adapter matches raw p-map at the same concurrency");
  }
});

test("R-568 invariants: bad limits, empty inputs and worker errors keep the old contract", async () => {
  assert.ok(adapter && typeof adapter.mapPool === "function", "adapter exists");
  for (const limit of [0, -1, NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, "2", null, undefined]) {
    await assert.rejects(() => adapter.mapPool([1], limit, async (value) => value), RangeError, `limit ${String(limit)} refuses with RangeError`);
  }
  let called = 0;
  assert.deepEqual(await adapter.mapPool(new Set(), 2, () => { called += 1; return 1; }), [], "empty iterable resolves to an empty list without work");
  assert.equal(called, 0, "empty input does not call the worker");
  function* values() { yield 3; yield 1; yield 2; }
  assert.deepEqual(await adapter.mapPool(values(), 2, async (value) => value * 10), [30, 10, 20], "sync generators keep order");
  await assert.rejects(() => adapter.mapPool(null, 2, async (value) => value), TypeError, "non-iterable input rejects with TypeError");
  const boom = new Error("worker boom");
  const seen = [];
  await assert.rejects(
    () => adapter.mapPool([1, 2, 3], 2, async (value, index) => {
      seen.push([value, index]);
      if (value === 2) throw boom;
      return value;
    }),
    (error) => error === boom,
    "worker rejection passes through unchanged",
  );
  assert.ok(seen.some(([value, index]) => value === 2 && index === 1), "worker receives the element and its index");
});

test("R-568 call site: media-compute uses the adapter and removes the hand-written bounded pool", () => {
  const source = read("packages", "avante-engine-sdk", "src", "media-compute.js");
  assert.ok(source.includes('import { mapPool } from "./p-map.js";'), "media-compute imports the p-map adapter");
  assert.ok(source.includes("export { mapPool };"), "media-compute re-exports the adapter as mapPool");
  assert.ok(!source.includes("function mapPool"), "hand-written mapPool helper is deleted");
  assert.ok(!source.includes("Promise.all(lanes)"), "hand-written lane Promise.all is deleted");
  assert.ok(!source.includes("new Array(Math.min(Math.floor(limit)"), "hand-written lane array is deleted");
  const embedded = read("packages", "avante-embedded", "src", "media-compute.js");
  assert.ok(embedded.includes('import { mapPool } from "./p-map.js";'), "embedded media-compute imports the embedded adapter");
  assert.ok(!embedded.includes("function mapPool"), "embedded hand-written mapPool helper is deleted");
  assert.ok(existsSync(join(ROOT, "packages", "avante-embedded", "src", "p-map.js")), "embedded adapter mirror exists");
  const embeddedAdapter = read("packages", "avante-embedded", "src", "p-map.js");
  assert.ok(embeddedAdapter.includes('from "../vendor/p-map/index.js"'), "embedded adapter points at the packaged vendor part");
  assert.ok(existsSync(join(ROOT, "packages", "avante-embedded", "vendor", "p-map", "index.js")), "embedded package carries the p-map runtime file");
});
