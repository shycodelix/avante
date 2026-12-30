#!/usr/bin/env node
/* R-652: whole MIT epoberezkin/fast-deep-equal v3.1.5 vendor tree,
   separate Node-only adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/fast-deep-equal.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/fast-deep-equal/index.js")).href);
const { equal } = adapter;

const PIN = "3317885ecadeddb501c373187b6591f00778cc41";
const LICENSE_SHA = "7bf9b2de73a6b356761c948d0e9eeb4be6c1270bd04c79cd489c1e400ffdfc1a";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "c8db013b07e76d7d391f63f688558aa9d9d1dc34b4b5b8ecfe714ac1030fa979",
  "es6/index.d.ts": "d979def17dea97ee491c975f3d3cb31957b7970a791c1d5a3854ea6cd4cce91e",
  "es6/index.js": "ddde462b9e8b11d09d7287d65de908e69d02c0fc039741e547bb785e513b96ce",
  "es6/react.d.ts": "d979def17dea97ee491c975f3d3cb31957b7970a791c1d5a3854ea6cd4cce91e",
  "es6/react.js": "606bfb0f986ff82f3c5d26446f0b862bb2a98eb8f41df7bb7887f5a3f5bc1fa0",
  "index.d.ts": "37ffe3c12813b6a6d512f7c27b71f3388d03dafa10555ad5094cea393ed3d1f6",
  "index.js": "4c0a49f10b52c76c4413c3cbacaea74cb03300ea9ccd585780e5d26c5817edaf",
  "package.json": "86ff71c1defc57175578ed7536705ad9a317d8d8a86c2fd5036abb826ddaedd4",
  "react.d.ts": "d979def17dea97ee491c975f3d3cb31957b7970a791c1d5a3854ea6cd4cce91e",
  "react.js": "6e6a96bb7691a75781cbfa2564b389cd5852a4e976877f86893cfddeac4c9187",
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

function randomValue(random, depth = 0) {
  const kind = Math.floor(random() * (depth >= 2 ? 5 : 7));
  if (kind === 0) return Math.floor(random() * 7) - 3;
  if (kind === 1) return random() < 0.5;
  if (kind === 2) return ["", "a", "b", "ab"][Math.floor(random() * 4)];
  if (kind === 3) return null;
  if (kind === 4) return random() < 0.5 ? 0 : NaN;
  if (kind === 5) {
    const length = Math.floor(random() * 4);
    return Array.from({ length }, () => randomValue(random, depth + 1));
  }
  const object = {};
  const keys = Math.floor(random() * 4);
  for (let i = 0; i < keys; i += 1) object[`k${i}`] = randomValue(random, depth + 1);
  return object;
}

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === "object") {
    const copy = {};
    for (const key of Object.keys(value)) copy[key] = clone(value[key]);
    return copy;
  }
  return value;
}

test("R-652 vendor pin: whole repo plus published runtime files, licence, registry, notices", () => {
  assert.equal(exists("vendor/fast-deep-equal/LICENSE"), true);
  assert.equal(sha256(read("vendor/fast-deep-equal/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/fast-deep-equal/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "fast-deep-equal");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/epoberezkin/fast-deep-equal");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.1.5");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 30);
  assert.equal(entry.bytes, 47680);
  for (const expected of [
    "index.js", "react.js", "es6/index.js", "es6/react.js", "src/index.jst", "build.js",
    "spec/tests.js", "benchmark/index.js", "package.json", "README.md", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/fast-deep-equal/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/fast-deep-equal/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "fast-deep-equal");
  assert.ok(licence);
  assert.equal(licence.name, "fast-deep-equal 3.1.5");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/epoberezkin/fast-deep-equal/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/fast-deep-equal/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /fast-deep-equal 3\.1\.5/);
  assert.match(entry.note, /published 3\.1\.5 npm tarball/);
  assert.match(read("docs/absorb-fast-deep-equal.md"), /generated runtime files/);
  assert.equal(adapter.FAST_DEEP_EQUAL_PROVENANCE.version, "3.1.5");
  assert.equal(adapter.FAST_DEEP_EQUAL_PROVENANCE.commit, PIN);
  assert.equal(adapter.FAST_DEEP_EQUAL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FAST_DEEP_EQUAL_PROVENANCE.nested, {});
  assert.equal(adapter.default, equal);
  assert.equal(equal, raw.default);
});

test("R-652 upstream pin: MIT licence, zero runtime deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/fast-deep-equal/package.json"));
  assert.equal(upstream.name, "fast-deep-equal");
  assert.equal(upstream.version, "3.1.5");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "index.js");
  assert.equal(upstream.type, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(upstream.scripts.build, "node build");
  assert.equal(upstream.scripts.prepublish, "npm run build");
  for (const dep of Object.keys(upstream.devDependencies || {})) assert.match(read("vendor/fast-deep-equal/package.json"), new RegExp(`"${dep}"`));
});

test("R-652 adapter: fixed deep equality cases and error-free edge values", () => {
  const fn = () => 1;
  class Box { constructor(value) { this.value = value; } }
  const cases = [
    [1, 1, true], [1, "1", false], [NaN, NaN, true], [0, -0, true],
    [null, null, true], [null, undefined, false], [undefined, undefined, true],
    [[], [], true], [[1], [1], true], [[1, 2], [2, 1], false], [[1], [1, 2], false],
    [{}, {}, true], [{ a: 1, b: 2 }, { b: 2, a: 1 }, true],
    [{ a: 1 }, { a: 1, b: 2 }, false], [{ a: undefined }, { b: undefined }, false],
    [{ a: undefined }, { a: undefined }, true], [{ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }, true],
    [{ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }, false],
    [new Date(1000), new Date(1000), true], [new Date(1000), new Date(2000), false],
    [/a+/gi, /a+/gi, true], [/a+/gi, /a+/g, false],
    [/a+/gi, /b+/gi, false], [new Number(1), new Number(1), true],
    [new Number(1), new Number(2), false], [fn, fn, true], [fn, () => 1, false],
    [new Box(1), new Box(1), true], [new Box(1), { value: 1 }, false],
    [new Box(1), new Box(2), false], [{ a: 1 }, [1], false],
  ];
  for (const [a, b, expected] of cases) {
    assert.equal(equal(a, b), expected, `${String(a)} vs ${String(b)}`);
    assert.equal(equal(a, b), raw.default(a, b), `raw parity ${String(a)} vs ${String(b)}`);
    assert.equal(equal(a, b), equal(b, a), `symmetry ${String(a)} vs ${String(b)}`);
  }
});

test("R-652 property: 400 seeded pairs match raw vendor and equality invariants", () => {
  const random = seeded(652);
  for (let i = 0; i < 400; i += 1) {
    const a = randomValue(random);
    const b = clone(a);
    assert.equal(equal(a, b), true, `equal clone ${i}`);
    assert.equal(equal(a, b), raw.default(a, b), `raw parity clone ${i}`);
    assert.equal(equal(a, a), true, `reflexive ${i}`);
    assert.equal(equal(a, b), equal(b, a), `symmetry ${i}`);
    let different;
    if (Array.isArray(b)) different = [...b, 1];
    else if (b && typeof b === "object") different = { ...b, __different: true };
    else if (typeof b === "number") different = Number.isNaN(b) ? 5 : b + 1;
    else if (typeof b === "string") different = `${b}x`;
    else if (typeof b === "boolean") different = !b;
    else different = b === null ? 0 : null;
    assert.equal(equal(a, different), false, `changed value differs ${i}`);
    assert.equal(equal(a, different), raw.default(a, different), `raw parity changed ${i}`);
  }
});

test("R-652 call-site evaluation: no production fast-deep-equal adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/fast-deep-equal.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/fast-deep-equal|src\/fast-deep-equal\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-fast-deep-equal.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-fast-deep-equal.md"), /nothing can be safely halved/);
});

test("R-652 Node-only boundary: vendor is CommonJS, no browser export, docs claim no browser safety", () => {
  const vendor = read("vendor/fast-deep-equal/index.js");
  assert.match(vendor, /module\.exports = function equal/);
  assert.doesNotMatch(vendor, /^\s*export\s/m);
  assert.match(read("vendor/fast-deep-equal/package.json"), /"main": "index\.js"/);
  assert.doesNotMatch(read("vendor/fast-deep-equal/package.json"), /"type"\s*:\s*"(?:module|commonjs)"/);
  assert.doesNotMatch(read("vendor/fast-deep-equal/package.json"), /"browser"\s*:/);
  assert.doesNotMatch(read("vendor/fast-deep-equal/package.json"), /"exports"\s*:/);
  assert.match(read("docs/absorb-fast-deep-equal.md"), /Node-only/);
  assert.match(read("docs/absorb-fast-deep-equal.md"), /Browser safety is not\s+claimed/);
});

test("R-652 embedded mirror: adapter and vendor CJS compare values outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-fast-deep-equal-embedded-"));
  try {
    const manifest = build({ out, revision: "r652-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/fast-deep-equal.js", "vendor/fast-deep-equal/index.js",
      "vendor/fast-deep-equal/package.json", "vendor/fast-deep-equal/LICENSE",
      "vendor/fast-deep-equal/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/fast-deep-equal.js")).href);
      for (const [a, b, expected] of [
        [1, 1, true], [NaN, NaN, true], [{ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }, true],
        [{ a: 1 }, { a: 2 }, false],
      ]) {
        assert.equal(embedded.equal(a, b), expected);
      }
      assert.equal(embedded.FAST_DEEP_EQUAL_PROVENANCE.version, "3.1.5");
      assert.equal(embedded.default, embedded.equal);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
