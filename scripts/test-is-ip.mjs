#!/usr/bin/env node
/* R-615: whole MIT sindresorhus/is-ip v5.0.1 vendor tree with nested runtime
   dependencies, separate Node-only adapter, call-site evaluation, seeded IP
   invariants and embedded mirror proof. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-ip.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-ip/index.js")).href);
const { ipVersion, isIP, isIPv4, isIPv6 } = adapter;

const PIN = "b8bc7acdf905168195d9e6892f9abbd65763fabd";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const NESTED = {
  "ip-regex": ["5.0.0", "a2a44dfa7f776528158c2a5ff9d8a1be435ec1b9"],
  "super-regex": ["0.2.0", "2ec23494aa3628d434cdcb6492afdcb0ba1a4062"],
  "time-span": ["5.1.0", "fc966bb582ac895c4764ef922c896a5db9ebeccf"],
  "clone-regexp": ["3.0.0", "96bab953404c2eb27bf848ff694d370124597ad1"],
  "function-timeout": ["0.1.0", "8ee023af773e121d970da212224fe21a3376a1ea"],
  "convert-hrtime": ["5.0.0", "d5e2dd5f3d092f5d1d44efaa7dc2c3dca694863b"],
  "is-regexp": ["3.1.0", "e38696a04645a94a0c1db00ecf8a28822a33b5f6"],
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

test("R-615 vendor: whole pinned MIT is-ip plus seven nested upstream trees, licences and notices", () => {
  assert.equal(exists("vendor/is-ip/license"), true);
  assert.equal(sha256(read("vendor/is-ip/license")), LICENSE_SHA);
  assert.match(read("vendor/is-ip/license"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-ip");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-ip");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 103);
  assert.equal(entry.bytes, 67632);
  for (const expected of [
    "index.js", "index.d.ts", "package.json", "test.js", "AVANTE-PROVENANCE.md",
    "node_modules/ip-regex/index.js", "node_modules/super-regex/index.js",
    "node_modules/time-span/index.js", "node_modules/clone-regexp/index.js",
    "node_modules/function-timeout/index.js", "node_modules/convert-hrtime/index.js",
    "node_modules/is-regexp/index.js",
  ]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/is-ip/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  for (const [name, [version, commit]] of Object.entries(NESTED)) {
    assert.match(entry.note, new RegExp(`${name}.*${version}.*${commit}`));
    assert.equal(exists(`vendor/is-ip/node_modules/${name}/license`), true, `${name} license`);
    assert.equal(sha256(read(`vendor/is-ip/node_modules/${name}/license`)), LICENSE_SHA, `${name} license sha`);
    assert.ok(entry.files[`node_modules/${name}/license`], `${name} license in manifest`);
  }
  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId["is-ip"].licence, "MIT");
  assert.deepEqual(byId["is-ip"].paths, ["vendor/is-ip/"]);
  for (const name of Object.keys(NESTED)) {
    assert.equal(byId[name].licence, "MIT", name);
    assert.deepEqual(byId[name].paths, [`vendor/is-ip/node_modules/${name}/`], name);
  }
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### is-ip 5\.0\.1/);
  for (const name of Object.keys(NESTED)) assert.match(read("THIRD_PARTY_NOTICES.md"), new RegExp(`### ${name} `));
  assert.match(read("lib/licences.generated.js"), /"id": "is-ip"/);
  assert.equal(adapter.IS_IP_PROVENANCE.version, "5.0.1");
  assert.equal(adapter.IS_IP_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_IP_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.deepEqual(adapter.IS_IP_PROVENANCE.nested, Object.fromEntries(Object.entries(NESTED).map(([n, [v]]) => [n, v])));
});

test("R-615 upstream pin: MIT is-ip 5.0.1 and nested packages keep exact edges, zero peers and no install hooks", () => {
  const pkg = JSON.parse(read("vendor/is-ip/package.json"));
  assert.equal(pkg.name, "is-ip");
  assert.equal(pkg.version, "5.0.1");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.dependencies, { "ip-regex": "^5.0.0", "super-regex": "^0.2.0" });
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  const edges = {
    "ip-regex": {}, "super-regex": { "function-timeout": "^0.1.0", "time-span": "^5.1.0", "clone-regexp": "^3.0.0" },
    "time-span": { "convert-hrtime": "^5.0.0" }, "clone-regexp": { "is-regexp": "^3.0.0" },
    "function-timeout": {}, "convert-hrtime": {}, "is-regexp": {},
  };
  for (const [name, [version, commit]] of Object.entries(NESTED)) {
    const nestedPkg = JSON.parse(read(`vendor/is-ip/node_modules/${name}/package.json`));
    assert.equal(nestedPkg.name, name);
    assert.equal(nestedPkg.version, version);
    assert.equal(nestedPkg.license, "MIT");
    assert.equal(nestedPkg.type, "module");
    assert.equal(adapter.IS_IP_PROVENANCE.nested[name], version);
    assert.match(commit, /^[0-9a-f]{40}$/);
    assert.deepEqual(nestedPkg.dependencies || {}, edges[name], `${name} edges`);
    assert.deepEqual(nestedPkg.peerDependencies || {}, {});
    assert.deepEqual(nestedPkg.optionalDependencies || {}, {});
    for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(nestedPkg.scripts?.[hook], undefined, `${name} no ${hook}`);
  }
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `is-ip no ${hook}`);
  assert.equal(typeof raw.isIP, "function");
  assert.equal(adapter.isIP, raw.isIP);
  assert.equal(adapter.isIPv4, raw.isIPv4);
  assert.equal(adapter.isIPv6, raw.isIPv6);
  assert.equal(adapter.ipVersion, raw.ipVersion);
});

test("R-615 adapter: fixed IPv4/IPv6 literals, type checks, versions and malformed rejection", () => {
  const v4 = ["0.0.0.0", "127.0.0.1", "10.0.0.1", "192.168.1.255", "255.255.255.255", "8.8.8.8"];
  const v6 = ["::", "::1", "2001:db8::1", "fe80::1", "::ffff:127.0.0.1", "1:2:3:4:5:6:7:8", "2001:db8::"];
  for (const value of v4) {
    assert.equal(isIPv4(value), true, value);
    assert.equal(isIPv6(value), false, value);
    assert.equal(isIP(value), true, value);
    assert.equal(ipVersion(value), 4, value);
    assert.equal(isIP(value), isIPv4(value) || isIPv6(value), value);
  }
  for (const value of v6) {
    assert.equal(isIPv6(value), true, value);
    assert.equal(isIPv4(value), false, value);
    assert.equal(isIP(value), true, value);
    assert.equal(ipVersion(value), 6, value);
    assert.equal(isIP(value), isIPv4(value) || isIPv6(value), value);
  }
  const bad = [
    "", "localhost", "256.1.1.1", "1.2.3", "1.2.3.4.5", "01.2.3.4", "1.2.3.04",
    "1.2.3.4 ", " 1.2.3.4", "1.2.3.4\n", ":::", "1::2::3", "g::1", "2001:db8:::1",
    "1:2:3:4:5:6:7:8:9", "12345::1", "[::1]", "1.2.3.999",
  ];
  for (const value of bad) {
    assert.equal(isIPv4(value), false, `v4 ${JSON.stringify(value)}`);
    assert.equal(isIPv6(value), false, `v6 ${JSON.stringify(value)}`);
    assert.equal(isIP(value), false, `ip ${JSON.stringify(value)}`);
    assert.equal(ipVersion(value), undefined, `version ${JSON.stringify(value)}`);
  }
  assert.equal(typeof isIP("127.0.0.1"), "boolean");
  assert.equal(ipVersion("x".repeat(46)), undefined);
  assert.equal(isIP("x".repeat(46)), false);
});

test("R-615 property: 300 seeded literals and mutations keep exact type, version and parity invariants", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const int = (n) => Math.floor(rng() * n);
  let checked = 0;
  for (let round = 0; round < 300; round += 1) {
    let value;
    let kind;
    if (round % 3 === 0) {
      kind = "ipv4";
      value = `${int(256)}.${int(256)}.${int(256)}.${int(256)}`;
    } else if (round % 3 === 1) {
      kind = "ipv6";
      const cut = 1 + int(6);
      const hextets = Array.from({ length: round % 2 === 0 ? 8 : 7 }, () => int(65536).toString(16));
      value = round % 2 === 0 ? hextets.join(":") : `${hextets.slice(0, cut).join(":")}::${hextets.slice(cut).join(":")}`;
    } else {
      kind = "bad";
      const base = `${int(300)}.${int(300)}.${int(300)}.${int(300)}`;
      value = pick([`${base}.1`, base.replace(/\./g, ".."), `${base} `, `0${base}`, `${base}x`, `${int(9)}::${int(9)}::${int(9)}`]);
    }
    const a4 = isIPv4(value);
    const a6 = isIPv6(value);
    const aip = isIP(value);
    const ver = ipVersion(value);
    assert.equal(a4, raw.isIPv4(value), `v4 parity ${value}`);
    assert.equal(a6, raw.isIPv6(value), `v6 parity ${value}`);
    assert.equal(aip, raw.isIP(value), `ip parity ${value}`);
    assert.equal(ver, raw.ipVersion(value), `version parity ${value}`);
    assert.equal(aip, a4 || a6, `isIP disjunction ${value}`);
    assert.equal(typeof aip, "boolean");
    assert.equal(ver, aip ? (a6 ? 6 : 4) : undefined, `version mapping ${value}`);
    if (kind === "ipv4") assert.equal(ver, 4, value);
    if (kind === "ipv6") assert.equal(ver, 6, value);
    if (kind === "bad") assert.equal(ver, undefined, value);
    checked += 1;
  }
  assert.equal(checked, 300);
});

test("R-615 call-site evaluation: no hand-written IPv4/IPv6 parser exists; loopback host set is not equivalent", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let parsers = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-ip.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/\b(?:isIP|isIPv4|isIPv6|ipVersion|ipRegex)\b|node:net.*isIP/.test(text)) parsers += 1;
    assert.doesNotMatch(text, /vendor\/is-ip|src\/is-ip\.js|is-ip\.js/, `${rel} does not import is-ip adapter`);
  }
  assert.equal(parsers, 0, "no production IP literal parser exists");
  const fcc = read("packages/avante-engine-sdk/src/fcc.js");
  assert.match(fcc, /const LOOPBACK = new Set\(\["127\.0\.0\.1", "localhost", "::1", "\[::1\]"\]\);/);
  assert.equal(isIP("localhost"), false);
  assert.equal(isIP("[::1]"), false);
  assert.equal(isIP("::1"), true);
});

test("R-615 Node-only boundary: nested function-timeout uses node:vm and time-span uses process.hrtime, so no browser claim", () => {
  assert.match(read("vendor/is-ip/node_modules/function-timeout/index.js"), /from ['"]node:vm['"]/);
  assert.match(read("vendor/is-ip/node_modules/time-span/index.js"), /process\.hrtime\.bigint\(\)/);
  assert.match(read("packages/avante-engine-sdk/src/is-ip.js"), /Node-only/);
  assert.match(read("docs/absorb-is-ip.md"), /Browser safety is \*\*not\*\* proved/);
  assert.doesNotMatch(read("vendor/is-ip/node_modules/ip-regex/index.js"), /node:|process\.|require\(|Buffer\./);
});

test("R-615 embedded mirror: adapter and ESM vendor/nested modules answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-ip-embedded-"));
  try {
    const manifest = build({ out, revision: "r615-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-ip.js", "vendor/is-ip/index.js", "vendor/is-ip/license", "vendor/is-ip/AVANTE-PROVENANCE.md",
      "vendor/is-ip/node_modules/ip-regex/index.js", "vendor/is-ip/node_modules/super-regex/index.js",
      "vendor/is-ip/node_modules/time-span/index.js", "vendor/is-ip/node_modules/function-timeout/index.js",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-ip.js")).href);
      assert.equal(embedded.isIP("203.0.113.7"), true);
      assert.equal(embedded.ipVersion("2001:db8::1"), 6);
      assert.equal(embedded.isIP("localhost"), false);
      assert.equal(embedded.IS_IP_PROVENANCE.version, "5.0.1");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
