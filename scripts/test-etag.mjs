#!/usr/bin/env node
/* R-627: whole MIT jshttp/etag v2.0.0 vendor tree plus published dist,
   separate Node-only adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/etag.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/etag/dist/index.js")).href);
const { etag } = adapter;

const PIN = "ea49ad3e60e0642954d277f88d9db018038717bc";
const LICENSE_SHA = "a7996721249a136fbcfc1c201bcb5f414f38a701d4a24f28abe65e16cfcce813";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "2d594273adbcfa058a5dec777d834210dfeb317de57d8b1a672dcfa0a327e1d0",
  "package.json": "3e9d8ccd4ec4d7ac0ac218898b76876a6b36091bc1856c7c16f1132fe5706f22",
  "dist/index.d.ts": "a6e226e6d677d8f1181d898e5b923f8ab747666dde583ab55c8fd3cdb3b3b9b2",
  "dist/index.js": "c7a1c45b97c14377a01ee74072694e901bb0fcb8cfaece4fa70a1d9b324ec9c0",
  "dist/index.js.map": "60d275625bb544e139201545db6d425f7b9781f61092e5db9a69f9cc75e8f20b",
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

function nodeEtag(body) {
  const bytes = typeof body === "string" ? Buffer.from(body, "utf8") : Buffer.from(body);
  if (bytes.length === 0) return '"0~47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU"';
  const digest = createHash("sha256").update(bytes).digest("base64url");
  return `"${bytes.length.toString(32)}~${digest}"`;
}

test("R-627 vendor: whole pinned MIT etag repo plus published dist, licence, notices and provenance", () => {
  assert.equal(exists("vendor/etag/LICENSE"), true);
  assert.equal(sha256(read("vendor/etag/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/etag/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "etag");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jshttp/etag");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 18);
  assert.equal(entry.bytes, 156032);
  for (const expected of ["src/index.ts", "src/index.spec.ts", "dist/index.js", "dist/index.js.map", "package.json", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/index.js": "0".repeat(64) } } }), [
    "vendor/etag/dist/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/etag/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "etag");
  assert.ok(licence);
  assert.equal(licence.name, "etag 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jshttp/etag/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/etag/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /etag 2\.0\.0/);
  assert.equal(adapter.ETAG_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.ETAG_PROVENANCE.commit, PIN);
  assert.equal(adapter.ETAG_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ETAG_PROVENANCE.nested, {});
});

test("R-627 upstream pin: MIT licence, zero deps/peers/optional, upstream prepare hook and no install hook", () => {
  const upstream = JSON.parse(read("vendor/etag/package.json"));
  assert.equal(upstream.name, "etag");
  assert.equal(upstream.version, "2.0.0");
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

test("R-627 adapter: fixed strong/weak tags, stats, views, oversize and exact parity with raw vendor", () => {
  assert.equal(etag(""), '"0~47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU"');
  assert.equal(etag("", { weak: true }), 'W/"0~47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU"');
  assert.equal(etag("hello"), nodeEtag("hello"));
  assert.equal(etag("hello"), '"5~LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ"');
  assert.equal(etag("hello", { weak: true }), 'W/"5~LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ"');
  assert.equal(etag(Buffer.from("hello")), etag("hello"));
  assert.equal(etag(new Uint8Array([0, 255, 1])), nodeEtag(new Uint8Array([0, 255, 1])));
  const atBoundary = "a".repeat(100 * 1024);
  const aboveBoundary = "a".repeat(100 * 1024 + 1);
  assert.equal(etag(atBoundary), nodeEtag(atBoundary));
  assert.equal(etag(aboveBoundary), nodeEtag(aboveBoundary));
  const stats = { ctime: new Date(0), mtime: new Date(1_700_000_000_123), ino: 7, size: 12345 };
  const statTag = `"${(12345).toString(32)}~${(1_700_000_000_123).toString(32)}"`;
  assert.equal(etag(stats), `W/${statTag}`);
  assert.equal(etag(stats), raw.etag(stats));
  assert.equal(etag(stats, { weak: false }), statTag);
  assert.equal(etag({ ...stats, size: 12345n, ino: 7n }), `W/${statTag}`);
  assert.equal(etag({ ...stats, mtime: new Date(-1) }), `W/"${(12345).toString(32)}~${(-1).toString(32)}"`);
  assert.equal(etag({ ...stats, mtime: { getTime: () => 1.5 } }), `W/"${(12345).toString(32)}~${(1.5).toString(32)}"`);
  assert.equal(etag(stats, { weak: "yes" }), `W/${statTag}`);
});

test("R-627 property: 250 seeded inputs match raw vendor and SHA-256 size-tag invariants", () => {
  const random = seeded(627);
  for (let i = 0; i < 250; i += 1) {
    const length = Math.floor(random() * 200);
    const bytes = new Uint8Array(length);
    for (let j = 0; j < length; j += 1) bytes[j] = Math.floor(random() * 256);
    const asString = Buffer.from(bytes).toString("utf8");
    for (const entity of [bytes, asString]) {
      for (const options of [undefined, { weak: true }, { weak: false }]) {
        const actual = etag(entity, options);
        assert.equal(actual, raw.etag(entity, options));
        const strong = nodeEtag(typeof entity === "string" ? entity : new Uint8Array(entity));
        const weak = options?.weak === true || (options?.weak === undefined && false);
        assert.equal(actual, weak ? `W/${strong}` : strong);
      }
    }
    const size = Math.floor(random() * 2 ** 32);
    const mtime = Math.floor((random() - 0.5) * 8.64e15);
    const stats = { ctime: new Date(0), mtime: new Date(mtime), ino: 1, size };
    const actual = etag(stats);
    assert.equal(actual, raw.etag(stats));
    assert.match(actual, /^W\/"[0-9a-v]+~-?[0-9a-z.]+"$/);
  }
});

test("R-627 call-site evaluation: no production ETag generation or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/etag.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/etag|src\/etag\.js|["']ETag["']|setHeader\(["']ETag/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript generates ETag headers");
  assert.match(read("docs/absorb-etag.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-etag.md"), /nothing can be safely halved/);
});

test("R-627 Node boundary: adapter and dist use Node built-ins and docs make no browser claim", () => {
  assert.match(read("vendor/etag/dist/index.js"), /from "node:buffer"/);
  assert.match(read("vendor/etag/dist/index.js"), /from "node:crypto"/);
  assert.match(read("packages/avante-engine-sdk/src/etag.js"), /Node-only adapter/);
  assert.match(read("docs/absorb-etag.md"), /Node-only and is not browser-safe/);
  assert.match(read("docs/absorb-etag.md"), /no browser build or run was made/);
});

test("R-627 embedded mirror: adapter and vendor ESM generate ETags outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-etag-embedded-"));
  try {
    const manifest = build({ out, revision: "r627-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/etag.js", "vendor/etag/dist/index.js", "vendor/etag/package.json",
      "vendor/etag/LICENSE", "vendor/etag/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/etag.js")).href);
      assert.equal(embedded.etag("hello"), '"5~LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ"');
      assert.equal(embedded.etag(""), '"0~47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU"');
      assert.equal(embedded.ETAG_PROVENANCE.version, "2.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
