#!/usr/bin/env node
/* R-647: whole MIT sindresorhus/path-key v4.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/path-key.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/path-key/index.js")).href);
const { pathKey } = adapter;

const PIN = "d5ad08865acad539d2d64655f14987a7ad764451";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "660e4f40571e04bd4d27cbccd81c94bca17a676a6c2c45f7439ae0f53bd84376",
  "package.json": "6c6eb2e18c111ac4735c9688c0860a4498c2579cdd9fedd62ba3bec5cb228aa4",
  "index.js": "c69f58e86f7e91412ad3e78d534498a05579d3cd4ff01e7b4e83989a05853b15",
  "index.d.ts": "8ba0a92751492bbcb0335bd3debbbc2259a0279bc7bcb01b0d64220265d14c7f",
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

function invariant(env, platform) {
  if (platform !== "win32") return "PATH";
  return Object.keys(env).reverse().find((key) => key.toUpperCase() === "PATH") || "Path";
}

test("R-647 vendor: whole pinned MIT path-key repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/path-key/license"), true);
  assert.equal(sha256(read("vendor/path-key/license")), LICENSE_SHA);
  assert.match(read("vendor/path-key/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "path-key");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/path-key");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 6340);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/path-key/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/path-key/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "path-key");
  assert.ok(licence);
  assert.equal(licence.name, "path-key 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/path-key/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/path-key/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /path-key 4\.0\.0/);
  assert.equal(adapter.PATH_KEY_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.PATH_KEY_PROVENANCE.commit, PIN);
  assert.equal(adapter.PATH_KEY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.PATH_KEY_PROVENANCE.nested, {});
  assert.equal(adapter.default, pathKey);
});

test("R-647 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/path-key/package.json"));
  assert.equal(upstream.name, "path-key");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-647 adapter: fixed PATH key selection and option behavior", () => {
  assert.equal(pathKey().toUpperCase(), "PATH");
  assert.equal(pathKey({ env: { PATH: "" } }), "PATH");
  assert.equal(pathKey({ env: { Path: "" }, platform: "win32" }), "Path");
  assert.equal(pathKey({ env: {}, platform: "darwin" }), "PATH");
  assert.equal(pathKey({ env: {}, platform: "win32" }), "Path");
  assert.equal(pathKey({ env: { Path: "", PATH: "" }, platform: "win32" }), "PATH");
  assert.equal(pathKey({ env: { PATH: "", Path: "" }, platform: "win32" }), "Path");
  assert.equal(pathKey({ env: { PaTh: "x" }, platform: "win32" }), "PaTh");
  assert.equal(pathKey({ env: { path: "x", pAtH: "y", PATH: "z" }, platform: "win32" }), "PATH");
  assert.equal(pathKey({ env: { PATH: "z", pAtH: "y", path: "x" }, platform: "win32" }), "path");
  assert.equal(pathKey({ env: { PATH: "" }, platform: "linux" }), "PATH");
  assert.equal(pathKey({ env: Object.create(null), platform: "win32" }), "Path");
  const env = { Path: "", PATH: "" };
  pathKey({ env, platform: "win32" });
  assert.deepEqual(env, { Path: "", PATH: "" }, "caller env is not mutated");
  assert.equal(pathKey({ env: { PATH: "x" }, platform: "win32" }), raw.default({ env: { PATH: "x" }, platform: "win32" }));
});

test("R-647 property: 400 seeded inputs match raw vendor and reverse-scan invariant", () => {
  const random = seeded(647);
  const platforms = ["win32", "win32", "win32", "darwin", "linux", "freebsd", "", "WIN32", "Win32"];
  const keyChoices = ["PATH", "Path", "path", "PaTh", "pAtH", "Path2", "HOME", "PATHEXT", " path", "PATH "];
  for (let i = 0; i < 400; i += 1) {
    const platform = platforms[Math.floor(random() * platforms.length)];
    const env = {};
    const count = Math.floor(random() * 7);
    for (let j = 0; j < count; j += 1) {
      const key = keyChoices[Math.floor(random() * keyChoices.length)];
      env[key] = random() < 0.5 ? "" : `v${j}`;
    }
    const snapshot = { ...env };
    const options = random() < 0.5 ? { env, platform } : { platform, env };
    const actual = pathKey(options);
    const expected = raw.default(options);
    assert.equal(actual, expected, `raw parity for ${JSON.stringify(options)}`);
    assert.equal(actual, invariant(env, platform), `invariant for ${JSON.stringify(options)}`);
    if (platform !== "win32") assert.equal(actual, "PATH");
    else assert.equal(typeof actual, "string");
    assert.deepEqual(env, snapshot, "env unchanged");
    assert.equal(Object.keys(env).length, Object.keys(snapshot).length);
  }
});

test("R-647 call-site evaluation: no production path-key adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/path-key.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/path-key|src\/path-key\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-path-key.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-path-key.md"), /nothing can be safely halved/);
});

test("R-647 Node-only boundary: defaults read Node process globals, no browser safety claim", () => {
  const vendor = read("vendor/path-key/index.js");
  assert.match(vendor, /process\.env/);
  assert.match(vendor, /process\.platform/);
  assert.match(read("docs/absorb-path-key.md"), /Node-only/);
  assert.match(read("docs/absorb-path-key.md"), /Browser safety is not claimed/);
});

test("R-647 embedded mirror: adapter selects PATH keys outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-path-key-embedded-"));
  try {
    const manifest = build({ out, revision: "r647-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/path-key.js", "vendor/path-key/index.js", "vendor/path-key/package.json",
      "vendor/path-key/license", "vendor/path-key/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/path-key.js")).href);
      assert.equal(embedded.pathKey({ env: { Path: "" }, platform: "win32" }), "Path");
      assert.equal(embedded.pathKey({ env: { PATH: "", Path: "" }, platform: "win32" }), "Path");
      assert.equal(embedded.pathKey({ env: { Path: "", PATH: "" }, platform: "win32" }), "PATH");
      assert.equal(embedded.pathKey({ env: {}, platform: "darwin" }), "PATH");
      assert.equal(embedded.pathKey().toUpperCase(), "PATH");
      assert.equal(embedded.PATH_KEY_PROVENANCE.version, "4.0.0");
      assert.equal(embedded.default, embedded.pathKey);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
