#!/usr/bin/env node
/* R-709: whole ISC emilbayes/is-domain-name 1.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-domain-name.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-domain-name/index.js")).href);
const { isDomainName } = adapter;

const PIN = "dfc2cdb11e6cea752dec06745a0af7851a5bffae";
const LICENSE_SHA = "7fe7c7caf20567222be41181726760fa469d0442c3c3de3b8f6c61cbec48a114";
const PUBLISHED = {
  "LICENSE.md": LICENSE_SHA,
  "README.md": "a2364c3041a4a0378c0eee61b8baf8686bd08d9591780fd51e42b81dca53781d",
  "index.js": "216d855bdbb85ac2fdc05942d790c45178962adb25cced4774c9e96efc06fc46",
  "package.json": "3c4e1f8086f820df4b58bfca4c69ea73885dee5b49c45497a2d2edc3c9bbcb37",
  "test.js": "e53750e92a309f97eb3882e9803ec7c9b568ea47b4be8490db40fbbe050272a9",
};
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){0,126}(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9]))\.?$/i;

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

function explicitMatch(domainName, rootDot) {
  if (rootDot == null) rootDot = false;
  if (domainName.length < 2) return false;
  if (domainName.length > 255) return false;
  const lastChar = domainName[domainName.length - 1];
  if (rootDot) {
    if (lastChar !== ".") return false;
  } else {
    if (lastChar === ".") return false;
  }
  return DOMAIN.test(domainName);
}

test("R-709 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-domain-name/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/is-domain-name/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/is-domain-name/LICENSE.md"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-domain-name");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/emilbayes/is-domain-name");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 6);
  assert.equal(entry.bytes, 8570);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE.md", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-domain-name/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-domain-name/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-domain-name");
  assert.ok(licence);
  assert.equal(licence.name, "is-domain-name 1.0.1");
  assert.equal(licence.licence, "ISC");
  assert.equal(licence.licenceUrl, `https://github.com/emilbayes/is-domain-name/blob/${PIN}/LICENSE.md`);
  assert.deepEqual(licence.paths, ["vendor/is-domain-name/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-domain-name 1\.0\.1/);
  assert.equal(adapter.IS_DOMAIN_NAME_PROVENANCE.version, "1.0.1");
  assert.equal(adapter.IS_DOMAIN_NAME_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_DOMAIN_NAME_PROVENANCE.licence, "ISC");
  assert.deepEqual(adapter.IS_DOMAIN_NAME_PROVENANCE.nested, {});
  assert.equal(adapter.default, isDomainName);
  assert.equal(isDomainName, raw.default);
});

test("R-709 upstream pin: ISC licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-domain-name/package.json"));
  assert.equal(upstream.name, "is-domain-name");
  assert.equal(upstream.version, "1.0.1");
  assert.equal(upstream.license, "ISC");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-709 adapter: fixed domain names, length limits and root-dot switch", () => {
  for (const value of ["example.com", "sub.example.com", "a.co", "localhost", "EXAMPLE.COM", "a-b.example.co.uk"]) {
    assert.equal(isDomainName(value), true, value);
  }
  for (const value of ["a", "a.b", "example.com.", "example..com", "-a.com", "a-.com", "a_b.com", "exa mple.com", "a".repeat(256)]) {
    assert.equal(isDomainName(value), false, value);
  }
  assert.equal(isDomainName("example.com."), false);
  assert.equal(isDomainName("example.com.", true), true);
  assert.equal(isDomainName("example.com", true), false);
  assert.equal(isDomainName("example.com", false), true);
  assert.equal(isDomainName("a.co", null), true);
  assert.equal(isDomainName("a.co", true), false);
  const longValid = ["a".repeat(63), "b".repeat(63), "c".repeat(63), "d".repeat(63)].join(".");
  assert.equal(longValid.length, 255);
  assert.equal(isDomainName(longValid), true);
});

test("R-709 property: 400 seeded strings match raw vendor and explicit domain invariants", () => {
  const random = seeded(709);
  const labels = ["a", "ab", "a-b", "-ab", "ab-", "a_b", "example", "com", "co", "1", "12", "xn--bcher-kva", "A", "AB"];
  const values = ["example.com", "sub.example.com", "a", "a.b", "example.com.", "localhost", "a".repeat(256), "-a.com", "a..com", "1.2", "12.34"];
  for (let i = 0; i < 400; i += 1) {
    const parts = [];
    const count = 1 + Math.floor(random() * 5);
    for (let j = 0; j < count; j += 1) parts.push(labels[Math.floor(random() * labels.length)]);
    let value = parts.join(".");
    if (random() < 0.25) value += ".";
    if (random() < 0.1) value = value.toUpperCase();
    if (random() < 0.1) value += "x";
    if (random() < 0.05) value = "";
    if (random() < 0.05) value = "a".repeat(250 + Math.floor(random() * 10));
    values.push(value);
  }
  for (let i = 0; i < 400; i += 1) {
    const value = values[Math.floor(random() * values.length)];
    const rootDot = random() < 0.5;
    const actual = isDomainName(value, rootDot);
    assert.equal(actual, raw.default(value, rootDot), `raw parity ${i}`);
    assert.equal(actual, explicitMatch(value, rootDot), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isDomainName(value, rootDot), actual, `repeatable result ${i}`);
  }
});

test("R-709 call-site evaluation: no production is-domain-name adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-domain-name.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-domain-name|src\/is-domain-name\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-domain-name.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-domain-name.md"), /nothing can\s+be safely halved/);
});

test("R-709 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-domain-name/index.js");
  assert.match(vendor, /module\.exports = function isDomainName/);
  assert.doesNotMatch(vendor, /(?:require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-domain-name.js");
  assert.match(adapterText, /vendor\/is-domain-name\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-domain-name.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-domain-name.md"), /No browser\s+run was made/);
});

test("R-709 embedded mirror: adapter and vendor CJS check numbers outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-domain-name-embedded-"));
  try {
    const manifest = build({ out, revision: "r709-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-domain-name.js", "vendor/is-domain-name/index.js",
      "vendor/is-domain-name/package.json", "vendor/is-domain-name/LICENSE.md",
      "vendor/is-domain-name/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-domain-name.js")).href);
      assert.equal(embedded.isDomainName("example.com"), true);
      assert.equal(embedded.default("example.com."), false);
      assert.equal(embedded.IS_DOMAIN_NAME_PROVENANCE.version, "1.0.1");
      assert.equal(embedded.default, embedded.isDomainName);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
