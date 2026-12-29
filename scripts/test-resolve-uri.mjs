#!/usr/bin/env node
/* R-607: whole MIT resolve-uri v3.1.3 vendor tree, separate adapter,
   documented behavior, seeded resolution invariants and browser safety. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { readRegistry, verifyRepo, vendorRepo } from "./vendor-agents.mjs";

const ROOT = new URL("../", import.meta.url);
const read = (...parts) => readFileSync(new URL(parts.join("/"), ROOT), "utf8");
const exists = (...parts) => existsSync(new URL(parts.join("/"), ROOT));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(new URL("packages/avante-engine-sdk/src/resolve-uri.js", ROOT));
const resolveUri = adapter.resolveUri;

const PIN = "74c25446288322038f23f3d0aa4cc7252f50ce0a";
const LICENSE_SHA = "b8778b155bfde5a28b023a558753c0fa058a52bb9de35c343c250be1bbcdedab";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const ipv6Cases = [
  ["http://[::1]/main.js", undefined, "http://[::1]/main.js"],
  ["https://[2001:db8::1]", undefined, "https://[2001:db8::1]/"],
  ["http://[::1]:8080?query#hash", undefined, "http://[::1]:8080/?query#hash"],
  ["http://user:pass@[2001:db8::1]:8080/src/../main.js?query#hash", undefined, "http://user:pass@[2001:db8::1]:8080/main.js?query#hash"],
  ["main.js.map", "http://[::1]:8080/src/main.js", "http://[::1]:8080/src/main.js.map"],
  ["/main.js.map", "http://[::1]:8080/src/main.js", "http://[::1]:8080/main.js.map"],
  ["../main.js.map", "//[2001:db8::1]:8080/src/main.js", "//[2001:db8::1]:8080/main.js.map"],
  ["//[::1]:8080/src/main.js", "https://example.com/", "https://[::1]:8080/src/main.js"],
  ["//[::1]/main.js", undefined, "//[::1]/main.js"],
  ["?new", "http://[::1]:8080/src/main.js?old#hash", "http://[::1]:8080/src/main.js?new"],
  ["#new", "http://[::1]:8080/src/main.js?query#old", "http://[::1]:8080/src/main.js?query#new"],
  ["http://[ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff]:8080/main.js", undefined, "http://[ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff]:8080/main.js"],
  ["http://[::ffff:192.0.2.1]/main.js", undefined, "http://[::ffff:192.0.2.1]/main.js"],
];

test("R-607 vendor: whole pinned MIT resolve-uri, provenance, registry, licence and notices", () => {
  assert.equal(exists("vendor/resolve-uri/LICENSE"), true);
  assert.equal(sha256(read("vendor/resolve-uri/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/resolve-uri/LICENSE"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "resolve-uri");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jridgewell/resolve-uri");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.1.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 33);
  assert.equal(entry.bytes, 2485543);
  assert.ok(entry.files["src/resolve-uri.ts"], "upstream TypeScript source is in the manifest");
  assert.ok(entry.files["test/resolve/ipv6.test.js"], "upstream IPv6 test is in the manifest");
  assert.ok(entry.files["test/resolve/readme.test.js"], "upstream README test is in the manifest");
  assert.ok(entry.files["dist/resolve-uri.mjs"], "published ESM dist is in the manifest");
  assert.ok(entry.files["dist/resolve-uri.umd.js"], "published UMD dist is in the manifest");
  assert.equal(entry.files["dist/resolve-uri.mjs"], "a363be70b71dbaf1b3e6fd25c35e45e3cd8993104bc4d9551c0568b6fd76963b");
  assert.equal(entry.files["dist/resolve-uri.umd.js"], "185ffb426c58c59031f890e262f162d75b82dfb8a96c529e191b28ab49582182");
  assert.equal(entry.files["dist/types/resolve-uri.d.ts"], "36fa2acbe42db6888b14a1202a9922a2532fae87f795ecc294d0884ed84a582b");
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.match(read("vendor/resolve-uri/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(read("vendor/resolve-uri/AVANTE-PROVENANCE.md"), /3\.1\.3/);
  const licence = JSON.parse(read("licenses.json")).entries.find((item) => item.id === "resolve-uri");
  assert.ok(licence, "licence entry exists");
  assert.deepEqual(licence.paths, ["vendor/resolve-uri/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### resolve-uri 3\.1\.3/);
  assert.match(read("lib/licences.generated.js"), /"id": "resolve-uri"/);
});

test("R-607 upstream pin: ESM export, zero runtime dependencies, no peers or install hooks", () => {
  const pkg = JSON.parse(read("vendor/resolve-uri/package.json"));
  assert.equal(pkg.name, "@jridgewell/resolve-uri");
  assert.equal(pkg.version, "3.1.3");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.module, "dist/resolve-uri.mjs");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  const entry = Array.isArray(pkg.exports["."]) ? pkg.exports["."].find((item) => item && item.import) : pkg.exports["."];
  assert.equal(entry.import, "./dist/resolve-uri.mjs");
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `no ${hook} hook`);
  assert.ok(Object.keys(pkg.devDependencies || {}).length > 0, "upstream devDependencies are recorded");
  assert.equal(adapter.RESOLVE_URI_PROVENANCE.version, pkg.version);
  assert.equal(adapter.RESOLVE_URI_PROVENANCE.commit, PIN);
  assert.equal(adapter.RESOLVE_URI_PROVENANCE.licenseSha256, LICENSE_SHA);
});

test("R-607 behavior: README table rows and upstream IPv6 cases resolve exactly", () => {
  const rows = read("vendor/resolve-uri/README.md")
    .split(/\r?\n/)
    .filter((line) => line.startsWith("| `"));
  assert.equal(rows.length, 14);
  for (const row of rows) {
    const cells = row.split("|").slice(1, -1).map((cell) => cell.trim().replace(/^`|`$/g, ""));
    const input = cells[0];
    const base = cells[1] === "_any_" || cells[1] === "_rest_" ? undefined : cells[1];
    assert.equal(resolveUri(input, base), cells[2], `${input} against ${base}`);
  }
  for (const [input, base, expected] of ipv6Cases) {
    assert.equal(resolveUri(input, base), expected, `IPv6 ${input} against ${base}`);
  }
  assert.equal(resolveUri("https://example.com"), "https://example.com/");
  assert.equal(resolveUri("", "https://base.com/a?b#c"), "https://base.com/a?b#c");
  assert.equal(resolveUri("?q=1", "https://base.com/a/b?old#h"), "https://base.com/a/b?q=1");
  assert.equal(resolveUri("#h", "https://base.com/a/b?q#old"), "https://base.com/a/b?q#h");
});

test("R-607 property: 500 seeded absolute-base resolutions are normalized and idempotent", () => {
  const rand = seeded(0x6072026);
  const base = "https://example.test/a/b/c?base=1#base";
  const pieces = ["a", "b", "c", ".", "..", ""];
  const suffixes = ["", "?q=1", "#hash", "?q=1#hash"];
  let checked = 0;
  for (let index = 0; index < 500; index += 1) {
    const length = 1 + Math.floor(rand() * 4);
    const path = Array.from({ length }, () => pieces[Math.floor(rand() * pieces.length)]).join("/");
    const mode = Math.floor(rand() * 4);
    const tail = path.replace(/^\/+/, "");
    const input = `${mode === 0 ? "" : mode === 1 ? "/" : mode === 2 ? "?" : "#"}${mode === 0 || mode === 1 ? tail : "q"}${mode === 2 || mode === 3 ? "" : suffixes[Math.floor(rand() * suffixes.length)]}`;
    const out = resolveUri(input, base);
    assert.ok(out.startsWith("https://example.test/"), `${input} gave ${out}`);
    assert.ok(!out.includes("/./") && !out.includes("/../"), `${input} left dot segments in ${out}`);
    assert.ok(!/[^:]\/\//.test(out), `${input} left an empty directory in ${out}`);
    assert.equal(resolveUri(out, "https://other.test/x/y"), out, `${input} absolute result is base-independent`);
    checked += 1;
  }
  assert.equal(checked, 500);
});

test("R-607 evaluation: no duplicate production call site exists; native URL is not equivalent", () => {
  const source = read("packages/avante-engine-sdk/src/resolve-uri.js");
  assert.match(source, /import resolveUri from "\.\.\/\.\.\/\.\.\/vendor\/resolve-uri\/dist\/resolve-uri\.mjs";/);
  assert.throws(() => new URL("example", "base/file"));
  assert.equal(resolveUri("example", "base/file"), "base/example");
  const sdk = new URL("packages/avante-engine-sdk/src/", ROOT);
  for (const name of readdirSync(sdk).filter((file) => file.endsWith(".js") && file !== "resolve-uri.js")) {
    const text = readFileSync(new URL(name, sdk), "utf8");
    assert.doesNotMatch(text, /vendor\/resolve-uri|from "\.\/resolve-uri\.js"|resolveUri\(/, `${name} must not import R-607 adapter without a proved call site`);
  }
  const cli = read("scripts/ava-video.mjs");
  assert.doesNotMatch(cli, /resolve-uri|resolveUri\(/, "CLI stays on its existing path resolution");
});

test("R-607 vendor fix: re-vendoring preserves pinned published dist files the upstream git tree omits", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-r607-vendor-"));
  try {
    const source = join(root, "clone");
    const target = join(root, "vendor", "resolve-uri");
    mkdirSync(join(source, "src"), { recursive: true });
    mkdirSync(join(target, "src"), { recursive: true });
    mkdirSync(join(target, "dist"), { recursive: true });
    const licence = "MIT fixture licence\n";
    writeFileSync(join(source, "LICENSE"), licence);
    writeFileSync(join(target, "LICENSE"), licence);
    writeFileSync(join(source, "src", "resolve-uri.ts"), "source-refresh\n");
    writeFileSync(join(target, "src", "resolve-uri.ts"), "stale-source\n");
    const published = {};
    for (let index = 0; index < 16; index += 1) {
      const path = `dist/file-${index}.mjs`;
      const text = `published-${index}\n`;
      mkdirSync(join(target, "dist"), { recursive: true });
      writeFileSync(join(target, path), text);
      published[path] = sha256(text);
    }
    const entry = {
      name: "resolve-uri", repo: "https://github.com/jridgewell/resolve-uri", branch: "main",
      commit: PIN, licence: "MIT", licenseFile: "LICENSE", licenseSha256: sha256(licence),
      date: "2026-12-29", folder: "vendor/resolve-uri",
      files: { ...published, LICENSE: sha256(licence), "src/resolve-uri.ts": sha256("stale-source\n") },
    };
    const next = vendorRepo({ root, entry, source });
    assert.equal(readFileSync(join(target, "src", "resolve-uri.ts"), "utf8"), "source-refresh\n");
    for (const [path, digest] of Object.entries(published)) {
      assert.equal(next.files[path], digest, `${path} kept in manifest`);
      assert.equal(sha256(readFileSync(join(target, path), "utf8")), digest, `${path} kept on disk`);
    }
    assert.deepEqual(verifyRepo({ root, entry: next }), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

async function browserProof() {
  const { SourceTextModule, createContext, runInContext } = await import("node:vm");
  const { readFileSync } = await import("node:fs");
  const { pathToFileURL } = await import("node:url");
  const assert = (await import("node:assert/strict")).default;
  const base = pathToFileURL(process.argv[1]);
  const vendor = new URL(process.argv[2], base);
  const vendorPrefix = new URL("resolve-uri/dist/", vendor).href;
  const context = createContext({});
  assert.equal(runInContext("typeof process + ':' + typeof require + ':' + typeof fetch", context), "undefined:undefined:undefined");
  const cache = new Map();
  function load(url) {
    if (cache.has(url)) return cache.get(url);
    const local = url.startsWith(base.href) && url.endsWith(".js");
    const vendored = url.startsWith(vendorPrefix) && url.endsWith(".mjs");
    assert.ok(local || vendored, "unexpected browser module: " + url);
    const mod = new SourceTextModule(readFileSync(new URL(url), "utf8"), { context, identifier: url });
    cache.set(url, mod);
    return mod;
  }
  const cases = JSON.parse(process.env.R607_CASES);
  const entry = new SourceTextModule([
    'import { resolveUri } from "./resolve-uri.js";',
    `const cases = ${JSON.stringify(cases)};`,
    'export const out = cases.map(([input, base]) => resolveUri(input, base));',
    'export const env = [typeof process, typeof require, typeof fetch].join(":");',
  ].join("\n"), { context, identifier: new URL("r607-fixture.js", base).href });
  await entry.link((specifier, from) => {
    assert.ok(specifier.startsWith("."), "bare or builtin browser import: " + specifier);
    return load(new URL(specifier, from.identifier).href);
  });
  await entry.evaluate();
  process.stdout.write(JSON.stringify({ out: [...entry.namespace.out], env: entry.namespace.env }));
}

for (const [name, path, vendor] of [
  ["SDK", "../packages/avante-engine-sdk/src/", "../../../vendor/"],
  ["embedded", "../packages/avante-embedded/src/", "../vendor/"],
]) {
  test(`R-607 browser safety: ${name} restricted graph resolves like Node without process/require/fetch`, () => {
    const cases = [...ipv6Cases, ["example", "https://base.com/dir/file"], ["../x?q#h", "//base.com/a/b/c"]];
    const child = spawnSync(process.execPath, ["--experimental-vm-modules", "--input-type=module", "-e", `await (${browserProof.toString()})()`,
      fileURLToPath(new URL(path, import.meta.url)), vendor], {
      encoding: "utf8", timeout: 30_000, env: { ...process.env, R607_CASES: JSON.stringify(cases) },
    });
    assert.equal(child.status, 0, child.stdout + child.stderr);
    const actual = JSON.parse(child.stdout);
    assert.equal(actual.env, "undefined:undefined:undefined");
    assert.deepEqual(actual.out, cases.map(([input, base]) => resolveUri(input, base)));
  });
}
