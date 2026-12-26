#!/usr/bin/env node
/* R-510 (pass 79): whole MIT path-is-absolute 2.0.0 backs a shared relative
   path check. Windows absolute paths are refused on Linux; safe dotted names
   stay valid. Windows cases run on Linux only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { isSafeRelativePath, resolveWithinRoot } from "../packages/avante-engine-sdk/src/path-boundary.js";
import { validateAbsorbLedger } from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import { changeViolations, isAllowedChangePath } from "../packages/avante-engine-sdk/src/self-improve.js";
import { validateRegistry } from "../packages/avante-engine-sdk/src/skills.js";
import normalizePathBase from "../vendor/normalize-path/index.js";
import pathIsAbsoluteBase from "../vendor/path-is-absolute/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

const skillRow = (name, overrides = {}) => ({
  name, when: "alpha beta", keywords: ["zebra"], cost: "cheap", applies_to: ["chat"], scope: null,
  repo: "fixture", licence: "MIT", path: "SKILL.md", ...overrides,
});

test("R-510 absorb: path-is-absolute is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "path-is-absolute");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/path-is-absolute");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "339a65c0a372f5f669d23fa12a0f349caa3fbed5");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c");
  assert.equal(entry.folder, "vendor/path-is-absolute");
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 5673);
  assert.equal(Object.keys(entry.files).length, 10);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "path-is-absolute", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "path-is-absolute", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  assert.match(licenceBytes.toString("utf8"), /Sindre Sorhus/);
  const pkg = JSON.parse(read("vendor", "path-is-absolute", "package.json"));
  assert.equal(pkg.name, "path-is-absolute");
  assert.equal(pkg.version, "2.0.0");
  assert.equal(pkg.license, "MIT");
  const provenance = read("vendor", "path-is-absolute", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /339a65c0a372f5f669d23fa12a0f349caa3fbed5/);
  assert.match(provenance, /6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "path-is-absolute");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "MIT");
  assert.deepEqual(licenceEntry.paths, ["vendor/path-is-absolute/"]);
});

test("R-510 property: Windows absolute and UNC paths are rejected on every platform", () => {
  const badges = ["C:\\proj\\SKILL.md", "C:/proj/SKILL.md", "c:\\work\\app\\SKILL.md", "\\\\server\\share\\SKILL.md", "//server/share/SKILL.md", "/work/app/SKILL.md"];
  for (const path of badges) {
    const registry = { skills: [skillRow("bad", { path })] };
    assert.throws(() => validateRegistry(registry), /unsafe path/, `${path} must fail registry validation`);
    assert.equal(isSafeRelativePath(path), false, `${path}: shared check`);
    assert.equal(resolveWithinRoot("/work/app", path), null, `${path}: root resolver`);
    const violations = changeViolations({ files: [{ path, content: "" }] });
    assert.ok(violations.some((line) => line.startsWith("bad path:")), `${path}: self-improve must report bad path, got ${violations.join("; ")}`);
  }
  for (const safe of ["SKILL.md", "vendor/app..v2/SKILL.md", "docs/notes..v2.md", "vendor\\normalize-path\\index.js", "docs//guide.md"]) {
    assert.equal(isSafeRelativePath(safe), true, `${safe} must stay safe`);
  }
  assert.doesNotThrow(() => validateRegistry({ skills: [skillRow("dotted", { path: "vendor/app..v2/SKILL.md" })] }));
  assert.deepEqual(changeViolations({ files: [{ path: "docs/notes..v2.md", content: "" }] }), []);
  assert.equal(resolveWithinRoot("/work/app", "docs/notes..v2.md"), "/work/app/docs/notes..v2.md");
});

test("R-510 property: absorb ledger refuses absolute copied paths and keeps safe dotted paths", () => {
  const ledger = JSON.parse(read("registry", "absorb-ledger.json"));
  const row = ledger.rows.find((item) => Array.isArray(item.copied) && item.copied.length);
  assert.ok(row, "a copied row exists");
  const withPath = (path) => {
    const copy = structuredClone(ledger);
    copy.rows.find((item) => item.link === row.link).copied.push(path);
    return copy;
  };
  for (const bad of ["C:/proj/file.js", "C:\\proj\\file.js", "\\\\server\\share\\file.js", "/etc/passwd", "../escape.js"]) {
    assert.throws(() => validateAbsorbLedger(withPath(bad)), /unsafe copied path/, `${bad} must be refused`);
  }
  assert.doesNotThrow(() => validateAbsorbLedger(withPath("packages/safe..name/file.js")));
  assert.equal(isSafeRelativePath("packages/safe..name/file.js"), true);
});

test("R-510 property: generated relative and Windows paths agree with a reference", () => {
  let seed = 0x510bada;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const parts = ["app", "app..v2", "docs", "SKILL.md", "..", "C:", "c:", "server", "share"];
  const reference = (value) => {
    const text = value.replace(/\\/g, "/").split(/\/+/).join("/");
    if (!text) return false;
    if (text.startsWith("/")) return false;
    if (/^[A-Za-z]:/.test(text)) return false;
    return !text.split("/").includes("..");
  };
  for (let round = 0; round < 120; round += 1) {
    const count = Math.floor(random() * 4) + 1;
    const value = Array.from({ length: count }, () => parts[Math.floor(random() * parts.length)]).join(random() < 0.5 ? "/" : "\\");
    assert.equal(isSafeRelativePath(value), reference(value), `round ${round}: ${JSON.stringify(value)}`);
  }
});

const malformed = [42, 0, {}, true, false, ["file.md"], null, undefined, "", " \t\n", new String("file.md")];

test("R-518 lexical guard and actual absorb ledger reject malformed copied-file types", () => {
  const ledger = JSON.parse(read("registry", "absorb-ledger.json"));
  assert.equal(validateAbsorbLedger(ledger), ledger);
  const rejected = malformed.map((value) => {
    const copy = structuredClone(ledger);
    copy.rows.find((row) => row.copied?.length).copied.push(value);
    try { validateAbsorbLedger(copy); return false; }
    catch (error) { assert.match(error.message, /unsafe copied path/); return true; }
  });
  assert.deepEqual(rejected, malformed.map(() => true));
  for (const value of malformed) {
    assert.equal(isSafeRelativePath(value), false, String(value));
    assert.equal(resolveWithinRoot("/work/app", value), null, String(value));
  }
  const trap = { toString() { assert.fail("nonstring must not be coerced"); } };
  assert.equal(isSafeRelativePath(trap), false);
  assert.equal(resolveWithinRoot("/work/app", trap), null);
});

test("R-518 skill checklist and self-improve path callers cannot coerce malformed input", () => {
  assert.equal(validateRegistry({ skills: [skillRow("good", { checklist: "docs/notes..v2.md" })] }).skills.length, 1);
  for (const value of [42, 0, {}, true, false, ["docs/notes..v2.md"], null]) {
    assert.throws(() => validateRegistry({ skills: [skillRow("bad path", { path: value })] }), /no path|unsafe path/);
    assert.throws(() => validateRegistry({ skills: [skillRow("bad checklist", { checklist: value })] }), /unsafe checklist path/);
    assert.equal(isAllowedChangePath(value), false);
    assert.ok(changeViolations({ files: [{ path: value, name: "docs/allowed.md" }] }).some((line) => line.startsWith("bad path:")));
  }
  for (const path of ["docs/notes..v2.md", "docs\\notes..v2.md", "./docs/notes..v2.md"]) {
    assert.equal(isAllowedChangePath(path), true);
    assert.deepEqual(changeViolations({ files: [{ path }] }), []);
  }
  assert.deepEqual(changeViolations({ files: [{ name: "docs/notes.md" }] }), []);
  assert.deepEqual(changeViolations({ files: [{ path: "", name: "docs/notes.md" }] }), []);
});

test("R-518 path syntax preserves original string controls and Node root boundary", () => {
  const bad = ["", "  ", "/", "\\", "/tmp/file", "\\root", "C:relative.md", "z:", "C:/file",
    "\\\\host\\share\\file", "//host/share/file", "\\\\?\\C:\\file", "\\\\.\\C:\\file",
    "\\\\?\\UNC\\host\\share\\file", "  C:relative.md", "docs/../file", "docs\\..\\file",
    "..", "..\\", "../file", "docs//../file", "docs/.. /"];
  for (const value of bad) {
    assert.equal(isSafeRelativePath(value), false, JSON.stringify(value));
    assert.equal(resolveWithinRoot("/work/app", value), null, JSON.stringify(value));
  }
  for (const value of ["docs/notes..v2.md", "docs\\notes..v2.md", "./docs/a..b.js", "docs//file", "."]) {
    assert.equal(isSafeRelativePath(value), true, value);
  }
  assert.equal(resolveWithinRoot("/work/app", "docs\\notes..v2.md"), "/work/app/docs/notes..v2.md");
  assert.equal(resolveWithinRoot("/work/app", "."), null);
  assert.equal(resolveWithinRoot("/work/app", "/work/app"), null);
  let seed = 0x518ca5e;
  const pick = (values) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return values[Math.floor(seed / 2 ** 32 * values.length)];
  };
  for (let i = 0; i < 512; i++) {
    const path = pick(["", " ", "/", "\\", "C:", "c:"]) +
      Array.from({ length: pick([1, 2, 3, 4]) }, () => pick(["a", "docs", "..", ".", "a..b", "file.md", ".. ", " ", ""])).join(pick(["/", "\\", "//", "/\\"])) +
      pick(["", "/", "\\", " "]);
    // The exact original R510 implementation was normalize-path + trim,
    // then both vendor absolute checks, drive prefix and actual .. segments.
    const old = normalizePathBase(path).trim();
    const expected = !!old && !pathIsAbsoluteBase.posix(old) && !pathIsAbsoluteBase.win32(old) && !/^[A-Za-z]:/.test(old) && !old.split("/").includes("..");
    assert.equal(isSafeRelativePath(path), expected, JSON.stringify(path));
  }
});

for (const bundle of ["avante-engine-sdk", "avante-embedded"]) {
  for (const entry of ["skills.js", "absorb-ledger.js", "self-improve.js", "index.js"]) {
    test("R-518 actual browser graph " + bundle + "/" + entry, () => {
      const child = spawnSync(process.execPath, ["--experimental-vm-modules", join(root, "scripts", "lib", "r518-browser-path-proof.mjs"), bundle, entry], { encoding: "utf8" });
      assert.equal(child.status, 0, child.stdout + child.stderr);
      assert.match(child.stdout, /passed|no Node path edge/);
    });
  }
}
