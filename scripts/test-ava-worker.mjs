/* ---------------------------------------------------------------------------
   The listener trusts this script, so the script refuses more than it accepts.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { NO_PASS, passPath, readClaim, reportFailure } from "./ava-worker.mjs";

const ledger = [
  "| R-001 | done | shycodelix-site | `a.js` | `[x] abc1234 2026-12-11T01:00Z` | proof | — |",
  "| R-002 | held | shycodelix-site | `b.js` | `[~] ava 48691453417 2026-12-12T00:00Z` | — | — |",
  "| R-003 | free | shycodelix-site | `c.js` | `[ ]` | — | — |",
].join("\n");

test("a claim is worked only by the run that holds it", () => {
  const mine = readClaim(ledger, "R-002", "48691453417");
  assert.equal(mine.ok, true);
  assert.equal(mine.row.id, "R-002");

  const other = readClaim(ledger, "R-002", "111");
  assert.equal(other.ok, false);
  assert.match(other.reason, /claimed by run 48691453417/);
});

test("a legacy run lock still resolves to its run id", () => {
  const legacy = "| R-002 | held | shycodelix-site | `b.js` | `[~] run 48691453417` | — | — |";
  assert.equal(readClaim(legacy, "R-002", "48691453417").ok, true);
});

test("a row that is done, free or missing is refused", () => {
  assert.match(readClaim(ledger, "R-001", "1").reason, /already done/);
  assert.match(readClaim(ledger, "R-003", "1").reason, /not claimed/);
  assert.match(readClaim(ledger, "R-404", "1").reason, /no row R-404/);
  assert.match(readClaim(ledger, "", "1").reason, /names no item/);
  assert.match(readClaim(ledger, "R-0", "1").reason, /not an item id/);
});

test("a pass lives at scripts/passes/<id>.mjs, and a missing one says so", () => {
  assert.match(passPath("R-010", "/repo"), /scripts\/passes\/R-010\.mjs$/);
  assert.equal(NO_PASS, 78);
});

test("the ledger on disk is readable by the worker's parser", () => {
  const rows = readClaim(readFileSync("ROADMAP_LEDGER.md", "utf8"), "R-010", "");
  // Whatever state R-010 is in today, the worker must refuse to work it
  // again — never claim it. The exact reason follows the row: done, or
  // (in a ledger that has since renumbered) no such row.
  assert.equal(rows.ok, false);
  assert.match(rows.reason, /already done|not claimed|no row|has no row/);
});

test("a pass failure is readable: annotations, and the last 40 lines on disk", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-fail-"));
  const error = new Error("Command failed: git push");
  error.stderr = ["push attempt 3 of 3 failed:", "! [rejected] master -> master (non-fast-forward)", "hint: Updates were rejected"].join("\n");
  const tail = reportFailure("R-019", error, { root });
  assert.match(tail, /non-fast-forward/);
  const file = readFileSync(join(root, "pass-failure.log"), "utf8");
  assert.match(file, /R-019 failed/);
  assert.match(file, /non-fast-forward/);
});
