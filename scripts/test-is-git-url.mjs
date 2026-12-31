#!/usr/bin/env node
/* R-718: whole MIT jonschlinkert/is-git-url 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-git-url.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-git-url/index.js")).href)).default;
const { isGitUrl } = adapter;

const PIN = "396965ffabf2f46656c8af4c47bef1d69f09292e";
const LICENSE_SHA = "768ad4389c32b8043e2716b25f85a18943613fce0b1a0fecd2f42a24a7ca6a1e";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "ff5cfd0cf2c140b8998dd9e9c30865ef96deedffb879e009ab4157a59094308a",
  "index.js": "56de02811b9bbcddc781486ee7ecd0af21803f0389e00064e72f459519ff667e",
  "package.json": "4c17932cc2855362b3e05af8a72942eecedd283331561c569b6f20a6a6f3d13f",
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
  const regex = /(?:git|ssh|https?|git@[-\w.]+):(\/\/)?(.*?)(\.git)(\/?|\#[-\d\w._]+?)$/;
  return regex.test(value);
}

test("R-718 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-git-url/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-git-url/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-git-url/LICENSE"), /The MIT License \(MIT\)/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-git-url");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/is-git-url");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 14751);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-git-url/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-git-url/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-git-url");
  assert.ok(licence);
  assert.equal(licence.name, "is-git-url 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jonschlinkert/is-git-url/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/is-git-url/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-git-url 1\.0\.0/);
  assert.equal(adapter.IS_GIT_URL_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.IS_GIT_URL_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_GIT_URL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_GIT_URL_PROVENANCE.nested, {});
  assert.equal(adapter.default, isGitUrl);
  assert.equal(isGitUrl, raw);
});

test("R-718 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-git-url/package.json"));
  assert.equal(upstream.name, "is-git-url");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-718 adapter: fixed git URLs and rejection", () => {
  for (const value of [
    "git://github.com/x/y.git", "https://github.com/x/y.git", "http://x/y.git",
    "git@github.com:x/y.git", "ssh://git@host/x.git", "https://x/y.git/",
    "https://x/y.git#main", "see https://x/y.git",
  ]) {
    assert.equal(isGitUrl(value), true, value);
  }
  for (const value of [
    "https://x/y.git#bad!", "https://example.com", "not a url", "see https://x/y.git here",
    "", null, undefined, 123, true, false, {}, [],
  ]) {
    assert.equal(isGitUrl(value), false, JSON.stringify(value));
  }
});

test("R-718 property: 400 seeded values match raw vendor and explicit tag predicate", () => {
  const random = seeded(718);
  const values = [
    "git://github.com/x/y.git", "https://github.com/x/y.git", "http://x/y.git",
    "git@github.com:x/y.git", "ssh://git@host/x.git", "https://x/y.git/",
    "https://x/y.git#main", "https://x/y.git#bad!", "see https://x/y.git",
    "see https://x/y.git here", "https://example.com", "not a url", "", "x.git",
    null, undefined, 123, true, false, {}, [], /x/, new Date(0),
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const before = value;
    const actual = isGitUrl(value);
    assert.equal(actual, raw(value), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isGitUrl(value), actual, `repeatable result ${i}`);
    assert.equal(value, before, `input not mutated ${i}`);
  }
});

test("R-718 call-site evaluation: no production is-git-url adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-git-url.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-git-url|src\/is-git-url\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-git-url.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-git-url.md"), /nothing can\s+be safely halved/);
});

test("R-718 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-git-url/index.js");
  assert.match(vendor, /\(\?:git\|ssh/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-git-url.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/is-git-url\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-git-url.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-git-url.md"), /No browser\s+run was made/);
});

test("R-718 embedded mirror: adapter and vendor check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-git-url-embedded-"));
  try {
    const manifest = build({ out, revision: "r718-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-git-url.js", "vendor/is-git-url/index.js",
      "vendor/is-git-url/package.json", "vendor/is-git-url/LICENSE",
      "vendor/is-git-url/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-git-url.js")).href);
      assert.equal(embedded.isGitUrl("https://github.com/x/y.git"), true);
      assert.equal(embedded.default("https://example.com"), false);
      assert.equal(embedded.IS_GIT_URL_PROVENANCE.version, "1.0.0");
      assert.equal(embedded.default, embedded.isGitUrl);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
