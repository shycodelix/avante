#!/usr/bin/env node
/* R-705: whole MIT jonschlinkert/is-negated-glob 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-negated-glob.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-negated-glob/index.js")).href);
const { isNegatedGlob } = adapter;

const PIN = "2de28ca1d482212629b2591ecdf9fa5b0c3a7d07";
const LICENSE_SHA = "65044263853eb2cdc9a4adc749c552bc22a42b62dd94afad7038e5033400b67b";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "189c5ac5f0beccccb597f4449dcdfa7797343e6c4962e465d6f5f0b22fb78535",
  "index.js": "31a614b40d338fd12b406b7772ae60c02b1cfea1c79d8a087c73ecd076ade78d",
  "package.json": "c311355441387c973b97afde4e0c38e552781421228f05b4278e09f1b5f2ce52",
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

function explicitMatch(pattern) {
  if (typeof pattern !== "string") throw new TypeError("expected a string");
  const glob = { negated: false, pattern, original: pattern };
  if (pattern.charAt(0) === "!" && pattern.charAt(1) !== "(") {
    glob.negated = true;
    glob.pattern = pattern.slice(1);
  }
  return glob;
}

test("R-705 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-negated-glob/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-negated-glob/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-negated-glob/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-negated-glob");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-negated-glob");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 13525);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-negated-glob/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-negated-glob/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-negated-glob");
  assert.ok(licence);
  assert.equal(licence.name, "is-negated-glob 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-negated-glob/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-negated-glob/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-negated-glob 1\.0\.0/);
  assert.equal(adapter.IS_NEGATED_GLOB_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_NEGATED_GLOB_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_NEGATED_GLOB_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_NEGATED_GLOB_PROVENANCE.nested, {});
  assert.equal(adapter.default, isNegatedGlob);
  assert.equal(isNegatedGlob, raw.default);
});

test("R-705 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-negated-glob/package.json"));
  assert.equal(upstream.name, "is-negated-glob");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-705 adapter: fixed patterns, negated rules and non-string throws", () => {
  assert.deepEqual(isNegatedGlob("!foo"), { negated: true, pattern: "foo", original: "!foo" });
  assert.deepEqual(isNegatedGlob("foo"), { negated: false, pattern: "foo", original: "foo" });
  assert.deepEqual(isNegatedGlob("!!foo"), { negated: true, pattern: "!foo", original: "!!foo" });
  assert.deepEqual(isNegatedGlob("!(foo)"), { negated: false, pattern: "!(foo)", original: "!(foo)" });
  assert.deepEqual(isNegatedGlob("!*"), { negated: true, pattern: "*", original: "!*" });
  assert.deepEqual(isNegatedGlob("!"), { negated: true, pattern: "", original: "!" });
  assert.deepEqual(isNegatedGlob(""), { negated: false, pattern: "", original: "" });
  for (const value of [null, undefined, 123, {}, [], true]) {
    assert.throws(() => isNegatedGlob(value), { name: "TypeError", message: "expected a string" });
    assert.throws(() => raw.default(value), { name: "TypeError", message: "expected a string" });
  }
});

test("R-705 property: 400 seeded values match raw vendor and explicit negated-glob invariants", () => {
  const random = seeded(705);
  const alphabet = ["!", "(", ")", "*", "?", "a", "b", ".", "/", " ", "-"];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 8);
    let value = "";
    for (let j = 0; j < length; j += 1) value += alphabet[Math.floor(random() * alphabet.length)];
    const actual = isNegatedGlob(value);
    const expected = explicitMatch(value);
    assert.deepEqual(actual, raw.default(value), `raw parity ${i}`);
    assert.deepEqual(actual, expected, `explicit parity ${i}`);
    assert.equal(actual.original, value, `original preserved ${i}`);
    assert.equal(actual.negated, value.charAt(0) === "!" && value.charAt(1) !== "(", `negated rule ${i}`);
    assert.notEqual(actual, isNegatedGlob(value), `fresh object ${i}`);
  }
});

test("R-705 call-site evaluation: no production is-negated-glob adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-negated-glob.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-negated-glob|src\/is-negated-glob\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-negated-glob.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-negated-glob.md"), /nothing can\s+be safely halved/);
});

test("R-705 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-negated-glob/index.js");
  assert.match(vendor, /module\.exports = function\(pattern\)/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-negated-glob.js");
  assert.match(adapterText, /vendor\/is-negated-glob\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-negated-glob.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-negated-glob.md"), /No browser\s+run was made/);
});

test("R-705 embedded mirror: adapter and vendor CJS check patterns outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-negated-glob-embedded-"));
  try {
    const manifest = build({ out, revision: "r705-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-negated-glob.js", "vendor/is-negated-glob/index.js",
      "vendor/is-negated-glob/package.json", "vendor/is-negated-glob/LICENSE",
      "vendor/is-negated-glob/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-negated-glob.js")).href);
      assert.deepEqual(embedded.isNegatedGlob("!foo"), { negated: true, pattern: "foo", original: "!foo" });
      assert.equal(embedded.default("foo").negated, false);
      assert.equal(embedded.IS_NEGATED_GLOB_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isNegatedGlob);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
