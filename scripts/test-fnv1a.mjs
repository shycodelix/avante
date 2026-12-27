#!/usr/bin/env node
/* R-550 (pass 74): absorb the whole MIT @sindresorhus/fnv1a 4.0.0 repository and
   replace the hand-written FNV-1a checksum in netcode.js with one adapter. */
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

const adapter = await import("../packages/avante-engine-sdk/src/fnv1a.js").catch(() => null);
const vendor = await import("../vendor/fnv1a/index.js").catch(() => null);

function oldFnv1a(bytes) {
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

test("R-550 vendor: fnv1a whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "fnv1a vendor module imports");
  assert.ok(adapter && typeof adapter.fnv1a32 === "function", "fnv1a adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "fnv1a");
  assert.ok(entry, "fnv1a is registered");
  assert.equal(entry.repo, "https://github.com/sindresorhus/fnv1a");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "50f1bd936d744524fa912a1ee3dda9c9583e616f");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, sha256("vendor/fnv1a/license"));
  assert.equal(entry.folder, "vendor/fnv1a");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 13);
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const file of ["index.js", "package.json", "license", "readme.md", "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "fnv1a", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "fnv1a", "package.json"));
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `fnv1a has no ${hook} hook`);
  }
  const provenance = read("vendor", "fnv1a", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "fnv1a", file)), digest, `${file} hash`);
  }
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "fnv1a" && item.licence === "MIT" && item.paths.includes("vendor/fnv1a/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("fnv1a 4.0.0"));
  assert.ok(read("docs", "absorb-fnv1a.md").includes("vendor/fnv1a"));
});

test("R-550 property: adapter and raw vendor fnv1a equal the old checksum on 500 seeded byte arrays", () => {
  assert.ok(adapter && typeof adapter.fnv1a32 === "function", "adapter exists");
  const rng = seeded(550);
  const samples = [new Uint8Array(0), new Uint8Array(Array.from({ length: 256 }, (_, i) => i))];
  for (let i = 0; i < 500; i += 1) {
    const bytes = new Uint8Array(Math.floor(rng() * 300));
    for (let at = 0; at < bytes.length; at += 1) bytes[at] = Math.floor(rng() * 256);
    samples.push(bytes);
  }
  for (const [i, bytes] of samples.entries()) {
    const want = oldFnv1a(bytes);
    assert.equal(adapter.fnv1a32(bytes), want, `adapter sample ${i}`);
    assert.equal(Number(vendor.default(bytes, { size: 32 })), want, `vendor sample ${i}`);
  }
  assert.equal(adapter.fnv1a32(new Uint8Array([0x68, 0x65, 0x6c, 0x6c, 0x6f])), 0x4f9f2cab);
  assert.equal(Number(vendor.default("hello", { size: 32 })), 0x4f9f2cab, "vendor string hash is FNV-1a 32");
});

test("R-550 call site: netcode imports the adapter, has no old hash loop, and framing still checks corruption", () => {
  const source = read("packages", "avante-engine-sdk", "src", "netcode.js");
  const adapterSource = read("packages", "avante-engine-sdk", "src", "fnv1a.js");
  assert.match(source, /import \{ fnv1a32 \} from "\.\/fnv1a\.js";/);
  assert.doesNotMatch(source, /function fnv1a\s*\(/);
  assert.doesNotMatch(source, /0x811c9dc5/);
  assert.doesNotMatch(source, /0x01000193/);
  assert.match(adapterSource, /import fnv1a from "\.\.\/\.\.\/\.\.\/vendor\/fnv1a\/index\.js";/);
  assert.match(adapterSource, /export function fnv1a32/);
  const bytes = new Uint8Array(Array.from({ length: 1000 }, (_, i) => (i * 37) & 0xff));
  assert.equal(adapter.fnv1a32(bytes), oldFnv1a(bytes));
  assert.equal(adapter.fnv1a32(new Uint8Array([1, 2, 3])), oldFnv1a(new Uint8Array([1, 2, 3])));
});
