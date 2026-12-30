#!/usr/bin/env node
/* R-684: whole MIT Feross/is-buffer 2.0.5 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-buffer.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-buffer/index.js")).href);
const { isBuffer } = adapter;

const PIN = "ec4bf3415108e8971375e6717ad63dde752faebf";
const LICENSE_SHA = "c7cc929b57080f4b9d0c6cf57669f0463fc5b39906344dfc8d3bc43426b30eac";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "46944eb7e983a4de439ec7ae80901fe1ff9a00eb66f8ff220c4eeba5d93e685f",
  "index.d.ts": "9eedfaf8d87e3ba1eb9930e7b16b61660688a524b76748e44763a5471b9bb5db",
  "index.js": "ac6e4f458a75a01d177462b89912166e53c6adeb55d7ddbc25991c11501722fb",
  "package.json": "79325587cb7a4e56a8bb43343b6cc98ebed94f36f79ec9f10baad9deef52bfda",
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

function explicitPredicate(value) {
  return value != null && value.constructor != null &&
    typeof value.constructor.isBuffer === "function" && value.constructor.isBuffer(value);
}

function randomValue(random) {
  const mode = Math.floor(random() * 9);
  switch (mode) {
    case 0: return null;
    case 1: return undefined;
    case 2: return {};
    case 3: return [];
    case 4: return "text";
    case 5: return 0;
    case 6: return Object.create(null);
    case 7: {
      const obj = {};
      const answer = random() < 0.5;
      obj.constructor = { isBuffer(value) { return value === obj && answer; } };
      return obj;
    }
    default: {
      const obj = {};
      obj.constructor = { isBuffer: () => false };
      return obj;
    }
  }
}

test("R-684 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-buffer/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-buffer/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-buffer/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-buffer");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/Feross/is-buffer");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.5");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 11);
  assert.equal(entry.bytes, 7126);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-buffer/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-buffer/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-buffer");
  assert.ok(licence);
  assert.equal(licence.name, "is-buffer 2.0.5");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/Feross/is-buffer/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-buffer/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-buffer 2\.0\.5/);
  assert.equal(adapter.IS_BUFFER_PROVENANCE.version, "2.0.5");
  assert.equal(adapter.IS_BUFFER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_BUFFER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_BUFFER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isBuffer);
  assert.equal(isBuffer, raw.default);
});

test("R-684 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-buffer/package.json"));
  assert.equal(upstream.name, "is-buffer");
  assert.equal(upstream.version, "2.0.5");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test", "test-browser", "test-browser-local", "test-node"]);
});

test("R-684 adapter: fixed null, plain, array, string, Buffer and custom constructor cases", () => {
  for (const value of [null, undefined, {}, [], "abc", 0, Object.create(null)]) {
    assert.equal(isBuffer(value), false, Object.prototype.toString.call(value));
  }
  assert.equal(isBuffer(Buffer.from("x")), true);
  const custom = {};
  custom.constructor = { isBuffer(value) { return value === custom; } };
  assert.equal(isBuffer(custom), true);
  const rejecting = {};
  rejecting.constructor = { isBuffer() { return false; } };
  assert.equal(isBuffer(rejecting), false);
  assert.equal(typeof isBuffer({}), "boolean");
});

test("R-684 property: 400 seeded values match raw vendor and explicit predicate invariants", () => {
  const random = seeded(684);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const before = value && typeof value === "object" && !Array.isArray(value) ? value : null;
    const actual = isBuffer(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitPredicate(value), `explicit predicate parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isBuffer(value), actual, `repeatable result ${i}`);
    if (before) assert.equal(before, value, `input preserved ${i}`);
  }
});

test("R-684 call-site evaluation: no production is-buffer adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-buffer.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-buffer|src\/is-buffer\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-buffer.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-buffer.md"), /nothing can\s+be safely halved/);
});

test("R-684 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-buffer/index.js");
  assert.match(vendor, /module\.exports = function isBuffer/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|__dirname|__filename|globalThis\.Buffer)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-buffer.js");
  assert.match(adapterText, /vendor\/is-buffer\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|__dirname|__filename|globalThis\.Buffer)/);
  assert.match(read("docs/absorb-is-buffer.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-buffer.md"), /No browser\s+run was made/);
});

test("R-684 embedded mirror: adapter and vendor CJS check Buffer-like values outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-buffer-embedded-"));
  try {
    const manifest = build({ out, revision: "r684-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-buffer.js", "vendor/is-buffer/index.js",
      "vendor/is-buffer/package.json", "vendor/is-buffer/LICENSE",
      "vendor/is-buffer/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-buffer.js")).href);
      assert.equal(embedded.isBuffer(Buffer.from("x")), true);
      assert.equal(embedded.default({}), false);
      assert.equal(embedded.IS_BUFFER_PROVENANCE.version, "2.0.5");
      assert.equal(embedded.default, embedded.isBuffer);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
