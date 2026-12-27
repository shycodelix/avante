#!/usr/bin/env node
/* R-548 (pass 73): absorb whole MIT lukeed/mri 1.2.0 and replace the hand-written
   reminder CLI flag parser. The adapter keeps the old flag value, boolean and
   free-argument behavior; the CLI imports it and drops its local parser. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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

const adapter = await import("../packages/avante-engine-sdk/src/mri.js").catch(() => null);
const vendorSource = existsSync(join(ROOT, "vendor", "mri", "src", "index.js")) ? read("vendor", "mri", "src", "index.js") : "";
const vendor = vendorSource
  ? await import(`data:text/javascript;base64,${Buffer.from(vendorSource).toString("base64")}`).catch(() => null)
  : null;

const VALUE_FLAGS = ["file", "now", "chat", "repeat", "add", "cancel", "snooze", "until", "prompt", "status", "next", "edit", "text", "at"];
const BOOLEAN_FLAGS = ["due", "list", "check", "help"];
const oldHas = (argv, name) => argv.includes(`--${name}`);
const oldArg = (argv, name, fallback = "") => {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
};
const oldFree = (argv) => {
  const out = [];
  for (let i = 0; i < argv.length; i += 1) {
    const part = argv[i];
    if (part.startsWith("--")) {
      if (VALUE_FLAGS.includes(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
};

test("R-548 vendor: mri whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "mri vendor module imports");
  assert.ok(adapter, "mri adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "mri");
  assert.ok(entry, "mri is registered");
  assert.equal(entry.repo, "https://github.com/lukeed/mri");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "e73e9f9d5b02124d14ac17dac2c4801687d3e99a");
  assert.equal(entry.version, "1.2.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license.md");
  assert.equal(entry.licenseSha256, "306fa513e39b23a6e8747520de761809d206b99800ef41907b530226574c59ae");
  assert.equal(entry.folder, "vendor/mri");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 22498);
  assert.equal(sha256("vendor/mri/license.md"), entry.licenseSha256);
  for (const file of ["src/index.js", "package.json", "license.md", "readme.md", "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "mri", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "mri", "package.json"));
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `mri has no ${hook} hook`);
  }
  const provenance = read("vendor", "mri", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "mri", file)), digest, `${file} hash`);
  }
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "mri" && item.licence === "MIT" && item.paths.includes("vendor/mri/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("mri 1.2.0"));
  assert.ok(read("docs", "absorb-mri.md").includes("vendor/mri"));
});

test("R-548 property: adapter matches the old reminder flag parser on seeded argv shapes", () => {
  assert.ok(adapter, "adapter exists");
  const rng = seeded(548);
  const positional = ["/remind 8:00pm standup", "call mum", "2026-12-14", "15:00"];
  const values = ["2026-12-26T10:30:00+08:00", "main", "r-000001", "in 10 minutes", "0 9 * * *", "a prompt", "call mum"];
  for (let round = 0; round < 200; round += 1) {
    const argv = [];
    const tokens = [];
    const count = 1 + Math.floor(rng() * 5);
    for (let i = 0; i < count; i += 1) {
      if (rng() < 0.25) {
        const word = positional[Math.floor(rng() * positional.length)];
        argv.push(word);
        tokens.push(word);
        continue;
      }
      const isValue = rng() < 0.7;
      const name = isValue
        ? VALUE_FLAGS[Math.floor(rng() * VALUE_FLAGS.length)]
        : BOOLEAN_FLAGS[Math.floor(rng() * BOOLEAN_FLAGS.length)];
      if (argv.includes(`--${name}`)) continue;
      argv.push(`--${name}`);
      tokens.push(name);
      if (isValue) {
        const value = values[Math.floor(rng() * values.length)];
        argv.push(value);
        tokens.push(value);
      }
    }
    const parsed = adapter.parseRemindFlags(argv);
    for (const name of [...VALUE_FLAGS, ...BOOLEAN_FLAGS]) {
      assert.equal(adapter.hasFlag(parsed, name), oldHas(argv, name), `has ${name} for ${JSON.stringify(argv)}`);
      if (VALUE_FLAGS.includes(name)) {
        assert.equal(adapter.flagValue(parsed, name), oldArg(argv, name), `value ${name} for ${JSON.stringify(argv)}`);
      }
    }
    assert.deepEqual([...parsed._].map(String), oldFree(argv), `positionals for ${JSON.stringify(argv)}`);
    void tokens;
  }
  for (const argv of [
    ["--list", "--status", "snoozed", "--now", "2026-12-26T10:30:00+08:00"],
    ["--add", "in 2h", "check the oven", "--chat", "main"],
    ["--snooze", "r-000001", "--until", "in 10 minutes"],
    ["--file", "/tmp/reminders.jsonl", "/remind 8:00pm standup"],
    ["--due", "--now", "2026-12-26T10:30:00+08:00"],
  ]) {
    const parsed = adapter.parseRemindFlags(argv);
    assert.deepEqual([...parsed._].map(String), oldFree(argv), `edge positionals ${JSON.stringify(argv)}`);
    for (const name of [...VALUE_FLAGS, ...BOOLEAN_FLAGS]) {
      assert.equal(adapter.hasFlag(parsed, name), oldHas(argv, name), `edge has ${name}`);
      if (VALUE_FLAGS.includes(name)) assert.equal(adapter.flagValue(parsed, name), oldArg(argv, name), `edge value ${name}`);
    }
  }
});

test("R-548 call site: reminder CLI imports the adapter and has no hand-written arg/has/freeArgs parser", () => {
  const source = read("scripts", "ava-remind.mjs");
  const adapterSource = read("packages", "avante-engine-sdk", "src", "mri.js");
  assert.match(source, /import \{ parseRemindFlags, flagValue, hasFlag \} from "\.\.\/packages\/avante-engine-sdk\/src\/mri\.js";/);
  assert.doesNotMatch(source, /function arg\s*\(/);
  assert.doesNotMatch(source, /function freeArgs\s*\(/);
  assert.doesNotMatch(source, /const VALUE_FLAGS = new Set/);
  assert.doesNotMatch(source, /const has = \(name\) => process\.argv\.includes/);
  assert.match(adapterSource, /new URL\("\.\.\/\.\.\/\.\.\/vendor\/mri\/src\/index\.js", import\.meta\.url\)/);
  assert.match(adapterSource, /data:text\/javascript;base64/);
  assert.doesNotMatch(adapterSource, /(?:from|import\() "\.\.\/\.\.\/\.\.\/vendor\/mri\/src\/index\.js"/);
  assert.match(adapterSource, /export function parseRemindFlags/);
  assert.match(adapterSource, /export function flagValue/);
  assert.match(adapterSource, /export function hasFlag/);
});
