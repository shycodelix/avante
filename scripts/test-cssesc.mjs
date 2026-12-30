#!/usr/bin/env node
/* R-681: whole MIT mathiasbynens/cssesc 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/cssesc.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/cssesc/cssesc.js")).href);
const { cssesc } = adapter;

const PIN = "cb894eb42f27c8d3cd793f16afe35b3ab38000a1";
const LICENSE_SHA = "483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a";
const PUBLISHED = {
  "LICENSE-MIT.txt": LICENSE_SHA,
  "README.md": "195a40fab9dae9e6974a1ec5849e9b973655121942f5e7c1a0ff944172568739",
  "bin/cssesc": "d46f3b9e3de9d4a40489fe2fb144429de2aa53ea5d7e4c856b1fa3ccaecc6e44",
  "cssesc.js": "e80b6f193be7dafddc6d4c8eb4e0b0c1e3cfabe8d9e65f1ae309d45bebd63a91",
  "man/cssesc.1": "25b681d56bad04eb2eb14cfaef901a11da41d9ad364705be1fa47b1f9e0e8729",
  "package.json": "23f134be44f2877c298ca56c5464ebbe190ddb49c3ce9b82be3c73a64512d014",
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
  const alphabet = ["a", "b", "Z", "0", "-", " ", "\"", "'", "\\", "\n", "\u0000", "é", "日", "𠀀", "\\31 "];
  let out = "";
  const length = Math.floor(random() * 8);
  for (let i = 0; i < length; i += 1) out += alphabet[Math.floor(random() * alphabet.length)];
  return out;
}

test("R-681 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/cssesc/LICENSE-MIT.txt"), true);
  assert.equal(sha256(read("vendor/cssesc/LICENSE-MIT.txt")), LICENSE_SHA);
  assert.match(read("vendor/cssesc/LICENSE-MIT.txt"), /MIT/);
  const entry = readRegistry().repos.find((repo) => repo.name === "cssesc");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/mathiasbynens/cssesc");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE-MIT.txt");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 21);
  assert.equal(entry.bytes, 96658);
  for (const expected of ["cssesc.js", "package.json", "README.md", "LICENSE-MIT.txt", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/cssesc/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "cssesc.js": "0".repeat(64) } } }), [
    "vendor/cssesc/cssesc.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "cssesc");
  assert.ok(licence);
  assert.equal(licence.name, "cssesc 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/mathiasbynens/cssesc/blob/${PIN}/LICENSE-MIT.txt`);
  assert.deepEqual(licence.paths, ["vendor/cssesc/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /cssesc 3\.0\.0/);
  assert.equal(adapter.CSSESC_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.CSSESC_PROVENANCE.commit, PIN);
  assert.equal(adapter.CSSESC_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.CSSESC_PROVENANCE.nested, {});
  assert.equal(adapter.default, cssesc);
  assert.equal(cssesc, raw.default);
});

test("R-681 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/cssesc/package.json"));
  assert.equal(upstream.name, "cssesc");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build", "cover", "test"]);
});

test("R-681 adapter: fixed identifiers, quotes, controls, non-ASCII and defaults", () => {
  assert.equal(cssesc(""), "");
  assert.equal(cssesc("a"), "a");
  assert.equal(cssesc("a b"), "a b");
  assert.equal(cssesc("a b", { isIdentifier: true }), "a\\ b");
  assert.equal(cssesc('"x"', { quotes: "double" }), '\\"x\\"');
  assert.equal(cssesc("\u0000"), "\\0");
  assert.equal(cssesc("日本語"), "\\65E5\\672C\\8A9E");
  assert.equal(cssesc("-1a", { isIdentifier: true }), "\\-1a");
  assert.deepEqual(cssesc.options, {
    escapeEverything: false, isIdentifier: false, quotes: "single", wrap: false,
  });
});

test("R-681 property: 400 seeded strings match raw vendor and preserve escape invariants", () => {
  const random = seeded(681);
  const optionSets = [
    undefined,
    { isIdentifier: true },
    { quotes: "double" },
    { wrap: true },
    { escapeEverything: true },
    { isIdentifier: true, quotes: "double" },
  ];
  for (let i = 0; i < 400; i += 1) {
    const value = randomString(random);
    const options = optionSets[Math.floor(random() * optionSets.length)];
    const optionsBefore = options ? { ...options } : undefined;
    const actual = cssesc(value, options);
    assert.equal(actual, raw.default(value, options), `raw parity ${i}`);
    assert.equal(typeof actual, "string", `result type ${i}`);
    if (!(options && options.wrap)) assert.equal(actual === "", value === "", `empty iff input empty without wrap ${i}`);
    assert.equal(cssesc(value, options), actual, `repeatable result ${i}`);
    if (options && options.escapeEverything) {
      for (const ch of actual) assert.equal(ch.charCodeAt(0) <= 0x7f, true, `ASCII escapeEverything ${i}`);
    }
    if (options) assert.deepEqual(options, optionsBefore, `options preserved ${i}`);
  }
});

test("R-681 call-site evaluation: no production cssesc adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/cssesc.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/cssesc|src\/cssesc\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-cssesc.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-cssesc.md"), /nothing can\s+be safely halved/);
});

test("R-681 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/cssesc/cssesc.js");
  assert.match(vendor, /module\.exports = cssesc/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/cssesc.js");
  assert.match(adapterText, /vendor\/cssesc\/cssesc\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-cssesc.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-cssesc.md"), /No browser\s+run was made/);
});

test("R-681 embedded mirror: adapter and vendor CJS escape strings outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-cssesc-embedded-"));
  try {
    const manifest = build({ out, revision: "r681-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/cssesc.js", "vendor/cssesc/cssesc.js",
      "vendor/cssesc/package.json", "vendor/cssesc/LICENSE-MIT.txt",
      "vendor/cssesc/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/cssesc.js")).href);
      assert.equal(embedded.cssesc("a b", { isIdentifier: true }), "a\\ b");
      assert.equal(embedded.default("日本語"), "\\65E5\\672C\\8A9E");
      assert.equal(embedded.CSSESC_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.cssesc);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
