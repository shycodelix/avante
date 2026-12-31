#!/usr/bin/env node
/* R-766: whole MIT sindresorhus/titleize 4.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/titleize.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/titleize/index.js")).href)).default;
const { titleize } = adapter;

const PIN = "2b0e933d7cda2e1938baa973a04b8398bd9ce9e2";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "fa59353906b466c5e4d7408a56a7303b976c65ab0f29added0365c0892f7b2cb",
  "index.js": "a1f485c629ead6776d265db3b678fd6e459212ad48bbf48911dd4eae814695b5",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "8c320184c0640a1823cbc9b2f6155eb7874434de8c9222a9bbbad9b363133ffd",
  "readme.md": "08ee23553bbd8394cb3a764ab06df7b028b4c0fa4a4e285ffe6afa6a1fb7c18d"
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
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-766 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/titleize/license"), true);
  assert.equal(sha256(read("vendor/titleize/license")), LICENSE_SHA);
  assert.match(read("vendor/titleize/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "titleize");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/titleize");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 4870);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/titleize/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/titleize/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "titleize");
  assert.ok(licence);
  assert.equal(licence.name, "titleize 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/titleize/blob/2b0e933d7cda2e1938baa973a04b8398bd9ce9e2/license");
  assert.deepEqual(licence.paths, ["vendor/titleize/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /titleize 4\.0\.0/);
  assert.equal(adapter.TITLEIZE_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.TITLEIZE_PROVENANCE.commit, PIN);
  assert.equal(adapter.TITLEIZE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.TITLEIZE_PROVENANCE.nested, {});
  assert.equal(adapter.default, titleize);
  assert.equal(titleize, raw);
});

test("R-766 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/titleize/package.json"));
  assert.equal(upstream.name, "titleize");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-766 adapter: fixed mixed case, spaces, tabs, hyphens, leading hyphens, underscores, digits, empty strings and errors", async () => {
  await (function fixedTitleize() {
    assert.equal(titleize("hello world"), "Hello World");
    assert.equal(titleize("HELLO WORLD"), "Hello World");
    assert.equal(titleize("foo-bar"), "Foo-Bar");
    assert.equal(titleize("foo  bar"), "Foo  Bar");
    assert.equal(titleize("-foo"), "-foo");
    assert.equal(titleize("foo\tbar"), "Foo\tBar");
    assert.equal(titleize("foo_bar"), "Foo_bar");
    assert.equal(titleize(""), "");
    assert.equal(titleize("123abc"), "123abc");
    assert.equal(titleize("--foo"), "--Foo");
    assert.equal(titleize("a--b"), "A--b");
    assert.equal(titleize(" hello"), " Hello");
    assert.throws(() => titleize(null), TypeError);
  })();
});

test("R-766 property: 400 seeded strings match raw vendor and explicit lower-and-match model", async () => {
  await (function propertyTitleize() {
    function model(string) {
      const lower = string.toLowerCase();
      let out = "";
      let i = 0;
      while (i < lower.length) {
        if (i === 0 && !/\s/.test(lower[0])) {
          out += lower[0].toUpperCase();
          i += 1;
          continue;
        }
        if ((/\s/.test(lower[i]) || lower[i] === "-") && i + 1 < lower.length && !/\s/.test(lower[i + 1])) {
          out += (lower[i] + lower[i + 1]).toUpperCase();
          i += 2;
          continue;
        }
        out += lower[i];
        i += 1;
      }
      return out;
    }
    const random = seeded(766);
    const chars = ["a", "B", "-", " ", "\t", "1", "_"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 18);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const actual = titleize(string);
      const rawOut = raw(string);
      const expected = model(string);
      assert.equal(actual, rawOut, "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
    }
  })();
});

test("R-766 call-site evaluation: no production titleize adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/titleize.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/titleize|src\/titleize\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-titleize.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-titleize.md"), /nothing can\s+be safely halved/);
});

test("R-766 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/titleize/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/titleize.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/titleize/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-titleize.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-titleize.md"), /No browser\s+run was made/);
});

test("R-766 embedded mirror: adapter and vendor title casing outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-titleize-embedded-"));
  try {
    const manifest = build({ out, revision: "r766-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/titleize.js",
      "vendor/titleize/index.js",
      "vendor/titleize/package.json",
      "vendor/titleize/license",
      "vendor/titleize/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/titleize.js")).href);
      await (function embeddedTitleize(embedded) {
    assert.equal(embedded.titleize("hello world"), "Hello World");
    assert.equal(embedded.titleize("foo-bar"), "Foo-Bar");
    assert.equal(embedded.titleize("-foo"), "-foo");
    assert.equal(embedded.titleize("--foo"), "--Foo");
    assert.equal(embedded.default, embedded.titleize);
    assert.equal(embedded.TITLEIZE_PROVENANCE.version, "4.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
