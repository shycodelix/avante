#!/usr/bin/env node
/* R-641: whole MIT sindresorhus/p-is-promise v4.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/p-is-promise.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/p-is-promise/index.js")).href);
const { isPromise } = adapter;

const PIN = "e4ca18e2cdde865e0809b0e97e5803436918528d";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "ffd0862a9b56b10f5de71c2bd134124355e0685bca11616007b59b01a1c7672a",
  "package.json": "597f7eeea644e83524586d0e4714320535a9a7ea24ce75e129c8b1e71778c7ec",
  "index.js": "d855b5bd826955887fe29ea39b5b2a9e7c3cf1418ac3f739cdb28687df9879ad",
  "index.d.ts": "8e3c887666891ce79fd661f83179f8192114ff9090db6baa048c03bd7d5d3a99",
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

test("R-641 vendor: whole pinned MIT p-is-promise repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/p-is-promise/license"), true);
  assert.equal(sha256(read("vendor/p-is-promise/license")), LICENSE_SHA);
  assert.match(read("vendor/p-is-promise/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "p-is-promise");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/p-is-promise");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 6339);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/funding.yml", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/p-is-promise/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/p-is-promise/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "p-is-promise");
  assert.ok(licence);
  assert.equal(licence.name, "p-is-promise 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/p-is-promise/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/p-is-promise/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /p-is-promise 4\.0\.0/);
  assert.equal(adapter.P_IS_PROMISE_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.P_IS_PROMISE_PROVENANCE.commit, PIN);
  assert.equal(adapter.P_IS_PROMISE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.P_IS_PROMISE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isPromise);
});

test("R-641 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/p-is-promise/package.json"));
  assert.equal(upstream.name, "p-is-promise");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-641 adapter: fixed promise, thenable, function and primitive behavior", () => {
  assert.equal(isPromise(Promise.resolve()), true);
  assert.equal(isPromise(new Promise(() => {})), true);
  assert.equal(isPromise({ then() {}, catch() {} }), true);
  assert.equal(isPromise({ then: () => {}, catch: () => {} }), true);
  assert.equal(isPromise({ then() {} }), false);
  assert.equal(isPromise({ catch() {} }), false);
  assert.equal(isPromise({ then: "unicorn" }), false);
  assert.equal(isPromise({ then() {}, catch: "unicorn" }), false);
  assert.equal(isPromise({ then: 1, catch() {} }), false);
  assert.equal(isPromise({}), false);
  assert.equal(isPromise([]), false);
  assert.equal(isPromise(undefined), false);
  assert.equal(isPromise(null), false);
  assert.equal(isPromise("unicorn"), false);
  assert.equal(isPromise(0), false);
  assert.equal(isPromise(true), false);
  const fixture = () => {};
  fixture.then = () => {};
  fixture.then.catch = () => {};
  assert.equal(isPromise(fixture), false);
  fixture.catch = () => {};
  assert.equal(isPromise(fixture), true);
});

test("R-641 property: 400 seeded inputs match raw vendor and promise-shape invariants", () => {
  const random = seeded(641);
  const makeThenable = (then, catchValue) => {
    const value = random() < 0.5 ? {} : () => {};
    if (then !== undefined) value.then = then;
    if (catchValue !== undefined) value.catch = catchValue;
    return value;
  };
  const functions = [() => {}, () => 1, () => Promise.resolve()];
  const nonFunctions = [undefined, 1, "then", null, {}, []];
  for (let i = 0; i < 400; i += 1) {
    const mode = Math.floor(random() * 10);
    let value;
    if (mode === 0) value = Promise.resolve(i);
    else if (mode === 1) value = new Promise(() => {});
    else if (mode <= 3) value = makeThenable(functions[Math.floor(random() * functions.length)], functions[Math.floor(random() * functions.length)]);
    else if (mode <= 5) {
      const then = random() < 0.5 ? functions[Math.floor(random() * functions.length)] : nonFunctions[Math.floor(random() * nonFunctions.length)];
      const catchValue = random() < 0.5 ? functions[Math.floor(random() * functions.length)] : nonFunctions[Math.floor(random() * nonFunctions.length)];
      value = makeThenable(then, catchValue);
    } else if (mode === 6) value = undefined;
    else if (mode === 7) value = null;
    else if (mode === 8) value = random() < 0.5 ? "0" : "text";
    else value = random() < 0.5 ? i : true;

    const actual = isPromise(value);
    assert.equal(actual, raw.default(value));
    if (value instanceof Promise) assert.equal(actual, true);
    if ((typeof value !== "object" || value === null) && typeof value !== "function") assert.equal(actual, false);
    if (value !== null && (typeof value === "object" || typeof value === "function") && !(value instanceof Promise)) {
      const expected = typeof value.then === "function" && typeof value.catch === "function";
      assert.equal(actual, expected);
    }
  }
});

test("R-641 call-site evaluation: no production promise-check adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/p-is-promise.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/p-is-promise|src\/p-is-promise\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-p-is-promise.md"), /0\s+existing production call sites were changed/);
  assert.match(read("docs/absorb-p-is-promise.md"), /nothing can be safely\s+halved/);
});

test("R-641 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/p-is-promise.js", "vendor/p-is-promise/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/p-is-promise/index.js"), /export default function isPromise/);
  assert.match(read("docs/absorb-p-is-promise.md"), /No browser build or browser run was made here/);
});

test("R-641 embedded mirror: adapter and vendor ESM classify promises outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-p-is-promise-embedded-"));
  try {
    const manifest = build({ out, revision: "r641-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/p-is-promise.js", "vendor/p-is-promise/index.js", "vendor/p-is-promise/package.json",
      "vendor/p-is-promise/license", "vendor/p-is-promise/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/p-is-promise.js")).href);
      assert.equal(embedded.isPromise(Promise.resolve()), true);
      assert.equal(embedded.isPromise({ then() {}, catch() {} }), true);
      assert.equal(embedded.isPromise({ then() {} }), false);
      assert.equal(embedded.P_IS_PROMISE_PROVENANCE.version, "4.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
