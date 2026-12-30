#!/usr/bin/env node
/* R-692: whole MIT regexhq/filename-regex 2.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/filename-regex.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/filename-regex/index.js")).href);
const { filenameRegex } = adapter;

const PIN = "821fec482acdb1ce3f23a804ce8a86724d02b4e6";
const LICENSE_SHA = "768ad4389c32b8043e2716b25f85a18943613fce0b1a0fecd2f42a24a7ca6a1e";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "258329fc17b3b37a361a3c198850bd87873d10dee96a5db1b113db22f34cd3f3",
  "index.js": "46ae2ea2f6161e77aed7b87eeb7b2fd9098a27a0220aee926f62f90d4ff29b2a",
  "package.json": "26cdfd341a15da5ebb367df78ca14d8417897191373a10fe02083b15aedfb328",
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

function explicitMatch(value) {
  return /([^\\/]+)$/.exec(value);
}

test("R-692 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/filename-regex/LICENSE"), true);
  assert.equal(sha256(read("vendor/filename-regex/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/filename-regex/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "filename-regex");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/regexhq/filename-regex");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 11019);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/filename-regex/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/filename-regex/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "filename-regex");
  assert.ok(licence);
  assert.equal(licence.name, "filename-regex 2.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/regexhq/filename-regex/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/filename-regex/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /filename-regex 2\.0\.1/);
  assert.equal(adapter.FILENAME_REGEX_PROVENANCE.version, "2.0.1");
  assert.equal(adapter.FILENAME_REGEX_PROVENANCE.commit, PIN);
  assert.equal(adapter.FILENAME_REGEX_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FILENAME_REGEX_PROVENANCE.nested, {});
  assert.equal(adapter.default, filenameRegex);
  assert.equal(filenameRegex, raw.default);
});

test("R-692 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/filename-regex/package.json"));
  assert.equal(upstream.name, "filename-regex");
  assert.equal(upstream.version, "2.0.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-692 adapter: fixed filenames, separators, extensions and empty values", () => {
  const cases = [
    ["foo/bar.txt", "bar.txt", "bar.txt"],
    ["a/b/c.js", "c.js", "c.js"],
    ["a\\b.txt", "b.txt", "b.txt"],
    ["file", "file", "file"],
    [".gitignore", ".gitignore", ".gitignore"],
    ["dir.with.dots/file.min.js", "file.min.js", "file.min.js"],
    ["/", null, null],
    ["a/b/", null, null],
    ["", null, null],
    ["\\", null, null],
  ];
  for (const [input, match0, match1] of cases) {
    const re = filenameRegex();
    assert.ok(re instanceof RegExp, input);
    assert.equal(re.source, raw.default().source, input);
    assert.equal(re.flags, "", input);
    const m = re.exec(input);
    assert.equal(m ? m[0] : null, match0, `match0 ${input}`);
    assert.equal(m ? m[1] : null, match1, `match1 ${input}`);
  }
  assert.notEqual(filenameRegex(), filenameRegex());
});

test("R-692 property: 400 seeded inputs match raw vendor and explicit matcher invariants", () => {
  const random = seeded(692);
  const pieces = ["a", "b", "file", ".txt", "dir", " ", "é", "x.js", "foo-bar"];
  const seps = ["/", "\\", "/", "/"];
  for (let i = 0; i < 400; i += 1) {
    const parts = [];
    const length = Math.floor(random() * 4);
    for (let j = 0; j < length; j += 1) {
      if (j > 0) parts.push(seps[Math.floor(random() * seps.length)]);
      if (random() < 0.8) parts.push(pieces[Math.floor(random() * pieces.length)]);
    }
    const value = parts.join("");
    const actualRe = filenameRegex();
    const rawRe = raw.default();
    assert.equal(actualRe.source, rawRe.source, `source parity ${i}`);
    assert.equal(actualRe.flags, rawRe.flags, `flags parity ${i}`);
    assert.equal(actualRe.test(value), rawRe.test(value), `test parity ${i}`);
    const actual = actualRe.exec(value);
    const expected = explicitMatch(value);
    assert.deepEqual(actual, expected, `explicit match parity ${i}`);
    if (expected) {
      assert.equal(actual[0], actual[1], `whole match equals capture ${i}`);
      assert.equal(/[\\/]/.test(actual[1]), false, `capture has no separator ${i}`);
    }
  }
});

test("R-692 call-site evaluation: no production filename-regex adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/filename-regex.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/filename-regex|src\/filename-regex\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-filename-regex.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-filename-regex.md"), /nothing can\s+be safely halved/);
});

test("R-692 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/filename-regex/index.js");
  assert.match(vendor, /module\.exports = function filenameRegex/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/filename-regex.js");
  assert.match(adapterText, /vendor\/filename-regex\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-filename-regex.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-filename-regex.md"), /No browser\s+run was made/);
});

test("R-692 embedded mirror: adapter and vendor CJS match filenames outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-filename-regex-embedded-"));
  try {
    const manifest = build({ out, revision: "r692-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/filename-regex.js", "vendor/filename-regex/index.js",
      "vendor/filename-regex/package.json", "vendor/filename-regex/LICENSE",
      "vendor/filename-regex/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/filename-regex.js")).href);
      assert.equal(embedded.filenameRegex().exec("x/y.txt")[1], "y.txt");
      assert.equal(embedded.default().exec("x/"), null);
      assert.equal(embedded.FILENAME_REGEX_PROVENANCE.version, "2.0.1");
      assert.equal(embedded.default, embedded.filenameRegex);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
