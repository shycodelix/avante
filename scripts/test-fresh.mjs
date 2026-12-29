#!/usr/bin/env node
/* R-628: whole MIT jshttp/fresh v3.0.0 vendor tree plus published dist,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/fresh.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/fresh/dist/index.js")).href);
const { fresh, preconditionFailed, allowsRange } = adapter;

const PIN = "388c73ea2bfd40a5d4a9c367f37445b9885e92a6";
const LICENSE_SHA = "a0ec0dab16b3666f24950f86d257930ac2ad475557b4bfe245620e0817d8a45d";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "b8eb2cad2da874161a96105cc4916e934d2f4f4a81f1dcaf813c0c33482e41be",
  "package.json": "e71261d972289e72e7f6ad63ebc5ebb6cb445e48c19dfd9366c500adc1a9070a",
  "dist/index.d.ts": "4cc78376011340550285338182512eeea02d261271719457ce1c0fb9cbdb07ee",
  "dist/index.js": "1b5ffb5fa8aaa08a26319cf9924230cd543f1cda6050d19a22d3e14e37211e9f",
  "dist/index.js.map": "37a5bb96b2238d63b27f045cf92132eecb6ae830f8fb34978fd1caf991de3668",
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

const res = (values) => ({ getHeader: (name) => values[name.toLowerCase()] });

test("R-628 vendor: whole pinned MIT fresh repo plus published dist, licence, notices and provenance", () => {
  assert.equal(exists("vendor/fresh/LICENSE"), true);
  assert.equal(sha256(read("vendor/fresh/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/fresh/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "fresh");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jshttp/fresh");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 18);
  assert.equal(entry.bytes, 212763);
  for (const expected of ["src/index.ts", "src/index.spec.ts", "dist/index.js", "dist/index.js.map", "package.json", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/index.js": "0".repeat(64) } } }), [
    "vendor/fresh/dist/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/fresh/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "fresh");
  assert.ok(licence);
  assert.equal(licence.name, "fresh 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jshttp/fresh/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/fresh/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /fresh 3\.0\.0/);
  assert.equal(adapter.FRESH_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.FRESH_PROVENANCE.commit, PIN);
  assert.equal(adapter.FRESH_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FRESH_PROVENANCE.nested, {});
});

test("R-628 upstream pin: MIT licence, zero deps/peers/optional, upstream prepare hook and no install hook", () => {
  const upstream = JSON.parse(read("vendor/fresh/package.json"));
  assert.equal(upstream.name, "fresh");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./dist/index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  assert.equal(upstream.scripts.prepare, "ts-scripts install && npm run build");
  for (const hook of ["preinstall", "install", "postinstall"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-628 adapter: fixed freshness, precondition and range-validator behavior", () => {
  const lm = "Sun, 06 Nov 1994 08:49:37 GMT";
  const older = "Sat, 05 Nov 1994 08:49:37 GMT";
  const newer = "Mon, 07 Nov 1994 08:49:37 GMT";
  assert.equal(fresh({}, res({})), false);
  assert.equal(fresh({ "if-modified-since": lm }, res({ "last-modified": lm })), true);
  assert.equal(fresh({ "if-modified-since": lm }, res({ "last-modified": older })), true);
  assert.equal(fresh({ "if-modified-since": lm }, res({ "last-modified": newer })), false);
  assert.equal(fresh({ "if-modified-since": lm }, res({})), false);
  assert.equal(fresh({ "if-none-match": "*" }, res({})), true);
  assert.equal(fresh({ "if-none-match": '"a"' }, res({ etag: '"a"' })), true);
  assert.equal(fresh({ "if-none-match": '"b"' }, res({ etag: '"a"' })), false);
  assert.equal(fresh({ "if-none-match": 'W/"a"' }, res({ etag: '"a"' })), true);
  assert.equal(fresh({ "if-none-match": '"a"' }, res({ etag: 'W/"a"' })), true);
  assert.equal(fresh({ "if-none-match": 'W/"a"' }, res({ etag: 'W/"a"' })), true);
  assert.equal(fresh({ "if-none-match": '"x", "a", "y"' }, res({ etag: '"a"' })), true);
  assert.equal(fresh({ "if-none-match": '"a b"' }, res({ etag: '"a b"' })), true);
  assert.equal(fresh({ "if-none-match": "" }, res({ etag: '"a"' })), false);
  assert.equal(fresh({ "if-none-match": '"b"', "if-modified-since": newer }, res({ "last-modified": older, etag: '"a"' })), false);
  assert.equal(fresh({ "if-none-match": ['"a"', '"b"'] }, res({ etag: '"b"' })), true);
  assert.equal(preconditionFailed({}, res({})), false);
  assert.equal(preconditionFailed({ "if-match": "*" }, res({})), false);
  assert.equal(preconditionFailed({ "if-match": '"a"' }, res({ etag: '"a"' })), false);
  assert.equal(preconditionFailed({ "if-match": '"b"' }, res({ etag: '"a"' })), true);
  assert.equal(preconditionFailed({ "if-match": 'W/"a"' }, res({ etag: 'W/"a"' })), true);
  assert.equal(preconditionFailed({ "if-match": '"a"' }, res({ etag: 'W/"a"' })), true);
  assert.equal(preconditionFailed({ "if-unmodified-since": older }, res({ "last-modified": newer })), true);
  assert.equal(preconditionFailed({ "if-unmodified-since": lm }, res({ "last-modified": lm })), false);
  assert.equal(preconditionFailed({ "if-unmodified-since": newer }, res({ "last-modified": older })), false);
  assert.equal(preconditionFailed({ "if-match": '"b"', "if-unmodified-since": newer }, res({ etag: '"a"', "last-modified": older })), true);
  assert.equal(allowsRange({}, res({})), true);
  assert.equal(allowsRange({ "if-range": null }, res({})), true);
  assert.equal(allowsRange({ "if-range": '"a"' }, res({ etag: '"a"' })), true);
  assert.equal(allowsRange({ "if-range": '"a"' }, res({ etag: 'W/"a"' })), false);
  assert.equal(allowsRange({ "if-range": 'W/"a"' }, res({ etag: 'W/"a"' })), false);
  assert.equal(allowsRange({ "if-range": lm }, res({ "last-modified": lm })), false);
  assert.equal(allowsRange({ "if-range": lm }, res({ "last-modified": lm }), { lastModifiedIsStrong: true }), true);
  assert.equal(allowsRange({ "if-range": older }, res({ "last-modified": lm }), { lastModifiedIsStrong: true }), false);
  assert.equal(allowsRange({ "if-range": '"a" x' }, res({ etag: '"a" x' })), false);
  assert.equal(fresh({ "if-modified-since": "Sunday, 06-Nov-94 08:49:37 GMT" }, res({ "last-modified": lm })), raw.fresh({ "if-modified-since": "Sunday, 06-Nov-94 08:49:37 GMT" }, res({ "last-modified": lm })));
  assert.equal(fresh({ "if-modified-since": "not a date" }, res({ "last-modified": lm })), false);
});

test("R-628 property: 300 seeded conditional checks match raw vendor output and invariants", () => {
  const random = seeded(628);
  const tags = ['"a"', '"b"', 'W/"a"', 'W/"b"', '"a b"', '"0~x"', "*", ""];
  const dates = [
    "Sun, 06 Nov 1994 08:49:37 GMT",
    "Mon, 07 Nov 1994 08:49:37 GMT",
    "Sun, 06 Nov 1994 08:49:36 GMT",
    "Sun Nov  6 08:49:37 1994",
    "Sunday, 06-Nov-94 08:49:37 GMT",
    "bad",
  ];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 300; i += 1) {
    const headers = {};
    const fields = { "if-none-match": pick(tags), "if-modified-since": pick(dates), "if-match": pick(tags), "if-unmodified-since": pick(dates), "if-range": random() < 0.2 ? pick(dates) : pick(tags) };
    for (const [name, value] of Object.entries(fields)) if (random() < 0.6) headers[name] = value;
    const r = res({ etag: pick(tags), "last-modified": pick(dates) });
    assert.equal(fresh(headers, r), raw.fresh(headers, r));
    assert.equal(preconditionFailed(headers, r), raw.preconditionFailed(headers, r));
    const options = random() < 0.3 ? { lastModifiedIsStrong: true } : undefined;
    assert.equal(allowsRange(headers, r, options), raw.allowsRange(headers, r, options));
    if (headers["if-none-match"] === "*") assert.equal(fresh(headers, r), true);
    if (headers["if-none-match"] === "") assert.equal(fresh(headers, r), false);
    if (headers["if-match"] === "*") assert.equal(preconditionFailed(headers, r), false);
  }
});

test("R-628 call-site evaluation: no production conditional-header helper or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/fresh.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/fresh|src\/fresh\.js|preconditionFailed|allowsRange|["']if-none-match["']|["']if-modified-since["']/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript checks conditional request headers");
  assert.match(read("docs/absorb-fresh.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-fresh.md"), /nothing can be safely halved/);
});

test("R-628 browser boundary: adapter and published dist runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/fresh.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/fresh/dist/index.js").replace(/^\/\/# sourceMappingURL=.*$/gm, "");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export\s+function\s+fresh/);
  assert.match(read("docs/absorb-fresh.md"), /No browser build or browser run was made\s+here/);
});

test("R-628 embedded mirror: adapter and vendor ESM check freshness outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-fresh-embedded-"));
  try {
    const manifest = build({ out, revision: "r628-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/fresh.js", "vendor/fresh/dist/index.js", "vendor/fresh/package.json",
      "vendor/fresh/LICENSE", "vendor/fresh/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/fresh.js")).href);
      assert.equal(embedded.fresh({ "if-none-match": '"a"' }, res({ etag: '"a"' })), true);
      assert.equal(embedded.fresh({}, res({})), false);
      assert.equal(embedded.FRESH_PROVENANCE.version, "3.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
