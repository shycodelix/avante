#!/usr/bin/env node
/* R-619: whole MIT sindresorhus/filenamify v7.0.3 vendor tree with nested MIT
   filename-reserved-regex 4.1.0, separate browser-safe ESM adapter,
   call-site counterexample, seeded sanitization invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/filenamify.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/filenamify/filenamify.js")).href);
const { filenamify } = adapter;

const PIN = "2036ef0f9030294b836499d93cdc6be6e952e84f";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const NESTED_PIN = "46487991020fc94ba03ac908b90306a539247bad";
const FILENAMIFY_PUBLISHED = {
  "filenamify-path.d.ts": "1f58b0b357bda904f3bd35f7916d1041e6865b02d8995aa4f8765e9e564d7698",
  "filenamify-path.js": "d4dcd4e0f4f5423fc6ace251d86b0ed6ba06e55f714b018ec96259d65f92175f",
  "filenamify.d.ts": "57992089f653af33e56ce31510ca3fa0150f78621994644e669d87fa780919cb",
  "filenamify.js": "b453d3293406d42c360a17fa310b4b26688083b28ca9b7a1ca09f02626ce75df",
  "index.d.ts": "3ee59e63f49d3f53eaf5b42f701f80b97ed8fec25ac4fc559d5c996b52c9a72c",
  "index.js": "c93073ace940597e23f92e876dc557d9a56cd2e54843e50a137edf92456b335c",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "2cee76bf4075d49773eae47793247d229fc92fdbfb04e569ff9af5455560bc11",
  "readme.md": "55f2105c6ed4053a03a8efdcf8f2700b98cd612118aa250dbf03bc2ce5d4cd90",
};
const NESTED_PUBLISHED = {
  "index.d.ts": "69677c94dc0b0b31bf428f949e74c5783ac5962adceede6bbb363e11cbb7a3b3",
  "index.js": "52f00f9a6e579d4cc9b32822283670c9ff67c0beed00ab9f4b18c6c59d265766",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "a12b5e746b8068720182f2423df782f554671c8bc628bb96587ce77b348ad5db",
  "readme.md": "8a62bbeda69f24df7bfb9afccbd7666c85f8a2df0cbe200a9425140523762cc1",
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

test("R-619 vendor: whole pinned MIT filenamify plus nested MIT filename-reserved-regex tree, licences and notices", () => {
  assert.equal(exists("vendor/filenamify/license"), true);
  assert.equal(sha256(read("vendor/filenamify/license")), LICENSE_SHA);
  assert.match(read("vendor/filenamify/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "filenamify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/filenamify");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "7.0.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 29);
  assert.equal(entry.bytes, 38921);
  for (const expected of [
    "index.js", "filenamify.js", "filenamify-path.js", "package.json", "test.js",
    "AVANTE-PROVENANCE.md", "node_modules/filename-reserved-regex/license",
    "node_modules/filename-reserved-regex/index.js", "node_modules/filename-reserved-regex/test.js",
  ]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  for (const [path, digest] of Object.entries(FILENAMIFY_PUBLISHED)) {
    assert.equal(entry.files[path], digest, `filenamify ${path} hash in manifest`);
    assert.equal(sha256(read(`vendor/filenamify/${path}`)), digest, `filenamify ${path} hash on disk`);
  }
  for (const [path, digest] of Object.entries(NESTED_PUBLISHED)) {
    const full = `node_modules/filename-reserved-regex/${path}`;
    assert.equal(entry.files[full], digest, `nested ${full} hash in manifest`);
    assert.equal(sha256(read(`vendor/filenamify/${full}`)), digest, `nested ${full} hash on disk`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/") || path.includes("/.git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/filenamify/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(entry.note, new RegExp(`filename-reserved-regex 4\\.1\\.0 at ${NESTED_PIN}`));
  assert.equal(sha256(read("vendor/filenamify/node_modules/filename-reserved-regex/license")), LICENSE_SHA);
  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.filenamify.licence, "MIT");
  assert.deepEqual(byId.filenamify.paths, ["vendor/filenamify/"]);
  assert.equal(byId["filename-reserved-regex"].licence, "MIT");
  assert.deepEqual(byId["filename-reserved-regex"].paths, ["vendor/filenamify/node_modules/filename-reserved-regex/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### filenamify 7\.0\.3/);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### filename-reserved-regex 4\.1\.0/);
  assert.match(read("lib/licences.generated.js"), /"id": "filenamify"/);
  assert.match(read("lib/licences.generated.js"), /"id": "filename-reserved-regex"/);
  assert.equal(adapter.FILENAMIFY_PROVENANCE.version, "7.0.3");
  assert.equal(adapter.FILENAMIFY_PROVENANCE.commit, PIN);
  assert.equal(adapter.FILENAMIFY_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.equal(adapter.FILENAMIFY_PROVENANCE.nested["filename-reserved-regex"].version, "4.1.0");
  assert.equal(adapter.FILENAMIFY_PROVENANCE.nested["filename-reserved-regex"].commit, NESTED_PIN);
  assert.equal(adapter.FILENAMIFY_PROVENANCE.nested["filename-reserved-regex"].licenseSha256, LICENSE_SHA);
});

test("R-619 upstream pin: MIT filenamify 7.0.3 and nested MIT filename-reserved-regex 4.1.0 keep exact edges and hooks", () => {
  const pkg = JSON.parse(read("vendor/filenamify/package.json"));
  assert.equal(pkg.name, "filenamify");
  assert.equal(pkg.version, "7.0.3");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.exports["."].default, "./index.js");
  assert.equal(pkg.exports["./browser"].default, "./filenamify.js");
  assert.deepEqual(pkg.dependencies, { "filename-reserved-regex": "^4.0.1" });
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  assert.equal(pkg.bundleDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts?.[hook], undefined, `filenamify no ${hook} hook`);
  }
  const nested = JSON.parse(read("vendor/filenamify/node_modules/filename-reserved-regex/package.json"));
  assert.equal(nested.name, "filename-reserved-regex");
  assert.equal(nested.version, "4.1.0");
  assert.equal(nested.license, "MIT");
  assert.equal(nested.type, "module");
  assert.equal(nested.exports.default, "./index.js");
  assert.deepEqual(nested.dependencies || {}, {});
  assert.deepEqual(nested.peerDependencies || {}, {});
  assert.deepEqual(nested.optionalDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(nested.scripts?.[hook], undefined, `nested no ${hook} hook`);
  }
  assert.equal(typeof raw.default, "function");
  assert.equal(adapter.default, raw.default);
  assert.equal(adapter.filenamify, raw.default);
});

test("R-619 adapter: fixed filenamify outputs, replacements, truncation, Unicode and errors", () => {
  assert.equal(filenamify("foo/bar"), "foo!bar");
  assert.equal(filenamify("foo//bar"), "foo!bar");
  assert.equal(filenamify("//foo//bar//"), "!foo!bar!");
  assert.equal(filenamify("foo\\\\\\bar"), "foo!bar");
  assert.equal(filenamify("foo/bar", { replacement: "🐴🐴" }), "foo🐴🐴bar");
  assert.equal(filenamify("////foo////bar////", { replacement: "((" }), "((foo((bar((");
  assert.equal(filenamify("foo\u0000bar"), "foo!bar");
  assert.equal(filenamify("."), "!");
  assert.equal(filenamify(".."), "!");
  assert.equal(filenamify("./"), "!");
  assert.equal(filenamify("../"), "!");
  assert.equal(filenamify("!.foo"), "!.foo");
  assert.equal(filenamify("foo.!"), "foo.!");
  assert.equal(filenamify("foo.bar."), "foo.bar");
  assert.equal(filenamify("foo.bar.."), "foo.bar");
  assert.equal(filenamify("con"), "con!");
  assert.equal(filenamify("foo/bar/nul"), "foo!bar!nul");
  assert.equal(filenamify("con", { replacement: "🐴🐴" }), "con🐴🐴");
  assert.equal(filenamify("c/n", { replacement: "o" }), "cono");
  assert.equal(filenamify("c/n", { replacement: "con" }), "cconn");
  assert.equal(filenamify(".dotfile"), ".dotfile");
  assert.equal(filenamify("my <file name-", { replacement: "-" }), "my -file name-");
  assert.equal(filenamify("--<abc->>>--", { replacement: "-" }), "---abc----");
  assert.equal(filenamify("-<<abc>-", { replacement: "-" }), "--abc--");
  assert.equal(filenamify("my <file name<", { replacement: "-" }), "my -file name-");

  const longFilename = "this/is/a/very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_long_filename.txt";
  assert.equal(
    filenamify(longFilename.split("/").at(-1)),
    "very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_very_v.txt",
  );
  assert.equal(filenamify("foo.asdfghjkl", { maxLength: 5 }), ".asdfghjkl");
  assert.equal(filenamify(".asdfghjkl", { maxLength: 2 }), ".asdfghjkl");
  assert.equal(filenamify("test.txt", { maxLength: 8 }), "test.txt");
  assert.equal(filenamify("test👨‍👩‍👧‍👦.txt", { maxLength: 12 }), "test.txt");
  assert.equal(filenamify("👨‍👩‍👧‍👦👨‍👩‍👧‍👦👨‍👩‍👧‍👦.txt", { maxLength: 15 }), "👨‍👩‍👧‍👦.txt");
  assert.equal(filenamify("cafe\u0301"), filenamify("café"));
  assert.equal(filenamify("cafe\u0301abc", { maxLength: 6 }), "caféab");
  assert.equal(filenamify(""), "!");
  assert.equal(filenamify("///"), "!");
  assert.equal(filenamify("<<<>>>"), "!");
  assert.throws(() => filenamify("test", { replacement: "<" }), { message: "Replacement string cannot contain reserved filename characters" });
  assert.throws(() => filenamify("test", { replacement: "\u0000" }), { message: "Replacement string cannot contain reserved filename characters" });
  assert.throws(() => filenamify(42), { name: "TypeError", message: "Expected a string" });
});

test("R-619 property: 200 seeded inputs stay deterministic, idempotent, safe and raw-equal", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const alphabet = ["a", "Z", "0", " ", ".", "/", "\\", ":", "*", "?", "<", ">", "|", '"', "\u0000", "\u001F", "é", "e\u0301", "👨‍👩‍👧‍👦", "\u200D", "\u00A0", "~", "#", "%", "中", "😀"];
  const reservedNames = ["con", "CON", "prn", "aux", "nul", "com1", "lpt9", "con.txt", "nul. ", "com²"];
  const replacements = [undefined, "!", "-", "(( ", "🐴🐴", "."];
  let checked = 0;
  for (let round = 0; round < 200; round += 1) {
    let input = "";
    if (round % 5 === 0) input = pick(reservedNames);
    else {
      const length = 1 + Math.floor(rng() * 36);
      for (let i = 0; i < length; i += 1) input += pick(alphabet);
    }
    const options = {};
    const replacement = pick(replacements);
    if (replacement !== undefined) options.replacement = replacement;
    if (round % 4 === 0) options.maxLength = 8 + Math.floor(rng() * 60);
    const snapshot = JSON.stringify(options);
    const got = filenamify(input, options);
    assert.equal(JSON.stringify(options), snapshot, `options not mutated round ${round}`);
    assert.equal(got, raw.default(input, options), `raw parity round ${round}`);
    assert.equal(filenamify(input, options), got, `deterministic round ${round}`);
    assert.equal(filenamify(got, options), got, `idempotent round ${round}`);
    assert.equal(typeof got, "string");
    assert.equal(/[<>:"/\\|?*\u0000-\u001F]/.test(got), false, `no reserved chars round ${round}: ${JSON.stringify(got)}`);
    assert.equal(/[\p{Control}\p{Zl}\p{Zp}\uFFF0-\uFFFF]/u.test(got.replaceAll("\u200D", "")), false, `no control chars round ${round}`);
    assert.equal(/[. ]$/.test(got), false, `no trailing dot/space round ${round}`);
    assert.equal(got === "." || got === "..", false, `not relative path round ${round}`);
    assert.ok(got.length <= 100, `default max length round ${round}: ${got.length}`);
    if (round % 5 !== 0 && got.startsWith(".") === false) assert.ok(got.length > 0, `non-empty round ${round}`);
    checked += 1;
  }
  assert.equal(checked, 200);
});

test("R-619 call-site evaluation: existing filename helpers are not equivalent and no production import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let users = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/filenamify.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/\bfilenamify\b|vendor\/filenamify|src\/filenamify\.js/.test(text)) users += 1;
  }
  assert.equal(users, 0, "no production JavaScript uses filenamify");
  const artifact = read("scripts/lib/artifact-store.mjs");
  assert.match(artifact, /function safeName\(name, fallback = "file"\) \{\n  const clean = basename\(String\(name \|\| fallback\)\.replace\(\/\[\\\\\/\]\+\/g, "-"\)\)\.replace\(\/\[\^A-Za-z0-9\._-\]\+\/g, "-"\);/);
  const safeName = (name, fallback = "file") => {
    const clean = name.split(/[\\/]+/).join("-").split("/").pop().replace(/[^A-Za-z0-9._-]+/g, "-");
    return clean || fallback;
  };
  assert.equal(safeName("foo:bar"), "foo-bar");
  assert.equal(filenamify("foo:bar"), "foo!bar");
  assert.equal(safeName("con.txt"), "con.txt");
  assert.equal(filenamify("con.txt"), "con!.txt");
  assert.equal(safeName("café.txt"), "caf-.txt");
  assert.equal(filenamify("café.txt"), "café.txt");
  assert.equal(safeName(".."), "..");
  assert.equal(filenamify(".."), "!");
  const godot = read("scripts/godot-ci-check.mjs");
  assert.match(godot, /const slug = String\(preset\.name \|\| "preset"\)\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g, "-"\)/);
  assert.equal(filenamify("My Game"), "My Game");
  assert.notEqual(filenamify("My Game"), "my-game");
  assert.equal(godot.includes('filenamify("My Game"'), false);
});

test("R-619 browser boundary: adapter graph and vendor core use no Node API; path helper is not wired", () => {
  assert.match(read("packages/avante-engine-sdk/src/filenamify.js"), /vendor\/filenamify\/filenamify\.js/);
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/filenamify.js").replace(/\/\*[\s\S]*?\*\//g, ""), /filenamify-path|node:/);
  assert.match(read("vendor/filenamify/filenamify-path.js"), /from 'node:path'/);
  for (const rel of [
    "packages/avante-engine-sdk/src/filenamify.js",
    "vendor/filenamify/filenamify.js",
    "vendor/filenamify/node_modules/filename-reserved-regex/index.js",
  ]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("docs/absorb-filenamify.md"), /Browser safety is\s+proved for this conversion adapter/);
  assert.match(read("docs/absorb-filenamify.md"), /browser run was made here/);
});

test("R-619 embedded mirror: browser-safe ESM adapter and vendor/nested modules answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-filenamify-embedded-"));
  try {
    const manifest = build({ out, revision: "r619-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/filenamify.js", "vendor/filenamify/filenamify.js", "vendor/filenamify/license",
      "vendor/filenamify/AVANTE-PROVENANCE.md",
      "vendor/filenamify/node_modules/filename-reserved-regex/index.js",
      "vendor/filenamify/node_modules/filename-reserved-regex/package.json",
      "vendor/filenamify/node_modules/filename-reserved-regex/license",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    assert.equal(existsSync(join(out, "vendor/filenamify/filenamify-path.js")), false, "node:path helper is not pulled into the embedded mirror");
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/filenamify.js")).href);
      assert.equal(embedded.default("foo:bar"), "foo!bar");
      assert.equal(embedded.default("con.txt"), "con!.txt");
      assert.equal(embedded.default("foo/bar", { replacement: "-" }), "foo-bar");
      assert.equal(embedded.FILENAMIFY_PROVENANCE.version, "7.0.3");
      assert.equal(embedded.FILENAMIFY_PROVENANCE.nested["filename-reserved-regex"].version, "4.1.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
