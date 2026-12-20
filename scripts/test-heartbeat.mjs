/* ---------------------------------------------------------------------------
   The heartbeat reads the ledger, and the ledger is the lock.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import { LEDGER_PATH, NEEDS_ANDY, needsAndy, nextItem, parseLedger, parseRow, pickForRow, repoName, setStatus, stamp } from "./heartbeat.mjs";
import { TOOL_NAMES } from "./check-tracker.mjs";

const row = (id, mark, needs = "—", item = "thing") =>
  `| ${id} | ${item} | shycodelix-site | \`a.js\` | \`[${mark}]\` | proof | ${needs} |`;

const lockPattern = new RegExp(String.raw`^(?:run \S+|(?:${TOOL_NAMES.join("|")}) \S+ \d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z)$`);

test("the heartbeat accepts locks for every registered tracker identity only", () => {
  for (const name of TOOL_NAMES) assert.match(`${name} run-1 2026-12-20T07:12Z`, lockPattern);
  assert.doesNotMatch("unknown run-1 2026-12-20T07:12Z", lockPattern);
});

test("the ledger on disk parses, and every row has a valid status", () => {
  const rows = parseLedger(readFileSync(LEDGER_PATH, "utf8"));
  assert.ok(rows.length >= 15, `only ${rows.length} rows`);
  const ids = rows.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length, "a duplicated item id");
  for (const entry of rows) {
    assert.ok([" ", "~", "x", "!"].includes(entry.mark), `${entry.id} has status ${entry.mark}`);
    if (entry.mark === "x") {
      const match = /^[0-9a-f]{7,} \d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z(?:\s+(\S+))?$/.exec(entry.statusText);
      assert.ok(match, `${entry.id} is done without a SHA and a time`);
      if (match[1]) assert.ok(TOOL_NAMES.includes(match[1]), `${entry.id} names unknown tool ${match[1]}`);
    }
    if (entry.mark === "~") assert.match(entry.statusText, lockPattern, `${entry.id} has an invalid lock`);
  }
});

test("a row in progress is the lock: nothing starts beside it", () => {
  const rows = parseLedger([row("R-001", " "), row("R-002", "~"), row("R-003", " ")].join("\n"));
  const next = nextItem(rows);
  assert.equal(next.action, "wait");
  assert.equal(next.reason, "lock");
  assert.equal(next.row.id, "R-002");
});

test("the top pending row is taken, and a done row is skipped", () => {
  const rows = parseLedger([row("R-001", "x"), row("R-002", " "), row("R-003", " ")].join("\n"));
  const next = nextItem(rows);
  assert.equal(next.action, "take");
  assert.equal(next.row.id, "R-002");
});

test("a row that needs Andy's account is marked, never attempted", () => {
  for (const needs of NEEDS_ANDY) {
    const rows = parseLedger([row("R-001", " ", needs), row("R-002", " ")].join("\n"));
    const next = nextItem(rows);
    assert.equal(next.action, "mark-waiting", `${needs} was taken anyway`);
    assert.equal(next.reason, needs);
    assert.equal(next.row.id, "R-001");
  }
});

test("nothing pending is a wait, not an error", () => {
  const rows = parseLedger([row("R-001", "x"), row("R-002", "!", "deploy")].join("\n"));
  assert.equal(nextItem(rows).action, "wait");
  assert.equal(nextItem(rows).reason, "all-waiting-on-andy");
  assert.equal(nextItem([]).reason, "nothing-pending");
});

test("a status cell is rewritten in place, and only that cell", () => {
  const text = [row("R-001", " "), row("R-002", " ")].join("\n");
  const claimed = setStatus(text, "R-002", "~", "freebuff 12345 2026-12-11T01:20Z");
  assert.match(claimed.split("\n")[1], /\| `\[~\] freebuff 12345 2026-12-11T01:20Z` \|/);
  assert.match(claimed.split("\n")[0], /\| `\[ \]` \|/, "the other row moved");
  const done = setStatus(claimed, "R-002", "x", "abcdef1 2026-12-11T02:00Z ava");
  assert.match(done.split("\n")[1], /\| `\[x\] abcdef1 2026-12-11T02:00Z ava` \|/);
  // An id that is not in the file changes nothing.
  assert.equal(setStatus(text, "R-099", "x", "abc"), text);
});

test("one row parses to its fields, and prose does not", () => {
  const parsed = parseRow(row("R-010", " ", "deploy", "esports stats"));
  assert.equal(parsed.repo, "shycodelix-site");
  assert.equal(parsed.needs, "deploy");
  assert.equal(parsed.item, "esports stats");
  assert.equal(parseRow("not a table row"), null);
  assert.equal(parseRow("| R-1 | short |"), null);
});

test("the stamp is the ledger's own shape", () => {
  assert.equal(stamp(new Date("2026-12-11T01:20:45Z")), "2026-12-11T01:20Z");
});

test("a row with no pass is not taken, so the beat does not claim and release it", async () => {
  const { execFileSync } = await import("node:child_process");
  // The take-path in `plan` walks pending rows in order and takes the first
  // one with a pass script, naming the rows it passed over on stderr. So the
  // decision is whichever of the three forms the walk reaches — `take
  // R-NNN`, `wait`, or `waiting-on-andy R-NNN needs <needs>;` — and the needs
  // word comes from the ledger's last cell lowercased (`6 decisions`,
  // `money`), so it may carry digits and a space. Pin the one-line-stdout
  // contract and that a take, if any, names a row with a pass script —
  // never the ledger's current top row by assumption, which drifts.
  const out = execFileSync(process.execPath, ["scripts/heartbeat.mjs", "plan"], { encoding: "utf8" });
  // stdout is one decision, and nothing else: a workflow parses this one line.
  assert.match(out, /^(take R-\d{3}|wait|waiting-on-andy R-\d{3} needs .+;)\n$/, `stdout was ${JSON.stringify(out)}`);
  assert.doesNotMatch(out, /skipped|skills:/);
  const take = /^take (R-\d{3})\n$/.exec(out);
  if (take) {
    assert.ok(readFileSync(`scripts/passes/${take[1]}.mjs`, "utf8").length > 0, `take ${take[1]} has no pass script`);
  }
});

test("the Needs gate names Andy in any wording, not only the four causes", () => {
  assert.equal(needsAndy("6 decisions"), true);
  assert.equal(needsAndy("a run that fails"), false, "a machine outcome is not Andy's account");
  assert.equal(needsAndy("deploy"), true);
  assert.equal(needsAndy("—"), false);
  assert.equal(needsAndy("land it, then a screenshot read"), false, "no name, no gate: the row is takeable work");
  assert.equal(NEEDS_ANDY.has("6 decisions"), true);
});

test("the plan names the skills an item carries, from the registry", () => {
  assert.equal(repoName("shycodelix/avante"), "avante");
  assert.equal(repoName("shycodelix-site"), "shycodelix-site");

  const rust = { id: "R-900", item: "a Rust and WASM change", repo: "shycodelix/avante", files: "`crates/`" };
  const picks = pickForRow(rust);
  assert.equal(picks[0].name, "rust-anything");

  // A row in a repo outside the skill's scope carries nothing from it.
  const site = { id: "R-901", item: "a Rust and WASM change", repo: "shycodelix/sh-fm", files: "`x`" };
  assert.ok(!pickForRow(site).some((pick) => pick.name === "rust-anything"));
});

test("stdout is one decision even when rows are skipped or a pick is made", async () => {
  const { execFileSync } = await import("node:child_process");
  const run = execFileSync(process.execPath, ["scripts/heartbeat.mjs", "plan", "--why"], {
    encoding: "utf8",
    // stderr is captured separately so a note cannot pass for a decision.
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.equal(run.trim().split("\n").length, 1, `stdout had more than one line: ${JSON.stringify(run)}`);
});
