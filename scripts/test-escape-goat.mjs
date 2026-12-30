#!/usr/bin/env node
/* R-659: whole MIT sindresorhus/escape-goat v5.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/escape-goat.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/escape-goat/index.js")).href);
const { htmlEscape, htmlUnescape } = adapter;

const PIN = "4a65718c16a75d2ec92a1275f6c637ed7908ecd4";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "e00e79bbf8f3c82e2169f8187b65af43b278d2dc0752f0428ec9b7c33f748434",
  "index.js": "e5669ccb09f865c8767a8b8df014355ab60f37fd7b38c210a6f21d9594fef355",
  "license": LICENSE_SHA,
  "package.json": "6cc1fab717464669d0c2c73b44811f6be4e163b28400763a94897dbfaff32702",
  "readme.md": "424f4a9195f0ec8abe9b2db61581f6b1fa18a0fa2ca8bc164f2c17b4609110d9",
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
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function randomString(random, alphabet) {
  const length = Math.floor(random() * 12);
  return Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
}

test("R-659 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/escape-goat/license"), true);
  assert.equal(sha256(read("vendor/escape-goat/license")), LICENSE_SHA);
  assert.match(read("vendor/escape-goat/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "escape-goat");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/escape-goat");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 1798658);
  for (const expected of [
    "index.js", "index.d.ts", "test.js", "logo.jpg", "package.json", "readme.md",
    ".github/workflows/main.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/escape-goat/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/escape-goat/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "escape-goat");
  assert.ok(licence);
  assert.equal(licence.name, "escape-goat 5.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/escape-goat/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/escape-goat/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /escape-goat 5\.0\.0/);
  assert.equal(adapter.ESCAPE_GOAT_PROVENANCE.version, "5.0.0");
  assert.equal(adapter.ESCAPE_GOAT_PROVENANCE.commit, PIN);
  assert.equal(adapter.ESCAPE_GOAT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ESCAPE_GOAT_PROVENANCE.nested, {});
  assert.equal(htmlEscape, raw.htmlEscape);
  assert.equal(htmlUnescape, raw.htmlUnescape);
});

test("R-659 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/escape-goat/package.json"));
  assert.equal(upstream.name, "escape-goat");
  assert.equal(upstream.version, "5.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.files, ["index.js", "index.d.ts"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-659 adapter: fixed escape, unescape, template and error cases", () => {
  const fixed = [
    ["plain", "plain"],
    ["<script>alert(\"x\") & 'y'</script>", "&lt;script&gt;alert(&quot;x&quot;) &amp; &#39;y&#39;&lt;/script&gt;"],
    ["a&amp;b", "a&amp;amp;b"],
    ["<>&\"'", "&lt;&gt;&amp;&quot;&#39;"],
    ["", ""],
  ];
  for (const [input, expected] of fixed) {
    assert.equal(htmlEscape(input), expected, `escape ${input}`);
    assert.equal(htmlEscape(input), raw.htmlEscape(input), `raw parity escape ${input}`);
    assert.equal(htmlUnescape(expected), input, `unescape ${input}`);
    assert.equal(htmlUnescape(htmlEscape(input)), input, `round trip ${input}`);
  }
  assert.equal(htmlUnescape("a &amp; b &lt; c &gt; d &quot;e&quot; &#39;f&#39; &#039;g&#039;"), "a & b < c > d \"e\" 'f' 'g'");
  assert.equal(htmlUnescape("&apos; &#x27; &amp;lt;"), "&apos; &#x27; &lt;");
  assert.equal(htmlEscape`<b>${"<b>"}</b>`, "<b>&lt;b&gt;</b>");
  assert.equal(htmlEscape`<i>${"a&b"}</i>`, "<i>a&amp;b</i>");
  assert.equal(htmlEscape`x ${1} ${true}`, "x 1 true");
  assert.equal(htmlEscape`caf\u00e9 ${"<"}`, "caf\u00e9 &lt;");
  assert.equal(htmlEscape`bad \unicode ${"<"}`, "bad \\unicode &lt;");
  const templateStrings = Object.assign(["<", "${", ">"], { raw: ["<", "${", ">"] });
  assert.equal(htmlEscape(templateStrings, "<&>"), raw.htmlEscape(templateStrings, "<&>"));
  assert.equal(htmlUnescape(templateStrings, "&amp;"), raw.htmlUnescape(templateStrings, "&amp;"));
  assert.equal(htmlEscape`a\${b} ${"<"}`, "a${b} &lt;");
  assert.throws(() => htmlEscape(1), TypeError);
  assert.throws(() => htmlEscape(null), TypeError);
  assert.throws(() => htmlEscape({}), TypeError);
  assert.throws(() => htmlEscape([1], "x"), TypeError);
  assert.throws(() => htmlUnescape(undefined), TypeError);
});

test("R-659 property: 400 seeded inputs match raw vendor and escape/unescape invariants", () => {
  const random = seeded(659);
  const alphabet = ["a", "b", "&", "<", ">", "\"", "'", " ", "é", "0", ";", "#"];
  for (let i = 0; i < 400; i += 1) {
    const input = randomString(random, alphabet);
    const value = randomString(random, alphabet);
    const literal = randomString(random, alphabet).replaceAll("`", "").replaceAll("$", "");
    const escaped = htmlEscape(input);
    assert.equal(escaped, raw.htmlEscape(input), `raw parity escape ${i}`);
    assert.doesNotMatch(escaped, /[<>"']/, `no raw special chars ${i}`);
    assert.equal(htmlUnescape(escaped), input, `round trip ${i}`);
    assert.equal(htmlUnescape(input), raw.htmlUnescape(input), `raw parity unescape ${i}`);
    assert.equal(htmlEscape`${literal}${"${"}${value}`, raw.htmlEscape`${literal}${"${"}${value}`, `raw parity template ${i}`);
    assert.equal(htmlEscape`${value}`, htmlEscape(value), `template single value ${i}`);
  }
});

test("R-659 call-site evaluation: no production escape-goat adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/escape-goat.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/escape-goat|src\/escape-goat\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-escape-goat.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-escape-goat.md"), /nothing can be safely halved/);
});

test("R-659 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/escape-goat/index.js");
  assert.match(vendor, /export function htmlEscape/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/escape-goat.js");
  assert.match(adapterText, /vendor\/escape-goat\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/escape-goat/package.json"), /"type": "module"/);
  assert.match(read("docs/absorb-escape-goat.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-escape-goat.md"), /No browser run was made/);
});

test("R-659 embedded mirror: adapter and vendor ESM escape a string outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-escape-goat-embedded-"));
  try {
    const manifest = build({ out, revision: "r659-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/escape-goat.js", "vendor/escape-goat/index.js", "vendor/escape-goat/package.json",
      "vendor/escape-goat/license", "vendor/escape-goat/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/escape-goat.js")).href);
      assert.equal(embedded.htmlEscape("<a>&\"'</a>"), "&lt;a&gt;&amp;&quot;&#39;&lt;/a&gt;");
      assert.equal(embedded.htmlUnescape("&lt;a&gt;"), "<a>");
      assert.equal(embedded.htmlEscape`<p>${"<x>"}</p>`, "<p>&lt;x&gt;</p>");
      assert.equal(embedded.ESCAPE_GOAT_PROVENANCE.version, "5.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
