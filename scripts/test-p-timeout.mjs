#!/usr/bin/env node
/* R-564 (pass 82): absorb the whole MIT sindresorhus/p-timeout 8.1.0
   repository and replace the hand-written local-lane timeout helper with one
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

const adapter = await import("../packages/avante-engine-sdk/src/p-timeout.js").catch(() => null);
const vendor = await import("../vendor/p-timeout/index.js").catch(() => null);
const UPSTREAM_FILES = [
  ".editorconfig", ".gitattributes", ".github/security.md", ".github/workflows/main.yml",
  ".gitignore", ".npmrc", "index.d.ts", "index.js", "index.test-d.ts", "license",
  "package.json", "readme.md", "test.js",
];

test("R-564 vendor: p-timeout whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "p-timeout vendor module imports");
  assert.ok(adapter && typeof adapter.withTimeout === "function", "p-timeout adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "p-timeout");
  assert.ok(entry, "p-timeout is registered");
  assert.equal(registry.repos.length, 268);
  assert.equal(entry.repo, "https://github.com/sindresorhus/p-timeout");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "4a2445f4e9b7cc5b1902cbc54ef55e210acafd45");
  assert.equal(entry.version, "8.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.licenseSha256, sha256("vendor/p-timeout/license"));
  assert.equal(entry.folder, "vendor/p-timeout");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 14);
  assert.equal(entry.count, Object.keys(entry.files).length);
  for (const file of [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "p-timeout", file)), `${file} exists`);
  }
  assert.deepEqual(Object.keys(entry.files).sort(), [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"].sort(), "whole upstream tree plus provenance only");
  const pkg = JSON.parse(read("vendor", "p-timeout", "package.json"));
  assert.equal(pkg.name, "p-timeout");
  assert.equal(pkg.version, "8.1.0");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `p-timeout has no ${hook} hook`);
  }
  const provenance = read("vendor", "p-timeout", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "p-timeout", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "p-timeout", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(licences.entries.length, 329);
  assert.ok(licences.entries.some((item) => item.id === "p-timeout" && item.licence === "MIT" && item.paths.includes("vendor/p-timeout/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("p-timeout 8.1.0"));
  assert.ok(read("docs", "absorb-p-timeout.md").includes("vendor/p-timeout"));
});

test("R-564 property: adapter matches raw vendor and preserves old timeout messages on seeded cases", async () => {
  assert.ok(adapter && typeof adapter.withTimeout === "function", "adapter exists");
  const rng = seeded(564);
  for (const ms of [1, 5, 12, 25]) {
    const value = "ok-" + Math.floor(rng() * 1e6);
    const fast = await adapter.withTimeout(Promise.resolve(value), ms, "local lane probe");
    assert.equal(fast, value, "resolved value passes through");
    const error = new Error("boom");
    await assert.rejects(adapter.withTimeout(Promise.reject(error), ms, "local lane probe"), (caught) => caught === error, "rejection passes through");
    const fallbackResult = await vendor.default(Promise.resolve(value), { milliseconds: ms, fallback: () => "fallback" });
    assert.equal(fallbackResult, value, "raw vendor and adapter agree on an early settlement");
  }
  for (const [ms, label] of [[1, "local lane probe"], [7, "local lane turn"], [20, "local lane probe"]]) {
    await assert.rejects(
      adapter.withTimeout(new Promise(() => {}), ms, label),
      (error) => error instanceof Error && error.message === `${label} timed out after ${ms}ms`,
      `exact old message for ${ms}ms`,
    );
  }
});

test("R-564 call site: local-lane uses the adapter and removes the hand-written timer race", () => {
  const source = read("packages", "avante-engine-sdk", "src", "local-lane.js");
  assert.ok(source.includes('import { withTimeout } from "./p-timeout.js";'), "local lane imports the p-timeout adapter");
  assert.ok(!source.includes("function withTimeout"), "hand-written withTimeout helper is deleted");
  assert.ok(!source.includes("Promise.race"), "hand-written Promise.race timeout is deleted");
  assert.ok(!source.includes("setTimeout(() =>"), "hand-written timeout timer is deleted");
  assert.ok(source.includes("request.timeoutMs"), "default transport reads the per-request timeout");
  const embedded = read("packages", "avante-embedded", "src", "local-lane.js");
  assert.ok(embedded.includes('import { withTimeout } from "./p-timeout.js";'), "embedded local lane imports the embedded adapter");
  assert.ok(!embedded.includes("function withTimeout"), "embedded hand-written timeout helper is deleted");
  assert.ok(existsSync(join(ROOT, "packages", "avante-embedded", "src", "p-timeout.js")), "embedded adapter mirror exists");
});
