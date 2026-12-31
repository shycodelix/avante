#!/usr/bin/env node
/* R-772: whole MIT hughsk/common-prefix 1.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/common-prefix.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/common-prefix/index.js")).href)).default;
const { commonPrefix } = adapter;

const PIN = "3525a73ef8f9475d918a3c37e6473a3f3251e032";
const LICENSE_SHA = "435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b";
const PUBLISHED = {
  ".npmignore": "54b411b58f7282421559de0cd973d7150794374b5c10c5d625bd37b10778c4d8",
  "LICENSE.md": "435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b",
  "README.md": "ee8652a44320bdc33047744d9221e7e4a9650aeb97f3bdee73c90719cb8e267c",
  "index.js": "04cb335caa4d200137c993c666b9aca52b57cf89ae3633a9103c73bbb09aed76",
  "package.json": "114c3347ad6cd64b8535bf0ab54426c141a614aca1257e592b9356b8091987ab"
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

test("R-772 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/common-prefix/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/common-prefix/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/common-prefix/LICENSE.md"), /MIT license/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "common-prefix");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/hughsk/common-prefix");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 8);
  assert.equal(entry.bytes, 4269);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/common-prefix/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/common-prefix/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "common-prefix");
  assert.ok(licence);
  assert.equal(licence.name, "common-prefix 1.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/hughsk/common-prefix/blob/3525a73ef8f9475d918a3c37e6473a3f3251e032/LICENSE.md");
  assert.deepEqual(licence.paths, ["vendor/common-prefix/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /common-prefix 1\.1\.0/);
  assert.equal(adapter.COMMON_PREFIX_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.COMMON_PREFIX_PROVENANCE.commit, PIN);
  assert.equal(adapter.COMMON_PREFIX_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.COMMON_PREFIX_PROVENANCE.nested, {});
  assert.equal(adapter.default, commonPrefix);
  assert.equal(commonPrefix, raw);
});

test("R-772 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/common-prefix/package.json"));
  assert.equal(upstream.name, "common-prefix");
  assert.equal(upstream.version, "1.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-772 adapter: fixed shared prefixes, empty arrays, empty strings, falsy first values, single strings and errors", async () => {
  await (function fixedCommonPrefix() {
    assert.equal(commonPrefix(["abc", "abd", "ab"]), "ab");
    assert.equal(commonPrefix(["same", "same"]), "same");
    assert.equal(commonPrefix(["abc"]), "abc");
    assert.equal(commonPrefix([]), "");
    assert.equal(commonPrefix([""]), "");
    assert.equal(commonPrefix([null]), "");
    assert.equal(commonPrefix([0]), "");
    assert.equal(commonPrefix([false]), "");
    assert.equal(commonPrefix(["", "abc"]), "");
    assert.equal(commonPrefix(["abc", ""]), "");
    assert.equal(commonPrefix(["a", "b"]), "");
    assert.equal(commonPrefix(["abc", "ab"]), "ab");
    assert.equal(commonPrefix(["abc", "x"]), "");
    assert.throws(() => commonPrefix("abc"), /common-prefix expects an array of strings/);
    assert.throws(() => commonPrefix(["abc", null]), TypeError);
  })();
});

test("R-772 property: 400 seeded string arrays match raw vendor and explicit prefix-scan model", async () => {
  await (function propertyCommonPrefix() {
    function model(strings) {
      if (!Array.isArray(strings)) throw new Error("common-prefix expects an array of strings");
      const first = strings[0] || "";
      let commonLength = first.length;
      for (let i = 1; i < strings.length; i += 1) {
        const other = strings[i];
        let j = 0;
        while (j < commonLength && j < other.length && other[j] === first[j]) j += 1;
        if (j < commonLength) commonLength = j;
      }
      return first.slice(0, commonLength);
    }
    const random = seeded(772);
    const chars = ["a", "b", "c", " ", "é", "😀"];
    for (let i = 0; i < 400; i += 1) {
      const count = Math.floor(random() * 6);
      const strings = [];
      for (let j = 0; j < count; j += 1) {
        const length = Math.floor(random() * 8);
        let string = "";
        for (let k = 0; k < length; k += 1) string += chars[Math.floor(random() * chars.length)];
        strings.push(string);
      }
      const actual = commonPrefix(strings);
      const rawOut = raw(strings);
      const expected = model(strings);
      assert.equal(actual, rawOut, "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
    }
  })();
});

test("R-772 call-site evaluation: no production common-prefix adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/common-prefix.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/common-prefix|src\/common-prefix\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-common-prefix.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-common-prefix.md"), /nothing can\s+be safely halved/);
});

test("R-772 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/common-prefix/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/common-prefix.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/common-prefix/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-common-prefix.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-common-prefix.md"), /No browser\s+run was made/);
});

test("R-772 embedded mirror: adapter and vendor common string prefix outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-common-prefix-embedded-"));
  try {
    const manifest = build({ out, revision: "r772-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/common-prefix.js",
      "vendor/common-prefix/index.js",
      "vendor/common-prefix/package.json",
      "vendor/common-prefix/LICENSE.md",
      "vendor/common-prefix/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/common-prefix.js")).href);
      await (function embeddedCommonPrefix(embedded) {
    assert.equal(embedded.commonPrefix(["abc", "abd", "ab"]), "ab");
    assert.equal(embedded.commonPrefix([]), "");
    assert.equal(embedded.commonPrefix([null]), "");
    assert.throws(() => embedded.commonPrefix("abc"), /common-prefix expects an array of strings/);
    assert.equal(embedded.default, embedded.commonPrefix);
    assert.equal(embedded.COMMON_PREFIX_PROVENANCE.version, "1.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
