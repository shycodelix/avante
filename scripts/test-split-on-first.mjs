#!/usr/bin/env node
/* R-749: whole MIT sindresorhus/split-on-first 4.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/split-on-first.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/split-on-first/index.js")).href)).default;
const { splitOnFirst } = adapter;

const PIN = "7ef74ece990d3f424bb1128daf44b5a49202b290";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "248e3bc434941526d7eeba1f8b531c05322b26c682f6f05d6a7ff8f0fbcc57e9",
  "index.js": "10f28b9226d7d140b608054061ee3d341ecffef8c168472da869dcdbf75b5f95",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "53177a2fd299eff2fc70a0dd89abb5f1d74161c4e1d8ad21604a9fde0865d414",
  "readme.md": "14a655d801204eac8029c409e5177d64d31beec060726e9b53de85292904c54f"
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

test("R-749 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/split-on-first/license"), true);
  assert.equal(sha256(read("vendor/split-on-first/license")), LICENSE_SHA);
  assert.match(read("vendor/split-on-first/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "split-on-first");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/split-on-first");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 7377);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/split-on-first/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/split-on-first/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "split-on-first");
  assert.ok(licence);
  assert.equal(licence.name, "split-on-first 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/split-on-first/blob/7ef74ece990d3f424bb1128daf44b5a49202b290/license");
  assert.deepEqual(licence.paths, ["vendor/split-on-first/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /split-on-first 4\.0\.0/);
  assert.equal(adapter.SPLIT_ON_FIRST_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.SPLIT_ON_FIRST_PROVENANCE.commit, PIN);
  assert.equal(adapter.SPLIT_ON_FIRST_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.SPLIT_ON_FIRST_PROVENANCE.nested, {});
  assert.equal(adapter.default, splitOnFirst);
  assert.equal(splitOnFirst, raw);
});

test("R-749 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/split-on-first/package.json"));
  assert.equal(upstream.name, "split-on-first");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-749 adapter: fixed string and RegExp separators, missing separators, empty inputs and errors", async () => {
  await (function fixedSplitOnFirst() {
    assert.deepEqual(splitOnFirst("a-b-c", "-"), ["a", "b-c"]);
    assert.deepEqual(splitOnFirst("-a", "-"), ["", "a"]);
    assert.deepEqual(splitOnFirst("a-", "-"), ["a", ""]);
    assert.deepEqual(splitOnFirst("abc", "-"), []);
    assert.deepEqual(splitOnFirst("", "-"), []);
    assert.deepEqual(splitOnFirst("abc", ""), []);
    assert.deepEqual(splitOnFirst("a1b2c", /\d/), ["a", "b2c"]);
    assert.deepEqual(splitOnFirst("a1b2c", /\d/g), ["a", "b2c"]);
    assert.deepEqual(splitOnFirst("abc", /\d/), []);
    assert.throws(() => splitOnFirst(1, "-"), /Expected `string`/);
    assert.throws(() => splitOnFirst("a", 1), /Expected `separator`/);
  })();
});

test("R-749 property: 400 seeded split cases match raw vendor and explicit split model", async () => {
  await (function propertySplitOnFirst() {
    function model(string, separator) {
      if (string === "") return [];
      if (typeof separator === "string") {
        if (separator === "") return [];
        const index = string.indexOf(separator);
        if (index === -1) return [];
        return [string.slice(0, index), string.slice(index + separator.length)];
      }
      const flags = separator.flags.replace("g", "");
      const regex = new RegExp(separator.source, flags);
      const match = regex.exec(string);
      if (!match) return [];
      return [string.slice(0, match.index), string.slice(match.index + match[0].length)];
    }
    const random = seeded(749);
    const separators = ["-", "a", "bc", "12", "z", "", /\d/, /\d/g, /[ab]/, /[ab]/g, /-/, /x/];
    const chars = "abc-123xyz";
    for (let i = 0; i < 400; i += 1) {
      const len = Math.floor(random() * 10);
      let string = "";
      for (let j = 0; j < len; j += 1) string += chars[Math.floor(random() * chars.length)];
      const separator = separators[Math.floor(random() * separators.length)];
      assert.deepEqual(splitOnFirst(string, separator), raw(string, separator), "raw parity " + i);
      assert.deepEqual(splitOnFirst(string, separator), model(string, separator), "model parity " + i);
    }
  })();
});

test("R-749 call-site evaluation: no production split-on-first adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/split-on-first.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/split-on-first|src\/split-on-first\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-split-on-first.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-split-on-first.md"), /nothing can\s+be safely halved/);
});

test("R-749 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/split-on-first/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/split-on-first.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/split-on-first/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-split-on-first.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-split-on-first.md"), /No browser\s+run was made/);
});

test("R-749 embedded mirror: adapter and vendor first-separator splitting outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-split-on-first-embedded-"));
  try {
    const manifest = build({ out, revision: "r749-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/split-on-first.js",
      "vendor/split-on-first/index.js",
      "vendor/split-on-first/package.json",
      "vendor/split-on-first/license",
      "vendor/split-on-first/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/split-on-first.js")).href);
      await (function embeddedSplitOnFirst(embedded) {
    assert.deepEqual(embedded.splitOnFirst("a-b-c", "-"), ["a", "b-c"]);
    assert.deepEqual(embedded.splitOnFirst("a1b2c", /\d/), ["a", "b2c"]);
    assert.equal(embedded.default, embedded.splitOnFirst);
    assert.equal(embedded.SPLIT_ON_FIRST_PROVENANCE.version, "4.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
