#!/usr/bin/env node
/* R-612: whole MIT broofa/mime v4.1.2 vendor tree plus published dist,
   separate adapter, call-site evaluation, seeded lookup invariants, browser
   safety and embedded mirror proof. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/mime.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/mime/dist/src/index.js")).href)).default;
const mime = adapter.default;

const PIN = "f2e2240c96e64ea60dcbfb9cff54aeda24126b2b";
const LICENSE_SHA = "68e28d2ab9d180b8fc3d93fac0cc3e5275e4d19a23ab3dcf5458cf4e31e2233b";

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

test("R-612 vendor: whole pinned MIT mime plus published dist, provenance, registry, licence and notices", () => {
  assert.equal(exists("vendor/mime/LICENSE"), true);
  assert.equal(sha256(read("vendor/mime/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/mime/LICENSE"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "mime");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/broofa/mime");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.1.2");
  assert.equal(entry.scope, "component");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 44);
  assert.equal(entry.bytes, 334545);
  for (const expected of [
    ".github/workflows/ci.yml", "package.json", "src/Mime.ts", "types/standard.ts",
    "dist/src/index.js", "dist/src/Mime.js", "dist/types/standard.js", "dist/types/other.js",
    "AVANTE-PROVENANCE.md",
  ]) {
    assert.ok(entry.files[expected], `manifest has ${expected}`);
  }
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/mime/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(read("vendor/mime/AVANTE-PROVENANCE.md"), /Licence: MIT/);
  assert.match(read("vendor/mime/AVANTE-PROVENANCE.md"), /mime@4\.1\.2` npm tarball/);

  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.mime.licence, "MIT");
  assert.deepEqual(byId.mime.paths, ["vendor/mime/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### mime 4\.1\.2/);
  assert.match(read("lib/licences.generated.js"), /"id": "mime"/);
  assert.equal(adapter.MIME_PROVENANCE.version, "4.1.2");
  assert.equal(adapter.MIME_PROVENANCE.commit, PIN);
  assert.equal(adapter.MIME_PROVENANCE.licenseSha256, LICENSE_SHA);
});

test("R-612 upstream pin: MIT mime 4.1.2, ESM, zero runtime deps/peers, no install hooks and browser-safe runtime", () => {
  const pkg = JSON.parse(read("vendor/mime/package.json"));
  assert.equal(pkg.name, "mime");
  assert.equal(pkg.version, "4.1.2");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.main, "./dist/src/index.js");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `no ${hook} hook`);
  assert.ok(Object.keys(pkg.devDependencies || {}).length > 0, "upstream devDependencies are recorded");
  assert.equal(adapter.mime, raw);
  for (const rel of [
    "vendor/mime/dist/src/index.js", "vendor/mime/dist/src/Mime.js",
    "vendor/mime/dist/types/standard.js", "vendor/mime/dist/types/other.js",
  ]) {
    assert.doesNotMatch(read(rel), /\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(|from\s+["']node:/, rel);
  }
});

test("R-612 adapter: fixed MIME type, extension and all-extension lookups with frozen built-in behavior", () => {
  const cases = [
    ["index.html", "text/html", ["html", "htm"]],
    ["style.css", "text/css", ["css"]],
    ["app.js", "text/javascript", ["js", "mjs"]],
    ["module.mjs", "text/javascript", ["js", "mjs"]],
    ["data.json", "application/json", ["json"]],
    ["image.png", "image/png", ["png"]],
    ["icon.svg", "image/svg+xml", ["svg"]],
    ["boot.wasm", "application/wasm", ["wasm"]],
    ["dir/sub/FILE.HTML", "text/html", ["html", "htm"]],
  ];
  for (const [path, type, extensions] of cases) {
    assert.equal(mime.getType(path), type, path);
    assert.equal(mime.getType(path), raw.getType(path), `raw parity ${path}`);
    const all = mime.getAllExtensions(type);
    assert.ok(all instanceof Set, `Set for ${type}`);
    for (const ext of extensions) assert.ok(all.has(ext), `${type} has ${ext}`);
    assert.equal(mime.getExtension(type), raw.getExtension(type));
    assert.equal(mime.getType(`file.${mime.getExtension(type)}`), mime.getType(`file.${extensions[0]}`));
  }
  assert.equal(mime.getExtension("text/html; charset=utf-8"), "html");
  assert.equal(mime.getExtension("TEXT/HTML; charset=utf-8"), "html");
  assert.equal(mime.getExtension("not/a-real-type"), null);
  assert.equal(mime.getAllExtensions("not/a-real-type"), null);
  assert.equal(mime.getType("README"), null);
  assert.equal(mime.getType("/dir.html/file"), null);
  assert.equal(mime.getType(""), null);
  assert.equal(mime.getType(42), null);
  assert.equal(mime.getExtension(42), null);
  assert.equal(Object.isFrozen(mime), true);
  assert.throws(() => mime.define({ "x/test": ["xtest"] }), /define\(\) not allowed/);
});

test("R-612 property: 300 seeded filenames match raw mime and keep lookup invariants", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const known = [
    [".html", "text/html", "html"], [".htm", "text/html", "html"], [".css", "text/css", "css"],
    [".js", "text/javascript", "js"], [".mjs", "text/javascript", "js"], [".json", "application/json", "json"],
    [".png", "image/png", "png"], [".jpg", "image/jpeg", "jpg"], [".svg", "image/svg+xml", "svg"],
    [".wasm", "application/wasm", "wasm"], [".pdf", "application/pdf", "pdf"], [".mp4", "video/mp4", "mp4"],
  ];
  const unknown = [".x-unlikely", ".avante-nope", "", ".tar.unknownext"];
  const dirs = ["", "assets/", "/var/www/", "a.b/", "deep/dir/"];
  let checked = 0;
  for (let round = 0; round < 300; round += 1) {
    const unknownCase = rng() < 0.2;
    const ext = unknownCase ? pick(unknown) : pick(known)[0];
    const name = `file${round}${rng() < 0.25 ? ext.toUpperCase() : ext}`;
    const path = `${pick(dirs)}${name}`;
    const got = mime.getType(path);
    assert.equal(got, raw.getType(path), `raw parity ${path}`);
    if (unknownCase || ext === "") assert.equal(got, null, `unknown ${path}`);
    else {
      const expected = known.find(([e]) => e === ext)[1];
      assert.equal(got, expected, `known ${path}`);
      const primary = mime.getExtension(got);
      assert.ok(primary, `extension exists for ${got}`);
      assert.equal(mime.getType(`probe.${primary}`), got, `round trip ${got}`);
      assert.ok(mime.getAllExtensions(got).has(ext.slice(1)), `all extensions ${got}`);
    }
    checked += 1;
  }
  assert.equal(checked, 300);
});

test("R-612 call-site evaluation: two duplicated TYPES maps differ from mime on .html and unknown fallback", () => {
  const sites = ["scripts/bench-runner.mjs", "scripts/capture-sandbox.mjs"];
  const oldMapLine = 'const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css" };';
  for (const rel of sites) {
    const text = read(rel);
    assert.ok(text.includes(oldMapLine), `${rel} still has its local TYPES map`);
    assert.ok(text.includes('TYPES[extname(candidate)] || "application/octet-stream"'), `${rel} still has its fallback`);
    assert.doesNotMatch(text, /src\/mime\.js|vendor\/mime|mime\.getType/, `${rel} does not import the mime adapter`);
  }
  const oldTypes = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css" };
  assert.equal(oldTypes[".html"], "text/html; charset=utf-8");
  assert.equal(mime.getType("index.html"), "text/html");
  assert.notEqual(oldTypes[".html"], mime.getType("index.html"));
  assert.equal(oldTypes[".png"] || "application/octet-stream", "application/octet-stream");
  assert.equal(mime.getType("image.png"), "image/png");
  assert.notEqual(oldTypes[".png"] || "application/octet-stream", mime.getType("image.png"));
  for (const ext of [".json", ".js", ".css"]) assert.equal(oldTypes[ext], mime.getType(`probe${ext}`), ext);
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let duplicatedMaps = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/mime.js" || rel.startsWith("scripts/test-")) continue;
    if (read(rel).includes(oldMapLine)) duplicatedMaps += 1;
    assert.doesNotMatch(read(rel), /vendor\/mime|mime\.js/, `${rel} does not import mime adapter`);
  }
  assert.equal(duplicatedMaps, 2, "only the two unequivalent local static-server maps exist");
});

test("R-612 browser safety: restricted VM graph loads adapter without process/require/fetch or bare imports", () => {
  const script = `
    import { SourceTextModule, createContext, runInContext } from "node:vm";
    import { readFileSync } from "node:fs";
    import { pathToFileURL } from "node:url";
    import { resolve } from "node:path";
    const root = process.cwd();
    const context = createContext({});
    if (runInContext("typeof process + ':' + typeof require + ':' + typeof fetch", context) !== "undefined:undefined:undefined") throw new Error("env");
    const allowed = new Set([
      resolve(root, "packages/avante-engine-sdk/src/mime.js"),
      resolve(root, "vendor/mime/dist/src/index.js"),
      resolve(root, "vendor/mime/dist/src/Mime.js"),
      resolve(root, "vendor/mime/dist/types/standard.js"),
      resolve(root, "vendor/mime/dist/types/other.js"),
    ]);
    const cache = new Map();
    function load(url) {
      if (cache.has(url)) return cache.get(url);
      const file = new URL(url).pathname;
      if (!allowed.has(file)) throw new Error("unexpected module " + url);
      const mod = new SourceTextModule(readFileSync(file, "utf8"), { context, identifier: url });
      cache.set(url, mod);
      return mod;
    }
    const base = pathToFileURL(resolve(root, "r612-fixture.js")).href;
    const entry = new SourceTextModule('import mime, { MIME_PROVENANCE } from "./packages/avante-engine-sdk/src/mime.js"; export const out = [mime.getType("a.html"), mime.getType("a.json"), mime.getType("noext")]; export const version = MIME_PROVENANCE.version;', { context, identifier: base });
    await entry.link((specifier, from) => {
      if (!specifier.startsWith(".")) throw new Error("bare import " + specifier);
      return load(new URL(specifier, from.identifier).href);
    });
    await entry.evaluate();
    if (JSON.stringify(entry.namespace.out) !== '["text/html","application/json",null]' || entry.namespace.version !== "4.1.2") throw new Error("bad result");
    console.log("R612_BROWSER_OK");
  `;
  const run = spawnSync(process.execPath, ["--experimental-vm-modules", "--input-type=module", "-e", script], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /R612_BROWSER_OK/);
});

test("R-612 embedded mirror: adapter and ESM vendor runtime answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-mime-embedded-"));
  try {
    const manifest = build({ out, revision: "r612-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/mime.js", "vendor/mime/dist/src/index.js", "vendor/mime/dist/src/Mime.js",
      "vendor/mime/dist/types/standard.js", "vendor/mime/dist/types/other.js",
      "vendor/mime/LICENSE", "vendor/mime/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/mime.js")).href);
      assert.equal(embedded.default.getType("photo.png"), "image/png");
      assert.equal(embedded.default.getExtension("application/json; charset=utf-8"), "json");
      assert.equal(embedded.MIME_PROVENANCE.version, "4.1.2");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
