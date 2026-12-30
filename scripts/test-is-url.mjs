#!/usr/bin/env node
/* R-699: whole MIT segmentio/is-url 1.2.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-url.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-url/index.js")).href);
const { isUrl } = adapter;

const PIN = "d20482833e861b9a0c5bb3712dfe232efa75c87c";
const LICENSE_SHA = "80957b522b0ea4ce24290953d74d818220c804d1f42cad02b8d7da1c12ce1fc1";
const PUBLISHED = {
  ".travis.yml": "d9fc251db24a95f9ab69ebe704b0546819669b7c3909b5bc17c4026fc516013f",
  "History.md": "e61a5e9320737b793e379319270032ab99ad1fe6e396ca9cf97e908222eba0ae",
  "LICENSE-MIT": LICENSE_SHA,
  "Readme.md": "72cb0a1cdd26a2a16c8c2be75b5440c7c7de94142d41092f183052792d6b73fc",
  "index.js": "c7cb9f56300321d104c9772c054144d75e3bf280d184d547fab525f9fbf16e5c",
  "package.json": "215ed6a491b1ac845b556de17f46075897e084c7c9f6018bde7150017da34817",
  "test/index.js": "ac53796f4aaf8474830eec375f929b0269c2811eb2e7abf9cfdd87b793ee7f5b",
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

const PROTOCOL_AND_DOMAIN_RE = /^(?:\w+:)?\/\/(\S+)$/;
const LOCALHOST_DOMAIN_RE = /^localhost[\:?\d]*(?:[^:\?\d]\S*)?$/;
const NON_LOCALHOST_DOMAIN_RE = /^[^\s\.]+\.\S{2,}$/;
function explicitUrl(value) {
  if (typeof value !== "string") return false;
  const match = value.match(PROTOCOL_AND_DOMAIN_RE);
  if (!match) return false;
  const rest = match[1];
  if (!rest) return false;
  return LOCALHOST_DOMAIN_RE.test(rest) || NON_LOCALHOST_DOMAIN_RE.test(rest);
}

test("R-699 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-url/LICENSE-MIT"), true);
  assert.equal(sha256(read("vendor/is-url/LICENSE-MIT")), LICENSE_SHA);
  assert.match(read("vendor/is-url/LICENSE-MIT"), /MIT/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-url");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/segmentio/is-url");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.2.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE-MIT");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 9);
  assert.equal(entry.bytes, 7261);
  for (const expected of ["index.js", "package.json", "Readme.md", "LICENSE-MIT", "test/index.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-url/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-url/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-url");
  assert.ok(licence);
  assert.equal(licence.name, "is-url 1.2.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/segmentio/is-url/blob/${PIN}/LICENSE-MIT`);
  assert.deepEqual(licence.paths, ["vendor/is-url/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-url 1\.2\.4/);
  assert.equal(adapter.IS_URL_PROVENANCE.version, "1.2.4");
  assert.equal(adapter.IS_URL_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_URL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_URL_PROVENANCE.nested, {});
  assert.equal(adapter.default, isUrl);
  assert.equal(isUrl, raw.default);
});

test("R-699 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-url/package.json"));
  assert.equal(upstream.name, "is-url");
  assert.equal(upstream.version, "1.2.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-699 adapter: fixed URLs, localhost, bare hosts and invalid values", () => {
  for (const value of [
    "http://example.com", "https://example.com/path?x=1", "ftp://example.com",
    "//example.com", "http://localhost", "http://localhost:3000/path",
    "http://a.bc", "HTTP://EXAMPLE.COM",
  ]) {
    assert.equal(isUrl(value), true, value);
  }
  for (const value of [
    "example.com", "mailto:foo@example.com", "http://", "http://a", "http://a.b",
    "http://exa mple.com", "not a url", "", null, undefined, 0, 1, {}, [],
  ]) {
    assert.equal(isUrl(value), false, String(value));
  }
  assert.equal(typeof isUrl("http://example.com"), "boolean");
});

test("R-699 property: 400 seeded values match raw vendor and explicit URL invariants", () => {
  const random = seeded(699);
  const protocols = ["", "http:", "https:", "ftp:", "mailto:", "1:"];
  const bodies = ["example.com", "localhost", "localhost:3000/path", "a.bc", "a.b", "x", "", "exa mple.com", "foo/bar", "127.0.0.1", "a.b.c/d?q=1"];
  const nonStrings = [null, undefined, 0, 1, true, false, {}, [], ""];
  for (let i = 0; i < 400; i += 1) {
    let value;
    if (random() < 0.08) value = nonStrings[Math.floor(random() * nonStrings.length)];
    else {
      const slashes = random() < 0.85 ? "//" : (random() < 0.5 ? "/" : "");
      value = protocols[Math.floor(random() * protocols.length)] + slashes + bodies[Math.floor(random() * bodies.length)];
    }
    const actual = isUrl(value);
    assert.equal(actual, raw.default(value), `raw parity ${i}`);
    assert.equal(actual, explicitUrl(value), `explicit parity ${i}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(isUrl(value), actual, `repeatable result ${i}`);
  }
});

test("R-699 call-site evaluation: no production is-url adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-url.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-url\/|src\/is-url\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-url.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-url.md"), /nothing can\s+be safely halved/);
});

test("R-699 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-url/index.js");
  assert.match(vendor, /module\.exports = isUrl/);
  assert.doesNotMatch(vendor, /(?:require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-url.js");
  assert.match(adapterText, /vendor\/is-url\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-url.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-url.md"), /No browser\s+run was made/);
});

test("R-699 embedded mirror: adapter and vendor CJS check URLs outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-url-embedded-"));
  try {
    const manifest = build({ out, revision: "r699-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-url.js", "vendor/is-url/index.js",
      "vendor/is-url/package.json", "vendor/is-url/LICENSE-MIT",
      "vendor/is-url/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-url.js")).href);
      assert.equal(embedded.isUrl("https://example.com/a"), true);
      assert.equal(embedded.default("example.com"), false);
      assert.equal(embedded.IS_URL_PROVENANCE.version, "1.2.4");
      assert.equal(embedded.default, embedded.isUrl);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
