#!/usr/bin/env node
/* R-776: whole MIT rawify/Fraction.js 5.2.2 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/fraction.js.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/fraction.js/dist/fraction.js")).href)).default;
const { Fraction } = adapter;

const PIN = "859b36ee3de85172343b1cee23f3fb5d018ed091";
const LICENSE_SHA = "ea6916b674c353de0e9b84b9c91e3b3f8c620a1000d6a65662961b8a67840f19";
const PUBLISHED = {
  "CHANGELOG.md": "fe3901877a9ba4ba3b5e5f21eb859aaf23230e464059e14153f00d20ca589bea",
  "LICENSE": "ea6916b674c353de0e9b84b9c91e3b3f8c620a1000d6a65662961b8a67840f19",
  "README.md": "cfa8260384a4dc25769f7d88bca5231603f27d5d7a04155310dce0ebe52a9434",
  "dist/fraction.js": "72b053e42c79ebf84ed9ade2a178e6891925fe36c3c38cf1e617ccacd4be5395",
  "dist/fraction.min.js": "0969eb6e9222429e60e4aadffac508099b20f4e6333b8d5d3975cc2ae975620d",
  "dist/fraction.mjs": "f04ec681ebc37bfe428746e1d1930788508e190cdc20d48580f39c96db8ba89b",
  "examples/angles.js": "380a01723f46245a95f8d94995bee280b7a02fc54660474ef99abb80b98caf39",
  "examples/approx.js": "598a12c0a53b54996d6bdfde358702b87c1ddb5bfa9e56419ded77ff41e596ec",
  "examples/egyptian.js": "03ee53c7ee8f26d32c45d674a21fd2b1320653c5136c7a903aa734e914d919cc",
  "examples/hesse-convergence.js": "444cb65376f8b9b7936b321cbfb2d33aeb341c07078542340966068c6dfb22bc",
  "examples/integrate.js": "bf29b11fae40ba760f6d622b8b6776799bbbc6c6e9513bd0fd7d83b0d4f9a280",
  "examples/ratio-chain.js": "8a054cbf74cef86e78407a6920b3f5b3fa52acd5c94effd2f310c732afe75dfa",
  "examples/rational-pow.js": "11d6d48f223e229523fce2414da6255a9e28975cba7574e9e98fedbe231b2b3b",
  "examples/tape-measure.js": "cb2325faa50b1a5fe3db2d19c10e18593213c8f2bb155b4a4a9015156bd8f987",
  "examples/toFraction.js": "d0ea20d0e91217352d02e3e9dbdff389a0e762b37b388482baf53a06c03a1ed8",
  "examples/valueOfPi.js": "62b3ae4996324c669f7a4db131da9362d8b2981871bce23b2508b75f6cf0bb40",
  "fraction.d.ts": "7c36cc571a59a2222ecced151452c6856f4bea77895a61aaf3900362647f6b25",
  "package.json": "90d4050a147c00198726fc8c18f5b2256be163ed5fcd3b02a41c3beea2c34d71",
  "src/fraction.js": "3614379d3c315fb65a14408a92f22b838c1592f92ed01059227b81951889a02c",
  "tests/fraction.test.js": "549acfde216efcbd84a2cdc3bd12db689a9d47fb22c1d465dd5cf4c486d6b641"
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

test("R-776 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/fraction.js/LICENSE"), true);
  assert.equal(sha256(read("vendor/fraction.js/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/fraction.js/LICENSE"), /MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "fraction.js");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/rawify/Fraction.js");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.2.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 22);
  assert.equal(entry.bytes, 146496);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/fraction.js/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "dist/fraction.js": "0".repeat(64) } } }), [
    "vendor/fraction.js/dist/fraction.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "fraction.js");
  assert.ok(licence);
  assert.equal(licence.name, "fraction.js 5.2.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/rawify/Fraction.js/blob/859b36ee3de85172343b1cee23f3fb5d018ed091/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/fraction.js/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /fraction\.js 5\.2\.2/);
  assert.equal(adapter.FRACTION_JS_PROVENANCE.version, "5.2.2");
  assert.equal(adapter.FRACTION_JS_PROVENANCE.commit, PIN);
  assert.equal(adapter.FRACTION_JS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FRACTION_JS_PROVENANCE.nested, {});
  assert.equal(adapter.default, Fraction);
  assert.equal(Fraction, raw);
});

test("R-776 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/fraction.js/package.json"));
  assert.equal(upstream.name, "fraction.js");
  assert.equal(upstream.version, "5.2.2");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build","test"]);
});

test("R-776 adapter: fixed parsing, reduction, negatives, mixed forms, arithmetic, comparison, gcd, lcm, rounding and errors", async () => {
  await (function fixedFraction() {
    const a = new Fraction(3, 4);
    assert.equal(a.toFraction(), "3/4");
    assert.equal(a.toFraction(true), "3/4");
    assert.equal(String(a.s), "1");
    assert.equal(String(a.n), "3");
    assert.equal(String(a.d), "4");
    assert.equal(new Fraction(1, -2).toFraction(), "-1/2");
    assert.equal(new Fraction("1.25").toFraction(), "5/4");
    assert.equal(new Fraction("0.(3)").toFraction(), "1/3");
    assert.equal(new Fraction(5, 4).toFraction(true), "1 1/4");
    assert.equal(new Fraction(5, 4).toFraction(), "5/4");
    assert.equal(new Fraction(5, 4).toString(), "1.25");
    assert.equal(new Fraction(1, 3).add(1, 6).toFraction(), "1/2");
    assert.equal(new Fraction(5, 4).sub(2, 3).toFraction(), "7/12");
    assert.equal(new Fraction(5, 4).mul(2, 3).toFraction(), "5/6");
    assert.equal(new Fraction(5, 4).div(2, 3).toFraction(), "15/8");
    assert.equal(new Fraction(5, 4).compare(2, 3), 1);
    assert.equal(new Fraction(1, 3).equals("2/6"), true);
    assert.equal(new Fraction(1, 3).equals("1/2"), false);
    assert.equal(new Fraction(5, 4).gcd(2, 3).toFraction(), "1/12");
    assert.equal(new Fraction(5, 4).lcm(2, 3).toFraction(), "10");
    assert.equal(new Fraction(7, 3).round(2).toFraction(), "233/100");
    assert.equal(new Fraction(7, 3).ceil(1).toFraction(), "12/5");
    assert.equal(new Fraction(7, 3).floor(1).toFraction(), "23/10");
    assert.throws(() => new Fraction(1, 0), /Division by Zero/);
    assert.throws(() => new Fraction("abc"), /Invalid argument/);
    assert.throws(() => new Fraction(1, 3).div(0), /Division by Zero/);
  })();
});

test("R-776 property: 400 seeded fractions match raw vendor and explicit BigInt rational arithmetic model", async () => {
  await (function propertyFraction() {
    function gcd(a, b) {
      a = a < 0n ? -a : a;
      b = b < 0n ? -b : b;
      while (b) { const t = a % b; a = b; b = t; }
      return a;
    }
    function normalize(n, d) {
      if (d === 0n) throw new Error("Division by Zero");
      if (d < 0n) { n = -n; d = -d; }
      const g = gcd(n, d) || 1n;
      return {n: n / g, d: d / g};
    }
    function text(model) {
      if (model.n === 0n) return "0";
      const sign = model.n < 0n ? "-" : "";
      const num = model.n < 0n ? -model.n : model.n;
      return model.d === 1n ? sign + String(num) : sign + String(num) + "/" + String(model.d);
    }
    function check(instance, model, label) {
      const expectedSign = model.n < 0n ? "-1" : "1";
      const expectedNum = model.n < 0n ? -model.n : model.n;
      assert.equal(String(instance.s), expectedSign, label + " sign");
      assert.equal(String(instance.n), String(expectedNum), label + " numerator");
      assert.equal(String(instance.d), String(model.d), label + " denominator");
      assert.equal(instance.toFraction(), text(model), label + " text");
    }
    const random = seeded(776);
    for (let i = 0; i < 400; i += 1) {
      let an = Math.floor(random() * 401) - 200;
      if (an === 0 && i % 9 === 0) an = 1;
      const ad = 1 + Math.floor(random() * 50);
      let bn = Math.floor(random() * 401) - 200;
      if (bn === 0) bn = 1;
      const bd = 1 + Math.floor(random() * 50);
      const ma = normalize(BigInt(an), BigInt(ad));
      const mb = normalize(BigInt(bn), BigInt(bd));
      const rawA = new raw(an, ad);
      const rawB = new raw(bn, bd);
      const actA = new Fraction(an, ad);
      const actB = new Fraction(bn, bd);
      check(actA, ma, "a " + i);
      check(rawA, ma, "raw a " + i);
      check(actB, mb, "b " + i);
      check(rawB, mb, "raw b " + i);
      assert.equal(actA.toFraction(), rawA.toFraction(), "raw a text " + i);
      assert.equal(actA.toString(), rawA.toString(), "raw a decimal " + i);
      const cases = [
        ["add", normalize(ma.n * mb.d + mb.n * ma.d, ma.d * mb.d)],
        ["sub", normalize(ma.n * mb.d - mb.n * ma.d, ma.d * mb.d)],
        ["mul", normalize(ma.n * mb.n, ma.d * mb.d)],
        ["div", normalize(ma.n * mb.d, ma.d * mb.n)],
        ["mod", null]
      ];
      for (const [op, expected] of cases) {
        if (op === "mod") continue;
        const rawResult = rawA[op](rawB);
        const actResult = actA[op](actB);
        check(actResult, expected, op + " " + i);
        check(rawResult, expected, "raw " + op + " " + i);
        assert.equal(actResult.toFraction(), rawResult.toFraction(), "raw " + op + " text " + i);
      }
      const compareExpected = ma.n * mb.d < mb.n * ma.d ? -1 : ma.n * mb.d > mb.n * ma.d ? 1 : 0;
      assert.equal(actA.compare(actB), compareExpected, "compare " + i);
      assert.equal(rawA.compare(rawB), compareExpected, "raw compare " + i);
      assert.equal(actA.equals(actB), compareExpected === 0, "equals " + i);
      assert.equal(rawA.equals(rawB), compareExpected === 0, "raw equals " + i);
      assert.equal(actA.lt(actB), compareExpected < 0, "lt " + i);
      assert.equal(actA.gt(actB), compareExpected > 0, "gt " + i);
    }
  })();
});

test("R-776 call-site evaluation: no production fraction.js adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/fraction.js.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/fraction.js|src\/fraction.js\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-fraction.js.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-fraction.js.md"), /nothing can\s+be safely halved/);
});

test("R-776 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/fraction.js/dist/fraction.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/fraction.js.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/fraction.js/dist/fraction.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-fraction.js.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-fraction.js.md"), /No browser\s+run was made/);
});

test("R-776 embedded mirror: adapter and vendor exact rational arithmetic outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-fraction.js-embedded-"));
  try {
    const manifest = build({ out, revision: "r776-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/fraction.js.js",
      "vendor/fraction.js/dist/fraction.js",
      "vendor/fraction.js/package.json",
      "vendor/fraction.js/LICENSE",
      "vendor/fraction.js/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/fraction.js.js")).href);
      await (function embeddedFraction(embedded) {
    assert.equal(new embedded.Fraction(1, 3).add(1, 6).toFraction(), "1/2");
    assert.equal(new embedded.Fraction("0.(3)").toFraction(), "1/3");
    assert.equal(new embedded.Fraction(5, 4).round(2).toFraction(), "5/4");
    assert.throws(() => new embedded.Fraction(1, 0), /Division by Zero/);
    assert.equal(embedded.default, embedded.Fraction);
    assert.equal(embedded.FRACTION_JS_PROVENANCE.version, "5.2.2");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
