#!/usr/bin/env node
/* R-728: whole ISC npm/wrappy 1.0.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/wrappy.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/wrappy/wrappy.js")).href)).default;
const { wrappy } = adapter;

const PIN = "71d91b6dc5bdeac37e218c2cf03f9ab55b60d214";
const LICENSE_SHA = "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "0d2537e86a9e5ae85d8e53910d779895179035c9daa35555874ec19f1225c224",
  "package.json": "712ac9c4c3cef8bc79f42cf6075ff18551f4cb768f35158214fd643853ad7abc",
  "wrappy.js": "153453c4d84a3c2f13589c37055a7daff61d48475dcce554f7eedad15fc7b3e5",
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

function modelWrap(fn) {
  return function (...args) {
    const ret = fn.apply(this, args);
    const cb = args[args.length - 1];
    if (typeof ret === "function" && ret !== cb) {
      for (const key of Object.keys(cb)) ret[key] = cb[key];
    }
    return ret;
  };
}

function scenario(wrapFn, kind, i) {
  const cb = function () {};
  cb.alpha = `a${i}`;
  cb.beta = i;
  const before = JSON.stringify({ alpha: cb.alpha, beta: cb.beta });
  const calls = [];
  let inner;
  const fn = function (x, y, z) {
    calls.push({ thisId: this ? this.id : null, args: [x, y, z] });
    if (kind === 0) {
      inner = function inner() {};
      inner.id = "inner";
      return inner;
    }
    if (kind === 1) return cb;
    return { sum: x + y };
  };
  const wrapped = wrapFn(fn);
  const ctx = { id: i };
  const ret = wrapped.call(ctx, 1, 2, cb);
  const after = JSON.stringify({ alpha: cb.alpha, beta: cb.beta });
  return {
    distinct: wrapped !== fn,
    thisId: calls[0].thisId,
    args: [calls[0].args[0], calls[0].args[1], calls[0].args[2] === cb],
    kind,
    retType: typeof ret,
    retSameCb: ret === cb,
    retAlpha: typeof ret === "function" ? ret.alpha : null,
    retBeta: typeof ret === "function" ? ret.beta : null,
    retSum: ret && typeof ret === "object" && "sum" in ret ? ret.sum : null,
    cbBefore: before,
    cbAfter: after,
  };
}

test("R-728 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/wrappy/LICENSE"), true);
  assert.equal(sha256(read("vendor/wrappy/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/wrappy/LICENSE"), /ISC License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "wrappy");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/npm/wrappy");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.0.2");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 8);
  assert.equal(entry.bytes, 4903);
  for (const expected of ["wrappy.js", "package.json", "README.md", "LICENSE", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/wrappy/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "wrappy.js": "0".repeat(64) } } }), [
    "vendor/wrappy/wrappy.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "wrappy");
  assert.ok(licence);
  assert.equal(licence.name, "wrappy 1.0.2");
  assert.equal(licence.licence, "ISC");
  assert.equal(licence.licenceUrl, `https://github.com/npm/wrappy/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/wrappy/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /wrappy 1\.0\.2/);
  assert.equal(adapter.WRAPPY_PROVENANCE.version, "1.0.2");
  assert.equal(adapter.WRAPPY_PROVENANCE.commit, PIN);
  assert.equal(adapter.WRAPPY_PROVENANCE.licence, "ISC");
  assert.deepEqual(adapter.WRAPPY_PROVENANCE.nested, {});
  assert.equal(adapter.default, wrappy);
  assert.equal(wrappy, raw);
});

test("R-728 upstream pin: ISC licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/wrappy/package.json"));
  assert.equal(upstream.name, "wrappy");
  assert.equal(upstream.version, "1.0.2");
  assert.equal(upstream.license, "ISC");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-728 adapter: fixed forwarding, return value, property copy and reuse", () => {
  const seen = [];
  const cb = function () {};
  cb.extra = 42;
  const inner = function inner() {};
  inner.keep = "yes";
  const fn = function (a, b) {
    seen.push([this, a, b]);
    inner.extra = cb.extra;
    return inner;
  };
  const wrapped = wrappy(fn);
  assert.notEqual(wrapped, fn);
  const ctx = { name: "ctx" };
  const result = wrapped.call(ctx, 1, cb);
  assert.deepEqual(seen[0], [ctx, 1, cb]);
  assert.equal(result, inner);
  assert.equal(result.keep, "yes");
  assert.equal(result.extra, 42);
  assert.equal(cb.extra, 42);
  const other = {};
  const returnsObject = wrappy(function () { return other; });
  const obj = returnsObject.call(null, cb);
  assert.equal(obj, other);
  assert.equal(obj.extra, undefined);
  const returnsCb = wrappy(function () { return cb; });
  assert.equal(returnsCb.call(null, cb), cb);
  let count = 0;
  const counted = wrappy(function (n) { count += n; return count; });
  assert.equal(counted(2), 2);
  assert.equal(counted(3), 5);
});

test("R-728 property: 400 seeded wrapping cases match raw vendor and explicit model", () => {
  const random = seeded(728);
  for (let i = 0; i < 400; i += 1) {
    const kind = Math.floor(random() * 3);
    assert.deepEqual(scenario(wrappy, kind, i), scenario(raw, kind, i), `raw parity ${i}`);
    assert.deepEqual(scenario(wrappy, kind, i), scenario(modelWrap, kind, i), `model parity ${i}`);
  }
});

test("R-728 call-site evaluation: no production wrappy adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/wrappy.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/wrappy|src\/wrappy\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-wrappy.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-wrappy.md"), /nothing can\s+be safely halved/);
});

test("R-728 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/wrappy/wrappy.js");
  assert.match(vendor, /module\.exports = wrappy/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/wrappy.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/wrappy\/wrappy\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-wrappy.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-wrappy.md"), /No browser\s+run was made/);
});

test("R-728 embedded mirror: adapter and vendor wrap callbacks outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-wrappy-embedded-"));
  try {
    const manifest = build({ out, revision: "r728-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/wrappy.js", "vendor/wrappy/wrappy.js",
      "vendor/wrappy/package.json", "vendor/wrappy/LICENSE",
      "vendor/wrappy/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/wrappy.js")).href);
      const cb = function () {};
      cb.tag = "ok";
      const wrapped = embedded.wrappy(function () { return function () {}; });
      const result = wrapped(cb);
      assert.equal(result.tag, "ok");
      assert.equal(embedded.default, embedded.wrappy);
      assert.equal(embedded.WRAPPY_PROVENANCE.version, "1.0.2");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
