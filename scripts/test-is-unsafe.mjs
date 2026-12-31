#!/usr/bin/env node
/* R-783: whole MIT NaturalIntelligence/is-unsafe 2.0.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-unsafe.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/is-unsafe/src/index.js")).href)).default;
const { isUnsafe } = adapter;
const { HTML, XML, SVG, SQL, SQL_STRICT, SHELL, REDOS, NOSQL, LOG, VALID_CONTEXTS, whyUnsafe, allUnsafe } = adapter;

const PIN = "90f93ac66d772d0a7a3b5609e95872138be7dcb7";
const LICENSE_SHA = "8e75fc0e776c62ccadb8178ece8d3daa9ba7601fb0a49b2dfb0ea9a7a5c0aa07";
const PUBLISHED = {
  "LICENSE": "8e75fc0e776c62ccadb8178ece8d3daa9ba7601fb0a49b2dfb0ea9a7a5c0aa07",
  "README.md": "1ef23e42f499acfa6fecbef9deb9f58fd7fb052f9f1ef13522a51dd07fd06350",
  "package.json": "58138748ec6a0398716bb120530288118c0f277698290468a6eef5337ec5f5b8",
  "src/contexts/html.js": "5b3ae633876dc54aad930ecbed08453c9764a29674f751f019c3e04113456ef4",
  "src/contexts/log.js": "fe1678ab1c98db7387bea6892ec10a90a06a8e2ed01efb1ee577c3d155e4a395",
  "src/contexts/nosql.js": "e20a132033f105a29db1cfdb3d85bbadbb7206b9a7e3336bcb030a63d66b4ab2",
  "src/contexts/redos.js": "59ceb09d3fd2402e81ed7e5992245f2b398c7ceeb80141138f4eab5da0244586",
  "src/contexts/shell.js": "c26834ef2c968e8a4223a89b2d0e5653952bbf6f3eed95e5ba45465e1870eb65",
  "src/contexts/sql-strict.js": "16d6522ee4ecf4a91c4d29357ebc874844c266f2ae89ef2a92ec2d391f3762e9",
  "src/contexts/sql.js": "4de8a60302e6ab22ef5607ee88ab6dd6559221fb8620780fb874a1dcf3000d06",
  "src/contexts/svg.js": "42f7e6200eb024820506ad486b9195987ecf875f7b9d7aa50a3f4a61b96113cb",
  "src/contexts/xml.js": "2ae9cb95ada7140a80c1ad378f2c4c5f7360bc3f3f6480a96247712df8d8ab16",
  "src/index.cjs": "827e7cc23034bdad2831dac7d8c5da9bcc966f259425107074064a42dff1230a",
  "src/index.d.ts": "edffc193197d050d96323d3e0f215286fc074dc8c8b91b852c944b43ebe08c37",
  "src/index.js": "d7de69a1dc70398407e292434b1eb0a1bfeae5e0faccbb626bf0c4e38708f23b",
  "src/util/decode-entities.js": "9af5fd259a7d5a797ffe6ae614fa5beafa87ed2a221bf87036583aba9cc02edf"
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
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-783 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-unsafe/LICENSE"), true);
  assert.equal(sha256(read("vendor/is-unsafe/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/is-unsafe/LICENSE"), /MIT License|The MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-unsafe");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/NaturalIntelligence/is-unsafe");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "2.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 40);
  assert.equal(entry.bytes, 164925);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-unsafe/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "src/index.js": "0".repeat(64) } } }), [
    "vendor/is-unsafe/src/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-unsafe");
  assert.ok(licence);
  assert.equal(licence.name, "is-unsafe 2.0.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/NaturalIntelligence/is-unsafe/blob/90f93ac66d772d0a7a3b5609e95872138be7dcb7/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/is-unsafe/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-unsafe 2\.0\.4/);
  assert.equal(adapter.IS_UNSAFE_PROVENANCE.version, "2.0.4");
  assert.equal(adapter.IS_UNSAFE_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_UNSAFE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_UNSAFE_PROVENANCE.nested, {});
  assert.equal(adapter.default, isUnsafe);
  assert.equal(isUnsafe, raw);
});

test("R-783 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-unsafe/package.json"));
  assert.equal(upstream.name, "is-unsafe");
  assert.equal(upstream.version, "2.0.4");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test","test:watch"]);
});

test("R-783 adapter: fixed HTML, XML, SVG, SQL, shell, redos, NoSQL, log and custom checks with errors", async () => {
  await (function fixedIsUnsafe() {
    assert.equal(isUnsafe("<script>alert(1)</script>", HTML), true);
    assert.equal(isUnsafe("hello world", HTML), false);
    assert.equal(isUnsafe("javascript&#58;alert(1)", HTML), true);
    assert.equal(isUnsafe("a; DROP TABLE users;--", SQL), true);
    assert.equal(isUnsafe("normal text", SQL), false);
    assert.equal(isUnsafe("$(rm -rf /)", SHELL), true);
    assert.equal(isUnsafe("safe-name", SHELL), false);
    assert.equal(isUnsafe("(a+)+$", REDOS), true);
    assert.equal(isUnsafe("test", REDOS), false);
    assert.equal(isUnsafe('{"$gt":""}', NOSQL), true);
    assert.equal(isUnsafe("plain", NOSQL), false);
    assert.equal(isUnsafe("line\nbreak", LOG), true);
    assert.equal(isUnsafe("hello", LOG), false);
    assert.equal(isUnsafe("<svg onload=alert(1)>", SVG), true);
    assert.equal(isUnsafe("<root/>", XML), false);
    assert.equal(isUnsafe("abc123", /^\w+$/), true);
    assert.equal(isUnsafe("abc!", /^\w+$/), false);
    assert.equal(whyUnsafe("<script>x</script>", HTML).id, "html-script-open");
    assert.equal(whyUnsafe("hello", HTML), null);
    assert.ok(allUnsafe("<script>x</script>", HTML).length >= 1);
    assert.deepEqual(Object.keys(VALID_CONTEXTS).sort(), ["HTML", "LOG", "NOSQL", "REDOS", "SHELL", "SQL", "SQL-STRICT", "SVG", "XML"]);
    assert.equal(HTML.label, "HTML");
    assert.equal(SQL_STRICT.label, "SQL-STRICT");
    assert.throws(() => isUnsafe(123, HTML), /first argument must be a string/);
    assert.throws(() => isUnsafe("x", []), /context must not be an empty array/);
    assert.throws(() => isUnsafe("x", null), /second argument must be a PatternList/);
    assert.equal(raw("a; DROP TABLE users;--", SQL), isUnsafe("a; DROP TABLE users;--", SQL));
  })();
});

test("R-783 property: 400 seeded strings and contexts match raw vendor and explicit safety model", async () => {
  await (function propertyIsUnsafe() {
    const random = seeded(783);
    const cases = [
      { list: HTML, threat: (n) => "<script>alert(" + n + ")</script>", safe: (n) => "safeName" + n },
      { list: SQL, threat: (n) => "x; DROP TABLE t" + n + ";--", safe: (n) => "safeName" + n },
      { list: SHELL, threat: (n) => "$(echo " + n + ")", safe: (n) => "safeName" + n },
      { list: REDOS, threat: () => "(a+)+$", safe: (n) => "abc" + n },
      { list: NOSQL, threat: (n) => '{"$gt":"' + n + '"}', safe: (n) => "plain" + n },
      { list: LOG, threat: (n) => "line" + n + "\nbreak", safe: (n) => "line" + n + " end" },
    ];
    for (let i = 0; i < 400; i += 1) {
      const entry = cases[Math.floor(random() * cases.length)];
      const n = Math.floor(random() * 100000);
      const threat = random() < 0.5;
      const value = threat ? entry.threat(n) : entry.safe(n);
      const actual = isUnsafe(value, entry.list);
      assert.equal(actual, raw(value, entry.list), "raw parity " + i);
      assert.equal(actual, threat, "boolean model " + i);
      const why = whyUnsafe(value, entry.list);
      assert.equal(why !== null, threat, "why model " + i);
      assert.equal(allUnsafe(value, entry.list).length > 0, threat, "all model " + i);
    }
  })();
});

test("R-783 call-site evaluation: no production is-unsafe adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-unsafe.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-unsafe|src\/is-unsafe\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-unsafe.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-unsafe.md"), /nothing can\s+be safely halved/);
});

test("R-783 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-unsafe/src/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-unsafe.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/is-unsafe/src/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-is-unsafe.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-unsafe.md"), /No browser\s+run was made/);
});

test("R-783 embedded mirror: adapter and vendor unsafe string detection across contexts outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-unsafe-embedded-"));
  try {
    const manifest = build({ out, revision: "r783-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-unsafe.js",
      "vendor/is-unsafe/src/index.js",
      "vendor/is-unsafe/src/contexts/html.js",
      "vendor/is-unsafe/src/contexts/xml.js",
      "vendor/is-unsafe/src/contexts/svg.js",
      "vendor/is-unsafe/src/contexts/sql.js",
      "vendor/is-unsafe/src/contexts/sql-strict.js",
      "vendor/is-unsafe/src/contexts/shell.js",
      "vendor/is-unsafe/src/contexts/redos.js",
      "vendor/is-unsafe/src/contexts/nosql.js",
      "vendor/is-unsafe/src/contexts/log.js",
      "vendor/is-unsafe/src/util/decode-entities.js",
      "vendor/is-unsafe/package.json",
      "vendor/is-unsafe/LICENSE",
      "vendor/is-unsafe/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-unsafe.js")).href);
      await (function embeddedIsUnsafe(embedded) {
    assert.equal(embedded.isUnsafe("<script>alert(1)</script>", embedded.HTML), true);
    assert.equal(embedded.isUnsafe("hello world", embedded.SQL), false);
    assert.equal(embedded.whyUnsafe("a; DROP TABLE t;--", embedded.SQL).id, "sql-drop-table");
    assert.equal(embedded.allUnsafe("<script>x</script>", embedded.HTML).length >= 1, true);
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
