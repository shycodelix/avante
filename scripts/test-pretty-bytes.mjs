/* R-532 (pass 98): the vendored MIT pretty-bytes part backs wasm size formatting. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import prettyBytes from "../vendor/pretty-bytes/index.js";
import { formatBytes } from "./lib/pretty-bytes.mjs";

const root = process.cwd();
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const registry = JSON.parse(read("registry", "vendor-repos.json"));
const licences = JSON.parse(read("licenses.json"));

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

/** The exact old hand-written helper, kept as the comparison oracle. */
const oldKb = (bytes) => Math.round((bytes / 1024) * 10) / 10;

test("R-532 absorb: pretty-bytes is whole at the pinned MIT commit and licence", () => {
  const entry = registry.repos.find((repo) => repo.name === "pretty-bytes");
  assert.ok(entry, "registry has pretty-bytes");
  assert.equal(entry.repo, "https://github.com/sindresorhus/pretty-bytes");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "a35ed21bb4169c0bf40942ffa2987a06b8cd2854");
  assert.equal(entry.version, "7.2.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/pretty-bytes");
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 78494);
  assert.ok(existsSync(join(root, "vendor", "pretty-bytes", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "pretty-bytes", "AVANTE-PROVENANCE.md")));
  assert.ok(!existsSync(join(root, "vendor", "pretty-bytes", ".git")), "no git metadata is vendored");
  const licenceBytes = readFileSync(join(root, "vendor", "pretty-bytes", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  const pkg = JSON.parse(read("vendor", "pretty-bytes", "package.json"));
  assert.equal(pkg.name, "pretty-bytes");
  assert.equal(pkg.version, "7.2.0");
  assert.equal(pkg.license, "MIT");
  const provenance = read("vendor", "pretty-bytes", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(readFileSync(join(root, "vendor", "pretty-bytes", file))), digest, `${file} hash`);
  }
  assert.ok(licences.entries.some((item) => item.id === "pretty-bytes" && item.licence === "MIT" && item.paths.includes("vendor/pretty-bytes/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("pretty-bytes 7.2.0"));
  assert.ok(read("docs", "absorb-pretty-bytes.md").includes("vendor/pretty-bytes"));
});

test("R-532 invariant: formatBytes matches pretty-bytes with binary units on seeded inputs", () => {
  const rng = seeded(532);
  for (let i = 0; i < 1200; i += 1) {
    const bytes = Math.floor(rng() * (i % 3 === 0 ? 4096 : 1e12));
    const expected = prettyBytes(bytes, { binary: true });
    const actual = formatBytes(bytes);
    assert.equal(actual, expected, `${bytes} bytes`);
    assert.match(actual, /^\d+(?:\.\d+)? (?:B|KiB|MiB|GiB|TiB|PiB|EiB|ZiB|YiB)$/, `${bytes} has a binary unit`);
  }
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(1023), "1023 B");
  assert.equal(formatBytes(1024), "1 KiB");
  assert.equal(formatBytes(1024 * 1024), "1 MiB");
});

test("R-532 fail-before / pass-after: old kb rounded 1023 bytes to 1 kB and 1 MiB to 1024 kB", () => {
  assert.equal(oldKb(1023), 1, "old helper rounds below 1 KiB up to 1 kB");
  assert.equal(`${oldKb(1023)} kB`, "1 kB");
  assert.equal(formatBytes(1023), "1023 B");
  assert.equal(`${oldKb(1048576)} kB`, "1024 kB");
  assert.equal(formatBytes(1048576), "1 MiB");
  assert.equal(`${oldKb(77585)} kB`, "75.8 kB");
  assert.equal(formatBytes(77585), prettyBytes(77585, { binary: true }));
});

test("R-532 call site: both wasm scripts use the adapter and have no hand-written kb helper", () => {
  const check = read("scripts", "check-wasm-budget.mjs");
  const optimize = read("scripts", "optimize-wasm.mjs");
  const adapter = read("scripts", "lib", "pretty-bytes.mjs");
  for (const source of [check, optimize]) {
    assert.match(source, /import \{ formatBytes \} from "\.\/lib\/pretty-bytes\.mjs";/);
    assert.doesNotMatch(source, /Math\.round\(\(bytes \/ 1024\) \* 10\) \/ 10/);
    assert.doesNotMatch(source, /const kb = \(bytes\)/);
  }
  assert.match(check, /\$\{formatBytes\(bytes\.length\)\} raw/);
  assert.match(optimize, /formatBytes\(before\.bytes\)/);
  assert.doesNotMatch(optimize, /export const kb/);
  assert.match(adapter, /import prettyBytes from "\.\.\/\.\.\/vendor\/pretty-bytes\/index\.js";/);
});
