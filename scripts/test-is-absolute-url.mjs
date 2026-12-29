#!/usr/bin/env node
/* R-622: whole MIT sindresorhus/is-absolute-url v5.0.0 vendor tree, separate
   browser-safe adapter, call-site counterexample, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-absolute-url.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-absolute-url/index.js")).href);
const { isAbsoluteUrl } = adapter;

const PIN = "76c6aff8bd56c55977f37ec71a5d9562bd55ea64";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "c0f75cc98784f8b600d1012f4b22b816df896794a30696afb1675a2fc417a3cc",
  "index.js": "a156e085306458f654a495306a369a0eb493dce885c9a41b04f34a44a738a834",
  "license": LICENSE_SHA,
  "package.json": "c5029ef63da657a4bb9be95b557a755746aa5a4a2c4e146cdcba33c07fbd5786",
  "readme.md": "2d7c39e70beffc041759648002070c5ec7e5962db5b96d6fea268aba2064dad3",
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
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("R-622 vendor: whole pinned MIT is-absolute-url repo, licence, notices and adapter provenance", () => {
  assert.equal(exists("vendor/is-absolute-url/license"), true);
  assert.equal(sha256(read("vendor/is-absolute-url/license")), LICENSE_SHA);
  assert.match(read("vendor/is-absolute-url/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-absolute-url");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-absolute-url");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 12506);
  for (const expected of ["index.js", "index.d.ts", "package.json", "test.js", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-absolute-url/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/is-absolute-url/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-absolute-url");
  assert.ok(licence);
  assert.equal(licence.name, "is-absolute-url 5.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.copyright, "Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com)");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-absolute-url/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-absolute-url/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-absolute-url 5\.0\.0/);
  assert.equal(adapter.IS_ABSOLUTE_URL_PROVENANCE.version, "5.0.0");
  assert.equal(adapter.IS_ABSOLUTE_URL_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_ABSOLUTE_URL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_ABSOLUTE_URL_PROVENANCE.nested, {});
});

test("R-622 upstream pin: MIT licence, ESM browser entry, zero deps/peers/optional and no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-absolute-url/package.json"));
  assert.equal(upstream.name, "is-absolute-url");
  assert.equal(upstream.version, "5.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports.default, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(upstream.scripts.test, "xo && ava");
});

test("R-622 adapter: fixed absolute-URL verdicts, options and non-string errors", () => {
  assert.equal(isAbsoluteUrl("https://example.com/x"), true);
  assert.equal(isAbsoluteUrl("HTTP://EXAMPLE.COM"), true);
  assert.equal(isAbsoluteUrl("https://example.com", { httpOnly: false }), true);
  assert.equal(isAbsoluteUrl("http://example.com", undefined), true);
  assert.equal(isAbsoluteUrl("http://example.com", {}), true);
  for (const url of ["ftp://example.com", "file:///tmp/x", "mailto:a@b.c", "javascript:alert(1)", "ws://example.com"]) {
    assert.equal(isAbsoluteUrl(url), false, url);
    assert.equal(isAbsoluteUrl(url, { httpOnly: true }), false, url);
    assert.equal(isAbsoluteUrl(url, { httpOnly: false }), true, url);
  }
  for (const url of ["//example.com/x", "/path/x", "example.com", "www.example.com", "./x", "../x", "", "C:\\x", "C:\\Users\\x"]) {
    assert.equal(isAbsoluteUrl(url), false, url);
    assert.equal(isAbsoluteUrl(url, { httpOnly: false }), false, url);
  }
  assert.equal(isAbsoluteUrl("C:/x", { httpOnly: false }), true);
  assert.equal(isAbsoluteUrl("http:relative"), true);
  assert.equal(isAbsoluteUrl("https:", { httpOnly: false }), true);
  assert.throws(() => isAbsoluteUrl(null), { name: "TypeError", message: "Expected a `string`, got `object`" });
  assert.throws(() => isAbsoluteUrl(42), { name: "TypeError", message: "Expected a `string`, got `number`" });
  assert.throws(() => isAbsoluteUrl({}), { name: "TypeError", message: "Expected a `string`, got `object`" });
  assert.throws(() => isAbsoluteUrl(), { name: "TypeError", message: "Expected a `string`, got `undefined`" });
  assert.equal(Object.isFrozen(adapter.IS_ABSOLUTE_URL_PROVENANCE), true);
  assert.equal(Object.isFrozen(adapter.IS_ABSOLUTE_URL_PROVENANCE.nested), true);
});

test("R-622 property: 300 seeded inputs match raw vendor output and keep URL invariants", () => {
  const random = seeded(622);
  const starts = ["http:", "https:", "HTTP:", "ftp:", "file:", "mailto:", "javascript:", "ws:", "//", "/", "./", "", "C:\\", "C:/", "abc", "a-b:", "1x:"];
  const tails = ["", "example.com", "example.com/x?y=1#z", "a b", "UPPER", "ftp://x", "\\\\server\\share", ":", "/x"];
  for (let i = 0; i < 300; i += 1) {
    const start = starts[Math.floor(random() * starts.length)];
    const tail = tails[Math.floor(random() * tails.length)];
    const url = start + tail;
    const httpOnly = random() < 0.5;
    const opts = random() < 0.3 ? undefined : { httpOnly };
    const a = isAbsoluteUrl(url, opts);
    const b = raw.default(url, opts);
    assert.equal(a, b, JSON.stringify([url, opts]));
    assert.equal(typeof a, "boolean");
    const effectiveHttpOnly = opts?.httpOnly ?? true;
    if (a && effectiveHttpOnly) assert.match(url, /^https?:/i);
    if (a && !effectiveHttpOnly) {
      assert.match(url, /^[a-zA-Z][a-zA-Z\d+\-.]*?:/);
      assert.doesNotMatch(url, /^[a-zA-Z]:\\/);
    }
    assert.equal(isAbsoluteUrl(url, opts), a);
  }
  for (let i = 0; i < 30; i += 1) {
    const value = [null, undefined, 0, 1, true, false, {}, [], () => {}][i % 9];
    const type = value === null ? "object" : typeof value;
    assert.throws(() => isAbsoluteUrl(value), { name: "TypeError", message: `Expected a \`string\`, got \`${type}\`` });
  }
});

test("R-622 call-site evaluation: no production absolute-URL check or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-absolute-url.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-absolute-url|src\/is-absolute-url|is-absolute-url|isAbsoluteUrl/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript uses is-absolute-url");
  const browse = read("packages/avante-engine-sdk/src/browse-session.js");
  assert.match(browse, /new URL\(String\(url\)\)\.hostname/);
  assert.throws(() => new URL(String("/relative")), TypeError);
  assert.equal(isAbsoluteUrl("/relative"), false);
  assert.match(read("docs/absorb-is-absolute-url.md"), /0 existing production call sites were changed/);
  assert.match(read("docs/absorb-is-absolute-url.md"), /Nothing can be safely halved/);
});

test("R-622 browser boundary: adapter and vendor source are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/is-absolute-url.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/is-absolute-url/index.js").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function isAbsoluteUrl/);
  assert.match(read("docs/absorb-is-absolute-url.md"), /No browser build or browser\s+run was made here/);
});

test("R-622 embedded mirror: adapter and vendor ESM check URLs outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-absolute-url-embedded-"));
  try {
    const manifest = build({ out, revision: "r622-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-absolute-url.js", "vendor/is-absolute-url/index.js", "vendor/is-absolute-url/package.json",
      "vendor/is-absolute-url/license", "vendor/is-absolute-url/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-absolute-url.js")).href);
      assert.equal(embedded.isAbsoluteUrl("https://example.com"), true);
      assert.equal(embedded.isAbsoluteUrl("ftp://example.com"), false);
      assert.equal(embedded.isAbsoluteUrl("ftp://example.com", { httpOnly: false }), true);
      assert.equal(embedded.IS_ABSOLUTE_URL_PROVENANCE.version, "5.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
