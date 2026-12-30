#!/usr/bin/env node
/* R-649: whole MIT sindresorhus/is-docker v4.0.0 vendor tree,
   separate Node-only adapter, call-site evaluation, synthetic fs scenarios and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-docker.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-docker/index.js")).href);
const { isDocker } = adapter;

const PIN = "59379f14b6dda26a0167fce55d80bf546857f92d";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "ca3aec6aa72c4c8049a70cb915a0237b73328b0ccb7eda1e3ba556e8bc1e1baa",
  "package.json": "1f253718aec891fd75b8951bdce6e1016720306c339435d68088e012fb46c270",
  "index.js": "bf4259c387d90e9211c071e8ee84cee7cac848dbc5438e57538013c75e0f029b",
  "index.d.ts": "c7b726233b40a362211795f661be875227e3cd76965c550ec35637e5506dcc27",
  "cli.js": "f08aa00b111ebaa3cf221db6883771d0048b3d5085ed160eafe5ddc2dd57f63b",
};

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

const CHILD_SCRIPT = `
import {registerHooks} from "node:module";
const scenarioName = process.env.SCENARIO || "";
const runSeed = Number(process.env.SEED || "0");

function scenarioFor(i) {
  if (scenarioName) {
    if (scenarioName === "env") return {env: true, cgroup: "throw", mount: "throw"};
    if (scenarioName === "cgroup") return {env: false, cgroup: "xxx docker yyyy", mount: "throw"};
    if (scenarioName === "mount") return {env: false, cgroup: "0::/", mount: "1234 /docker/containers/abc /etc/hostname"};
    if (scenarioName === "none") return {env: false, cgroup: "throw", mount: "throw"};
  }
  let state = (runSeed + i * 2654435761) >>> 0;
  const rnd = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
  const pick = (items) => items[Math.floor(rnd() * items.length)];
  return {
    env: rnd() < 0.35,
    cgroup: pick(["throw", "0::/", "xxx docker yyyy", "docker=1", "12:cpu:/"]),
    mount: pick(["throw", "nothing", "1234 24 0:6 /docker/containers/abc123/hostname /etc/hostname rw", "/var/lib/docker/overlay2"]),
  };
}

const hookState = {scenario: null, calls: null};
globalThis.__hookState = hookState;
const fakeSource = [
  "const state = globalThis.__hookState;",
  "export default {",
  "  statSync(path) {",
  "    const calls = state.calls;",
  "    calls.stat += 1;",
  "    calls.statPaths.push(path);",
  "    if (path === '/.dockerenv' && state.scenario.env) return {};",
  "    throw new Error('ENOENT');",
  "  },",
  "  readFileSync(path) {",
  "    const calls = state.calls;",
  "    const sc = state.scenario;",
  "    calls.read.push(path);",
  "    if (path === '/proc/self/cgroup') {",
  "      if (sc.cgroup === 'throw') throw new Error('ENOENT');",
  "      return sc.cgroup;",
  "    }",
  "    if (path === '/proc/self/mountinfo') {",
  "      if (sc.mount === 'throw') throw new Error('ENOENT');",
  "      return sc.mount;",
  "    }",
  "    throw new Error('ENOENT');",
  "  },",
  "};",
  ].join(String.fromCharCode(10));
const fakeUrl = "data:text/javascript," + encodeURIComponent(fakeSource);
registerHooks({resolve(specifier, context, nextResolve) { if (specifier === "node:fs") return {url: fakeUrl, shortCircuit: true}; return nextResolve(specifier, context); }});

function expectedFor(sc) {
  return sc.env || (sc.cgroup !== "throw" && sc.cgroup.includes("docker")) || (sc.mount !== "throw" && sc.mount.includes("/docker/containers/"));
}
function expectedCounts(sc) {
  if (sc.env) return {stat: 1, reads: 0};
  if (sc.cgroup !== "throw" && sc.cgroup.includes("docker")) return {stat: 1, reads: 1};
  return {stat: 1, reads: 2};
}

const count = scenarioName ? 1 : 400;
let bad = 0;
for (let i = 0; i < count; i += 1) {
  const sc = scenarioFor(i);
  globalThis.__hookState.scenario = sc;
  const calls = {stat: 0, read: [], statPaths: []};
  globalThis.__hookState.calls = calls;
  const mod = await import(process.env.VENDOR_URL + "?case=" + i);
  const first = mod.default();
  const before = {stat: calls.stat, reads: calls.read.length};
  const second = mod.default();
  const expected = expectedFor(sc);
  const counts = expectedCounts(sc);
  const ok = first === expected && second === expected && typeof first === "boolean"
    && before.stat === counts.stat && before.reads === counts.reads
    && calls.stat === before.stat && calls.read.length === before.reads
    && calls.statPaths.length === counts.stat && calls.statPaths[0] === "/.dockerenv";
  if (!ok) {
    bad += 1;
    console.log("MISMATCH", i, JSON.stringify(sc), {first, second, expected, before, calls});
    if (scenarioName) break;
  }
}
if (bad > 0) { console.error("failed scenarios:", bad); process.exit(1); }
console.log("ok", count);
`;

function runSynthetic(env) {
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", CHILD_SCRIPT], {
    encoding: "utf8",
    env: { ...process.env, ...env, VENDOR_URL: pathToFileURL(join(ROOT, "vendor/is-docker/index.js")).href },
    timeout: 60000,
  });
  assert.equal(result.status, 0, `child failed: ${result.stdout}\n${result.stderr}`);
  return result.stdout.trim();
}

test("R-649 vendor: whole pinned MIT is-docker repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/is-docker/license"), true);
  assert.equal(sha256(read("vendor/is-docker/license")), LICENSE_SHA);
  assert.match(read("vendor/is-docker/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-docker");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-docker");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 7356);
  for (const expected of ["index.js", "index.d.ts", "cli.js", "test.js", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-docker/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/is-docker/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-docker");
  assert.ok(licence);
  assert.equal(licence.name, "is-docker 4.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-docker/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-docker/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-docker 4\.0\.0/);
  assert.equal(adapter.IS_DOCKER_PROVENANCE.version, "4.0.0");
  assert.equal(adapter.IS_DOCKER_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_DOCKER_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_DOCKER_PROVENANCE.nested, {});
  assert.equal(adapter.default, isDocker);
  assert.equal(isDocker, raw.default);
});

test("R-649 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/is-docker/package.json"));
  assert.equal(upstream.name, "is-docker");
  assert.equal(upstream.version, "4.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.bin, "./cli.js");
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-649 adapter: real process boolean parity and stable repeated result", () => {
  const first = isDocker();
  const second = isDocker();
  assert.equal(typeof first, "boolean");
  assert.equal(first, raw.default());
  assert.equal(second, first);
  assert.equal(adapter.default(), first);
});

test("R-649 synthetic filesystem scenarios: marker order, short-circuit and module-lifetime cache", () => {
  for (const [name, expected] of [["env", "ok 1"], ["cgroup", "ok 1"], ["mount", "ok 1"], ["none", "ok 1"]]) {
    assert.equal(runSynthetic({ SCENARIO: name }), expected, name);
  }
  assert.equal(runSynthetic({ SEED: "649" }), "ok 400");
});

test("R-649 call-site evaluation: no production is-docker adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-docker.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-docker|src\/is-docker\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-docker.md"), /0 existing production call sites were\s+changed/);
  assert.match(read("docs/absorb-is-docker.md"), /nothing can be safely halved/);
});

test("R-649 Node-only boundary: vendor imports node:fs, docs claim no browser safety", () => {
  const vendor = read("vendor/is-docker/index.js");
  assert.match(vendor, /import fs from 'node:fs'/);
  assert.match(vendor, /\.dockerenv/);
  assert.match(vendor, /\/proc\/self\/cgroup/);
  assert.match(vendor, /\/proc\/self\/mountinfo/);
  assert.match(read("vendor/is-docker/cli.js"), /node:process/);
  assert.match(read("docs/absorb-is-docker.md"), /Node-only/);
  assert.match(read("docs/absorb-is-docker.md"), /Browser safety is not claimed/);
});

test("R-649 embedded mirror: adapter checks Docker marker result outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-docker-embedded-"));
  try {
    const manifest = build({ out, revision: "r649-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-docker.js", "vendor/is-docker/index.js", "vendor/is-docker/package.json",
      "vendor/is-docker/license", "vendor/is-docker/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-docker.js")).href);
      assert.equal(typeof embedded.isDocker(), "boolean");
      assert.equal(embedded.isDocker(), raw.default());
      assert.equal(embedded.default, embedded.isDocker);
      assert.equal(embedded.IS_DOCKER_PROVENANCE.version, "4.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
