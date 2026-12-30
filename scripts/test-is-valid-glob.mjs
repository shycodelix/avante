#!/usr/bin/env node
/* R-698: whole MIT jonschlinkert/is-valid-glob 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-valid-glob.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-valid-glob/index.js")).href);
const { isValidGlob } = adapter;

const PIN = "3eca5b021e1e21cf5ee120a39373f664cd8c54af";
const LICENSE_SHA = "f9f40678b97b1a6aa62cb1f2166d8169bd7ee0616e48db2cdc4618feea9f97f6";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "c8e1653d3a5dc6d5d10000810daa8029ab2f7eaac5a36ba827e14a4913d7707c",
  "index.js": "6e625e3064d7d51a845b4c95c4066800ec34da71df672239ea36c186742e5bc7",
  "package.json": "44e6aca4a9c98c44f618a3cbe6ed9b08bbd0db880a1dec6c7ebd68735e3c1b8a",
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

function explicitValidGlob(glob) {
  if (typeof glob === "string" && glob.length > 0) return true;
  if (Array.isArray(glob)) return glob.length !== 0 && glob.every((item) => typeof item === "string" && item.length > 0);
  return false;
}

test("R-698 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-valid-glob/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-valid-glob/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-valid-glob/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-valid-glob");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-valid-glob");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 13532);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-valid-glob/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-valid-glob/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-valid-glob");
  assert.ok(licence);
  assert.equal(licence.name, "is-valid-glob 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-valid-glob/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-valid-glob/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-valid-glob 1\.0\.0/);
  assert.equal(adapter.IS_VALID_GLOB_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_VALID_GLOB_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_VALID_GLOB_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_VALID_GLOB_PROVENANCE.nested, {});
  assert.equal(adapter.default, isValidGlob);
  assert.equal(isValidGlob, raw.default);
});

test("R-698 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-valid-glob/package.json"));
  assert.equal(upstream.name, "is-valid-glob");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-698 adapter: fixed glob strings, arrays and invalid values", () => {
  for (const value of ["*.js", "src/**/*.ts", "a", ["*.js"], ["a", "b/c"], ["*"]]) {
    assert.equal(isValidGlob(value), true, JSON.stringify(value));
  }
  for (const value of ["", [], [""], ["a", ""], ["a", 1], ["a", null], null, undefined, 0, 1, true, false, {}, { length: 1, 0: "a" }, new String("a")]) {
    assert.equal(isValidGlob(value), false, String(value));
  }
  assert.equal(typeof isValidGlob("*.js"), "boolean");
});

test("R-698 property: 400 seeded values match raw vendor and explicit valid-glob invariants", () => {
  const random = seeded(698);
  const atoms = ["*.js", "a", "src/**/*.ts", "", 0, 1, null, undefined, true, false, {}, ["a"], [""], ["a", "b"], ["a", 1], []];
  for (let i = 0; i < 400; i += 1) {
    let value;
    if (random() < 0.45) {
      const length = Math.floor(random() * 4);
      value = [];
      for (let j = 0; j < length; j += 1) value.push(atoms[Math.floor(random() * 6)]);
    } else {
      value = atoms[Math.floor(random() * atoms.length)];
    }
    const actual = isValidGlob(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitValidGlob(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isValidGlob(value), actual, `repeatable result ${i}`);
  }
});

test("R-698 call-site evaluation: no production is-valid-glob adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-valid-glob.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-valid-glob|src\/is-valid-glob\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-valid-glob.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-valid-glob.md"), /nothing can\s+be safely halved/);
});

test("R-698 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-valid-glob/index.js");
  assert.match(vendor, /module\.exports = function isValidGlob/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-valid-glob.js");
  assert.match(adapterText, /vendor\/is-valid-glob\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-valid-glob.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-valid-glob.md"), /No browser\s+run was made/);
});

test("R-698 embedded mirror: adapter and vendor CJS check glob inputs outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-valid-glob-embedded-"));
  try {
    const manifest = build({ out, revision: "r698-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-valid-glob.js", "vendor/is-valid-glob/index.js",
      "vendor/is-valid-glob/package.json", "vendor/is-valid-glob/LICENSE",
      "vendor/is-valid-glob/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-valid-glob.js")).href);
      assert.equal(embedded.isValidGlob(["*.js"]), true);
      assert.equal(embedded.default([""]), false);
      assert.equal(embedded.IS_VALID_GLOB_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isValidGlob);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
