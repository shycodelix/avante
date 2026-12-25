/* ---------------------------------------------------------------------------
   test-ledger-append — the shared ledger may append and fill its own claims,
   never remove, re-sort or change another tool's row.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import { compareLedger, parseLedgerRows } from "./check-ledger-append.mjs";

const row = (id, status) => `| ${id} | item | repo | files | ${status} | proof | — |`;
const base = [
  "# ledger",
  "",
  row("R-187", "[x] 1111111 2026-12-22T00:00Z hosanna"),
  row("R-225", "[x] 5d4ad764 2026-12-22T07:19Z hosanna"),
  row("R-208", "[x] 2222222 2026-12-22T01:00Z codex"),
  "",
].join("\n");

test("appending new rows and filling their own claim passes", () => {
  const current = base.replace(
    row("R-208", "[x] 2222222 2026-12-22T01:00Z codex"),
    `${row("R-208", "[x] 2222222 2026-12-22T01:00Z codex")}\n${row("R-246", "[~] buffy 1827 2026-12-22T10:27Z")}`,
  ).replace(row("R-246", "[~] buffy 1827 2026-12-22T10:27Z"), row("R-246", "[x] abcdef1 2026-12-22T11:00Z buffy"));
  const result = compareLedger(base, current, { allow: ["R-246"] });
  assert.equal(result.ok, true, result.faults.join("; "));
  assert.equal(result.before, 3);
  assert.equal(result.after, 4);
  assert.deepEqual(result.added, ["R-246"]);
});

test("changing or removing another tool's row fails without an allow entry", () => {
  const changed = base.replace("[x] 5d4ad764 2026-12-22T07:19Z hosanna", "[x] deadbee 2026-12-22T11:00Z buffy");
  const changeResult = compareLedger(base, changed);
  assert.equal(changeResult.ok, false);
  assert.match(changeResult.faults.join("\n"), /foreign row R-225 changed status/);
  const removed = base.split("\n").filter((line) => !line.startsWith("| R-225 |")).join("\n");
  const removeResult = compareLedger(base, removed);
  assert.equal(removeResult.ok, false);
  assert.match(removeResult.faults.join("\n"), /row R-225 was removed/);
});

test("re-sorting existing rows fails and the parser sees every table row", () => {
  const lines = base.split("\n");
  const swapped = [lines[0], lines[1], "", lines[4], lines[3], lines[2]].join("\n");
  const result = compareLedger(base, swapped);
  assert.equal(result.ok, false);
  assert.match(result.faults.join("\n"), /re-sorted/);
  assert.deepEqual(parseLedgerRows(base).map((item) => item.id), ["R-187", "R-225", "R-208"]);
});
