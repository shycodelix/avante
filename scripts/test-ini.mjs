#!/usr/bin/env node
/* R-617: whole ISC npm/ini v7.0.0 vendor tree, separate Node-only adapter,
   call-site counterexample, seeded parse/stringify invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";
import { parseProjectGodot } from "./godot-ci-check.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const require = createRequire(import.meta.url);
const raw = require(join(ROOT, "vendor/ini/lib/ini.js"));
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ini.js")).href);
const { parse, stringify, safe, unsafe } = adapter;

const PIN = "847941ced4fb8465f0ccb383fd8b15c7e5aa09fc";
const LICENSE_SHA = "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b";
const PUBLISHED = {
  "LICENSE": "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b",
  "README.md": "8d1844511493947f9be309d2eb6db97b3ecc83840009aef4f3dfcf920df8bc4c",
  "lib/ini.js": "007123836ffec243f41c8b35584fb3db0498aa12a440a9e0efc675d0000f4c32",
  "package.json": "8fa8b0d70252d57858bae47eae4d4b8d19c83f316dddd0d4565f5626cc51e194",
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

function plain(value) {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
  }
  return value;
}

const fromLines = (text) => plain(parse(text));

test("R-617 vendor: whole pinned ISC ini repo, licence, notices and adapter provenance", () => {
  assert.equal(exists("vendor/ini/LICENSE"), true);
  assert.equal(sha256(read("vendor/ini/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/ini/LICENSE"), /Permission to use, copy, modify/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ini");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/npm/ini");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "7.0.0");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 40);
  assert.equal(entry.bytes, 81627);
  for (const expected of [
    "lib/ini.js", "package.json", "README.md", "test/foo.js", "test/proto.js",
    "test/win32.js", "test/duplicate-properties.js", "AVANTE-PROVENANCE.md",
  ]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  for (const [path, digest] of Object.entries(PUBLISHED)) {
    assert.equal(entry.files[path], digest, `${path} published hash in manifest`);
    assert.equal(sha256(read(`vendor/ini/${path}`)), digest, `${path} published hash on disk`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.equal(Object.keys(entry.files).some((path) => path.startsWith("node_modules/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/ini/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.ini.licence, "ISC");
  assert.deepEqual(byId.ini.paths, ["vendor/ini/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### ini 7\.0\.0/);
  assert.match(read("lib/licences.generated.js"), /"id": "ini"/);
  assert.equal(adapter.INI_PROVENANCE.package, "ini");
  assert.equal(adapter.INI_PROVENANCE.version, "7.0.0");
  assert.equal(adapter.INI_PROVENANCE.commit, PIN);
  assert.equal(adapter.INI_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.deepEqual(adapter.INI_PROVENANCE.nested, {});
});

test("R-617 upstream pin: ISC ini 7.0.0 keeps zero deps/peers and no install or prepare hooks", () => {
  const pkg = JSON.parse(read("vendor/ini/package.json"));
  assert.equal(pkg.name, "ini");
  assert.equal(pkg.version, "7.0.0");
  assert.equal(pkg.license, "ISC");
  assert.equal(pkg.main, "lib/ini.js");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  assert.equal(pkg.bundleDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts?.[hook], undefined, `ini no ${hook} hook`);
  }
  assert.equal(typeof raw.parse, "function");
  assert.equal(adapter.default, raw);
  assert.equal(adapter.ini, raw);
  for (const name of ["parse", "decode", "stringify", "encode", "safe", "unsafe"]) {
    assert.equal(adapter[name], raw[name], `${name} export equals raw`);
  }
});

test("R-617 adapter: fixed parse/stringify options, quoting, arrays and prototype safety", () => {
  const text = [
    "; comment",
    "# other comment",
    "scope = global",
    "[database]",
    "user = dbuser",
    "password = dbpassword",
    "[paths.default]",
    "datadir = /var/lib/data",
    "array[] = first value",
    "array[] = second value",
    "array[] = third value",
    'quoted = "a;b"',
    "escaped = a\\;b",
    "single = 'one'",
    "num = 5",
    "",
  ].join("\n");
  const parsed = fromLines(text);
  assert.equal(parsed.scope, "global");
  assert.deepEqual(parsed.database, { user: "dbuser", password: "dbpassword" });
  assert.deepEqual(parsed.paths.default, {
    datadir: "/var/lib/data",
    array: ["first value", "second value", "third value"],
    quoted: "a;b",
    escaped: "a;b",
    single: "one",
    num: "5",
  });
  assert.equal(Object.getPrototypeOf(parse(text)), null);
  assert.equal(Object.getPrototypeOf(parse(text).database), null);
  assert.deepEqual(parse("a=1\nb=2"), parse("a = 1\r\nb = 2"));
  assert.deepEqual(raw.parse(text), parse(text));

  const cfg = { scope: "local", database: { user: "u" }, paths: { default: { tmpdir: "/tmp", arr: ["a", "b"] } } };
  assert.equal(
    stringify(cfg, { section: "section" }),
    "[section]\nscope=local\n\n[section.database]\nuser=u\n\n[section.paths.default]\ntmpdir=/tmp\narr[]=a\narr[]=b\n",
  );
  assert.equal(stringify(cfg, "section"), stringify(cfg, { section: "section" }));
  assert.equal(
    stringify({ b: "2", a: "1", x: { y: "3" } }, { sort: true, align: true, newline: true, platform: "win32" }),
    "a = 1\r\nb = 2\r\n\r\n[x]\r\n\r\ny = 3\r\n",
  );
  assert.equal(stringify({ a: ["x", "y"] }, { bracketedArray: false }), "a=x\na=y\n");
  assert.equal(stringify({ a: ["x", "y"] }), "a[]=x\na[]=y\n");
  assert.equal(stringify({ a: null, b: false, c: true, d: 5 }), "a=null\nb=false\nc=true\nd=5\n");
  assert.equal(safe("a;b"), "a\\;b");
  assert.equal(unsafe("a\\;b"), "a;b");
  const polluted = parse("[__proto__]\npolluted=yes\n[x]\na=1\n");
  assert.equal({}.polluted, undefined);
  assert.equal(Object.getPrototypeOf(polluted), null);
  assert.equal(polluted.x.a, "1");
});

test("R-617 property: 300 seeded configs round-trip, stay stable and never mutate inputs", () => {
  const rng = seeded(20261229);
  const int = (n) => Math.floor(rng() * n);
  const pick = (list) => list[int(list.length)];
  const values = ["plain", "a;b", "x#y", "a\\b", '"quoted"', "'single'", "/var/lib/x", "two words", "5", "", "bracket[1]"];
  const keys = ["alpha", "beta", "gamma", "delta", "scope", "user", "path"];
  let checked = 0;
  for (let round = 0; round < 300; round += 1) {
    const cfg = {};
    const globals = 1 + int(3);
    for (let i = 0; i < globals; i += 1) cfg[pick(keys)] = pick(values);
    const sections = 1 + int(3);
    for (let i = 0; i < sections; i += 1) {
      const section = {};
      const fields = 1 + int(3);
      for (let j = 0; j < fields; j += 1) {
        if (rng() < 0.35) section[pick(keys)] = Array.from({ length: 1 + int(3) }, () => pick(values));
        else section[pick(keys)] = pick(values);
      }
      cfg[`sec${i}_${pick(keys)}`] = section;
    }
    const snapshot = JSON.stringify(cfg);
    const opts = {
      sort: rng() < 0.5,
      align: rng() < 0.5,
      newline: rng() < 0.5,
      whitespace: rng() < 0.5,
      platform: rng() < 0.5 ? "win32" : "linux",
      bracketedArray: rng() < 0.8,
    };
    const text = stringify(cfg, opts);
    assert.equal(JSON.stringify(cfg), snapshot, `input not mutated round ${round}`);
    assert.equal(text, raw.stringify(cfg, opts), `stringify parity round ${round}`);
    assert.equal(stringify(cfg, opts), text, `stringify deterministic round ${round}`);
    const parsed = parse(text);
    assert.deepEqual(parsed, raw.parse(text), `parse parity round ${round}`);
    assert.equal(Object.getPrototypeOf(parsed), null);
    const again = parse(stringify(parsed, opts));
    assert.deepEqual(again, parsed, `parse/stringify parse stable round ${round}`);
    assert.equal(JSON.stringify(parsed), JSON.stringify(again), `stable bytes round ${round}`);
    assert.equal(text.includes("\r\n"), opts.platform === "win32", `eol round ${round}`);
    const dumped = JSON.stringify(parsed);
    assert.equal(dumped.includes("[object Object]"), false, `no object coercion round ${round}`);
    checked += 1;
  }
  assert.equal(checked, 300);
});

test("R-617 call-site evaluation: no generic INI parser exists; Godot readers are not equivalent", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let parsers = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/ini.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/\bparseIni\b|\bini\.parse\b|\bini\.stringify\b|from ["']ini["']|vendor\/ini\/|src\/ini\.js|require\(["']ini["']\)/.test(text)) parsers += 1;
  }
  assert.equal(parsers, 0, "no production JavaScript INI parser exists");

  const project = [
    "config_version=5",
    "",
    "[application]",
    'config/name="Demo"',
    'run/main_scene="res://Main.tscn"',
    'config/features=PackedStringArray("4.3", "GL Compatibility")',
    "",
  ].join("\n");
  const godot = parseProjectGodot(project);
  assert.deepEqual(godot, {
    configVersion: "5",
    name: "Demo",
    mainScene: "res://Main.tscn",
    features: ["4.3", "GL Compatibility"],
  });
  const parsed = fromLines(project);
  assert.equal(parsed.config_version, "5");
  assert.equal(parsed.application["config/features"], 'PackedStringArray("4.3", "GL Compatibility")');
  assert.notDeepEqual(parsed, godot, "ini does not extract Godot config_version/application/PackedStringArray into the Godot report");
  const presetText = "[preset.0]\nname=\"Web\"\nplatform=\"Web\"\n";
  const presetParsed = fromLines(presetText);
  assert.equal(presetParsed.preset["0"].name, "Web");
  assert.equal(presetParsed.preset["0"].platform, "Web");
});

test("R-617 Node-only boundary: adapter uses createRequire while runtime source has no Node API", () => {
  assert.match(read("packages/avante-engine-sdk/src/ini.js"), /from "node:module"/);
  assert.match(read("packages/avante-engine-sdk/src/ini.js"), /createRequire\(import\.meta\.url\)/);
  assert.match(read("docs/absorb-ini.md"), /no native browser ESM\s+safety claim is made/);
  const source = read("vendor/ini/lib/ini.js");
  assert.doesNotMatch(source, /\brequire\s*\(|\bimport\s+.*node:|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /typeof process !== 'undefined'/);
  assert.match(source, /module\.exports\s*=/);
});

test("R-617 embedded mirror: adapter and CommonJS vendor runtime parse outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ini-embedded-"));
  try {
    const manifest = build({ out, revision: "r617-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/ini.js", "vendor/ini/lib/ini.js", "vendor/ini/package.json",
      "vendor/ini/LICENSE", "vendor/ini/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ini.js")).href);
      const cfg = embedded.parse("scope=global\n[db]\nuser=me\narray[]=one\narray[]=two\n");
      assert.equal(cfg.scope, "global");
      assert.equal(cfg.db.user, "me");
      assert.deepEqual([...cfg.db.array], ["one", "two"]);
      assert.equal(embedded.stringify({ a: "b" }), "a=b\n");
      assert.equal(embedded.INI_PROVENANCE.version, "7.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
