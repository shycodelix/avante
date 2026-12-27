#!/usr/bin/env node
/* R-554 (pass 76): absorb the whole MIT sindresorhus/pretty-ms 10.0.0 repository
   and replace the hand-written age unit formatting in ai-cli.js relativeAge with
   one adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { relativeAge } from "../packages/avante-engine-sdk/src/ai-cli.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/pretty-ms.js").catch(() => null);
const vendor = await import("../vendor/pretty-ms/index.js").catch(() => null);
const UPSTREAM_FILES = [
  ".editorconfig", ".gitattributes", ".github/security.md", ".github/workflows/main.yml",
  ".gitignore", ".npmrc", "index.d.ts", "index.js", "index.test-d.ts", "license",
  "package.json", "readme.md", "test.js",
];

function oldRelativeAge(now, then) {
  const seconds = Math.max(0, Math.round(((Number.isFinite(now) ? now : 0) - (Number.isFinite(then) ? then : 0)) / 1000));
  if (seconds < 60) return "now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

test("R-554 vendor: pretty-ms whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "pretty-ms vendor module imports");
  assert.ok(adapter && typeof adapter.compactDuration === "function", "pretty-ms adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "pretty-ms");
  assert.ok(entry, "pretty-ms is registered");
  assert.equal(entry.repo, "https://github.com/sindresorhus/pretty-ms");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "a0410bb189906b25000fc118ce06ba84c07971c6");
  assert.equal(entry.version, "10.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.licenseSha256, sha256("vendor/pretty-ms/license"));
  assert.equal(entry.folder, "vendor/pretty-ms");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 14);
  assert.equal(entry.count, Object.keys(entry.files).length);
  for (const file of [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "pretty-ms", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "pretty-ms", "package.json"));
  assert.equal(pkg.name, "pretty-ms");
  assert.equal(pkg.version, "10.0.0");
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `pretty-ms has no ${hook} hook`);
  }
  const provenance = read("vendor", "pretty-ms", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "pretty-ms", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "pretty-ms", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "pretty-ms" && item.licence === "MIT" && item.paths.includes("vendor/pretty-ms/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("pretty-ms 10.0.0"));
  assert.ok(read("docs", "absorb-pretty-ms.md").includes("vendor/pretty-ms"));
});

test("R-554 property: adapter compactDuration equals raw pretty-ms on 400 seeded durations", () => {
  assert.ok(adapter && typeof adapter.compactDuration === "function", "adapter exists");
  const rng = seeded(554);
  for (let i = 0; i < 400; i += 1) {
    const value = Math.floor(rng() * 400 * 86400000);
    assert.equal(adapter.compactDuration(value), vendor.default(value, { compact: true, hideYear: true }), `${value} ms`);
  }
  for (const value of [60000, 3600000, 86400000, 30 * 86400000, 365 * 86400000]) {
    assert.equal(adapter.compactDuration(value), vendor.default(value, { compact: true, hideYear: true }), `${value} ms boundary`);
  }
});

test("R-554 call site: ai-cli.js imports the adapter, has no hand-written age unit templates, and relativeAge matches the old function", () => {
  const source = read("packages", "avante-engine-sdk", "src", "ai-cli.js");
  const adapterSource = read("packages", "avante-engine-sdk", "src", "pretty-ms.js");
  assert.match(source, /import \{ compactDuration \} from "\.\/pretty-ms\.js";/);
  assert.doesNotMatch(source, /return `\$\{minutes\}m`/);
  assert.doesNotMatch(source, /return `\$\{hours\}h`/);
  assert.doesNotMatch(source, /return `\$\{Math\.round\(hours \/ 24\)\}d`/);
  assert.match(source, /compactDuration\(minutes \* 60000\)/);
  assert.match(source, /compactDuration\(hours \* 3600000\)/);
  assert.match(source, /compactDuration\(Math\.round\(hours \/ 24\) \* 86400000\)/);
  assert.match(adapterSource, /import prettyMilliseconds from "\.\.\/\.\.\/\.\.\/vendor\/pretty-ms\/index\.js";/);
  assert.match(adapterSource, /compact: true, hideYear: true/);

  const rng = seeded(5540);
  for (let i = 0; i < 1200; i += 1) {
    const then = 1_800_000_000_000 + Math.floor((rng() - 0.5) * 500 * 86400000);
    const delta = Math.floor((rng() - 0.2) * 500 * 86400000);
    const now = then + delta;
    assert.equal(relativeAge(now, then), oldRelativeAge(now, then), `seeded ${i}: now=${now} then=${then}`);
  }
  for (const seconds of [0, 1, 59, 60, 90, 119, 120, 3599, 3600, 5400, 86399, 86400, 172800, 30 * 86400, 365 * 86400, 400 * 86400]) {
    const then = 1_800_000_000_000;
    assert.equal(relativeAge(then + seconds * 1000, then), oldRelativeAge(then + seconds * 1000, then), `${seconds}s boundary`);
  }
  for (const bad of [Number.NaN, Infinity, -Infinity]) {
    assert.equal(relativeAge(bad, 0), oldRelativeAge(bad, 0), `now=${bad}`);
    assert.equal(relativeAge(1_800_000_000_000, bad), oldRelativeAge(1_800_000_000_000, bad), `then=${bad}`);
  }
  assert.equal(relativeAge(1_800_000_000_000, 1_800_000_000_000), "now");
  assert.equal(relativeAge(1_800_000_000_000, 1_800_000_060_000), "now", "future timestamps stay now");
});
