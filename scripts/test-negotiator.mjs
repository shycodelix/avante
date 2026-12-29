#!/usr/bin/env node
/* R-616: whole MIT jshttp/negotiator v1.1.0 vendor tree with nested
   content-type tree, separate Node-only adapter, call-site evaluation, seeded
   negotiation invariants and embedded mirror proof. */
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

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const require = createRequire(import.meta.url);
const raw = require(join(ROOT, "vendor/negotiator/index.js"));
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/negotiator.js")).href);
const Negotiator = adapter.default;

const PIN = "14b0a7b88e7e7bb1cae38681195951bff29ca2fd";
const LICENSE_SHA = "553d4d20029a24e315b428a1a54a9e109eaa340f2e958a4f50a92362c2c4070b";
const CT_PIN = "8c2fedda8b40bd519c3ca49cc2a80aebaa1446e3";
const CT_LICENSE_SHA = "257aed98914108e91a337912727b6a802eef218248507f74b76faffaff517a38";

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

const from = (headers) => new Negotiator({ headers });

test("R-616 vendor: whole pinned MIT negotiator plus nested content-type tree, licences and notices", () => {
  assert.equal(exists("vendor/negotiator/LICENSE"), true);
  assert.equal(sha256(read("vendor/negotiator/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/negotiator/LICENSE"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "negotiator");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jshttp/negotiator");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 46);
  assert.equal(entry.bytes, 155849);
  for (const expected of [
    "index.js", "lib/accept.js", "lib/mediaType.js", "lib/charset.js", "lib/encoding.js",
    "lib/language.js", "package.json", "test/mediaType.js", "AVANTE-PROVENANCE.md",
    "node_modules/content-type/LICENSE", "node_modules/content-type/package.json",
    "node_modules/content-type/dist/index.js", "node_modules/content-type/dist/index.d.ts",
    "node_modules/content-type/dist/index.js.map",
  ]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/negotiator/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(entry.note, new RegExp(`content-type 2\\.1\\.0 at ${CT_PIN}`));
  assert.equal(sha256(read("vendor/negotiator/node_modules/content-type/LICENSE")), CT_LICENSE_SHA);
  assert.equal(entry.files["node_modules/content-type/LICENSE"], CT_LICENSE_SHA);

  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.negotiator.licence, "MIT");
  assert.deepEqual(byId.negotiator.paths, ["vendor/negotiator/"]);
  assert.equal(byId["content-type"].licence, "MIT");
  assert.deepEqual(byId["content-type"].paths, ["vendor/negotiator/node_modules/content-type/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### negotiator 1\.1\.0/);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### content-type 2\.1\.0/);
  assert.match(read("lib/licences.generated.js"), /"id": "negotiator"/);
  assert.match(read("lib/licences.generated.js"), /"id": "content-type"/);
  assert.equal(adapter.NEGOTIATOR_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.NEGOTIATOR_PROVENANCE.commit, PIN);
  assert.equal(adapter.NEGOTIATOR_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.equal(adapter.NEGOTIATOR_PROVENANCE.nested["content-type"].version, "2.1.0");
  assert.equal(adapter.NEGOTIATOR_PROVENANCE.nested["content-type"].commit, CT_PIN);
  assert.equal(adapter.NEGOTIATOR_PROVENANCE.nested["content-type"].licenseSha256, CT_LICENSE_SHA);
});

test("R-616 upstream pin: MIT negotiator 1.1.0 and nested content-type 2.1.0 keep exact deps and hooks", () => {
  const pkg = JSON.parse(read("vendor/negotiator/package.json"));
  assert.equal(pkg.name, "negotiator");
  assert.equal(pkg.version, "1.1.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.main, undefined);
  assert.deepEqual(pkg.dependencies, { "content-type": "^2.1.0" });
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `negotiator no ${hook} hook`);
  const ct = JSON.parse(read("vendor/negotiator/node_modules/content-type/package.json"));
  assert.equal(ct.name, "content-type");
  assert.equal(ct.version, "2.1.0");
  assert.equal(ct.license, "MIT");
  assert.equal(ct.type, "commonjs");
  assert.equal(ct.main, "./dist/index.js");
  assert.deepEqual(ct.dependencies || {}, {});
  assert.deepEqual(ct.peerDependencies || {}, {});
  assert.deepEqual(ct.optionalDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall"]) assert.equal(ct.scripts?.[hook], undefined, `content-type no ${hook} hook`);
  assert.match(ct.scripts?.prepare || "", /ts-scripts install && npm run build/);
  assert.equal(typeof raw, "function");
  assert.equal(adapter.Negotiator, raw);
  assert.equal(adapter.default, raw);
  assert.equal(raw.Negotiator, raw);
});

test("R-616 adapter: fixed Accept media type, charset, language and encoding negotiation", () => {
  const accept = from({ accept: "text/html;q=0.9, application/json;q=1.0" });
  assert.deepEqual(accept.mediaTypes(["text/html", "application/json"]), ["application/json", "text/html"]);
  assert.equal(accept.mediaType(["text/html", "application/json"]), "application/json");
  assert.deepEqual(accept.preferredMediaTypes(["text/html", "application/json"]), ["application/json", "text/html"]);
  assert.equal(accept.preferredMediaType(["text/html", "application/json"]), "application/json");
  assert.deepEqual(from({ accept: "*/*" }).mediaTypes(["text/html", "application/json"]), ["text/html", "application/json"]);
  assert.deepEqual(from({ accept: "text/html;level=1;q=0.8, text/html;q=0.9" }).mediaTypes(["text/html;level=1", "text/html"]), ["text/html", "text/html;level=1"]);
  assert.deepEqual(from({ accept: "image/png" }).mediaTypes(["text/html"]), []);
  assert.equal(from({ accept: "image/png" }).mediaType(["text/html"]), undefined);
  assert.deepEqual(from({}).mediaTypes(["text/html"]), ["text/html"]);
  assert.equal(from({}).mediaType(["text/html"]), "text/html");

  const charset = from({ "accept-charset": "iso-8859-5;q=0.8, utf-8;q=1.0, *;q=0.5" });
  assert.deepEqual(charset.charsets(["utf-8", "iso-8859-5"]), ["utf-8", "iso-8859-5"]);
  assert.equal(charset.charset(["utf-8", "iso-8859-5"]), "utf-8");
  assert.equal(charset.preferredCharset(["utf-8", "iso-8859-5"]), "utf-8");

  const language = from({ "accept-language": "en-US,en;q=0.9,fr;q=0.8" });
  assert.deepEqual(language.languages(["fr", "en-US", "en"]), ["en-US", "en", "fr"]);
  assert.equal(language.language(["fr", "en-US", "en"]), "en-US");
  assert.equal(language.preferredLanguage(["fr", "en-US", "en"]), "en-US");

  const encoding = from({ "accept-encoding": "gzip, br;q=0.5, identity;q=0.1" });
  assert.deepEqual(encoding.encodings(["gzip", "br", "deflate"]), ["gzip", "br"]);
  assert.equal(encoding.encoding(["gzip", "br", "deflate"]), "gzip");
  assert.equal(encoding.preferredEncoding(["gzip", "br", "deflate"]), "gzip");
  assert.deepEqual(encoding.encodings(["deflate"]), []);
  assert.equal(encoding.encoding(["deflate"]), undefined);
});

test("R-616 property: 300 seeded headers match raw negotiator and keep subset, order and non-mutation invariants", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const types = ["text/html", "application/json", "text/css", "image/png", "text/plain"];
  const charsets = ["utf-8", "iso-8859-5", "latin1"];
  const languages = ["en-US", "en", "fr", "fr-CA"];
  const encodings = ["gzip", "br", "deflate", "identity"];
  let checked = 0;
  for (let round = 0; round < 300; round += 1) {
    const family = round % 4;
    let headers;
    let available;
    let method;
    let singular;
    if (family === 0) {
      const chosen = types.filter(() => rng() < 0.6);
      const pool = chosen.length ? chosen : [pick(types)];
      const qValues = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      for (let i = qValues.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [qValues[i], qValues[j]] = [qValues[j], qValues[i]];
      }
      const qs = qValues.slice(0, pool.length);
      headers = { accept: pool.map((t, i) => `${t};q=0.${qs[i]}`).join(", ") };
      available = [...pool].reverse();
      method = "mediaTypes"; singular = "mediaType";
      const snapshot = [...available];
      const got = from(headers).mediaTypes(available);
      assert.deepEqual(available, snapshot, `available not mutated round ${round}`);
      const expected = pool
        .map((t, i) => [t, qs[i]])
        .sort((a, b) => b[1] - a[1] || pool.indexOf(a[0]) - pool.indexOf(b[0]))
        .map(([t]) => t);
      assert.deepEqual(got, expected, `q order round ${round}`);
    } else if (family === 1) {
      const pool = charsets.filter(() => rng() < 0.7);
      headers = { "accept-charset": pool.length ? pool.join(", ") : pick(charsets) };
      available = [...charsets].reverse();
      method = "charsets"; singular = "charset";
    } else if (family === 2) {
      const pool = languages.filter(() => rng() < 0.7);
      headers = { "accept-language": pool.length ? pool.join(", ") : pick(languages) };
      available = [...languages].reverse();
      method = "languages"; singular = "language";
    } else {
      const pool = encodings.filter(() => rng() < 0.7);
      headers = { "accept-encoding": pool.length ? pool.join(", ") : pick(encodings) };
      available = [...encodings].reverse();
      method = "encodings"; singular = "encoding";
    }
    const a = from(headers);
    const r = new raw({ headers });
    const got = a[method](available);
    assert.deepEqual(got, r[method](available), `raw parity ${method} round ${round}`);
    assert.ok(Array.isArray(got), `array ${method}`);
    assert.equal(new Set(got).size, got.length, `no duplicates round ${round}`);
    for (const item of got) assert.ok(available.includes(item), `${item} is available round ${round}`);
    assert.equal(a[singular](available), got.length ? got[0] : undefined, `singular matches first round ${round}`);
    assert.equal(r[singular](available), a[singular](available), `singular parity round ${round}`);
    if (family === 0 && headers.accept.includes("q=0.")) {
      const pool2 = got;
      assert.ok(pool2.length >= 1, `nonempty result round ${round}`);
    }
    checked += 1;
  }
  assert.equal(checked, 300);
});

test("R-616 call-site evaluation: no hand-written Accept negotiation exists; fixed headers are not negotiation", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let parsers = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/negotiator.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/\b(?:Negotiator|mediaTypes|preferredMediaTypes|preferredCharsets|preferredLanguages|preferredEncodings)\b|\baccept-(?:charset|encoding|language)\b|["']accept["']/.test(text)) {
      parsers += 1;
    }
    assert.doesNotMatch(text, /vendor\/negotiator|src\/negotiator\.js|negotiator\.js/, `${rel} does not import negotiator adapter`);
  }
  assert.equal(parsers, 0, "no production JavaScript Accept negotiation exists");
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/feeds.js"), /Negotiator|mediaTypes|accept-encoding|accept-language/);
  assert.match(read("packages/avante-engine-sdk/src/feeds.js"), /input\.screenshot === true \|\| mime\.startsWith\("image\/"\)/);
});

test("R-616 Node-only boundary: adapter uses node:module createRequire while runtime vendor source has no Node API", () => {
  assert.match(read("packages/avante-engine-sdk/src/negotiator.js"), /from "node:module"/);
  assert.match(read("packages/avante-engine-sdk/src/negotiator.js"), /createRequire\(import\.meta\.url\)/);
  assert.match(read("docs/absorb-negotiator.md"), /no native browser ESM safety claim is made/);
  for (const rel of [
    "vendor/negotiator/index.js", "vendor/negotiator/lib/accept.js", "vendor/negotiator/lib/charset.js",
    "vendor/negotiator/lib/encoding.js", "vendor/negotiator/lib/language.js", "vendor/negotiator/lib/mediaType.js",
    "vendor/negotiator/node_modules/content-type/dist/index.js",
  ]) {
    assert.doesNotMatch(read(rel), /\bnode:|process\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
});

test("R-616 embedded mirror: adapter and CommonJS vendor/nested runtime answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-negotiator-embedded-"));
  try {
    const manifest = build({ out, revision: "r616-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/negotiator.js", "vendor/negotiator/index.js", "vendor/negotiator/lib/mediaType.js",
      "vendor/negotiator/LICENSE", "vendor/negotiator/AVANTE-PROVENANCE.md",
      "vendor/negotiator/node_modules/content-type/dist/index.js",
      "vendor/negotiator/node_modules/content-type/package.json",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/negotiator.js")).href);
      const n = new embedded.default({ headers: { accept: "text/html;q=0.8, application/json;q=1.0" } });
      assert.equal(n.mediaType(["text/html", "application/json"]), "application/json");
      assert.equal(embedded.NEGOTIATOR_PROVENANCE.version, "1.1.0");
      assert.equal(embedded.NEGOTIATOR_PROVENANCE.nested["content-type"].version, "2.1.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
