#!/usr/bin/env node
/* R-731: whole MIT stream-utils/unpipe 1.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/unpipe.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/unpipe/index.js")).href)).default;
const { unpipe } = adapter;

const PIN = "d2df901c06487430e78dca62b6edb8bb2fc5e99d";
const LICENSE_SHA = "1a526fbe8d8577f5a4b1c2821842b55b7c0e18862531c62ae4ce69c9b19b74b6";
const PUBLISHED = {
  "HISTORY.md": "6f6dc64d92c2450fd3a2fe41ca1dd3ebeb9c2321ac3c308728f5de69fe6c6fec",
  "LICENSE": LICENSE_SHA,
  "README.md": "b091938be61f002fc626c4dfabf66cf14ff0b5a8fa9758c9dbbdc37ab818cb5d",
  "index.js": "69cd57b5cdd08c42410ebc0d92235e334f1fb985e6eb2dcfb1c692db674411bd",
  "package.json": "28b717f978d2a4fc72cd08236931443b63fe6586102df3d1967e2b21ea8c5e11",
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

function modelUnpipe(stream) {
  if (!stream) {
    throw new TypeError("argument stream is required");
  }
  if (typeof stream.unpipe === "function") {
    stream.unpipe();
    return;
  }
  const dataListeners = stream.listeners("data");
  if (!dataListeners.some((listener) => listener.name === "ondata")) return;
  const closeListeners = stream.listeners("close");
  for (const listener of closeListeners) {
    if (listener.name !== "cleanup" && listener.name !== "onclose") continue;
    listener.call(stream);
  }
}

function scenario(fn, i) {
  const log = [];
  const kind = i % 3;
  if (kind === 0) {
    const stream = {
      unpipeCalls: 0,
      argsCount: null,
      unpipe(...args) {
        this.unpipeCalls += 1;
        this.argsCount = args.length;
        log.push(["unpipe", args.length, this === stream]);
      },
    };
    const ret = fn(stream);
    return { kind, ret: String(ret), log: JSON.stringify(log), unpipeCalls: stream.unpipeCalls, argsCount: stream.argsCount };
  }
  if (kind === 1) {
    const bad = [null, undefined, 0, ""][i % 4];
    try {
      fn(bad);
      return { kind, threw: false };
    } catch (error) {
      return { kind, threw: true, name: error.name, message: error.message };
    }
  }
  const fns = {
    ondata: function ondata() { log.push(["ondata", this === stream]); },
    cleanup: function cleanup() { log.push(["cleanup", this === stream]); },
    onclose: function onclose() { log.push(["onclose", this === stream]); },
    other: function other() { log.push(["other", this === stream]); },
  };
  const hasOndata = i % 2 === 0;
  const closeNames = ["cleanup", "onclose", "other"];
  const close = [];
  for (let j = 0; j < i % 4; j += 1) close.push(fns[closeNames[(i + j) % closeNames.length]]);
  const stream = {
    listeners(name) {
      if (name === "data") return hasOndata ? [fns.ondata] : [];
      return close;
    },
  };
  const closeBefore = close.slice();
  const ret = fn(stream);
  return {
    kind,
    ret: String(ret),
    log: JSON.stringify(log),
    closeUnchanged: closeBefore.length === close.length && closeBefore.every((item, index) => item === close[index]),
  };
}

test("R-731 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/unpipe/LICENSE"), true);
  assert.equal(sha256(read("vendor/unpipe/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/unpipe/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "unpipe");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/stream-utils/unpipe");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 9);
  assert.equal(entry.bytes, 9670);
  for (const expected of ["index.js", "package.json", "README.md", "LICENSE", "HISTORY.md", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/unpipe/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/unpipe/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "unpipe");
  assert.ok(licence);
  assert.equal(licence.name, "unpipe 1.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/stream-utils/unpipe/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/unpipe/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /unpipe 1\.0\.0/);
  assert.equal(adapter.UNPIPE_PROVENANCE.version, "1.0.0");
  assert.equal(adapter.UNPIPE_PROVENANCE.commit, PIN);
  assert.equal(adapter.UNPIPE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.UNPIPE_PROVENANCE.nested, {});
  assert.equal(adapter.default, unpipe);
  assert.equal(unpipe, raw);
});

test("R-731 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/unpipe/package.json"));
  assert.equal(upstream.name, "unpipe");
  assert.equal(upstream.version, "1.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test", "test-cov", "test-travis"]);
});

test("R-731 adapter: fixed new-style, falsy and old-style stream cases", () => {
  let calls = 0;
  let argsCount = null;
  const modern = { unpipe(...args) { calls += 1; argsCount = args.length; } };
  assert.equal(unpipe(modern), undefined);
  assert.equal(calls, 1);
  assert.equal(argsCount, 0);
  for (const bad of [null, undefined, 0, ""]) {
    assert.throws(() => unpipe(bad), { name: "TypeError", message: "argument stream is required" });
  }
  const log = [];
  const stream = {
    listeners(name) {
      if (name === "data") return [function otherData() {}];
      return [function cleanup() { log.push(["cleanup", this === stream]); }];
    },
  };
  assert.equal(unpipe(stream), undefined);
  assert.deepEqual(log, []);
  const streamWithOndata = {
    listeners(name) {
      if (name === "data") return [function ondata() { log.push(["ondata", this === streamWithOndata]); }];
      return [
        function cleanup() { log.push(["cleanup", this === streamWithOndata]); },
        function other() { log.push(["other", this === streamWithOndata]); },
        function onclose() { log.push(["onclose", this === streamWithOndata]); },
      ];
    },
  };
  assert.equal(unpipe(streamWithOndata), undefined);
  assert.deepEqual(log, [["cleanup", true], ["onclose", true]]);
});

test("R-731 property: 400 seeded stream cases match raw vendor and explicit model", () => {
  const random = seeded(731);
  for (let i = 0; i < 400; i += 1) {
    const index = i + Math.floor(random() * 1000) * 3;
    assert.deepEqual(scenario(unpipe, index), scenario(raw, index), `raw parity ${i}`);
    assert.deepEqual(scenario(unpipe, index), scenario(modelUnpipe, index), `model parity ${i}`);
    const result = scenario(unpipe, index);
    if (result.kind === 0) {
      assert.equal(result.unpipeCalls, 1, `unpipe called once ${i}`);
      assert.equal(result.argsCount, 0, `unpipe no args ${i}`);
      assert.equal(result.ret, "undefined", `return undefined ${i}`);
    } else if (result.kind === 1) {
      assert.equal(result.threw, true, `throws ${i}`);
      assert.equal(result.name, "TypeError", `TypeError ${i}`);
      assert.equal(result.message, "argument stream is required", `message ${i}`);
    } else {
      assert.equal(result.closeUnchanged, true, `listeners unchanged ${i}`);
      assert.equal(result.ret, "undefined", `old style return undefined ${i}`);
    }
  }
});

test("R-731 call-site evaluation: no production unpipe adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/unpipe.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/unpipe|src\/unpipe\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-unpipe.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-unpipe.md"), /nothing can\s+be safely halved/);
});

test("R-731 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/unpipe/index.js");
  assert.match(vendor, /module\.exports = unpipe/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/unpipe.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.match(adapterText, /vendor\/unpipe\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-unpipe.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-unpipe.md"), /No browser\s+run was made/);
});

test("R-731 embedded mirror: adapter and vendor detach streams outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-unpipe-embedded-"));
  try {
    const manifest = build({ out, revision: "r731-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/unpipe.js", "vendor/unpipe/index.js",
      "vendor/unpipe/package.json", "vendor/unpipe/LICENSE",
      "vendor/unpipe/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/unpipe.js")).href);
      let calls = 0;
      assert.equal(embedded.unpipe({ unpipe() { calls += 1; } }), undefined);
      assert.equal(calls, 1);
      assert.throws(() => embedded.default(null), /argument stream is required/);
      assert.equal(embedded.default, embedded.unpipe);
      assert.equal(embedded.UNPIPE_PROVENANCE.version, "1.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
