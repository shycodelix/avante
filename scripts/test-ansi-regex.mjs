#!/usr/bin/env node
/* R-611: whole MIT chalk/ansi-regex v6.6.0 vendor tree, separate adapter,
   call-site evaluation, seeded matching/stripping invariants, browser safety
   and embedded mirror proof. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ansi-regex.js")).href);
const ansiRegex = adapter.ansiRegex;

const PIN = "7e21a3e137887b61c7f4148992c220548577ba3a";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";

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

test("R-611 vendor: whole pinned MIT ansi-regex, provenance, registry, licence and notices", () => {
  assert.equal(exists("vendor/ansi-regex/license"), true);
  assert.equal(sha256(read("vendor/ansi-regex/license")), LICENSE_SHA);
  assert.match(read("vendor/ansi-regex/license"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ansi-regex");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/chalk/ansi-regex");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "6.6.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 17);
  assert.equal(entry.bytes, 60331);
  for (const expected of ["index.js", "index.d.ts", "package.json", "test.js", "fixtures/ansi-codes.js", "AVANTE-PROVENANCE.md"]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/ansi-regex/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(read("vendor/ansi-regex/AVANTE-PROVENANCE.md"), /Licence: MIT/);

  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId["ansi-regex"].licence, "MIT");
  assert.deepEqual(byId["ansi-regex"].paths, ["vendor/ansi-regex/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### ansi-regex 6\.6\.0/);
  assert.match(read("lib/licences.generated.js"), /"id": "ansi-regex"/);
  assert.equal(adapter.ANSI_REGEX_PROVENANCE.version, "6.6.0");
  assert.equal(adapter.ANSI_REGEX_PROVENANCE.commit, PIN);
  assert.equal(adapter.ANSI_REGEX_PROVENANCE.licenseSha256, LICENSE_SHA);
});

test("R-611 upstream pin: MIT ansi-regex 6.6.0, ESM, zero runtime deps/peers and no install hooks", () => {
  const pkg = JSON.parse(read("vendor/ansi-regex/package.json"));
  assert.equal(pkg.name, "ansi-regex");
  assert.equal(pkg.version, "6.6.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.exports.default, "./index.js");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `no ${hook} hook`);
  assert.ok(Object.keys(pkg.devDependencies || {}).length > 0, "upstream devDependencies are recorded");
  assert.equal(adapter.default, ansiRegex);
  assert.equal(typeof ansiRegex, "function");
  assert.doesNotMatch(read("vendor/ansi-regex/index.js"), /\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(|from\s+["']node:/);
});

test("R-611 adapter: SGR, OSC 8, C1 CSI and related escape matching with exact stripping", () => {
  assert.equal(ansiRegex().flags.includes("g"), true);
  assert.equal(ansiRegex({ onlyFirst: true }).flags.includes("g"), false);
  const sgr = "\u001b[31mred\u001b[0m";
  assert.equal(sgr.replace(ansiRegex(), ""), "red");
  assert.equal(sgr.replace(ansiRegex({ onlyFirst: true }), ""), "red\u001b[0m");
  assert.equal("\u001b[38;5;196mX\u001b[0m".replace(ansiRegex(), ""), "X");
  assert.equal("\u001b[38;2;1;2;3mX\u001b[0m".replace(ansiRegex(), ""), "X");
  const hyperlink = "\u001b]8;;https://example.com\u0007link\u001b]8;;\u0007";
  assert.equal(hyperlink.replace(ansiRegex(), ""), "link");
  assert.equal("\u001b]8;;https://example.com\u001b\\link\u001b]8;;\u001b\\".replace(ansiRegex(), ""), "link");
  assert.equal("\u009b31mC1\u009b0m".replace(ansiRegex(), ""), "C1");
  assert.equal("\u001b[2J\u001b(B\u001b#8clear".replace(ansiRegex(), ""), "clear");
  assert.equal("plain text \u00e9\u4e16\u754c".match(ansiRegex()), null);
  assert.equal(ansiRegex().test("\u001b[31mred\u001b[0m"), true);
  assert.equal("\u001b[31mred\u001b[0m".match(ansiRegex()).length, 2);
  assert.equal("\u001b[31mred\u001b[0m".match(ansiRegex({ onlyFirst: true })).length, 1);
  assert.equal("\u001b[31mred\u001b[0m".replace(ansiRegex(), ""), "red");
});

test("R-611 property: seeded mixed ANSI/plain strings strip to exact plain text and consume every sequence", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const escapes = [
    "\u001b[31m", "\u001b[0m", "\u001b[1;4;31m", "\u001b[38;5;196m", "\u001b[38;2;1;2;3m",
    "\u001b[2J", "\u001b(B", "\u001b#8", "\u001b7", "\u009b31m", "\u009b0m",
    "\u001b]8;;https://example.com\u0007", "\u001b]8;;\u0007",
    "\u001b]0;title\u001b\\", "\u001bP1$r0m\u001b\\",
  ];
  const words = ["hello", "world", "a b c", "line1\nline2", "caf\u00e9", "\u4e16\u754c", "x=1;y=2", "no escape"];
  let checked = 0;
  for (let round = 0; round < 300; round += 1) {
    const parts = [];
    const visible = [];
    let sequenceCount = 0;
    const segments = 1 + Math.floor(rng() * 6);
    for (let i = 0; i < segments; i += 1) {
      const word = pick(words);
      parts.push(word);
      visible.push(word);
      const escapeCount = Math.floor(rng() * 3);
      for (let j = 0; j < escapeCount; j += 1) {
        const sequence = pick(escapes);
        parts.push(sequence);
        sequenceCount += 1;
      }
    }
    const text = parts.join("");
    const plain = visible.join("");
    assert.equal(text.replace(ansiRegex(), ""), plain, `round ${round} strip`);
    const matches = text.match(ansiRegex()) || [];
    assert.equal(matches.length, sequenceCount, `round ${round} match count`);
    assert.equal(matches.join("").length > 0, sequenceCount > 0);
    assert.equal(JSON.stringify(text.replace(ansiRegex(), "")), JSON.stringify(plain));
    checked += 1;
  }
  assert.equal(checked, 300);
});

test("R-611 call-site evaluation: no hand-written ANSI matcher exists; SGR-only regex differs from ansi-regex", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  for (const rel of sourceFiles) {
    const text = read(rel);
    if (rel === "packages/avante-engine-sdk/src/ansi-regex.js" || rel.startsWith("scripts/test-")) continue;
    assert.doesNotMatch(text, /ansiRegex|stripAnsi|ansi-regex|strip-ansi|\\x1b|\\u001b|\\u009b/, `${rel} has no hand-written ANSI matcher`);
  }
  const hyperlink = "\u001b]8;;https://example.com\u0007link\u001b]8;;\u0007";
  assert.equal(hyperlink.replace(/\x1b\[[0-9;]*m/g, ""), hyperlink);
  assert.equal(hyperlink.replace(ansiRegex(), ""), "link");
});

test("R-611 browser safety: restricted VM graph loads adapter without process/require/fetch or bare imports", () => {
  const script = `
    import { SourceTextModule, createContext, runInContext } from "node:vm";
    import { readFileSync } from "node:fs";
    import { pathToFileURL } from "node:url";
    import { resolve } from "node:path";
    const root = process.cwd();
    const context = createContext({});
    if (runInContext("typeof process + ':' + typeof require + ':' + typeof fetch", context) !== "undefined:undefined:undefined") throw new Error("env");
    const allowed = new Set([resolve(root, "packages/avante-engine-sdk/src/ansi-regex.js"), resolve(root, "vendor/ansi-regex/index.js")]);
    const cache = new Map();
    function load(url) {
      if (cache.has(url)) return cache.get(url);
      const file = new URL(url).pathname;
      if (!allowed.has(file)) throw new Error("unexpected module " + url);
      const mod = new SourceTextModule(readFileSync(file, "utf8"), { context, identifier: url });
      cache.set(url, mod);
      return mod;
    }
    const base = pathToFileURL(resolve(root, "r611-fixture.js")).href;
    const entry = new SourceTextModule('import ansiRegex, { ANSI_REGEX_PROVENANCE } from "./packages/avante-engine-sdk/src/ansi-regex.js"; export const out = "\\u001b[31mred\\u001b[0m".replace(ansiRegex(), ""); export const version = ANSI_REGEX_PROVENANCE.version;', { context, identifier: base });
    await entry.link((specifier, from) => {
      if (!specifier.startsWith(".")) throw new Error("bare import " + specifier);
      return load(new URL(specifier, from.identifier).href);
    });
    await entry.evaluate();
    if (entry.namespace.out !== "red" || entry.namespace.version !== "6.6.0") throw new Error("bad result");
    console.log("R611_BROWSER_OK");
  `;
  const run = spawnSync(process.execPath, ["--experimental-vm-modules", "--input-type=module", "-e", script], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /R611_BROWSER_OK/);
});

test("R-611 embedded mirror: adapter and ESM vendor module answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ansi-regex-embedded-"));
  try {
    const manifest = build({ out, revision: "r611-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of ["src/ansi-regex.js", "vendor/ansi-regex/index.js", "vendor/ansi-regex/license", "vendor/ansi-regex/AVANTE-PROVENANCE.md"]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ansi-regex.js")).href);
      assert.equal("\u001b]8;;https://example.com\u0007link\u001b]8;;\u0007".replace(embedded.default(), ""), "link");
      assert.equal(embedded.ANSI_REGEX_PROVENANCE.version, "6.6.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
