#!/usr/bin/env node
/* R-508 (pass 78): whole MIT normalize-path 3.0.0 backs a shared skill root
   boundary check. A checklist path must never read a sibling root prefix. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { resolveWithinRoot } from "../packages/avante-engine-sdk/src/path-boundary.js";
import { validateRegistry } from "../packages/avante-engine-sdk/src/skills.js";
import { skillBlocksFor } from "../packages/avante-engine-sdk/src/skill-load.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

const skillRow = (name, overrides = {}) => ({
  name, when: "alpha beta", keywords: ["zebra"], cost: "cheap", applies_to: ["chat"], scope: null,
  repo: "fixture", licence: "MIT", path: "SKILL.md", ...overrides,
});

test("R-508 absorb: normalize-path is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "normalize-path");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/normalize-path");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "ea100bbecf851e2cc89e54e295e91af7b835fe63");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "e70ff771504ba41f2be55de812a017ff46433d7a250c862e38fc419159e44500");
  assert.equal(entry.folder, "vendor/normalize-path");
  assert.equal(entry.count, 32);
  assert.equal(entry.bytes, 24648);
  assert.equal(Object.keys(entry.files).length, 32);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "normalize-path", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "normalize-path", "LICENSE"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  assert.match(licenceBytes.toString("utf8"), /Jon Schlinkert/);
  const pkg = JSON.parse(read("vendor", "normalize-path", "package.json"));
  assert.equal(pkg.name, "normalize-path");
  assert.equal(pkg.version, "3.0.0");
  assert.equal(pkg.license, "MIT");
  const provenance = read("vendor", "normalize-path", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /ea100bbecf851e2cc89e54e295e91af7b835fe63/);
  assert.match(provenance, /e70ff771504ba41f2be55de812a017ff46433d7a250c862e38fc419159e44500/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "normalize-path");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "MIT");
  assert.deepEqual(licenceEntry.paths, ["vendor/normalize-path/"]);
});

test("R-508 property: sibling and absolute checklist paths cannot leave the root", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ava-path-boundary-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(dir, "proj");
  const sibling = join(dir, "proj-evil");
  mkdirSync(join(repo, "docs"), { recursive: true });
  mkdirSync(sibling, { recursive: true });
  writeFileSync(join(repo, "SKILL.md"), "INSIDE SKILL\n");
  writeFileSync(join(repo, "docs", "checklist.md"), "INSIDE CHECKLIST\n");
  writeFileSync(join(sibling, "SECRET.md"), "OUTSIDE SECRET\n");

  for (const bad of ["../proj-evil/SECRET.md", "..\\proj-evil\\SECRET.md", join(sibling, "SECRET.md"), "docs/../../proj-evil/SECRET.md"]) {
    const registry = { skills: [skillRow("leaky", { checklist: bad })] };
    let outcome = "";
    try {
      outcome = skillBlocksFor(repo, registry, [{ name: "leaky" }]).join("\n");
    } catch (error) {
      outcome = String(error.message || error);
    }
    assert.ok(!outcome.includes("OUTSIDE SECRET"), `${bad} leaked sibling text: ${outcome}`);
    assert.throws(() => validateRegistry(registry), /unsafe checklist path/, `${bad} must be rejected`);
    assert.equal(resolveWithinRoot(repo, bad), null, `${bad}: boundary helper`);
  }
  assert.equal(resolveWithinRoot(repo, ""), null);
  assert.equal(resolveWithinRoot(repo, "."), null);
  assert.equal(resolveWithinRoot(repo, repo), null, "root is not a child");
  assert.equal(resolveWithinRoot(repo, `${repo}/SKILL.md`), null, "absolute path is not relative");
  assert.equal(resolveWithinRoot(repo, "../proj/SKILL.md"), null, "a traversal that returns to root escapes first");

  const good = skillRow("good", { checklist: "docs\\checklist.md" });
  const good2 = skillRow("good2", { checklist: "docs//checklist.md" });
  const blocks = skillBlocksFor(repo, { skills: [good, good2] }, [{ name: "good" }, { name: "good2" }]);
  assert.equal(blocks.filter((block) => block.startsWith("Skill ")).length, 2);
  const checklistBlocks = blocks.filter((block) => block.startsWith("Design checklist"));
  assert.equal(checklistBlocks.length, 1, "shared checklist loads once");
  assert.match(checklistBlocks[0], /INSIDE CHECKLIST/);
  assert.ok(!blocks.join("\n").includes("OUTSIDE SECRET"), "sibling text never enters the prompt");
  assert.equal(resolveWithinRoot(repo, "docs/SKILL.md"), join(repo, "docs", "SKILL.md"));
});

test("R-508 property: generated relative paths agree with a resolved-root reference", (t) => {
  let seed = 0x508ca5e;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const base = "/work/app";
  const reference = (value) => {
    const text = value.replace(/\\/g, "/");
    if (!text || text.startsWith("/") || text.split("/").includes("..")) return null;
    const full = posix.resolve(base, text);
    return full !== base && full.startsWith(`${base}/`) ? full : null;
  };
  const parts = ["app", "app-evil", "docs", "SKILL.md", "a..b", "..", ".", "", "nested/file.md"];
  for (let round = 0; round < 120; round += 1) {
    const count = Math.floor(random() * 4) + 1;
    const value = Array.from({ length: count }, () => parts[Math.floor(random() * parts.length)]).join(random() < 0.5 ? "/" : "\\");
    assert.equal(resolveWithinRoot(base, value), reference(value), `round ${round}: ${JSON.stringify(value)}`);
  }
  const dir = mkdtempSync(join(tmpdir(), "ava-path-ref-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "proj", "docs"), { recursive: true });
  const rel = resolveWithinRoot(join(dir, "proj"), "docs\\file.md");
  assert.equal(rel, resolve(join(dir, "proj"), "docs", "file.md"));
});
