#!/usr/bin/env node
/* R-708: whole MIT miguelmota/is-base64 1.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-base64.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-base64/is-base64.js")).href);
const { isBase64 } = adapter;

const PIN = "d50ec27f0eb22b74c7c04c3374713d88b75d778a";
const LICENSE_SHA = "defeef50f92084933084afb33482f105809ed9f282c89bdd0e28022679e2b11d";
const PUBLISHED = {
  ".editorconfig": "f38fcf37cbe74c88457fdfe9ef79f5474a2a689fea325e4a79c00cfefafd9e3f",
  ".gitattributes": "3e9a3df1d86abd1baa13b36af1cd9df1bf7ae520d370e5263201d1a4d5299f09",
  ".jscsrc": "8719d8a523f1229a23f93935d4973f278130abede78d8e167d612af7e00ef082",
  "CHANGELOG.md": "fd7e809b5467998486f2fa325ffc5a69f8aa6643a439c965fb942681c6dc7d0b",
  "LICENSE.md": LICENSE_SHA,
  "README.md": "58599b74fc22887ab596fd941476e47fd4995d4c44efed0abbd672f7a0fa2ab0",
  "bin/is-base64": "b76f6d612f3c82f56bc302ca60bf2bd3182ffa6fe7ad79add062d78d82beea54",
  "example/example.js": "bd4dbb55581260040e11babae67b9d217872ba33a2f3587f7ec64042c7b266cd",
  "is-base64.js": "d3492719893a35e8e6352007102e5fe83546b031b0af6acf724568f96793af03",
  "package.json": "98a8f01168c2aeca593784f6967ea27a3efd1e0e23bf924d36561ed4ccdb0498",
  "test/is-base64.js": "c5e76ba05e0f6257ab2674cfcd0a62c8c4f99fbd912a7a9f8189605bcc0ca099",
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

function explicitMatch(v, opts) {
  if (v instanceof Boolean || typeof v === "boolean") return false;
  const o = opts instanceof Object ? opts : {};
  if (o.allowEmpty === false && v === "") return false;
  let regex = "(?:[A-Za-z0-9+\\/]{4})*(?:[A-Za-z0-9+\\/]{2}==|[A-Za-z0-9+\\/]{3}=)?";
  const mimeRegex = "(data:\\w+\\/[a-zA-Z\\+\\-\\.]+;base64,)";
  if (o.mimeRequired === true) regex = mimeRegex + regex;
  else if (o.allowMime === true) regex = mimeRegex + "?" + regex;
  if (o.paddingRequired === false) regex = "(?:[A-Za-z0-9+\\/]{4})*(?:[A-Za-z0-9+\\/]{2}(==)?|[A-Za-z0-9+\\/]{3}=?)?";
  return new RegExp("^" + regex + "$", "gi").test(v);
}

test("R-708 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-base64/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/is-base64/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/is-base64/LICENSE.md"), /MIT license/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-base64");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/miguelmota/is-base64");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 12849);
  for (const expected of ["is-base64.js", "package.json", "README.md", "LICENSE.md", "bin/is-base64", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-base64/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "is-base64.js": "0".repeat(64) } } }), [
    "vendor/is-base64/is-base64.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-base64");
  assert.ok(licence);
  assert.equal(licence.name, "is-base64 1.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/miguelmota/is-base64/blob/${PIN}/LICENSE.md`);
  assert.deepEqual(licence.paths, ["vendor/is-base64/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-base64 1\.1\.0/);
  assert.equal(adapter.IS_BASE64_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.IS_BASE64_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_BASE64_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_BASE64_PROVENANCE.nested, {});
  assert.equal(adapter.default, isBase64);
  assert.equal(isBase64, raw.default);
});

test("R-708 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-base64/package.json"));
  assert.equal(upstream.name, "is-base64");
  assert.equal(upstream.version, "1.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-708 adapter: fixed base64 forms and option switches", () => {
  for (const value of ["TWFu", "aGVsbG8=", "YWJjZA==", "", "MTIzNA=="]) {
    assert.equal(isBase64(value), true, value);
  }
  for (const value of ["aGVsbG8", "not base64!", "====", "a", true, false]) {
    assert.equal(isBase64(value), false, Object.prototype.toString.call(value));
  }
  assert.equal(isBase64("", { allowEmpty: false }), false);
  assert.equal(isBase64("TWFu", { allowEmpty: false }), true);
  assert.equal(isBase64("data:text/plain;base64,TWFu"), false);
  assert.equal(isBase64("data:text/plain;base64,TWFu", { allowMime: true }), true);
  assert.equal(isBase64("TWFu", { mimeRequired: true }), false);
  assert.equal(isBase64("data:text/plain;base64,TWFu", { mimeRequired: true }), true);
  assert.equal(isBase64("aGVsbG8"), false);
  assert.equal(isBase64("aGVsbG8", { paddingRequired: false }), true);
  assert.equal(isBase64("aGVsbG8=", { paddingRequired: false }), true);
});

test("R-708 property: 400 seeded values match raw vendor and explicit base64 invariants", () => {
  const random = seeded(708);
  const values = [
    "TWFu", "aGVsbG8=", "YWJjZA==", "", "MTIzNA==", "aGVsbG8", "not base64!", "====", "a", "ab",
    "abc", "abcd", "data:text/plain;base64,TWFu", "data:image/png;base64,aGVsbG8=",
    true, false, new Boolean(true), "SGVsbG8=", "SGVsbG8", "SGVsbG8==",
  ];
  const options = [undefined, {}, { allowEmpty: false }, { allowMime: true }, { mimeRequired: true }, { paddingRequired: false }, { allowEmpty: false, paddingRequired: false, allowMime: true }];
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const opts = options[Math.floor(random() * options.length)];
    const actual = isBase64(value, opts);
    assert.equal(actual, raw.default(value, opts), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value, opts), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isBase64(value, opts), actual, `repeatable result ${i}`);
  }
});

test("R-708 call-site evaluation: no production is-base64 adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-base64.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-base64|src\/is-base64\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-base64.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-base64.md"), /nothing can\s+be safely halved/);
});

test("R-708 browser-safe ESM boundary: adapter and vendor main use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-base64/is-base64.js");
  assert.match(vendor, /function isBase64\(v, opts\)/);
  assert.doesNotMatch(vendor, /(?:require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-base64.js");
  assert.match(adapterText, /vendor\/is-base64\/is-base64\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-base64.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-base64.md"), /No browser\s+run was made/);
});

test("R-708 embedded mirror: adapter and vendor UMD check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-base64-embedded-"));
  try {
    const manifest = build({ out, revision: "r708-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-base64.js", "vendor/is-base64/is-base64.js",
      "vendor/is-base64/package.json", "vendor/is-base64/LICENSE.md",
      "vendor/is-base64/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-base64.js")).href);
      assert.equal(embedded.isBase64("TWFu"), true);
      assert.equal(embedded.default("not base64!"), false);
      assert.equal(embedded.IS_BASE64_PROVENANCE.version, "1.1.0");
      assert.equal(embedded.default, embedded.isBase64);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
