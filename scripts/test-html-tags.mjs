#!/usr/bin/env node
/* R-748: whole MIT sindresorhus/html-tags 5.1.0 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { voidHtmlTags as rawVoidHtmlTags } from "../vendor/html-tags/index.js";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/html-tags.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/html-tags/index.js")).href)).default;
const { htmlTags } = adapter;

const PIN = "fb6a7256553d25b9daa7db4e4adcbaa819720fee";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "html-tags-void.d.ts": "1cccbe7cb58ea39979b5aaf44e5652221b8d233893af213a83d583d030034988",
  "html-tags-void.json": "411668053c1c67f5022370e7b479b09367cb930d21ed1463c803e3263ff2473a",
  "html-tags.d.ts": "3caf05977c869d00ca60e3b513ce76bfb26362ecc489a3eb9bff1423dd576e27",
  "html-tags.json": "401b2e33158b54eb1bc8749f04c4f9401c0a85046b8820ef1027b474fa5c50cd",
  "index.d.ts": "6a0fe76e93d6d69b17fc152911cd79eddf2a8883fbf0f23b285732fff74e34d8",
  "index.js": "c91f1f9f8188852882e93fa9fe0467baa95042f19c3697bc7c62cbf3ed4171cf",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "1156a06a936f3296c9a94a0a1772882566874a4b932a49e081ae3f8d16a34d0b",
  "readme.md": "be774a7fc547538db15da05b191d395186cf5cc9b48dbce78f6df40c61bc6b50"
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

test("R-748 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/html-tags/license"), true);
  assert.equal(sha256(read("vendor/html-tags/license")), LICENSE_SHA);
  assert.match(read("vendor/html-tags/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "html-tags");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/html-tags");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 19);
  assert.equal(entry.bytes, 10420);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/html-tags/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/html-tags/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "html-tags");
  assert.ok(licence);
  assert.equal(licence.name, "html-tags 5.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/html-tags/blob/fb6a7256553d25b9daa7db4e4adcbaa819720fee/license");
  assert.deepEqual(licence.paths, ["vendor/html-tags/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /html-tags 5\.1\.0/);
  assert.equal(adapter.HTML_TAGS_PROVENANCE.version, "5.1.0");
  assert.equal(adapter.HTML_TAGS_PROVENANCE.commit, PIN);
  assert.equal(adapter.HTML_TAGS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.HTML_TAGS_PROVENANCE.nested, {});
  assert.equal(adapter.default, htmlTags);
  assert.equal(htmlTags, raw);
});

test("R-748 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/html-tags/package.json"));
  assert.equal(upstream.name, "html-tags");
  assert.equal(upstream.version, "5.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build","test"]);
});

test("R-748 adapter: fixed tag list, sorted order, void tags, membership and named export", async () => {
  await (function fixedHtmlTags() {
    const expectedVoid = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"];
    assert.equal(Array.isArray(htmlTags), true);
    assert.equal(Array.isArray(adapter.voidHtmlTags), true);
    assert.deepEqual(adapter.voidHtmlTags, expectedVoid);
    assert.equal(adapter.voidHtmlTags, rawVoidHtmlTags);
    for (const tag of ["html", "head", "body", "div", "span", "a", "script", "style", "template", "svg", "math"]) {
      assert.equal(htmlTags.includes(tag), true, tag);
    }
    for (const tag of ["notatag", "", "DIV", "<div>"]) {
      assert.equal(htmlTags.includes(tag), false, tag);
    }
    assert.equal(htmlTags.length, 115);
    assert.equal(adapter.voidHtmlTags.length, 13);
    assert.deepEqual(htmlTags, [...htmlTags].sort());
    assert.equal(new Set(htmlTags).size, htmlTags.length);
    for (const tag of adapter.voidHtmlTags) assert.equal(htmlTags.includes(tag), true, tag);
  })();
});

test("R-748 property: 400 seeded tag lookups match raw vendor and explicit sorted and void models", async () => {
  await (function propertyHtmlTags() {
    const expectedVoid = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"];
    const sorted = [...htmlTags].sort();
    const random = seeded(748);
    for (let i = 0; i < 400; i += 1) {
      const tagIndex = Math.floor(random() * htmlTags.length);
      const tag = htmlTags[tagIndex];
      assert.equal(tag, raw[tagIndex], "raw tag " + i);
      assert.equal(tag, sorted[tagIndex], "model sort " + i);
      assert.equal(adapter.voidHtmlTags.includes(tag), expectedVoid.includes(tag), "void membership " + i);
      const voidIndex = Math.floor(random() * expectedVoid.length);
      assert.equal(adapter.voidHtmlTags[voidIndex], expectedVoid[voidIndex], "model void " + i);
      assert.equal(adapter.voidHtmlTags[voidIndex], rawVoidHtmlTags[voidIndex], "raw void " + i);
    }
  })();
});

test("R-748 call-site evaluation: no production html-tags adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/html-tags.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/html-tags|src\/html-tags\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-html-tags.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-html-tags.md"), /nothing can\s+be safely halved/);
});

test("R-748 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/html-tags/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/html-tags.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/html-tags/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-html-tags.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-html-tags.md"), /No browser\s+run was made/);
});

test("R-748 embedded mirror: adapter and vendor HTML tag lookup outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-html-tags-embedded-"));
  try {
    const manifest = build({ out, revision: "r748-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/html-tags.js",
      "vendor/html-tags/index.js",
      "vendor/html-tags/html-tags.json",
      "vendor/html-tags/html-tags-void.json",
      "vendor/html-tags/package.json",
      "vendor/html-tags/license",
      "vendor/html-tags/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/html-tags.js")).href);
      await (function embeddedHtmlTags(embedded) {
    assert.equal(embedded.htmlTags.includes("div"), true);
    assert.deepEqual(embedded.voidHtmlTags, ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
    assert.equal(embedded.default, embedded.htmlTags);
    assert.equal(embedded.HTML_TAGS_PROVENANCE.version, "5.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
