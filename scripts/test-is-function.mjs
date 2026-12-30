#!/usr/bin/env node
/* R-697: whole MIT grncdr/js-is-function 1.0.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-function.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-function/index.js")).href);
const { isFunction } = adapter;

const PIN = "72a86b3665a840f2f7d74649bd60bf6089ec27dd";
const LICENSE_SHA = "40dc1513bf914b81299cbd8997f70439a1a3286548c6a2684dcf6140ff4e9d00";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "4a2fab6830542b4567f3ffd9d4b3d30850d7689d662061c4851a4b905eee699e",
  "index.js": "398a62588d48cbfd9e2f3b54d79c86612d1c822ba7b0796839db7bcbe84bc3ea",
  "package.json": "7970a1cbd4594644bd008b0af85436b084273390e3bffb6886169d4eb54bf2f1",
  "test.js": "e37f620e4edf14db67b28f0db2b4280a47d3d25864d93518f57ef9e986cf70b6",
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

function explicitFunction(fn) {
  if (!fn) return false;
  const string = Object.prototype.toString.call(fn);
  return string === "[object Function]" ||
    (typeof fn === "function" && string !== "[object RegExp]") ||
    (typeof window !== "undefined" &&
      (fn === window.setTimeout || fn === window.alert || fn === window.confirm || fn === window.prompt));
}

test("R-697 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-function/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-function/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-function/LICENSE"), /MIT/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-function");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/grncdr/js-is-function");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 6);
  assert.equal(entry.bytes, 4960);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-function/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-function/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-function");
  assert.ok(licence);
  assert.equal(licence.name, "is-function 1.0.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/grncdr/js-is-function/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-function/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-function 1\.0\.2/);
  assert.equal(adapter.IS_FUNCTION_PROVENANCE.version, "1.0.2");
  assert.equal(adapter.IS_FUNCTION_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_FUNCTION_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_FUNCTION_PROVENANCE.nested, {});
  assert.equal(adapter.default, isFunction);
  assert.equal(isFunction, raw.default);
});

test("R-697 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-function/package.json"));
  assert.equal(upstream.name, "is-function");
  assert.equal(upstream.version, "1.0.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-697 adapter: fixed functions, non-functions and window fallback", () => {
  class Example {}
  const funcs = [function named() {}, () => {}, async function () {}, function* () {}, Example, Math.max, Date, Symbol, Function];
  for (const value of funcs) assert.equal(isFunction(value), true, String(value));
  for (const value of [null, undefined, false, true, 0, 1, "", "function", {}, [], /re/, new Error("x"), Symbol("x")]) {
    assert.equal(isFunction(value), false, String(value));
  }
  const alert = () => {};
  const confirm = () => {};
  const prompt = () => {};
  const setTimeoutStub = () => {};
  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, "window");
  const oldWindow = globalThis.window;
  try {
    globalThis.window = { setTimeout: setTimeoutStub, alert, confirm, prompt };
    assert.equal(isFunction(alert), true);
    assert.equal(isFunction(confirm), true);
    assert.equal(isFunction(prompt), true);
    assert.equal(isFunction(setTimeoutStub), true);
    assert.equal(isFunction(() => {}), true);
    assert.equal(isFunction({}), false);
    assert.equal(isFunction(alert), raw.default(alert));
  } finally {
    if (hadWindow) globalThis.window = oldWindow;
    else delete globalThis.window;
  }
  assert.equal(typeof isFunction(() => {}), "boolean");
});

test("R-697 property: 400 seeded values match raw vendor and explicit function invariants", () => {
  const random = seeded(697);
  function plain() {}
  const arrow = () => {};
  class Cls {}
  const values = [plain, arrow, Cls, Math.max, Date, null, undefined, false, true, 0, 1, "", "x", {}, [], /x/, new Error("x")];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const actual = isFunction(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitFunction(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isFunction(value), actual, `repeatable result ${i}`);
  }
});

test("R-697 call-site evaluation: no production is-function adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-function.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-function|src\/is-function\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-function.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-function.md"), /nothing can\s+be safely halved/);
});

test("R-697 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-function/index.js");
  assert.match(vendor, /module\.exports = isFunction/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-function.js");
  assert.match(adapterText, /vendor\/is-function\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-function.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-function.md"), /No browser\s+run was made/);
});

test("R-697 embedded mirror: adapter and vendor CJS check functions outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-function-embedded-"));
  try {
    const manifest = build({ out, revision: "r697-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-function.js", "vendor/is-function/index.js",
      "vendor/is-function/package.json", "vendor/is-function/LICENSE",
      "vendor/is-function/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-function.js")).href);
      assert.equal(embedded.isFunction(() => {}), true);
      assert.equal(embedded.default({}), false);
      assert.equal(embedded.IS_FUNCTION_PROVENANCE.version, "1.0.2");
      assert.equal(embedded.default, embedded.isFunction);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
