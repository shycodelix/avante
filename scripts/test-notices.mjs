#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-notices — the generated files cannot drift from licenses.json.

   The bug this protects against shipped on 2026-12-12: a new entry (playwright)
   went into licenses.json, `lib/licences.generated.js` was regenerated and
   `THIRD_PARTY_NOTICES.md` was not, so the two outputs disagreed and the
   Engine's licence gate failed on a tree nobody had edited.

   The test regenerates into a temp directory from a copy of `licenses.json`
   and compares bytes with the committed files: a stale generated file fails
   here, before CI, and names itself.

   `node scripts/test-notices.mjs`
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NOTICES = join(ROOT, "THIRD_PARTY_NOTICES.md");
const MODULE = join(ROOT, "lib", "licences.generated.js");

/** A copy of the generator and a licences file, in a temp root of its own. */
function fixture(licences) {
  const dir = mkdtempSync(join(tmpdir(), "avante-notices-"));
  mkdirSync(join(dir, "scripts"), { recursive: true });
  mkdirSync(join(dir, "lib"), { recursive: true });
  copyFileSync(join(ROOT, "scripts", "notices.mjs"), join(dir, "scripts", "notices.mjs"));
  writeFileSync(join(dir, "licenses.json"), JSON.stringify(licences, null, 2));
  return dir;
}

function generate(dir) {
  const run = spawnSync(process.execPath, [join(dir, "scripts", "notices.mjs")], { encoding: "utf8" });
  assert.equal(run.status, 0, `notices.mjs failed: ${run.stderr}`);
  return {
    notices: readFileSync(join(dir, "THIRD_PARTY_NOTICES.md"), "utf8"),
    module: readFileSync(join(dir, "lib", "licences.generated.js"), "utf8"),
  };
}

function entry(n, licence = "MIT") {
  return {
    id: `pkg-${n}`,
    name: `Package ${n}`,
    kind: "libraries",
    licence,
    licenceUrl: `https://example.com/pkg-${n}/LICENSE`,
    source: `https://example.com/pkg-${n}`,
    copyright: `Author ${n}`,
    modified: false,
    added: "2026-12-13",
  };
}

test("the committed notices and panel module are byte-identical to a fresh generation", () => {
  const dir = fixture(JSON.parse(readFileSync(join(ROOT, "licenses.json"), "utf8")));
  try {
    const fresh = generate(dir);
    assert.ok(existsSync(NOTICES), "THIRD_PARTY_NOTICES.md is committed");
    assert.equal(
      fresh.notices,
      readFileSync(NOTICES, "utf8"),
      "THIRD_PARTY_NOTICES.md is stale — run `node scripts/notices.mjs` and commit the output",
    );
    assert.equal(
      fresh.module,
      readFileSync(MODULE, "utf8"),
      "lib/licences.generated.js is stale — run `node scripts/notices.mjs` and commit the output",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("every entry reaches both outputs, for any set of entries", () => {
  // A deterministic generator: same sets every run, wide spread of sizes and
  // licences, so the property is exercised rather than one fixed fixture.
  let seed = 20261213;
  const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const LICENCES = ["MIT", "Apache-2.0", "BSD-3-Clause", "ISC", "OFL-1.1"];
  for (let round = 0; round < 12; round += 1) {
    const count = 1 + next(6);
    const entries = Array.from({ length: count }, (_, i) => entry(`${round}-${i}`, LICENCES[next(LICENCES.length)]));
    const dir = fixture({ allowed: LICENCES, entries });
    try {
      const { notices, module } = generate(dir);
      for (const item of entries) {
        assert.ok(notices.includes(`### ${item.name}`), `notices is missing ${item.id}`);
        assert.ok(module.includes(`"id": "${item.id}"`), `the panel module is missing ${item.id}`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("the licence gate reads the root it is given, never another tree", () => {
  const licences = { allowed: ["MIT"], entries: [entry("root-probe")] };
  const dir = fixture(licences);
  try {
    mkdirSync(join(dir, "public", "assets"), { recursive: true });
    writeFileSync(join(dir, "public", "assets", "uncovered.txt"), "no entry covers this");
    const run = spawnSync(process.execPath, [join(ROOT, "scripts", "check-licences.mjs"), "--root", dir], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.equal(run.status, 1, `an uncovered asset in the given root must fail the gate: ${run.stdout}`);
    // The entry count is the second half of the bug: with an absolute --root
    // the gate used to fall back to this repository's file and count 28 here.
    assert.match(run.stderr, /check-licences: 1 problem/);
    assert.match(run.stderr, /uncovered\.txt: no licences\.json entry covers this asset/);
    // The pinned tree is the tree the gate reports: the same file inside the
    // repository root is not what failed here.
    assert.doesNotMatch(run.stderr, new RegExp(ROOT.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("this repository's own licence gate passes", () => {
  const run = spawnSync(process.execPath, [join(ROOT, "scripts", "check-licences.mjs")], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /check-licences: \d+ entries/);
});
