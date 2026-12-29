#!/usr/bin/env node
/* R-608: whole ISC isaacs/minimatch v9.0.9 vendor tree, nested MIT runtime
   deps, separate adapter, call-site evaluation, seeded parity invariants,
   published-file preservation and embedded mirror proof. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo, vendorRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/minimatch.js")).href);
const esm = await import(pathToFileURL(join(ROOT, "vendor/minimatch/dist/esm/index.js")).href);

const PIN = "8a10e473e2e0ff03c2d4de308f257093af2bce21";
const LICENSE_SHA = "d11323827fa4edeaafc437cc5b91b6971b335f0127efeeb42bf5122fe8657e8f";
const BRACE_PIN = "a3efcee659ef0fb381e2b50d759c720900580a15";
const BRACE_LICENSE_SHA = "68f12f6e2c33688699249c01d8f9623c534da20aa71989c57b061b7bc1676d14";
const BALANCED_PIN = "c7412e09b95d6ad97fd1e2996f6adca7626a9ae8";
const BALANCED_LICENSE_SHA = "a1bd5deadb6a06dd74efa852c1b8b23f63b67f2214fbe9c8bd591da51da69268";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-608 vendor: whole pinned ISC minimatch, nested MIT deps, provenance, registry, licences and notices", () => {
  assert.equal(exists("vendor/minimatch/LICENSE"), true);
  assert.equal(sha256(read("vendor/minimatch/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/minimatch/LICENSE"), /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "minimatch");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/isaacs/minimatch");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "9.0.9");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 145);
  assert.equal(entry.bytes, 1194154);
  const paths = Object.keys(entry.files);
  assert.equal(paths.filter((path) => path.startsWith("dist/")).length, 50);
  assert.equal(paths.filter((path) => path.startsWith("node_modules/")).length, 36);
  for (const expected of [
    "src/index.ts",
    "test/patterns.js",
    ".tshy/esm.json",
    "dist/esm/index.js",
    "dist/commonjs/index.js",
    "node_modules/brace-expansion/index.js",
    "node_modules/brace-expansion/LICENSE",
    "node_modules/balanced-match/index.js",
    "node_modules/balanced-match/LICENSE.md",
    "AVANTE-PROVENANCE.md",
  ]) assert.ok(paths.includes(expected), `manifest has ${expected}`);
  assert.equal(paths.some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/minimatch/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(read("vendor/minimatch/AVANTE-PROVENANCE.md"), /Licence: ISC/);

  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.minimatch.licence, "ISC");
  assert.deepEqual(byId.minimatch.paths, ["vendor/minimatch/"]);
  assert.equal(byId["brace-expansion"].licence, "MIT");
  assert.deepEqual(byId["brace-expansion"].paths, ["vendor/minimatch/node_modules/brace-expansion/"]);
  assert.equal(byId["balanced-match"].licence, "MIT");
  assert.deepEqual(byId["balanced-match"].paths, ["vendor/minimatch/node_modules/balanced-match/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### minimatch 9\.0\.9/);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### brace-expansion 2\.0\.2/);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### balanced-match 1\.0\.2/);
  assert.match(read("lib/licences.generated.js"), /"id": "minimatch"/);
  assert.match(read("lib/licences.generated.js"), /"id": "brace-expansion"/);
  assert.match(read("lib/licences.generated.js"), /"id": "balanced-match"/);

  assert.equal(sha256(read("vendor/minimatch/node_modules/brace-expansion/LICENSE")), BRACE_LICENSE_SHA);
  assert.equal(sha256(read("vendor/minimatch/node_modules/balanced-match/LICENSE.md")), BALANCED_LICENSE_SHA);
});

test("R-608 upstream pin: ISC minimatch 9.0.9, exact runtime deps, no peers/optional deps, recorded prepare script", () => {
  const pkg = JSON.parse(read("vendor/minimatch/package.json"));
  assert.equal(pkg.name, "minimatch");
  assert.equal(pkg.version, "9.0.9");
  assert.equal(pkg.license, "ISC");
  assert.deepEqual(pkg.dependencies, { "brace-expansion": "^2.0.2" });
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  assert.equal(pkg.exports["."].import.default, "./dist/esm/index.js");
  assert.equal(pkg.exports["."].require.default, "./dist/commonjs/index.js");
  assert.ok(Object.keys(pkg.devDependencies || {}).length > 0, "upstream devDependencies are recorded");
  assert.equal(pkg.scripts.prepare, "tshy", "upstream development prepare script is recorded, not run by the adapter");
  for (const hook of ["preinstall", "install", "postinstall"]) assert.equal(pkg.scripts?.[hook], undefined, `no ${hook} hook`);

  const brace = JSON.parse(read("vendor/minimatch/node_modules/brace-expansion/package.json"));
  assert.equal(brace.name, "brace-expansion");
  assert.equal(brace.version, "2.0.2");
  assert.equal(brace.license, "MIT");
  assert.deepEqual(brace.dependencies, { "balanced-match": "^1.0.0" });
  assert.deepEqual(brace.peerDependencies || {}, {});
  assert.deepEqual(brace.optionalDependencies || {}, {});
  assert.equal(brace.repository.url.includes("brace-expansion"), true);
  assert.equal(BRACE_PIN.length, 40);

  const balanced = JSON.parse(read("vendor/minimatch/node_modules/balanced-match/package.json"));
  assert.equal(balanced.name, "balanced-match");
  assert.equal(balanced.version, "1.0.2");
  assert.equal(balanced.license, "MIT");
  assert.deepEqual(balanced.dependencies || {}, {});
  assert.deepEqual(balanced.peerDependencies || {}, {});
  assert.deepEqual(balanced.optionalDependencies || {}, {});
  assert.equal(balanced.repository.url.includes("balanced-match"), true);
  assert.equal(BALANCED_PIN.length, 40);
  assert.equal(adapter.MINIMATCH_PROVENANCE.version, "9.0.9");
  assert.equal(adapter.MINIMATCH_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.equal(adapter.MINIMATCH_PROVENANCE.runtimeDependencies["brace-expansion"].commit, BRACE_PIN);
  assert.equal(adapter.MINIMATCH_PROVENANCE.runtimeDependencies["balanced-match"].commit, BALANCED_PIN);
});

test("R-608 adapter: minimatch API, brace expansion through nested deps, options and deterministic behaviour", () => {
  assert.equal(adapter.minimatch("src/a.js", "src/*.js"), true);
  assert.equal(adapter.minimatch("src/deep/a.js", "src/*.js"), false);
  assert.equal(adapter.minimatch("src/deep/a.js", "src/**/*.js"), true);
  assert.equal(adapter.minimatch("a1.js", "{a,b}{1..2}.js"), true);
  assert.equal(adapter.minimatch("b2.js", "{a,b}{1..2}.js"), true);
  assert.equal(adapter.minimatch("c1.js", "{a,b}{1..2}.js"), false);
  assert.equal(adapter.minimatch(".hidden.js", "*.js"), false);
  assert.equal(adapter.minimatch(".hidden.js", "*.js", { dot: true }), true);
  assert.equal(adapter.minimatch("A.JS", "*.js", { nocase: true }), true);
  assert.equal(adapter.minimatch("dir/a.js", "*.js", { matchBase: true }), true);
  assert.equal(new adapter.Minimatch("src/**/*.js").match("src/a/b/c.js"), true);
  assert.equal(adapter.makeRe("src/*.js").test("src/a.js"), true);
  const onlyJs = adapter.filter("*.js");
  assert.equal(typeof onlyJs, "function");
  assert.deepEqual(["a.js", "a.txt", "b.js"].filter(onlyJs), ["a.js", "b.js"]);
  assert.deepEqual(adapter.braceExpand("a{b,c}"), ["ab", "ac"]);
  assert.equal(adapter.escape("a*b?c"), "a\\*b\\?c");
  assert.equal(adapter.unescape("a\\*b\\?c"), "a*b?c");
  assert.equal(adapter.default, adapter.minimatch);
  assert.equal(adapter.match(["src/a.js", "src/a.txt"], "src/*.js")[0], "src/a.js");
  assert.equal(typeof adapter.GLOBSTAR, "symbol");
  assert.equal(adapter.GLOBSTAR.description, "globstar **");
  assert.equal(adapter.sep, esm.sep);

  const fixed = [
    ["src/a.js", "src/*.js", {}],
    ["src/a/b.js", "src/**/*.js", {}],
    ["a/b/c.js", "**/c.js", {}],
    ["vendor/foo/bar/baz.js", "vendor/foo/*", {}],
    ["x/y/z.ts", "**/*.{js,ts}", { dot: true }],
    ["A/B.TS", "**/*.ts", { nocase: true }],
    [".env/local", "**/.env/*", { dot: false }],
    ["file1.js", "file[0-9].js", {}],
    ["foo.js", "!(bar).js", {}],
    ["a/b.js", "a/b.js", {}],
  ];
  for (const [path, pattern, options] of fixed) {
    const expected = esm.minimatch(path, pattern, options);
    assert.equal(adapter.minimatch(path, pattern, options), expected, `${path} vs ${pattern}`);
    assert.equal(new adapter.Minimatch(pattern, options).match(path), expected, `${path} vs ${pattern} instance`);
    assert.equal(adapter.minimatch(path, pattern, options), adapter.minimatch(path, pattern, options), "deterministic repeat");
  }
});

test("R-608 property: seeded minimatch paths/patterns equal published ESM vendor and Minimatch instance", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const atoms = ["a", "b", "src", "test", "vendor", "file", "x.js", "y.ts", "foo.bar", ".hidden", "[ab]", "{a,b}", "{1..2}", "?", "**"];
  const generatePattern = () => {
    const count = 1 + Math.floor(rng() * 4);
    const parts = [];
    for (let i = 0; i < count; i += 1) {
      if (i > 0 && rng() < 0.15) parts.push("**");
      parts.push(pick(atoms));
    }
    return parts.join("/");
  };
  const generatePath = () => {
    const count = 1 + Math.floor(rng() * 4);
    return Array.from({ length: count }, () => pick(atoms.filter((atom) => !atom.includes("{") && !atom.includes("[") && !atom.includes("*") && !atom.includes("?")))).join("/");
  };
  let checked = 0;
  for (let round = 0; round < 400; round += 1) {
    const pattern = generatePattern();
    const path = generatePath();
    const options = {};
    if (rng() < 0.25) options.dot = true;
    if (rng() < 0.25) options.nocase = true;
    if (rng() < 0.2) options.matchBase = true;
    const expected = esm.minimatch(path, pattern, options);
    const actual = adapter.minimatch(path, pattern, options);
    assert.equal(actual, expected, `round ${round}: ${path} vs ${pattern} ${JSON.stringify(options)}`);
    assert.equal(new adapter.Minimatch(pattern, options).match(path), expected, `round ${round} instance`);
    assert.equal(adapter.minimatch(path, pattern, options), actual, `round ${round} deterministic`);
    assert.equal(typeof actual, "boolean");
    checked += 1;
  }
  assert.equal(checked, 400);
});

test("R-608 call-site evaluation: 0 release/pin check scripts import minimatch; prefix semantics differ from glob", () => {
  const candidates = [
    ...readdirSync(join(ROOT, "scripts")).filter((name) => /^check-.*\.mjs$/.test(name)).map((name) => `scripts/${name}`),
    "scripts/pin-guard.mjs",
    "scripts/sync-avante.mjs",
    "scripts/test-release.mjs",
    "scripts/passes/engine-pin.mjs",
    "scripts/passes/site-model-pin.mjs",
  ];
  for (const rel of candidates) {
    const text = read(rel);
    assert.doesNotMatch(text, /(?:from\s+["'][^"']*minimatch(?:\.js)?["']|require\(\s*["'][^"']*minimatch(?:\.js)?["'])/, `${rel} must not import minimatch without proved equivalence`);
    assert.doesNotMatch(text, /avante-engine-sdk\/src\/minimatch\.js/, `${rel} does not call the adapter`);
  }
  assert.equal("vendor/foo/bar/baz.js".startsWith("vendor/foo/"), true);
  assert.equal(adapter.minimatch("vendor/foo/bar/baz.js", "vendor/foo/*"), false);
  assert.equal(adapter.minimatch("vendor/foo/bar/baz.js", "vendor/foo/**"), true);
});

test("R-608 published-file preservation: vendorRepo keeps pinned minimatch dist and nested node_modules when source omits them", () => {
  const entry = readRegistry().repos.find((repo) => repo.name === "minimatch");
  const root = mkdtempSync(join(tmpdir(), "avante-minimatch-preserve-"));
  const source = mkdtempSync(join(tmpdir(), "avante-minimatch-source-"));
  try {
    cpSync(join(ROOT, "vendor/minimatch"), join(root, entry.folder), { recursive: true });
    for (const rel of ["LICENSE", "package.json"]) {
      const dest = join(source, rel);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, readFileSync(join(ROOT, "vendor/minimatch", rel)));
    }
    const next = vendorRepo({ root, entry, source });
    assert.deepEqual(next.files, entry.files, "all pinned published and nested dependency files are preserved");
    for (const rel of ["dist/esm/index.js", "dist/commonjs/index.js", "node_modules/brace-expansion/index.js", "node_modules/balanced-match/index.js"]) {
      assert.ok(next.files[rel], `${rel} stays pinned`);
      assert.equal(existsSync(join(root, entry.folder, rel)), true);
    }
    assert.deepEqual(verifyRepo({ root, entry: next }), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(source, { recursive: true, force: true });
  }
});

test("R-608 embedded mirror: adapter, CommonJS runtime, nested deps and licences answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-minimatch-embedded-"));
  try {
    const manifest = build({ out, revision: "r608-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/minimatch.js",
      "vendor/minimatch/dist/commonjs/index.js",
      "vendor/minimatch/node_modules/brace-expansion/index.js",
      "vendor/minimatch/node_modules/balanced-match/index.js",
      "vendor/minimatch/LICENSE",
      "vendor/minimatch/node_modules/brace-expansion/LICENSE",
      "vendor/minimatch/node_modules/balanced-match/LICENSE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/minimatch.js")).href);
      assert.equal(embedded.minimatch("a2.js", "{a,b}{1..2}.js"), true);
      assert.equal(embedded.minimatch("src/deep/a.js", "src/**/*.js"), true);
      assert.equal(embedded.minimatch("vendor/foo/bar/baz.js", "vendor/foo/*"), false);
      assert.equal(embedded.MINIMATCH_PROVENANCE.version, "9.0.9");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
