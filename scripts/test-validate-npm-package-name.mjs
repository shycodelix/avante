#!/usr/bin/env node
/* R-621: whole ISC npm/validate-npm-package-name v8.0.0 vendor tree, separate
   Node-only adapter, call-site check, seeded validation invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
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
const require = createRequire(import.meta.url);
const raw = require(join(ROOT, "vendor/validate-npm-package-name/lib/index.js"));
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/validate-npm-package-name.js")).href);
const { validate } = adapter;

const PIN = "f26d9a9778fcc47bd44fd65f9991c9960e67b282";
const LICENSE_SHA = "f3e1645267f7dd77ee6545283cc1766e5883e8fb3b5088fe2cfb995defbb3dde";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "0d5c798361c472f33283ae8ec2a0c2641410769a00f5448579832b29424761d7",
  "lib/builtin-modules.json": "748abff83531219c79f949608c39dbc2078fa7a6f48672af0a68835db8e5ff60",
  "lib/index.js": "192644713adf00fa530905f1bd598b14c83644b4e4819a809e472cf6c6eb12f3",
  "package.json": "44cacea7161bec3b3a0ac8912db0fe93345a0925e6cfad3bcf9e7d92fab7b70d",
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

test("R-621 vendor: whole pinned ISC validate-npm-package-name repo, licence, notices and adapter provenance", () => {
  assert.equal(exists("vendor/validate-npm-package-name/LICENSE"), true);
  assert.equal(sha256(read("vendor/validate-npm-package-name/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/validate-npm-package-name/LICENSE"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "validate-npm-package-name");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/npm/validate-npm-package-name");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "8.0.0");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 33);
  assert.equal(entry.bytes, 72225);
  for (const expected of ["lib/index.js", "lib/builtin-modules.json", "package.json", "test/index.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(Object.values(entry.files).some((hash) => hash === "0".repeat(64)), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "lib/index.js": "0".repeat(64) } } }), [
    "vendor/validate-npm-package-name/lib/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/validate-npm-package-name/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  assert.equal(sha256(read("vendor/validate-npm-package-name/lib/index.js")), PUBLISHED["lib/index.js"]);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "validate-npm-package-name");
  assert.ok(licence);
  assert.equal(licence.name, "validate-npm-package-name 8.0.0");
  assert.equal(licence.licence, "ISC");
  assert.equal(licence.copyright, "Copyright (c) 2015, npm, Inc");
  assert.equal(licence.licenceUrl, `https://github.com/npm/validate-npm-package-name/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/validate-npm-package-name/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /validate-npm-package-name 8\.0\.0/);
  assert.equal(adapter.VALIDATE_NPM_PACKAGE_NAME_PROVENANCE.version, "8.0.0");
  assert.equal(adapter.VALIDATE_NPM_PACKAGE_NAME_PROVENANCE.commit, PIN);
  assert.equal(adapter.VALIDATE_NPM_PACKAGE_NAME_PROVENANCE.licence, "ISC");
  assert.deepEqual(adapter.VALIDATE_NPM_PACKAGE_NAME_PROVENANCE.nested, {});
});

test("R-621 upstream pin: ISC licence, zero runtime deps/peers/optional and no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/validate-npm-package-name/package.json"));
  assert.equal(upstream.name, "validate-npm-package-name");
  assert.equal(upstream.version, "8.0.0");
  assert.equal(upstream.license, "ISC");
  assert.equal(upstream.main, "lib/");
  assert.equal(upstream.type, undefined);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(upstream.scripts.test, "node --test './test/**/*.js'");
  assert.match(read("docs/absorb-validate-npm-package-name.md"), /no native browser ESM\s+safety claim/);
});

test("R-621 adapter: fixed validation verdicts, exact messages and fresh deterministic outputs", () => {
  const ok = (name) => ({ validForNewPackages: true, validForOldPackages: true, name });
  for (const name of ["express", "@scope/pkg", "some-pkg-123"]) {
    const got = validate(name);
    assert.equal(got.validForNewPackages, true, name);
    assert.equal(got.validForOldPackages, true, name);
    assert.equal(got.warnings, undefined);
    assert.equal(got.errors, undefined);
  }
  assert.deepEqual(validate("node_modules"), { validForNewPackages: false, validForOldPackages: false, errors: ["node_modules is not a valid package name"] });
  assert.deepEqual(validate("favicon.ico"), { validForNewPackages: false, validForOldPackages: false, errors: ["favicon.ico is not a valid package name"] });
  assert.deepEqual(validate("http"), { validForNewPackages: false, validForOldPackages: true, warnings: ["http is a core module name"] });
  assert.deepEqual(validate("Foo"), { validForNewPackages: false, validForOldPackages: true, warnings: ["name can no longer contain capital letters"] });
  assert.deepEqual(validate("name~"), { validForNewPackages: false, validForOldPackages: true, warnings: ["name can no longer contain special characters (\"~'!()*\")"] });
  assert.deepEqual(validate("a b"), { validForNewPackages: false, validForOldPackages: false, errors: ["name can only contain URL-friendly characters"] });
  assert.deepEqual(validate(""), {
    validForNewPackages: false,
    validForOldPackages: false,
    errors: ["name length must be greater than zero"],
  });
  assert.deepEqual(validate(null), { validForNewPackages: false, validForOldPackages: false, errors: ["name cannot be null"] });
  assert.deepEqual(validate(undefined), { validForNewPackages: false, validForOldPackages: false, errors: ["name cannot be undefined"] });
  assert.deepEqual(validate(42), { validForNewPackages: false, validForOldPackages: false, errors: ["name must be a string"] });
  assert.deepEqual(validate(".pkg").errors, ["name cannot start with a period"]);
  assert.deepEqual(validate("-pkg").errors, ["name cannot start with a hyphen"]);
  assert.deepEqual(validate("_pkg").errors, ["name cannot start with an underscore"]);
  assert.deepEqual(validate(" pkg ").errors, ["name cannot contain leading or trailing spaces", "name can only contain URL-friendly characters"]);
  assert.deepEqual(validate("@scope/.pkg").errors, ["name cannot start with a period"]);
  const first = validate("Bad Name");
  const second = validate("Bad Name");
  assert.notEqual(first, second);
  assert.notEqual(first.errors, second.errors);
  assert.deepEqual(first, second);
  assert.equal(validate("x".repeat(215)).warnings.length, 1);
  assert.match(validate("x".repeat(215)).warnings[0], /more than 214 characters/);
  assert.equal(ok("express").validForNewPackages, true);
});

test("R-621 property: 300 seeded inputs match raw vendor output and keep result invariants", () => {
  const random = seeded(621);
  const alphabet = "abcXYZ012-_./@~!()* '\\t\\n";
  for (let i = 0; i < 300; i += 1) {
    const length = Math.floor(random() * 24);
    let name = "";
    for (let j = 0; j < length; j += 1) name += alphabet[Math.floor(random() * alphabet.length)];
    if (random() < 0.15) name = `@${name}`;
    if (random() < 0.1) name = name.slice(0, 5);
    const a = validate(name);
    const b = raw(name);
    assert.deepEqual(a, b, JSON.stringify(name));
    if (a.errors) { assert.ok(Array.isArray(a.errors)); assert.ok(a.errors.length > 0); }
    else assert.equal(a.errors, undefined);
    if (a.warnings) assert.ok(a.warnings.length > 0);
    else assert.equal(a.warnings, undefined);
    assert.equal(a.validForOldPackages, !a.errors || a.errors.length === 0);
    assert.equal(a.validForNewPackages, (!a.errors || a.errors.length === 0) && (!a.warnings || a.warnings.length === 0));
    assert.deepEqual(validate(name), a);
  }
});

test("R-621 call-site evaluation: no production package-name validator or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/validate-npm-package-name.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/validate-npm-package-name|src\/validate-npm-package-name|validate-npm-package-name|validForNewPackages|validForOldPackages/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses validate-npm-package-name");
  assert.match(read("docs/absorb-validate-npm-package-name.md"), /0 existing production\s+call sites were changed/);
  assert.match(read("docs/absorb-validate-npm-package-name.md"), /Nothing can be safely halved/);
});

test("R-621 Node-only boundary: adapter uses createRequire while runtime source uses only JSON and module exports", () => {
  assert.match(read("packages/avante-engine-sdk/src/validate-npm-package-name.js"), /from "node:module"/);
  assert.match(read("packages/avante-engine-sdk/src/validate-npm-package-name.js"), /createRequire\(import\.meta\.url\)/);
  assert.match(read("docs/absorb-validate-npm-package-name.md"), /no native browser ESM\s+safety claim/);
  const source = read("vendor/validate-npm-package-name/lib/index.js");
  assert.doesNotMatch(source, /\bnode:|\bBuffer\.|\bfetch\s*\(|\bprocess\./);
  assert.match(source, /require\('\.\/builtin-modules\.json'\)/);
  assert.match(source, /module\.exports\s*=\s*validate/);
});

test("R-621 embedded mirror: adapter and CommonJS vendor runtime validate outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-validate-npm-package-name-embedded-"));
  try {
    const manifest = build({ out, revision: "r621-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/validate-npm-package-name.js", "vendor/validate-npm-package-name/lib/index.js",
      "vendor/validate-npm-package-name/lib/builtin-modules.json", "vendor/validate-npm-package-name/package.json",
      "vendor/validate-npm-package-name/LICENSE", "vendor/validate-npm-package-name/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/validate-npm-package-name.js")).href);
      assert.equal(embedded.validate("express").validForNewPackages, true);
      assert.deepEqual(embedded.validate("node_modules").errors, ["node_modules is not a valid package name"]);
      assert.equal(embedded.VALIDATE_NPM_PACKAGE_NAME_PROVENANCE.version, "8.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
