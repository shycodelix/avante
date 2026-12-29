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

import { ROADMAP_PATH, TOOL_NAMES, TRACKER_PATH, checkRoadmapHeaders, checkTracker } from "./check-tracker.mjs";

const row = (id, status, proof = "`node --test scripts/test-tracker.mjs` pass", needs = "—") =>
  `| ${id} | thing | shycodelix/avante | \`x.js\` | \`${status}\` | ${proof} | ${needs} |`;

const ledger = (...rows) => ["| Item ID | Item | Repo | Target files | Status | Verification Proof | Needs |", "|---|---|---|---|---|---|---|", ...rows].join("\n");

function cli(text, roadmap = "") {
  const dir = mkdtempSync(join(tmpdir(), "tracker-check-"));
  const file = join(dir, "ROADMAP_LEDGER.md");
  writeFileSync(file, text);
  const args = ["scripts/check-tracker.mjs", "--file", file];
  if (roadmap) {
    const doc = join(dir, "roadmap.md");
    writeFileSync(doc, roadmap);
    args.push("--roadmap", doc);
  }
  try {
    const out = execFileSync(process.execPath, args, { encoding: "utf8" });
    return { status: 0, out };
  } catch (error) {
    return { status: error.status, out: `${error.stdout || ""}${error.stderr || ""}` };
  }
}
const heading = (id, status) => `## ${id} — thing (${status})`;

test("the ledger on disk passes the tracker checker", () => {
  const result = checkTracker(readFileSync(TRACKER_PATH, "utf8"));
  assert.equal(result.ok, true, result.faults.join("\n"));
  assert.ok(result.rows.length >= 100);
});

test("invariant: every R-nnn ledger row starts on its own line", () => {
  const joinedRows = (text) =>
    text.split(/\r?\n/).filter((line) => /\|\|\s*R-\d{3}\s*\|/.test(line) || (line.match(/\| R-\d{3} \|/g) || []).length > 1);
  const joined = `${row("R-900", "[ ]")}${row("R-901", "[ ]")}`;
  assert.equal(joinedRows(joined).length, 1, "a row joined onto another line must be detected");
  assert.deepEqual(joinedRows(readFileSync(TRACKER_PATH, "utf8")), []);
});

test("the roadmap doc headers on disk agree with ledger closure", () => {
  const result = checkRoadmapHeaders(readFileSync(TRACKER_PATH, "utf8"), readFileSync(ROADMAP_PATH, "utf8"));
  assert.equal(result.ok, true, result.faults.join("\n"));
  assert.ok(result.headings.length >= 50);
});

test("invariant: done ledger rows have closed doc headers and closed headers have done rows", () => {
  const rows = ledger(
    row("R-900", "[x] abc1234 2026-12-16T22:00Z freebuff"),
    row("R-901", "[x] abc1234 2026-12-16T22:00Z freebuff"),
    row("R-902", "[ ]"),
    row("R-903", "[~] buffy run-1 2026-12-16T22:00Z"),
    row("R-904", "[x] abc1234 2026-12-16T22:00Z freebuff"),
    row("R-905", "[ ]"),
  );
  const doc = [
    heading("R-900", "pending"),
    heading("R-901", "claimed by buffy"),
    heading("R-902", "closed"),
    heading("R-903", "closed by buffy"),
    heading("R-906", "closed"),
    heading("R-904", "closed; Ava priority"),
    heading("R-905", "pending; unclaimed"),
  ].join("\n");
  const result = checkRoadmapHeaders(rows, doc);
  assert.equal(result.ok, false);
  assert.deepEqual(result.faults.map((fault) => fault.split(":")[1].trim()), ["R-900", "R-901", "R-902", "R-903", "R-906"]);
  assert.match(result.faults[0], /ledger is done but doc header says pending/);
  assert.match(result.faults[1], /ledger is done but doc header says claimed/);
  assert.match(result.faults[2], /doc header says closed but ledger has no closure \(\[ \]\)/);
  assert.match(result.faults[4], /doc header says closed but ledger has no closure \(missing row\)/);
  assert.equal(result.headings.length, 7);
});

test("fail-before/pass-after: a pending doc header on a done row fails and closed passes", () => {
  const rows = ledger(row("R-900", "[x] abc1234 2026-12-16T22:00Z freebuff"));
  const before = cli(rows, heading("R-900", "pending; Engine priority"));
  assert.notEqual(before.status, 0, "the pending header must fail");
  assert.match(before.out, /R-900: ledger is done but doc header says pending/);
  assert.doesNotMatch(before.out, /0 faults/);
  const after = cli(rows, heading("R-900", "closed; Engine priority"));
  assert.equal(after.status, 0, after.out);
  assert.match(after.out, /1 roadmap headers checked, 0 faults/);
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


test("R-604: R-602's historical closure evidence stays in one proof cell with intact Needs", () => {
  const text = readFileSync(TRACKER_PATH, "utf8");
  const rows = text.split(/\r?\n/).filter((line) => line.startsWith("| R-602 |"));
  assert.equal(rows.length, 1);
  const cells = rows[0].split("|").slice(1, -1).map((cell) => cell.trim());
  assert.equal(cells.length, 7, "R-602 keeps all seven historical table cells");
  assert.equal(cells[4], "[x] a314e10c1 2026-12-28T18:43Z buffy");
  assert.equal(cells[6], "—");
  const proof = checkTracker(text).rows.find((entry) => entry.id === "R-602").proof;
  assert.equal(proof, cells[5]);
  for (const evidence of ["Real gap:", "Change:", "Proof:", "Closed 2026-12-28T18:43Z", "d5e395663", "a314e10c1", "815d4ca83", "0/2 pass", "pass-after 2/2", "7/7", "32 seeded sessions", "embedded check clean", "Lines:", "no speed target"]) {
    assert.ok(proof.includes(evidence), `missing historical proof: ${evidence}`);
  }
});
