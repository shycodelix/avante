#!/usr/bin/env node
/* R-672: whole MIT micromatch/is-extglob 2.1.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-extglob.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-extglob/index.js")).href);
const { isExtglob } = adapter;

const PIN = "39ca9f3b937a86f70bd7a00cc30ee6d3a7ddbbb9";
const LICENSE_SHA = "73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "bb36a84b32da3f9cc24ba6e08713013e85afdc31f7d98ed051321356fe55d4f3",
  "index.js": "68be041dd0379d295d89550d1f6f2e8c29645bdd92d14b427fe2e140b3c8f2f8",
  "package.json": "8031afcd87f448d75ba8a5dd2cde9c68f982a94f406ebae8e5fb7cf6dfdeede2",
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

function randomPattern(random) {
  const pieces = ["@(", "?(", "+(", "*(", "!(", ")", "|", "a", "\\", "(", "?", "*", "!", "*.js", ".", "[a-z]", "{a,b}"];
  const length = Math.floor(random() * 7);
  let text = "";
  for (let i = 0; i < length; i += 1) text += pieces[Math.floor(random() * pieces.length)];
  return text;
}

test("R-672 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-extglob/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-extglob/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-extglob/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-extglob");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/micromatch/is-extglob");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 16981);
  for (const expected of [
    "index.js", "package.json", "README.md", "LICENSE", "test.js", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-extglob/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-extglob/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-extglob");
  assert.ok(licence);
  assert.equal(licence.name, "is-extglob 2.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/micromatch/is-extglob/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-extglob/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-extglob 2\.1\.1/);
  assert.equal(adapter.IS_EXTGLOB_PROVENANCE.version, "2.1.1");
  assert.equal(adapter.IS_EXTGLOB_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_EXTGLOB_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_EXTGLOB_PROVENANCE.nested, {});
  assert.equal(adapter.default, isExtglob);
  assert.equal(isExtglob, raw.default);
});

test("R-672 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-extglob/package.json"));
  assert.equal(upstream.name, "is-extglob");
  assert.equal(upstream.version, "2.1.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-672 adapter: fixed extglob, plain glob, escape and non-string cases", () => {
  for (const pattern of [
    "@(a|b)", "?(foo)", "+(foo)", "*(foo)", "!(foo)", "foo+(bar)", "@(a(b))", "x@(y)z",
  ]) {
    assert.equal(isExtglob(pattern), true, pattern);
  }
  for (const pattern of [
    "*.js", "a(b)", "", "?", "!", "@(a", "+(a|b", "\\(foo)", "\\@(foo)", "a\\b", "foo", "()",
  ]) {
    assert.equal(isExtglob(pattern), false, pattern);
  }
  for (const bad of [undefined, null, 1, true, {}, ["@(a)"], () => "@(a)"]) assert.equal(isExtglob(bad), false, typeof bad);
  assert.equal(raw.default("@()"), true);
  assert.equal(isExtglob("@()"), true);
});

test("R-672 property: 400 seeded patterns match raw vendor and satisfy boolean/extglob invariants", () => {
  const random = seeded(672);
  for (let i = 0; i < 400; i += 1) {
    const input = randomPattern(random);
    const before = input;
    const actual = isExtglob(input);
    const expected = raw.default(input);
    assert.equal(actual, expected, `raw parity ${i} for ${JSON.stringify(input)}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(input, before, `input unchanged ${i}`);
    if (actual) {
      assert.match(input, /[@?!+*]\(.*\)/s, `true result has extglob opener and closer ${i}`);
      assert.equal(input.length > 0, true, `true result is non-empty ${i}`);
    }
    if (input === "" || input === "*.js") assert.equal(actual, false, `plain case ${i}`);
  }
});

test("R-672 call-site evaluation: no production is-extglob adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-extglob.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-extglob|src\/is-extglob\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-extglob.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-extglob.md"), /nothing can\s+be safely halved/);
});

test("R-672 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-extglob/index.js");
  assert.match(vendor, /module\.exports = function isExtglob/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-extglob.js");
  assert.match(adapterText, /vendor\/is-extglob\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-extglob.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-extglob.md"), /No browser\s+run was made/);
});

test("R-672 embedded mirror: adapter and vendor CJS detect extglobs outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-extglob-embedded-"));
  try {
    const manifest = build({ out, revision: "r672-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-extglob.js", "vendor/is-extglob/index.js",
      "vendor/is-extglob/package.json", "vendor/is-extglob/LICENSE",
      "vendor/is-extglob/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-extglob.js")).href);
      assert.equal(embedded.isExtglob("@(a|b)"), true);
      assert.equal(embedded.default("*.js"), false);
      assert.equal(embedded.IS_EXTGLOB_PROVENANCE.version, "2.1.1");
      assert.equal(embedded.default, embedded.isExtglob);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
