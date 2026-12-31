#!/usr/bin/env node
/* R-733: whole MIT jonathanong/ee-first 1.1.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ee-first.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/ee-first/index.js")).href)).default;
const { eeFirst } = adapter;

const PIN = "512e0ce4cc3643f603708f965a97b61b1a9c0441";
const LICENSE_SHA = "965ef284f7f4c176842ec2e87fa13e79feed777d56d7a21a5a3b38f1bb6dc288";
const PUBLISHED = {
  "LICENSE": "965ef284f7f4c176842ec2e87fa13e79feed777d56d7a21a5a3b38f1bb6dc288",
  "README.md": "4480e03d020436e665886a99120abb2ee7fb422850e1b53ccbdbdbd251414c23",
  "index.js": "29d3cccddc7148f48715bfc94eb6f7b9f9132a5ecb704b9d4b713de87e7603dd",
  "package.json": "a4eece6ff6b38bf7ac107323f381cc60500097a9cbdd473f5d5b45e68822cb89"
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

test("R-733 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/ee-first/LICENSE"), true);
  assert.equal(sha256(read("vendor/ee-first/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/ee-first/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "ee-first");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonathanong/ee-first");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 8);
  assert.equal(entry.bytes, 10087);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/ee-first/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/ee-first/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "ee-first");
  assert.ok(licence);
  assert.equal(licence.name, "ee-first 1.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonathanong/ee-first/blob/512e0ce4cc3643f603708f965a97b61b1a9c0441/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/ee-first/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /ee-first 1\.1\.1/);
  assert.equal(adapter.EE_FIRST_PROVENANCE.version, "1.1.1");
  assert.equal(adapter.EE_FIRST_PROVENANCE.commit, PIN);
  assert.equal(adapter.EE_FIRST_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.EE_FIRST_PROVENANCE.nested, {});
  assert.equal(adapter.default, eeFirst);
  assert.equal(eeFirst, raw);
});

test("R-733 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/ee-first/package.json"));
  assert.equal(upstream.name, "ee-first");
  assert.equal(upstream.version, "1.1.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test","test-cov","test-travis"]);
});

test("R-733 adapter: fixed first-event callback, cleanup, cancel and argument checks", async () => {
  await (function fixedEeFirst() {
    const a = new EventEmitter();
    const b = new EventEmitter();
    let got = null;
    eeFirst([[a, "alpha"], [b, "beta"]], (err, ee, event, args) => { got = [err, ee, event, args]; });
    assert.equal(a.listenerCount("alpha"), 1);
    assert.equal(b.listenerCount("beta"), 1);
    a.emit("alpha", 1, 2);
    assert.equal(got[0], null);
    assert.equal(got[1], a);
    assert.equal(got[2], "alpha");
    assert.deepEqual(got[3], [1, 2]);
    assert.equal(a.listenerCount("alpha"), 0);
    assert.equal(b.listenerCount("beta"), 0);
    const c = new EventEmitter();
    let called = 0;
    const cancel = eeFirst([[c, "x"]], () => { called += 1; });
    cancel.cancel();
    c.emit("x");
    assert.equal(called, 0);
    assert.equal(c.listenerCount("x"), 0);
    const d = new EventEmitter();
    let second = null;
    const lazy = eeFirst([[d, "y"]]);
    lazy((err, ee, event, args) => { second = [err, ee, event, args]; });
    d.emit("y", 7);
    assert.equal(second[0], null);
    assert.equal(second[2], "y");
    assert.deepEqual(second[3], [7]);
    const e = new EventEmitter();
    let failure = null;
    const boom = new Error("boom");
    eeFirst([[e, "error"]], (err, ee, event, args) => { failure = [err, ee, event, args]; });
    e.emit("error", boom);
    assert.equal(failure[0], boom);
    assert.equal(failure[2], "error");
    assert.deepEqual(failure[3], [boom]);
    assert.throws(() => eeFirst("nope", () => {}), /arg must be an array/);
    assert.throws(() => eeFirst([["bad"]], () => {}), /each array member must be/);
  })();
});

test("R-733 property: 400 seeded emitter cases match raw vendor and explicit model", async () => {
  await (function propertyEeFirst() {
    function scenario(fn, seed, kind) {
      const first = new EventEmitter();
      const second = new EventEmitter();
      const e1 = "e" + (seed % 3);
      const e2 = "e" + (seed % 5);
      const seen = [];
      const before1 = first.listenerCount(e1);
      const before2 = second.listenerCount(e2);
      fn([[first, e1], [second, e2]], (err, ee, event, args) => seen.push([err === null ? null : String(err), ee === first ? "first" : ee === second ? "second" : "other", event, args]));
      const afterAttach = [first.listenerCount(e1), second.listenerCount(e2)];
      if (kind === "second") second.emit(e2, seed, seed + 1);
      else first.emit(e1, seed, seed + 1);
      return {
        seen: JSON.stringify(seen),
        before: JSON.stringify([before1, before2]),
        afterAttach: JSON.stringify(afterAttach),
        after: JSON.stringify([first.listenerCount(e1), second.listenerCount(e2)]),
        kind,
      };
    }
    function model(seed, kind) {
      const event = "e" + (kind === "second" ? seed % 5 : seed % 3);
      return {
        seen: JSON.stringify([[null, kind, event, [seed, seed + 1]]]),
        before: JSON.stringify([0, 0]),
        afterAttach: JSON.stringify([1, 1]),
        after: JSON.stringify([0, 0]),
        kind,
      };
    }
    const random = seeded(733);
    for (let i = 0; i < 400; i += 1) {
      const seed = i + Math.floor(random() * 100000);
      const kind = i % 2 === 0 ? "first" : "second";
      const a = scenario(eeFirst, seed, kind);
      const r = scenario(raw, seed, kind);
      assert.deepEqual(a, r, "raw parity " + i);
      assert.deepEqual(a, model(seed, kind), "model parity " + i);
    }
  })();
});

test("R-733 call-site evaluation: no production ee-first adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/ee-first.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/ee-first|src\/ee-first\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-ee-first.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-ee-first.md"), /nothing can\s+be safely halved/);
});

test("R-733 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/ee-first/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/ee-first.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/ee-first\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-ee-first.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-ee-first.md"), /No browser\s+run was made/);
});

test("R-733 embedded mirror: adapter and vendor first-event handling outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-ee-first-embedded-"));
  try {
    const manifest = build({ out, revision: "r733-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/ee-first.js", "vendor/ee-first/index.js",
      "vendor/ee-first/package.json", "vendor/ee-first/LICENSE",
      "vendor/ee-first/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ee-first.js")).href);
      await (function embeddedEeFirst(embedded) {
    const emitter = new EventEmitter();
    let value = null;
    embedded.eeFirst([[emitter, "ready"]], (err, ee, event, args) => { value = { err, same: ee === emitter, event, args }; });
    emitter.emit("ready", 9);
    assert.equal(value.err, null);
    assert.equal(value.same, true);
    assert.equal(value.event, "ready");
    assert.deepEqual(value.args, [9]);
    assert.equal(embedded.default, embedded.eeFirst);
    assert.equal(embedded.EE_FIRST_PROVENANCE.version, "1.1.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
