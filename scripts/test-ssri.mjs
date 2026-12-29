#!/usr/bin/env node
/* R-618: whole ISC npm/ssri v14.0.0 vendor tree with nested ISC minipass
   7.0.3 tree, separate Node-only adapter, call-site evaluation, seeded SRI
   invariants and embedded mirror proof. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { Readable } from "node:stream";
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
const require = createRequire(import.meta.url);
const raw = require(join(ROOT, "vendor/ssri/lib/index.js"));
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ssri.js")).href);
const { parse, stringify, fromHex, fromData, fromStream, checkData, checkStream } = adapter;

const PIN = "b70a4da34d0ead6cf258b5499298f727e3cbc4b5";
const LICENSE_SHA = "3749709146345fa15546aaba4e3ab1b3b92a4d930077b5bc32d90815cb63afaf";
const MP_PIN = "8d95dcac2d3e769bbb8e66d721ce8359a1380d42";
const MP_LICENSE_SHA = "833faa18ac4b83a6372c05b3643d0d44ecd27d6627b8cd19b0f48fe74260cf39";
const SSRI_PUBLISHED = {
  "LICENSE.md": "3749709146345fa15546aaba4e3ab1b3b92a4d930077b5bc32d90815cb63afaf",
  "README.md": "d2378a8edf9eee5fe7cd8ef386e74448032a9c517b53a7a14f61d603c936a36c",
  "lib/index.js": "e36be1a5e67217f423148f206bce2ea3aa04bb1271e5ea8069836c4a331f4d3b",
  "package.json": "915c1addb2ba51bebb0ddf25c3bf8b75717f7063d8705258478f2b84d34a970d",
};
const MP_PUBLISHED = {
  "LICENSE": "833faa18ac4b83a6372c05b3643d0d44ecd27d6627b8cd19b0f48fe74260cf39",
  "README.md": "69b9d3a872f51d6337f26b6840d0634e6396b025a7abe9803814f13b04ba46f5",
  "package.json": "f75cda17a0051c4144b0905620ec50b9d03ad388aa69f34541b6ccc7ee595974",
  "dist/cjs/index.d.ts": "a51ec9402dd2f95cdb131d1dbb28dda7bcee9fe1d34979bff611a6bab43ca265",
  "dist/cjs/index.d.ts.map": "e246891f1e367a71bfde63c44c54d62407a48485be81d172ca9dea582ac0f421",
  "dist/cjs/index.js": "16ef9ff378badfb158137ba9b34539e9f05ca1e8ba8f65a02d8b4e7d93003c7f",
  "dist/cjs/index.js.map": "a088205c0befce92181fece9899c7f4ce4bee99e0be163a100091132e33a6a24",
  "dist/cjs/package.json": "8005a3491db7d92f36ac66369861589f9c47123d3a7c71e643fc2c06168cd45a",
  "dist/mjs/index.d.ts": "a51ec9402dd2f95cdb131d1dbb28dda7bcee9fe1d34979bff611a6bab43ca265",
  "dist/mjs/index.d.ts.map": "e246891f1e367a71bfde63c44c54d62407a48485be81d172ca9dea582ac0f421",
  "dist/mjs/index.js": "aec793d069ed40c29c283ea4c377b267080e15c1b8481be5da692106d647f23f",
  "dist/mjs/index.js.map": "5c4746af1e9396a29a534beb2f098295bb250057db41f133615ccf68453a9030",
  "dist/mjs/package.json": "3ca9d4afd21425087cf31893b8f9f63c81b0b8408db5e343ca76e5f8aa26ab9a",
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

test("R-618 vendor: whole pinned ISC ssri plus nested ISC minipass tree, licences and notices", () => {
  assert.equal(exists("vendor/ssri/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/ssri/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/ssri/LICENSE.md"), /ISC License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ssri");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/npm/ssri");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "14.0.0");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 280);
  assert.equal(entry.bytes, 778227);
  for (const expected of [
    "lib/index.js", "package.json", "README.md", "test/parse.js", "test/check.js",
    "benchmarks/parse.js", "AVANTE-PROVENANCE.md",
    "node_modules/minipass/LICENSE", "node_modules/minipass/package.json",
    "node_modules/minipass/dist/cjs/index.js", "node_modules/minipass/dist/mjs/index.js",
    "node_modules/minipass/src/index.ts",
  ]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  for (const [path, digest] of Object.entries(SSRI_PUBLISHED)) {
    assert.equal(entry.files[path], digest, `ssri ${path} hash in manifest`);
    assert.equal(sha256(read(`vendor/ssri/${path}`)), digest, `ssri ${path} hash on disk`);
  }
  for (const [path, digest] of Object.entries(MP_PUBLISHED)) {
    const full = `node_modules/minipass/${path}`;
    assert.equal(entry.files[full], digest, `minipass ${full} hash in manifest`);
    assert.equal(sha256(read(`vendor/ssri/${full}`)), digest, `minipass ${full} hash on disk`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/") || path.includes("/.git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/ssri/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(entry.note, new RegExp(`minipass 7\\.0\\.3 at ${MP_PIN}`));
  assert.match(entry.note, /whole repo plus 10 published dist files/);
  assert.equal(sha256(read("vendor/ssri/node_modules/minipass/LICENSE")), MP_LICENSE_SHA);
  assert.equal(entry.files["node_modules/minipass/LICENSE"], MP_LICENSE_SHA);
  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.ssri.licence, "ISC");
  assert.deepEqual(byId.ssri.paths, ["vendor/ssri/"]);
  assert.equal(byId.minipass.licence, "ISC");
  assert.deepEqual(byId.minipass.paths, ["vendor/ssri/node_modules/minipass/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### ssri 14\.0\.0/);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### minipass 7\.0\.3/);
  assert.match(read("lib/licences.generated.js"), /"id": "ssri"/);
  assert.match(read("lib/licences.generated.js"), /"id": "minipass"/);
  assert.equal(adapter.SSRI_PROVENANCE.package, "ssri");
  assert.equal(adapter.SSRI_PROVENANCE.version, "14.0.0");
  assert.equal(adapter.SSRI_PROVENANCE.commit, PIN);
  assert.equal(adapter.SSRI_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.equal(adapter.SSRI_PROVENANCE.nested.minipass.version, "7.0.3");
  assert.equal(adapter.SSRI_PROVENANCE.nested.minipass.commit, MP_PIN);
  assert.equal(adapter.SSRI_PROVENANCE.nested.minipass.licenseSha256, MP_LICENSE_SHA);
});

test("R-618 upstream pin: ISC ssri 14.0.0 and nested ISC minipass 7.0.3 keep exact edges and hooks", () => {
  const pkg = JSON.parse(read("vendor/ssri/package.json"));
  assert.equal(pkg.name, "ssri");
  assert.equal(pkg.version, "14.0.0");
  assert.equal(pkg.license, "ISC");
  assert.equal(pkg.main, "lib/index.js");
  assert.deepEqual(pkg.dependencies, { minipass: "^7.0.3" });
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  assert.equal(pkg.bundleDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts?.[hook], undefined, `ssri no ${hook} hook`);
  }
  const mp = JSON.parse(read("vendor/ssri/node_modules/minipass/package.json"));
  assert.equal(mp.name, "minipass");
  assert.equal(mp.version, "7.0.3");
  assert.equal(mp.license, "ISC");
  assert.equal(mp.main, "./dist/cjs/index.js");
  assert.equal(mp.exports["."].require.default, "./dist/cjs/index.js");
  assert.equal(mp.exports["."].import.default, "./dist/mjs/index.js");
  assert.deepEqual(mp.dependencies || {}, {});
  assert.deepEqual(mp.peerDependencies || {}, {});
  assert.deepEqual(mp.optionalDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall"]) {
    assert.equal(mp.scripts?.[hook], undefined, `minipass no ${hook} hook`);
  }
  assert.match(mp.scripts?.prepare || "", /tsc -p tsconfig\.json/);
  assert.equal(typeof raw.parse, "function");
  assert.equal(adapter.default, raw);
  assert.equal(adapter.ssri, raw);
  for (const name of ["parse", "stringify", "fromHex", "fromData", "fromStream", "checkData", "checkStream", "integrityStream", "create"]) {
    assert.equal(adapter[name], raw[name], `${name} export equals raw`);
  }
});

test("R-618 adapter: fixed SRI parse, generate, check, metadata, strict and stream cases", async () => {
  const hello = Buffer.from("hello");
  const integrity = "sha512-m3HSJL1i83hdltRq0+o9czGb+8KJDKra4t/3JRlnPKcjI8PZm6XBHXx6zG4UuMXaDEZjR1wuXDre9G9zvN7AQw==";
  assert.equal(fromData(hello).toString(), integrity);
  assert.equal(fromData("hello", { algorithms: ["sha256"] }).toString(), "sha256-LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=");
  assert.equal(adapter.fromData(hello).toString(), raw.fromData(hello).toString());
  assert.ok(checkData(hello, integrity));
  assert.equal(checkData(Buffer.from("hellx"), integrity), false);

  const meta = parse("sha512-abc?foo=bar");
  assert.equal(stringify(meta), "sha512-abc?foo=bar");
  assert.ok(meta.match({ algorithm: "sha512", digest: "abc", options: ["foo"] }));
  const known = "sha512-9KhgCRIx/AmzC8xqYJTZRrnO8OW2Pxyl2DIMZSBOr0oDvtEFyht3xpp71j/r/pAe1DM+JI/A+line3jUBgzQ7A==?foo";
  const parsedKnown = parse(known);
  assert.equal(stringify(parsedKnown), known);
  assert.ok(parsedKnown.match({ algorithm: "sha512", digest: "9KhgCRIx/AmzC8xqYJTZRrnO8OW2Pxyl2DIMZSBOr0oDvtEFyht3xpp71j/r/pAe1DM+JI/A+line3jUBgzQ7A==" }));
  assert.equal(parsedKnown.match({ algorithm: "sha512", digest: "AAAA" }), false);

  assert.equal(parse("md5-abc sha512-" + integrity.slice(7), { strict: true }).toString(), integrity);
  assert.equal(parse("sha512-abc", { strict: true }), null);
  assert.equal(fromHex("00ff", "sha256").toString(), "sha256-AP8=");
  const hp = parse(integrity);
  assert.equal(hp.pickAlgorithm(), "sha512");
  assert.equal(hp.hexDigest(), createHash("sha512").update(hello).digest("hex"));
  assert.equal(
    hp.concat(fromData("bye", { algorithms: ["sha256"] })).toString(),
    `${integrity} sha256-tJ9CWn4fnP84VjKa2iI/L502jxWgDPSN8WypWYYTf+g=`,
  );
  assert.equal(
    stringify(hp.concat(fromData("x", { algorithms: ["sha256"] })), { sep: "\n" }),
    `${integrity}\nsha256-${createHash("sha256").update("x").digest("base64")}`,
  );

  assert.equal((await fromStream(Readable.from(["hel", "lo"]))).toString(), integrity);
  assert.equal((await raw.fromStream(Readable.from(["hel", "lo"]))).toString(), integrity);
  const streamed = await checkStream(Readable.from(["hel", "lo"]), integrity);
  assert.ok(streamed);
  assert.equal(streamed.algorithm, "sha512");
  await assert.rejects(checkStream(Readable.from(["nope"]), integrity), (error) => error.code === "EINTEGRITY");
});

test("R-618 property: 200 seeded payloads match standard digests, raw ssri and check/match invariants", async () => {
  const rng = seeded(20261229);
  const algorithms = ["sha256", "sha384", "sha512"];
  const pick = (list) => list[Math.floor(rng() * list.length)];
  let checked = 0;
  for (let round = 0; round < 200; round += 1) {
    const length = Math.floor(rng() * 96);
    const bytes = Buffer.from(Array.from({ length }, () => Math.floor(rng() * 256)));
    const snapshot = Buffer.from(bytes);
    const picked = algorithms.filter(() => rng() < 0.65);
    if (picked.length === 0) picked.push(pick(algorithms));
    const opts = { algorithms: picked };
    const made = fromData(bytes, opts);
    assert.deepEqual(bytes, snapshot, `input buffer not mutated round ${round}`);
    assert.equal(made.toString(), raw.fromData(bytes, opts).toString(), `raw parity round ${round}`);
    for (const alg of picked) {
      const expected = `${alg}-${createHash(alg).update(bytes).digest("base64")}`;
      assert.equal(made[alg][0].toString(), expected, `${alg} standard digest round ${round}`);
      assert.ok(made.match({ algorithm: alg, digest: expected.slice(alg.length + 1) }), `match round ${round}`);
    }
    const text = made.toString();
    const reparsed = parse(text);
    assert.equal(stringify(reparsed), text, `stringify parse round ${round}`);
    assert.equal(stringify(raw.parse(text)), text, `raw parse stringify round ${round}`);
    assert.equal(reparsed.pickAlgorithm(), algorithms.filter((a) => picked.includes(a)).at(-1), `pick strongest round ${round}`);
    assert.ok(checkData(bytes, text), `checkData match round ${round}`);
    assert.equal(checkData(Buffer.concat([bytes, Buffer.from("x")]), text), false, `checkData mismatch round ${round}`);
    assert.ok((await checkStream(Readable.from([bytes.subarray(0, length >> 1), bytes.subarray(length >> 1)]), text)), `checkStream round ${round}`);
    const other = fromData(Buffer.concat([bytes, Buffer.from([round & 255])]), { algorithms: [pick(picked)] });
    const combined = reparsed.concat(other);
    assert.equal(combined.toString(), raw.parse(text).concat(raw.parse(other.toString())).toString(), `concat parity round ${round}`);
    assert.ok(combined.match({ algorithm: picked[0], digest: reparsed[picked[0]][0].digest }), `concat retains entry round ${round}`);
    assert.equal((await fromStream(Readable.from([bytes]), opts)).toString(), text, `fromStream round ${round}`);
    assert.equal((await raw.fromStream(Readable.from([bytes]), opts)).toString(), text, `fromStream raw parity round ${round}`);
    checked += 1;
  }
  assert.equal(checked, 200);
});

test("R-618 call-site evaluation: no hand-written SRI parsing or comparison exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let sriUsers = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/ssri.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/\bssri\b|vendor\/ssri|src\/ssri\.js|fromData\s*\(|checkData\s*\(|\bfromHex\s*\(|["']sha(?:256|384|512)-["'`]/.test(text)) sriUsers += 1;
    assert.doesNotMatch(text, /vendor\/ssri|src\/ssri\.js/, `${rel} does not import ssri adapter`);
  }
  assert.equal(sriUsers, 0, "no production JavaScript SRI parsing or comparison exists");
  for (const rel of ["scripts/vendor-agents.mjs", "scripts/sources.mjs", "scripts/api-types-doc.mjs"]) {
    assert.match(read(rel), /createHash\("sha256"\)/);
    assert.match(read(rel), /digest\("hex"\)/);
  }
});

test("R-618 Node-only boundary: ssri needs node:crypto/minipass and adapter uses createRequire", () => {
  assert.match(read("packages/avante-engine-sdk/src/ssri.js"), /from "node:module"/);
  assert.match(read("packages/avante-engine-sdk/src/ssri.js"), /createRequire\(import\.meta\.url\)/);
  assert.match(read("vendor/ssri/lib/index.js"), /require\('crypto'\)/);
  assert.match(read("vendor/ssri/lib/index.js"), /require\('minipass'\)/);
  assert.match(read("docs/absorb-ssri.md"), /browser safety is not claimed/i);
  assert.match(read("vendor/ssri/node_modules/minipass/dist/cjs/package.json"), /"type":\s*"commonjs"/);
});

test("R-618 embedded mirror: adapter and CommonJS ssri/minipass runtime answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ssri-embedded-"));
  try {
    const manifest = build({ out, revision: "r618-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/ssri.js", "vendor/ssri/lib/index.js", "vendor/ssri/LICENSE.md",
      "vendor/ssri/AVANTE-PROVENANCE.md", "vendor/ssri/node_modules/minipass/LICENSE",
      "vendor/ssri/node_modules/minipass/package.json",
      "vendor/ssri/node_modules/minipass/dist/cjs/index.js",
      "vendor/ssri/node_modules/minipass/dist/cjs/package.json",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ssri.js")).href);
      const sri = embedded.fromData("hello");
      assert.equal(sri.toString(), "sha512-m3HSJL1i83hdltRq0+o9czGb+8KJDKra4t/3JRlnPKcjI8PZm6XBHXx6zG4UuMXaDEZjR1wuXDre9G9zvN7AQw==");
      assert.ok(embedded.checkData("hello", sri.toString()));
      assert.equal(embedded.checkData("bye", sri.toString()), false);
      assert.equal(embedded.SSRI_PROVENANCE.version, "14.0.0");
      assert.equal(embedded.SSRI_PROVENANCE.nested.minipass.version, "7.0.3");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
