#!/usr/bin/env node
/* R-680: whole MIT davidmarkclements/fast-safe-stringify 2.1.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/fast-safe-stringify.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/fast-safe-stringify/index.js")).href);
const { stringify, stableStringify } = adapter;

const PIN = "98076ea2d8719e0c95c5d056ffd61f16ca53dbae";
const LICENSE_SHA = "f0ffe1359ba08038bb99f194c80fbb4f2aae216e749e97b2cd6b006d1861e27b";
const PUBLISHED = {
  ".travis.yml": "f7d6a80815d622df3a211e9b2a8f2a943fe408f830c0b67a8d4ce01b831dd228",
  "CHANGELOG.md": "59949e2c95ab9e06bb0c2c40bcaf8aa47c5eb4899b8bc405e2ba64d29ca81990",
  "LICENSE": LICENSE_SHA,
  "benchmark.js": "6d4d3d6ea3362525cea6587fe713d58999d2380c6605bcc4abfce5eb277a43e5",
  "index.d.ts": "2a07b8712c5d569c89511da6f735d5f476eb2af4a54be678c30f899a143511ea",
  "index.js": "228fec347fd96f88aaa6d7989ed9a4e399b5295fbb3493e22e03ff2a8796eec3",
  "package.json": "7b85852566b84d312a5b11dfcb4ed3892ea2e4af01d904d344d97efb72181c09",
  "readme.md": "5610dc40ef8e4e9b07cbe9ee8ef68355832929a420aa1457b4263f03313f8e04",
  "test-stable.js": "cd952539ba6116fc627c2032fb1a04bb12ff48af47a3c7969f329718d5774f0e",
  "test.js": "53149f9b5ec02419c77a038cf60ed748eff6923f2968be502c4d7b42aa49735a",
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

function randomString(random) {
  const alphabet = ["a", "b", "Z", "0", "\"", "\\", "\n", "\u0000", "é", "日", " "];
  let out = "";
  const length = Math.floor(random() * 5);
  for (let i = 0; i < length; i += 1) out += alphabet[Math.floor(random() * alphabet.length)];
  return out;
}

function randomValue(random, depth = 0) {
  const mode = Math.floor(random() * (depth > 2 ? 7 : 10));
  switch (mode) {
    case 0: return null;
    case 1: return random() < 0.5;
    case 2: return Math.floor(random() * 2000) - 1000 + (random() < 0.2 ? 0.5 : 0);
    case 3: return randomString(random);
    case 4: return undefined;
    case 5: return [];
    case 6: return {};
    case 7: {
      const arr = [];
      const length = Math.floor(random() * 4);
      for (let i = 0; i < length; i += 1) arr.push(randomValue(random, depth + 1));
      return arr;
    }
    default: {
      const obj = {};
      const length = Math.floor(random() * 4);
      for (let i = 0; i < length; i += 1) obj[`k${i}_${randomString(random)}`] = randomValue(random, depth + 1);
      return obj;
    }
  }
}

test("R-680 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/fast-safe-stringify/LICENSE"), true);
  assert.equal(sha256(read("vendor/fast-safe-stringify/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/fast-safe-stringify/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "fast-safe-stringify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/davidmarkclements/fast-safe-stringify");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 40456);
  for (const expected of ["index.js", "package.json", "readme.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/fast-safe-stringify/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/fast-safe-stringify/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "fast-safe-stringify");
  assert.ok(licence);
  assert.equal(licence.name, "fast-safe-stringify 2.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/davidmarkclements/fast-safe-stringify/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/fast-safe-stringify/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /fast-safe-stringify 2\.1\.1/);
  assert.equal(adapter.FAST_SAFE_STRINGIFY_PROVENANCE.version, "2.1.1");
  assert.equal(adapter.FAST_SAFE_STRINGIFY_PROVENANCE.commit, PIN);
  assert.equal(adapter.FAST_SAFE_STRINGIFY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FAST_SAFE_STRINGIFY_PROVENANCE.nested, {});
  assert.equal(adapter.default, stringify);
  assert.equal(stringify, raw.default);
});

test("R-680 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/fast-safe-stringify/package.json"));
  assert.equal(upstream.name, "fast-safe-stringify");
  assert.equal(upstream.version, "2.1.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["benchmark", "test"]);
});

test("R-680 adapter: fixed acyclic, circular, stable, undefined and BigInt cases", () => {
  assert.equal(stringify({ a: 1 }), '{"a":1}');
  assert.equal(stringify(undefined), undefined);
  assert.equal(stringify('a"b'), '"a\\"b"');
  assert.equal(stringify(1n), '"[unable to serialize, circular reference is too complex to analyze]"');
  const cycle = { a: 1 };
  cycle.self = cycle;
  assert.equal(stringify(cycle), '{"a":1,"self":"[Circular]"}');
  assert.equal(cycle.self, cycle);
  const arr = [];
  arr.push(arr);
  assert.equal(stringify(arr), '["[Circular]"]');
  assert.equal(arr[0], arr);
  assert.equal(stableStringify({ b: 1, a: 2 }), '{"a":2,"b":1}');
  assert.equal(stableStringify, raw.default.stable);
  assert.deepEqual(Object.keys(stringify).sort(), ["default", "stable", "stableStringify"]);
});

test("R-680 property: 400 seeded values match raw vendor and preserve JSON/circular invariants", () => {
  const random = seeded(680);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const before = JSON.stringify(value);
    const actual = stringify(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, before, `JSON parity ${i}`);
    assert.equal(stableStringify(value), raw.default.stable(value), `stable parity ${i}`);
    assert.equal(JSON.stringify(value), before, `input preserved ${i}`);
    assert.equal(actual === undefined || typeof actual === "string", true, `result type ${i}`);
    assert.equal(stringify(value), actual, `repeatable result ${i}`);
  }
  const circular = { a: 1 };
  circular.self = circular;
  assert.equal(stringify(circular), raw.default(circular));
  assert.equal(circular.self, circular);
});

test("R-680 call-site evaluation: no production fast-safe-stringify adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/fast-safe-stringify.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/fast-safe-stringify|src\/fast-safe-stringify\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-fast-safe-stringify.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-fast-safe-stringify.md"), /nothing can\s+be safely halved/);
});

test("R-680 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/fast-safe-stringify/index.js");
  assert.match(vendor, /module\.exports = stringify/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/fast-safe-stringify.js");
  assert.match(adapterText, /vendor\/fast-safe-stringify\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-fast-safe-stringify.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-fast-safe-stringify.md"), /No browser\s+run was made/);
});

test("R-680 embedded mirror: adapter and vendor CJS stringify values outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-fast-safe-stringify-embedded-"));
  try {
    const manifest = build({ out, revision: "r680-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/fast-safe-stringify.js", "vendor/fast-safe-stringify/index.js",
      "vendor/fast-safe-stringify/package.json", "vendor/fast-safe-stringify/LICENSE",
      "vendor/fast-safe-stringify/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/fast-safe-stringify.js")).href);
      assert.equal(embedded.stringify({ a: 1 }), '{"a":1}');
      const cycle = { a: 1 };
      cycle.self = cycle;
      assert.equal(embedded.default(cycle), '{"a":1,"self":"[Circular]"}');
      assert.equal(embedded.FAST_SAFE_STRINGIFY_PROVENANCE.version, "2.1.1");
      assert.equal(embedded.default, embedded.stringify);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
