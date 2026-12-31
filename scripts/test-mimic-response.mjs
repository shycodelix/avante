#!/usr/bin/env node
/* R-736: whole MIT sindresorhus/mimic-response 4.0.0 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { EventEmitter } from "node:events";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/mimic-response.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/mimic-response/index.js")).href)).default;
const { mimicResponse } = adapter;

const PIN = "2cb991bc4801a88e0cff37768d41379fabaa8eef";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "5201edaef2835aa5d77f84c75732444a1c0594cc7e9d163af36c670195905bc1",
  "index.js": "b1ed466b82833281b1919e82798d9453f72dea6159a5ce85e203f6dcb8aba119",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "9de5953cbb394363ee9e09e28920362732803dde4203584e5605c8563dc39d73",
  "readme.md": "4db902706ad5679ac75e85185c2784523a2cf2885bcd31290219f091884057d2"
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

test("R-736 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/mimic-response/license"), true);
  assert.equal(sha256(read("vendor/mimic-response/license")), LICENSE_SHA);
  assert.match(read("vendor/mimic-response/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "mimic-response");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/mimic-response");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 11962);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/mimic-response/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/mimic-response/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "mimic-response");
  assert.ok(licence);
  assert.equal(licence.name, "mimic-response 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/mimic-response/blob/2cb991bc4801a88e0cff37768d41379fabaa8eef/license");
  assert.deepEqual(licence.paths, ["vendor/mimic-response/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /mimic-response 4\.0\.0/);
  assert.equal(adapter.MIMIC_RESPONSE_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.MIMIC_RESPONSE_PROVENANCE.commit, PIN);
  assert.equal(adapter.MIMIC_RESPONSE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.MIMIC_RESPONSE_PROVENANCE.nested, {});
  assert.equal(adapter.default, mimicResponse);
  assert.equal(mimicResponse, raw);
});

test("R-736 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/mimic-response/package.json"));
  assert.equal(upstream.name, "mimic-response");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-736 adapter: fixed property copy, binding, setters, autoDestroy guard, aborted and close paths", async () => {
  await (function fixedMimicResponse() {
    const from = new EventEmitter();
    from.statusCode = 200;
    from.method = "GET";
    from.custom = "value";
    from.fn = function () { return this.custom; };
    const to = new EventEmitter();
    to._readableState = { autoDestroy: false };
    to.readable = false;
    to.existing = "keep";
    to.destroy = function () { this.destroyed = true; };
    const result = mimicResponse(from, to);
    assert.equal(result, to);
    assert.equal(to.statusCode, 200);
    assert.equal(to.existing, "keep");
    assert.equal(to.fn(), "value");
    to.custom = "changed";
    assert.equal(from.custom, "changed");
    assert.throws(() => mimicResponse(from, { _readableState: { autoDestroy: true } }), /autoDestroy/);
    const emitted = [];
    to.on("aborted", () => emitted.push("aborted"));
    from.emit("aborted");
    assert.equal(to.destroyed, true);
    assert.deepEqual(emitted, ["aborted"]);
    const fromClose = new EventEmitter();
    fromClose.complete = false;
    const toClose = new EventEmitter();
    toClose._readableState = { autoDestroy: false };
    toClose.readable = false;
    const closes = [];
    toClose.on("close", () => closes.push("close"));
    mimicResponse(fromClose, toClose);
    fromClose.emit("close");
    assert.deepEqual(closes, ["close"]);
    const fromDone = new EventEmitter();
    fromDone.complete = true;
    const toDone = new EventEmitter();
    toDone._readableState = { autoDestroy: false };
    toDone.readable = true;
    const doneCloses = [];
    toDone.on("close", () => doneCloses.push("close"));
    mimicResponse(fromDone, toDone);
    fromDone.emit("close");
    assert.deepEqual(doneCloses, []);
    toDone.emit("end");
    assert.deepEqual(doneCloses, ["close"]);
  })();
});

test("R-736 property: 400 seeded stream mimic cases match raw vendor and explicit model", async () => {
  await (function propertyMimicResponse() {
    function scenario(fn, seed, kind) {
      const from = new EventEmitter();
      from.statusCode = seed % 500;
      from.method = "M" + (seed % 7);
      from.complete = kind.startsWith("complete");
      from["custom" + (seed % 4)] = "v" + seed;
      from.fn = function () { return this["custom" + (seed % 4)]; };
      const to = new EventEmitter();
      to._readableState = { autoDestroy: false };
      to.readable = kind === "complete-readable";
      to["custom" + (seed % 4)] = "existing";
      const events = [];
      to.on("aborted", () => events.push("aborted"));
      to.on("close", () => events.push("close"));
      to.destroy = function () { this.destroyed = true; };
      const result = fn(from, to);
      if (kind === "aborted") from.emit("aborted");
      else if (kind === "complete-readable") { from.emit("close"); events.push("waiting"); to.emit("end"); }
      else from.emit("close");
      return {
        same: result === to,
        statusCode: to.statusCode,
        method: to.method,
        custom: to["custom" + (seed % 4)],
        fnResult: to.fn(),
        events: events.join(","),
        destroyed: to.destroyed === true,
        complete: to.complete,
      };
    }
    function model(seed, kind) {
      return {
        same: true,
        statusCode: seed % 500,
        method: "M" + (seed % 7),
        custom: "existing",
        fnResult: "v" + seed,
        events: kind === "complete-readable" ? "waiting,close" : kind === "aborted" ? "aborted" : "close",
        destroyed: kind === "aborted",
        complete: kind.startsWith("complete"),
      };
    }
    const kinds = ["aborted", "incomplete", "complete-unreadable", "complete-readable"];
    const random = seeded(736);
    for (let i = 0; i < 400; i += 1) {
      const seed = i + Math.floor(random() * 100000);
      const kind = kinds[i % kinds.length];
      const a = scenario(mimicResponse, seed, kind);
      const r = scenario(raw, seed, kind);
      assert.deepEqual(a, r, "raw parity " + i);
      assert.deepEqual(a, model(seed, kind), "model parity " + i);
    }
  })();
});

test("R-736 call-site evaluation: no production mimic-response adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/mimic-response.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/mimic-response|src\/mimic-response\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-mimic-response.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-mimic-response.md"), /nothing can\s+be safely halved/);
});

test("R-736 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/mimic-response/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/mimic-response.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/mimic-response\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-mimic-response.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-mimic-response.md"), /No browser\s+run was made/);
});

test("R-736 embedded mirror: adapter and vendor response property mimicry outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-mimic-response-embedded-"));
  try {
    const manifest = build({ out, revision: "r736-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/mimic-response.js", "vendor/mimic-response/index.js",
      "vendor/mimic-response/package.json", "vendor/mimic-response/license",
      "vendor/mimic-response/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/mimic-response.js")).href);
      await (function embeddedMimicResponse(embedded) {
    const from = new EventEmitter();
    from.statusCode = 204;
    const to = new EventEmitter();
    to._readableState = { autoDestroy: false };
    to.readable = false;
    embedded.mimicResponse(from, to);
    assert.equal(to.statusCode, 204);
    assert.equal(embedded.default, embedded.mimicResponse);
    assert.equal(embedded.MIMIC_RESPONSE_PROVENANCE.version, "4.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
