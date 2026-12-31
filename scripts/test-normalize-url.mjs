#!/usr/bin/env node
/* R-782: whole MIT sindresorhus/normalize-url 10.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/normalize-url.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/normalize-url/index.js")).href)).default;
const { normalizeUrl } = adapter;

const PIN = "5d0151dd3a702f96becc90241331259d5642b735";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "1e107af7adbb0918fe504bdfe7274dd54e1784c4fab378147b3e54679248feba",
  "index.js": "3c95efc0eded4fcbb3ce558100bc24d65aad96f10f79868d4e73832758dfa3f5",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "92e902a712da5c6ca85d20df0d684ff0180fbaec81caaaa533203a19d9a5e46d",
  "readme.md": "2294b63dcb97668bddffe0fd4d286839f392d464d90aaf85e7dc288dadab100c"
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

test("R-782 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/normalize-url/license"), true);
  assert.equal(sha256(read("vendor/normalize-url/license")), LICENSE_SHA);
  assert.match(read("vendor/normalize-url/license"), /MIT License|The MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "normalize-url");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/normalize-url");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "10.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 273372);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/normalize-url/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/normalize-url/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "normalize-url");
  assert.ok(licence);
  assert.equal(licence.name, "normalize-url 10.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/normalize-url/blob/5d0151dd3a702f96becc90241331259d5642b735/license");
  assert.deepEqual(licence.paths, ["vendor/normalize-url/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /normalize-url 10\.0\.0/);
  assert.equal(adapter.NORMALIZE_URL_PROVENANCE.version, "10.0.0");
  assert.equal(adapter.NORMALIZE_URL_PROVENANCE.commit, PIN);
  assert.equal(adapter.NORMALIZE_URL_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.NORMALIZE_URL_PROVENANCE.nested, {});
  assert.equal(adapter.default, normalizeUrl);
  assert.equal(normalizeUrl, raw);
});

test("R-782 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/normalize-url/package.json"));
  assert.equal(upstream.name, "normalize-url");
  assert.equal(upstream.version, "10.0.0");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-782 adapter: fixed URL normalization options, data URLs, path cleanup and errors", async () => {
  await (function fixedNormalizeUrl() {
    assert.equal(normalizeUrl("HTTP://Example.COM:80/foo/?utm_source=x&b=2&a=1#frag"), "http://example.com/foo?a=1&b=2#frag");
    assert.equal(normalizeUrl("HTTP://Example.COM:80/foo/?utm_source=x&b=2&a=1#frag"), raw("HTTP://Example.COM:80/foo/?utm_source=x&b=2&a=1#frag"));
    assert.equal(normalizeUrl("https://www.Example.com/path/"), "https://example.com/path");
    assert.equal(normalizeUrl("http://example.com:8080/a//b", { removeExplicitPort: true }), "http://example.com/a/b");
    assert.equal(normalizeUrl("https://user:pass@example.com/path"), "https://example.com/path");
    assert.equal(normalizeUrl("http://example.com/", { forceHttps: true }), "https://example.com");
    assert.equal(normalizeUrl("http://example.com/#x", { stripHash: true }), "http://example.com");
    assert.equal(normalizeUrl("https://example.com/a/../b"), "https://example.com/b");
    assert.equal(normalizeUrl("data:text/plain;charset=us-ascii;base64,aGVsbG8="), "data:text/plain;base64,aGVsbG8=");
    assert.equal(normalizeUrl("HTTPS://EXAMPLE.COM/Path?b=2&a=1"), "https://example.com/Path?a=1&b=2");
    assert.equal(normalizeUrl("https://www.example.com/x/", { stripWWW: false, removeTrailingSlash: false }), "https://www.example.com/x/");
    assert.throws(() => normalizeUrl("", {}), /Invalid URL/);
    assert.throws(() => normalizeUrl("not a url", {}), /Invalid URL/);
    assert.throws(() => normalizeUrl("https://example.com", { forceHttp: true, forceHttps: true }), /cannot be used together/);
    assert.throws(() => normalizeUrl("https://example.com", { defaultProtocol: "" }), /Expected `defaultProtocol`/);
  })();
});

test("R-782 property: 400 seeded URLs and options match raw vendor and explicit URL model", async () => {
  await (function propertyNormalizeUrl() {
    const random = seeded(782);
    for (let i = 0; i < 400; i += 1) {
      const n = Math.floor(random() * 1000000);
      const scheme = random() < 0.5 ? "http" : "https";
      const schemeText = random() < 0.3 ? scheme.toUpperCase() : scheme;
      const hasWww = random() < 0.5;
      const host = (hasWww ? "www." : "") + "example" + n + ".com";
      const hostText = (hasWww ? (random() < 0.5 ? "WwW." : "www.") : "") + "Example" + n + ".COM";
      const pathBase = "/p" + n;
      const hasTrail = random() < 0.5;
      const path = pathBase + (hasTrail ? "/" : "");
      const pool = ["a", "b", "c", "utm_source", "utm_medium"];
      const chosen = pool.filter(() => random() < 0.45);
      if (chosen.length === 0 && random() < 0.5) chosen.push("a", "b");
      const params = chosen.map((key) => [key, key.replace(/^utm_/, "u") + (n % 100)]);
      const inputQuery = params.length ? "?" + params.map(([key, value]) => key + "=" + value).join("&") : "";
      const hasHash = random() < 0.5;
      const stripHash = random() < 0.5;
      const hashText = "#sec" + (n % 100);
      const stripWWW = random() < 0.5;
      const forceHttps = random() < 0.4;
      const sortQueryParameters = random() < 0.5;
      const removeTrailingSlash = random() < 0.5;
      const options = { stripWWW, forceHttps, stripHash, sortQueryParameters, removeTrailingSlash };
      const input = schemeText + "://" + hostText + path + inputQuery + (hasHash ? hashText : "");
      const outScheme = forceHttps ? "https" : scheme;
      const outHost = stripWWW && hasWww ? "example" + n + ".com" : host;
      const outPath = removeTrailingSlash ? pathBase : path;
      let outParams = params.filter(([key]) => !/^utm_/i.test(key));
      if (sortQueryParameters) outParams = outParams.slice().sort((left, right) => left[0] < right[0] ? -1 : left[0] > right[0] ? 1 : 0);
      const outQuery = outParams.length ? "?" + outParams.map(([key, value]) => key + "=" + value).join("&") : "";
      const outHash = hasHash && !stripHash ? hashText : "";
      const expected = outScheme + "://" + outHost + outPath + outQuery + outHash;
      const actual = normalizeUrl(input, options);
      assert.equal(actual, raw(input, options), "raw parity " + i);
      assert.equal(actual, expected, "model " + i);
    }
  })();
});

test("R-782 call-site evaluation: cards.js pageCard imports the normalize-url adapter", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  const refs = sourceFiles.filter((rel) => rel !== "packages/avante-engine-sdk/src/normalize-url.js" && !rel.startsWith("scripts/test-") && /vendor\/normalize-url|["'].*normalize-url\.js["']/.test(read(rel)));
  assert.deepEqual(refs, ["packages/avante-engine-sdk/src/cards.js"], "one production JavaScript file imports the adapter");
  const cards = read("packages/avante-engine-sdk/src/cards.js");
  assert.match(cards, /import \{ normalizeUrl \} from "\.\/normalize-url\.js";/);
  assert.doesNotMatch(cards, /if \(!\/\^https\?:\$\/\.test\(parsed\.protocol\)\)/);
  const absorb = read("docs/absorb-normalize-url.md");
  assert.match(absorb, /cards\.js/);
  assert.match(absorb, /strips\s+credentials/);
  assert.match(absorb, /nothing can\s+be safely halved/);
});

test("R-782 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/normalize-url/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/normalize-url.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/normalize-url/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-normalize-url.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-normalize-url.md"), /No browser\s+run was made/);
});

test("R-782 embedded mirror: adapter and vendor URL normalization and query handling outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-normalize-url-embedded-"));
  try {
    const manifest = build({ out, revision: "r782-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/normalize-url.js",
      "vendor/normalize-url/index.js",
      "vendor/normalize-url/package.json",
      "vendor/normalize-url/license",
      "vendor/normalize-url/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/normalize-url.js")).href);
      await (function embeddedNormalizeUrl(embedded) {
    assert.equal(embedded.normalizeUrl("HTTP://Example.COM:80/foo/?b=2&a=1"), "http://example.com/foo?a=1&b=2");
    assert.equal(embedded.normalizeUrl("https://www.Example.com/path/"), "https://example.com/path");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
