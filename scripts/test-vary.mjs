#!/usr/bin/env node
/* R-626: whole MIT jshttp/vary v2.0.0 vendor tree plus published dist,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/vary.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/vary/dist/index.js")).href);
const { append, format, parse, vary } = adapter;

const PIN = "d31197cae861dccf2f635a805cc91a4aaf745eb5";
const LICENSE_SHA = "bd47ce7b88c7759630d1e2b9fcfa170a0f1fde522be09e13fb1581a79d090400";
const PUBLISHED = {
  "LICENSE": LICENSE_SHA,
  "README.md": "3b1a2d1477cbf0d9821e4ab73c0f3994196b405e7025c32f11193c4157416275",
  "package.json": "f7ee81a17b4037dd498ffdb7ea2766c2aac3e2251d33cd2517915973381370f7",
  "dist/index.d.ts": "c393e3e8e5207c5a4c7db6c7f0537ab0cfaf627043e959bc9c34bde286a90679",
  "dist/index.js": "848d24ce2b4be6945b3f5a1d5ca656232e598a23bac39002c0ce079988d6a190",
  "dist/index.js.map": "b0a227bd7db3f3835bf82c4bc81a500a5786616ea003303479397b3d99f48aa7",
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

test("R-626 vendor: whole pinned MIT vary repo plus published dist, licence, notices and provenance", () => {
  assert.equal(exists("vendor/vary/LICENSE"), true);
  assert.equal(sha256(read("vendor/vary/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/vary/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "vary");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jshttp/vary");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 18);
  assert.equal(entry.bytes, 161136);
  for (const expected of ["src/index.ts", "src/index.spec.ts", "dist/index.js", "dist/index.js.map", "package.json", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/index.js": "0".repeat(64) } } }), [
    "vendor/vary/dist/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/vary/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "vary");
  assert.ok(licence);
  assert.equal(licence.name, "vary 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/jshttp/vary/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/vary/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /vary 2\.0\.0/);
  assert.equal(adapter.VARY_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.VARY_PROVENANCE.commit, PIN);
  assert.equal(adapter.VARY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.VARY_PROVENANCE.nested, {});
});

test("R-626 upstream pin: MIT licence, zero deps/peers/optional, upstream prepare hook and no install hook", () => {
  const upstream = JSON.parse(read("vendor/vary/package.json"));
  assert.equal(upstream.name, "vary");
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

test("R-626 adapter: fixed parse/append/format/vary behavior and exact errors", () => {
  assert.deepEqual(parse(""), []);
  assert.deepEqual(parse(" ) , "), [")"]);
  assert.deepEqual(parse("Accept-Encoding, User-Agent"), ["Accept-Encoding", "User-Agent"]);
  assert.deepEqual(parse("  Accept-Encoding ,\tUser-Agent\t, , Origin "), ["Accept-Encoding", "User-Agent", "Origin"]);
  assert.equal(append("", "Accept-Encoding"), "Accept-Encoding");
  assert.equal(append("Accept-Encoding", "User-Agent"), "Accept-Encoding, User-Agent");
  assert.equal(append("Accept-Encoding", "accept-encoding"), "Accept-Encoding");
  assert.equal(append("Accept-Encoding, User-Agent", "Origin"), "Accept-Encoding, User-Agent, Origin");
  assert.equal(append("Accept-Encoding", ["Accept-Encoding", "User-Agent"]), "Accept-Encoding, User-Agent");
  assert.equal(append("Accept-Encoding", "*"), "*");
  assert.equal(append("*", "Origin"), "*");
  assert.equal(append("", ["*", "Origin"]), "*");
  assert.equal(append("", []), "");
  assert.equal(format([]), "");
  assert.equal(format(["Accept-Encoding"]), "Accept-Encoding");
  assert.equal(format(["Accept-Encoding", "User-Agent"]), "Accept-Encoding, User-Agent");
  assert.throws(() => append("", "bad name"), { name: "TypeError", message: "Vary field contains invalid characters: bad name" });
  assert.equal(append("", ""), "");
  assert.equal(append("Accept-Encoding", ""), "Accept-Encoding");
  assert.throws(() => format(["bad,name"]), { name: "TypeError", message: "Vary field contains invalid characters: bad,name" });
  const headers = {};
  const res = { getHeader: (name) => headers[name.toLowerCase()], setHeader: (name, value) => { headers[name.toLowerCase()] = value; } };
  vary(res, "Accept-Encoding");
  assert.equal(headers["vary"], "Accept-Encoding");
  vary(res, "User-Agent");
  assert.equal(headers["vary"], "Accept-Encoding, User-Agent");
  vary(res, "user-agent");
  assert.equal(headers["vary"], "Accept-Encoding, User-Agent");
  const arrayHeaders = { vary: ["Accept-Encoding", "User-Agent"] };
  const res2 = { getHeader: () => arrayHeaders.vary, setHeader: (_, value) => { arrayHeaders.vary = value; } };
  vary(res2, "Origin");
  assert.equal(arrayHeaders.vary, "Accept-Encoding, User-Agent, Origin");
  const emptyHeaders = {};
  const res3 = { getHeader: () => "", setHeader: (name, value) => { emptyHeaders[name] = value; } };
  vary(res3, []);
  assert.deepEqual(emptyHeaders, {});
  vary(res3, "*");
  assert.equal(emptyHeaders.Vary, "*");
});

test("R-626 property: 300 seeded Vary operations match raw vendor output and keep invariants", () => {
  const random = seeded(626);
  const names = ["Accept-Encoding", "User-Agent", "Origin", "accept-encoding", "*", "X-Custom", "A", "B"];
  const alphabet = "abcXYZ012-_, \t";
  for (let i = 0; i < 300; i += 1) {
    const length = Math.floor(random() * 30);
    let header = "";
    for (let j = 0; j < length; j += 1) header += alphabet[Math.floor(random() * alphabet.length)];
    assert.deepEqual(parse(header), raw.parse(header), JSON.stringify(header));
    const p = parse(header);
    for (const member of p) {
      assert.equal(member, member.trim());
      assert.notEqual(member, "");
    }
    const field = random() < 0.2 ? [names[Math.floor(random() * names.length)], names[Math.floor(random() * names.length)]] : names[Math.floor(random() * names.length)];
    const a = append(header, field);
    assert.equal(a, raw.append(header, field), JSON.stringify([header, field]));
    assert.equal(typeof a, "string");
    assert.equal(append(header, field), a);
    if (a !== "*") {
      const members = parse(a);
      for (const member of members) assert.equal(member, member.trim());
      assert.equal(format(names), names.join(", "));
    }
  }
});

test("R-626 call-site evaluation: no production Vary header handler or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/vary.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/vary|src\/vary\.js|["']Vary["']|getHeader\(["']Vary|setHeader\(["']Vary/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript handles Vary headers");
  assert.match(read("docs/absorb-vary.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-vary.md"), /Nothing can be safely halved/);
});

test("R-626 browser boundary: adapter and published dist runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/vary.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/vary/dist/index.js").replace(/^\/\/# sourceMappingURL=.*$/gm, "");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export\s+(?:function|\{)/);
  assert.match(read("docs/absorb-vary.md"), /No browser build or browser run was made\s+here/);
});

test("R-626 embedded mirror: adapter and vendor ESM handle Vary outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-vary-embedded-"));
  try {
    const manifest = build({ out, revision: "r626-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/vary.js", "vendor/vary/dist/index.js", "vendor/vary/package.json",
      "vendor/vary/LICENSE", "vendor/vary/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/vary.js")).href);
      assert.equal(embedded.append("Accept-Encoding", "User-Agent"), "Accept-Encoding, User-Agent");
      assert.deepEqual(embedded.parse(" A , B "), ["A", "B"]);
      assert.equal(embedded.VARY_PROVENANCE.version, "2.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
