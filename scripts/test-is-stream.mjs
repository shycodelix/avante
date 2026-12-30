#!/usr/bin/env node
/* R-648: whole MIT sindresorhus/is-stream v4.0.1 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Stream from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-stream.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-stream/index.js")).href);
const { isStream, isWritableStream, isReadableStream, isDuplexStream, isTransformStream } = adapter;

const PIN = "0868e196b222faa5e4b58c86c5bc6c480a94a966";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "cb395471e8634d329a30c6cc34191c4938f6fdfeee7ef459a3b171882f1f7ffc",
  "package.json": "fc7c9b9a57fbe9f4553d969cce8829a91c6f288f593855abacf5b2f2ad2deeb2",
  "index.js": "954118ba7edb18fab0a2cf0f075e27470b2a5638ed6e14462a899bfafd912c41",
  "index.d.ts": "af3b1b4a00b5e4e190b0585b239d9589c86fcb3a6c464c9fb9b387d9bc8ae481",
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

function expectStream(stream, { checkOpen = true } = {}) {
  return stream !== null
    && typeof stream === "object"
    && (stream.writable || stream.readable || !checkOpen || (stream.writable === undefined && stream.readable === undefined))
    && typeof stream.pipe === "function";
}

function expectWritable(stream, { checkOpen = true } = {}) {
  return expectStream(stream, { checkOpen })
    && (stream.writable || !checkOpen)
    && typeof stream.write === "function"
    && typeof stream.end === "function"
    && typeof stream.writable === "boolean"
    && typeof stream.writableObjectMode === "boolean"
    && typeof stream.destroy === "function"
    && typeof stream.destroyed === "boolean";
}

function expectReadable(stream, { checkOpen = true } = {}) {
  return expectStream(stream, { checkOpen })
    && (stream.readable || !checkOpen)
    && typeof stream.read === "function"
    && typeof stream.readable === "boolean"
    && typeof stream.readableObjectMode === "boolean"
    && typeof stream.destroy === "function"
    && typeof stream.destroyed === "boolean";
}

test("R-648 vendor: whole pinned MIT is-stream repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/is-stream/license"), true);
  assert.equal(sha256(read("vendor/is-stream/license")), LICENSE_SHA);
  assert.match(read("vendor/is-stream/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-stream");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-stream");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 17892);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-stream/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/is-stream/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-stream");
  assert.ok(licence);
  assert.equal(licence.name, "is-stream 4.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-stream/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-stream/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-stream 4\.0\.1/);
  assert.equal(adapter.IS_STREAM_PROVENANCE.version, "4.0.1");
  assert.equal(adapter.IS_STREAM_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_STREAM_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_STREAM_PROVENANCE.nested, {});
  for (const name of ["isStream", "isWritableStream", "isReadableStream", "isDuplexStream", "isTransformStream"]) {
    assert.equal(adapter[name], raw[name], `${name} is the raw vendored function`);
  }
});

test("R-648 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/is-stream/package.json"));
  assert.equal(upstream.name, "is-stream");
  assert.equal(upstream.version, "4.0.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-648 adapter: fixed Node stream and structural behavior", () => {
  const readable = new Stream.Readable({ read() {} });
  const writable = new Stream.Writable({ write(chunk, encoding, callback) { callback(); } });
  const duplex = new Stream.Duplex({ read() {}, write(chunk, encoding, callback) { callback(); } });
  const transform = new Stream.Transform({ transform(chunk, encoding, callback) { callback(null, chunk); } });
  const passThrough = new Stream.PassThrough();
  for (const value of [readable, writable, duplex, transform, passThrough]) assert.equal(isStream(value), true, value.constructor.name);
  for (const value of [{}, null, undefined, "", 0, [], () => {}]) assert.equal(isStream(value), false, String(value));

  for (const value of [writable, duplex, transform, passThrough]) assert.equal(isWritableStream(value), true, value.constructor.name);
  for (const value of [readable, new Stream.Stream(), {}, null, undefined]) assert.equal(isWritableStream(value), false, String(value));
  for (const value of [readable, duplex, transform, passThrough]) assert.equal(isReadableStream(value), true, value.constructor.name);
  for (const value of [writable, new Stream.Stream(), {}, null, undefined]) assert.equal(isReadableStream(value), false, String(value));
  for (const value of [duplex, transform, passThrough]) assert.equal(isDuplexStream(value), true, value.constructor.name);
  for (const value of [readable, writable, new Stream.Stream()]) assert.equal(isDuplexStream(value), false, value.constructor.name);
  for (const value of [transform, passThrough]) assert.equal(isTransformStream(value), true, value.constructor.name);
  for (const value of [duplex, readable, writable]) assert.equal(isTransformStream(value), false, value.constructor.name);

  const closed = { writable: false, readable: false, pipe() {} };
  assert.equal(isStream(closed), false);
  assert.equal(isStream(closed, { checkOpen: false }), true);
  const closedWritable = { writable: false, readable: false, pipe() {}, write() {}, end() {}, writableObjectMode: false, destroy() {}, destroyed: true };
  assert.equal(isWritableStream(closedWritable), false);
  assert.equal(isWritableStream(closedWritable, { checkOpen: false }), true);

  const plain = { writable: true, readable: true, pipe() {}, write() {}, end() {}, read() {}, writableObjectMode: false, readableObjectMode: false, destroy() {}, destroyed: false, _transform() {} };
  assert.equal(isTransformStream(plain), true);
  delete plain._transform;
  assert.equal(isDuplexStream(plain), true);
  assert.equal(isTransformStream(plain), false);
});

test("R-648 property: 400 seeded inputs match raw vendor and predicate formulas", () => {
  const random = seeded(648);
  const picks = [undefined, false, true, () => {}, false, "x"];
  for (let i = 0; i < 400; i += 1) {
    const mode = Math.floor(random() * 5);
    let value;
    if (mode === 0) {
      value = [null, undefined, 0, 1, "", "stream", [], {}, /x/, () => {}][Math.floor(random() * 10)];
    } else if (mode === 1) {
      value = {};
      for (const key of ["writable", "readable", "pipe", "write", "end", "writableObjectMode", "readableObjectMode", "destroy", "destroyed", "_transform"]) {
        if (random() < 0.75) value[key] = picks[Math.floor(random() * picks.length)];
      }
    } else if (mode === 2) {
      value = new Stream.PassThrough();
    } else if (mode === 3) {
      value = random() < 0.5 ? new Stream.Readable({ read() {} }) : new Stream.Writable({ write(c, e, cb) { cb(); } });
    } else {
      value = { writable: random() < 0.5, readable: random() < 0.5, pipe: random() < 0.8 ? () => {} : undefined, _transform: random() < 0.5 ? () => {} : undefined };
    }
    const checkOpen = random() < 0.7;
    const options = { checkOpen };
    const actual = {
      stream: isStream(value, options),
      writable: isWritableStream(value, options),
      readable: isReadableStream(value, options),
      duplex: isDuplexStream(value, options),
      transform: isTransformStream(value, options),
    };
    const expected = {
      stream: raw.isStream(value, options),
      writable: raw.isWritableStream(value, options),
      readable: raw.isReadableStream(value, options),
      duplex: raw.isDuplexStream(value, options),
      transform: raw.isTransformStream(value, options),
    };
    assert.deepEqual(actual, expected, `raw parity for case ${i}`);
    assert.equal(actual.stream, expectStream(value, options), `isStream invariant for case ${i}`);
    assert.equal(actual.writable, expectWritable(value, options), `isWritableStream invariant for case ${i}`);
    assert.equal(actual.readable, expectReadable(value, options), `isReadableStream invariant for case ${i}`);
    assert.equal(actual.duplex, actual.writable && actual.readable, `duplex is writable and readable for case ${i}`);
    assert.equal(actual.transform, actual.duplex && typeof value?._transform === "function", `transform invariant for case ${i}`);
    if (value === null || (typeof value !== "object")) {
      assert.equal(actual.stream, false);
      assert.equal(actual.writable, false);
      assert.equal(actual.readable, false);
      assert.equal(actual.duplex, false);
      assert.equal(actual.transform, false);
    }
  }
});

test("R-648 call-site evaluation: no production is-stream adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-stream.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-stream|src\/is-stream\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-stream.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-is-stream.md"), /nothing can be safely halved/);
});

test("R-648 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/is-stream.js", "vendor/is-stream/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/is-stream/index.js"), /export function isStream/);
  assert.match(read("docs/absorb-is-stream.md"), /No browser build or browser run was made here/);
});

test("R-648 embedded mirror: adapter checks streams outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-stream-embedded-"));
  try {
    const manifest = build({ out, revision: "r648-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-stream.js", "vendor/is-stream/index.js", "vendor/is-stream/package.json",
      "vendor/is-stream/license", "vendor/is-stream/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-stream.js")).href);
      for (const yes of [new Stream.Readable({ read() {} }), new Stream.Writable({ write(c, e, cb) { cb(); } }), new Stream.PassThrough(), { writable: true, pipe() {} }, { pipe() {} }]) {
        assert.equal(embedded.isStream(yes), true);
      }
      assert.equal(embedded.isStream(null), false);
      assert.equal(embedded.isWritableStream(new Stream.Writable({ write(c, e, cb) { cb(); } })), true);
      assert.equal(embedded.isReadableStream(new Stream.Readable({ read() {} })), true);
      assert.equal(embedded.isDuplexStream(new Stream.PassThrough()), true);
      assert.equal(embedded.isTransformStream(new Stream.PassThrough()), true);
      assert.equal(embedded.isTransformStream(new Stream.Duplex({ read() {}, write(c, e, cb) { cb(); } })), false);
      assert.equal(embedded.IS_STREAM_PROVENANCE.version, "4.0.1");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
