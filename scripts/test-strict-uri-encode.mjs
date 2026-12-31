#!/usr/bin/env node
/* R-737: whole MIT kevva/strict-uri-encode 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/strict-uri-encode.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/strict-uri-encode/index.js")).href)).default;
const { strictUriEncode } = adapter;

const PIN = "0b2dfae92f37618e1cb5f15911bb717e45b71385";
const LICENSE_SHA = "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f";
const PUBLISHED = {
  "index.js": "2e79d29c51095cde58c3cf83f7a4330c58e9fcc57dd3169c82cb4954fbc24530",
  "license": "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f",
  "package.json": "ab3d856186930e4150d1113c0b70e50cc353ce2317071fd6e7990dd2df75272b",
  "readme.md": "fb0d965276d6b78271ecf5a68ef27a1add2a4c73010a8b0901c369ff31b9df38"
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

test("R-737 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/strict-uri-encode/license"), true);
  assert.equal(sha256(read("vendor/strict-uri-encode/license")), LICENSE_SHA);
  assert.match(read("vendor/strict-uri-encode/license"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "strict-uri-encode");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/kevva/strict-uri-encode");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 3684);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/strict-uri-encode/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/strict-uri-encode/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "strict-uri-encode");
  assert.ok(licence);
  assert.equal(licence.name, "strict-uri-encode 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/kevva/strict-uri-encode/blob/0b2dfae92f37618e1cb5f15911bb717e45b71385/license");
  assert.deepEqual(licence.paths, ["vendor/strict-uri-encode/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /strict-uri-encode 2\.0\.0/);
  assert.equal(adapter.STRICT_URI_ENCODE_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.STRICT_URI_ENCODE_PROVENANCE.commit, PIN);
  assert.equal(adapter.STRICT_URI_ENCODE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.STRICT_URI_ENCODE_PROVENANCE.nested, {});
  assert.equal(adapter.default, strictUriEncode);
  assert.equal(strictUriEncode, raw);
});

test("R-737 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/strict-uri-encode/package.json"));
  assert.equal(upstream.name, "strict-uri-encode");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-737 adapter: fixed reserved characters, unicode, empty and coercion cases", async () => {
  await (function fixedStrictUriEncode() {
    assert.equal(strictUriEncode("a b!'()*~"), "a%20b%21%27%28%29%2A~");
    assert.equal(strictUriEncode("AZaz09-_.~"), "AZaz09-_.~");
    assert.equal(strictUriEncode("é/中?"), "%C3%A9%2F%E4%B8%AD%3F");
    assert.equal(strictUriEncode(""), "");
    assert.equal(strictUriEncode(123), "123");
    assert.throws(() => strictUriEncode("\uD800"), URIError);
  })();
});

test("R-737 property: 400 seeded strings match raw vendor and explicit model", async () => {
  await (function propertyStrictUriEncode() {
    function scenario(fn, seed) {
      const chars = "abcXYZ019 !'()*-_.~/?&=+é中";
      let s = "";
      let state = seed >>> 0;
      for (let i = 0; i < 1 + (seed % 12); i += 1) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        s += chars[state % chars.length];
      }
      const encoded = fn(s);
      const model = encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
      return { encoded, model, input: s };
    }
    const random = seeded(737);
    for (let i = 0; i < 400; i += 1) {
      const seed = i + Math.floor(random() * 100000);
      const a = scenario(strictUriEncode, seed);
      const r = scenario(raw, seed);
      assert.equal(a.encoded, r.encoded, "raw parity " + i);
      assert.equal(a.encoded, a.model, "model parity " + i);
    }
  })();
});

test("R-737 call-site evaluation: no production strict-uri-encode adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/strict-uri-encode.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/strict-uri-encode|src\/strict-uri-encode\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-strict-uri-encode.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-strict-uri-encode.md"), /nothing can\s+be safely halved/);
});

test("R-737 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/strict-uri-encode/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/strict-uri-encode.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/strict-uri-encode\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-strict-uri-encode.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-strict-uri-encode.md"), /No browser\s+run was made/);
});

test("R-737 embedded mirror: adapter and vendor strict URI encoding outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-strict-uri-encode-embedded-"));
  try {
    const manifest = build({ out, revision: "r737-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/strict-uri-encode.js", "vendor/strict-uri-encode/index.js",
      "vendor/strict-uri-encode/package.json", "vendor/strict-uri-encode/license",
      "vendor/strict-uri-encode/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/strict-uri-encode.js")).href);
      await (function embeddedStrictUriEncode(embedded) {
    assert.equal(embedded.strictUriEncode("a b!"), "a%20b%21");
    assert.equal(embedded.default, embedded.strictUriEncode);
    assert.equal(embedded.STRICT_URI_ENCODE_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
