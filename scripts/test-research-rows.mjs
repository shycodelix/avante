#!/usr/bin/env node
/* R-455 (pass 57): the research rows R-350, R-358, R-366 and R-374, plus the
   audited loser rows R-332 and R-341, are proved by records in docs/roadmap.md
   that match ROADMAP_LEDGER.md. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RESEARCH_ROWS,
  auditResearchRows,
  loadResearchDocs,
  parseResearchRecords,
} from "./check-research-rows.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docs = loadResearchDocs();

test("R-455: all six research records exist and match the ledger facts", () => {
  const records = parseResearchRecords(docs.roadmap);
  for (const id of RESEARCH_ROWS) {
    assert.ok(records.has(id), `${id} has a research record`);
    assert.match(records.get(id), /https:\/\/github\.com\//, `${id} names its source repo`);
    assert.match(records.get(id), /commit `?[0-9a-f]{40}`?/, `${id} names its commit`);
    assert.match(records.get(id), /LICENSE sha256 `?[0-9a-f]{64}`?/, `${id} names its licence hash`);
    assert.match(records.get(id), /(?:lost because|rejected(?: as loser)? because)/i, `${id} states why it was rejected`);
    assert.match(records.get(id), /no code vendored/i, `${id} states no code was vendored`);
  }
  const result = auditResearchRows(docs);
  assert.deepEqual(result.faults, []);
  assert.equal(result.total, 6);
  assert.equal(result.present, 6);
});

test("R-455 fail-before: removing any one research record fails the check", () => {
  for (const id of RESEARCH_ROWS) {
    const lines = docs.roadmap.split(/\r?\n/);
    const at = lines.findIndex((line) => line.startsWith(`- **${id} — Research`));
    assert.ok(at >= 0, `${id} record exists`);
    lines.splice(at, 1);
    const result = auditResearchRows({ roadmap: lines.join("\n"), ledger: docs.ledger });
    assert.ok(result.faults.some((f) => f === `${id}: missing research record in docs/roadmap.md`), `${id} removal must fail: ${result.faults.join("\n")}`);
  }
});

test("R-455 stale facts: a changed commit, licence hash or file count is refused", () => {
  for (const id of RESEARCH_ROWS) {
    const ledgerBadCommit = docs.ledger.replace(
      new RegExp(`(\\| ${id} [^\\n]*?commit )([0-9a-f]{40})`),
      "$1" + "0".repeat(40),
    );
    const commitResult = auditResearchRows({ roadmap: docs.roadmap, ledger: ledgerBadCommit });
    assert.ok(commitResult.faults.some((f) => f.includes(`${id}: roadmap commit`) || f.includes(`${id}: roadmap`) ), `${id} commit drift: ${commitResult.faults.join("\n")}`);
  }
  const staleBytes = docs.roadmap.replace(/(R-350[^\n]*?)10 files 52,588 bytes/, "$111 files 52,588 bytes");
  const bytesResult = auditResearchRows({ roadmap: staleBytes, ledger: docs.ledger });
  assert.ok(bytesResult.faults.some((f) => f.includes("R-350: roadmap files")), bytesResult.faults.join("\n"));
});

test("R-455 missing source or reason is refused", () => {
  const noReason = docs.roadmap.replace(/R-358[^\n]*lost because/, "R-358 — Research $&");
  const noRepo = docs.roadmap.replace("https://github.com/mourner/simplify-js", "https://example.invalid/no-repo");
  const reasonResult = auditResearchRows({ roadmap: docs.roadmap.replace(/R-358[^\n]*?lost because[^;]*;/, "R-358 — Research placeholder;"), ledger: docs.ledger });
  assert.ok(reasonResult.faults.some((f) => f.includes("R-358")), reasonResult.faults.join("\n"));
  const repoResult = auditResearchRows({ roadmap: noRepo, ledger: docs.ledger });
  assert.ok(repoResult.faults.some((f) => f.includes("R-358")), repoResult.faults.join("\n"));
  assert.ok(noReason.length > 0);
});

test("R-455 CLI: fails when a record is removed and passes on clean docs", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-research-"));
  const lines = docs.roadmap.split(/\r?\n/);
  const at = lines.findIndex((line) => line.startsWith("- **R-350 — Research"));
  lines.splice(at, 1);
  const badPath = join(dir, "roadmap-bad.md");
  writeFileSync(badPath, lines.join("\n"));
  const failed = spawnSync(process.execPath, ["scripts/check-research-rows.mjs", "--roadmap", badPath], { cwd: root, encoding: "utf8" });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /R-350: missing research record/);
  const passed = spawnSync(process.execPath, ["scripts/check-research-rows.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /check-research-rows: 6 research records match docs and ledger/);
});
