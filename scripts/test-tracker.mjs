/* ---------------------------------------------------------------------------
   The shared work tracker proof.

   Fail-before/pass-after: a broken ledger makes the checker exit 1, and the
   repaired ledger makes the same checker exit 0. Property cases name the three
   invariants: one lock per row, done rows always have proof, unknown tool names
   are rejected.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { TOOL_NAMES, TRACKER_PATH, checkTracker } from "./check-tracker.mjs";

const row = (id, status, proof = "`node --test scripts/test-tracker.mjs` pass", needs = "—") =>
  `| ${id} | thing | shycodelix/avante | \`x.js\` | \`${status}\` | ${proof} | ${needs} |`;

const ledger = (...rows) => ["| Item ID | Item | Repo | Target files | Status | Verification Proof | Needs |", "|---|---|---|---|---|---|---|", ...rows].join("\n");

function cli(text) {
  const dir = mkdtempSync(join(tmpdir(), "tracker-check-"));
  const file = join(dir, "ROADMAP_LEDGER.md");
  writeFileSync(file, text);
  try {
    const out = execFileSync(process.execPath, ["scripts/check-tracker.mjs", "--file", file], { encoding: "utf8" });
    return { status: 0, out };
  } catch (error) {
    return { status: error.status, out: `${error.stdout || ""}${error.stderr || ""}` };
  }
}

test("the ledger on disk passes the tracker checker", () => {
  const result = checkTracker(readFileSync(TRACKER_PATH, "utf8"));
  assert.equal(result.ok, true, result.faults.join("\n"));
  assert.ok(result.rows.length >= 100);
});

test("fail-before/pass-after: a bad tracker fails and the fixed tracker passes", () => {
  const bad = ledger(
    row("R-900", "[~] freebuff run-1 2026-12-16T22:00Z"),
    row("R-901", "[x] abc1234 2026-12-16T22:00Z freebuff", ""),
  );
  const before = cli(bad);
  assert.notEqual(before.status, 0, "the broken tracker must fail");
  assert.match(before.out, /done row has no proof/);

  const good = ledger(
    row("R-900", "[~] freebuff run-1 2026-12-16T22:00Z"),
    row("R-901", "[x] abc1234 2026-12-16T22:00Z freebuff", "`npm test` pass"),
  );
  const after = cli(good);
  assert.equal(after.status, 0, after.out);
  assert.match(after.out, /0 faults/);
});

test("invariant: one lock per row", () => {
  const valid = checkTracker(ledger(row("R-900", "[~] gemini run-7 2026-12-16T22:00Z")));
  assert.equal(valid.ok, true, valid.faults.join("\n"));

  const twoInCell = checkTracker(ledger(row("R-900", "[~] freebuff run-1 2026-12-16T22:00Z [~] codex run-2 2026-12-16T22:01Z")));
  assert.equal(twoInCell.ok, false);
  assert.match(twoInCell.faults.join("\n"), /two locks on one row/);

  const duplicate = checkTracker(ledger(
    row("R-900", "[~] freebuff run-1 2026-12-16T22:00Z"),
    row("R-900", "[~] codex run-2 2026-12-16T22:01Z"),
  ));
  assert.equal(duplicate.ok, false);
  assert.match(duplicate.faults.join("\n"), /duplicate item id|second lock/);
});

test("invariant: done rows always have proof", () => {
  const missing = checkTracker(ledger(row("R-900", "[x] abc1234 2026-12-16T22:00Z freebuff", "")));
  assert.equal(missing.ok, false);
  assert.match(missing.faults.join("\n"), /done row has no proof/);

  const dash = checkTracker(ledger(row("R-900", "[x] abc1234 2026-12-16T22:00Z freebuff", "—")));
  assert.equal(dash.ok, false);

  const noSha = checkTracker(ledger(row("R-900", "[x] 2026-12-16T22:00Z freebuff")));
  assert.equal(noSha.ok, false);
  assert.match(noSha.faults.join("\n"), /no commit sha|invalid commit sha/);

  const noTime = checkTracker(ledger(row("R-900", "[x] abc1234 freebuff")));
  assert.equal(noTime.ok, false);
  assert.match(noTime.faults.join("\n"), /done row has no UTC time|invalid UTC time/);

  const legacy = checkTracker(ledger(row("R-900", "[x] abc1234 2026-12-16T22:00Z")));
  assert.equal(legacy.ok, true, legacy.faults.join("\n"));
});

test("invariant: unknown tool names are rejected", () => {
  for (const status of ["[~] mystery run-1 2026-12-16T22:00Z", "[x] abc1234 2026-12-16T22:00Z mystery"]) {
    const result = checkTracker(ledger(row("R-900", status)));
    assert.equal(result.ok, false, status);
    assert.match(result.faults.join("\n"), /unknown tool name/);
  }
  for (const tool of TOOL_NAMES) {
    const locked = checkTracker(ledger(row("R-900", `[~] ${tool} run-1 2026-12-16T22:00Z`)));
    assert.equal(locked.ok, true, `${tool}: ${locked.faults.join("\n")}`);
    const done = checkTracker(ledger(row("R-900", `[x] abc1234 2026-12-16T22:00Z ${tool}`)));
    assert.equal(done.ok, true, `${tool}: ${done.faults.join("\n")}`);
  }
});

test("a lock must have a run id and a UTC time", () => {
  for (const [status, pattern] of [
    ["[~] ava run-1", /lock has no UTC time/],
    ["[~] ava run-1 soon", /invalid UTC time/],
    ["[~] ava", /lock has no run id|lock has no UTC time/],
    ["[~]", /lock has no tool name/],
  ]) {
    const result = checkTracker(ledger(row("R-900", status)));
    assert.equal(result.ok, false, status);
    assert.match(result.faults.join("\n"), pattern);
  }
});

test("property: every valid row passes and every injected fault fails", () => {
  let seed = 0x5eed1234;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const pad = (n) => String(n).padStart(2, "0");

  for (let i = 0; i < 80; i += 1) {
    const id = `R-${String(900 + i).padStart(3, "0")}`;
    const tool = pick(TOOL_NAMES);
    const time = `2026-12-16T${pad(Math.floor(rand() * 24))}:${pad(Math.floor(rand() * 60))}Z`;
    const kind = Math.floor(rand() * 4);
    const status = kind === 0 ? "[ ]" : kind === 1 ? "[!] waiting-on-andy" : kind === 2 ? `[~] ${tool} run-${i} ${time}` : `[x] ${(0xabc0000 + i).toString(16)} ${time} ${tool}`;
    const proof = kind === 3 ? "`node --test scripts/test-tracker.mjs` pass" : "—";
    const valid = checkTracker(ledger(row(id, status, proof)));
    assert.equal(valid.ok, true, `${status}: ${valid.faults.join("\n")}`);

    let broken = status;
    if (kind === 2) broken = `[~] mystery run-${i} ${time}`;
    else if (kind === 3) broken = `[x] abc1234 ${time} mystery`;
    else continue;
    const invalid = checkTracker(ledger(row(id, broken, proof)));
    assert.equal(invalid.ok, false, `expected failure for ${broken}`);
    assert.match(invalid.faults.join("\n"), /unknown tool name/);
  }
});
