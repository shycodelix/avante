#!/usr/bin/env node
/* R-584: ava-history --query and readBack match turn words without letter case.

   Fail-before: readBack({ query: "the licence" }) returns 0 on a turn that says
   "The licence is MIT." because it uses exact includes(). Pass-after: ASCII and
   non-ASCII letters match in any case, repeated query whitespace collapses, and
   the whole query stays one substring. The day filter, file order, folded turns,
   empty query, read-only journal and output format stay as they were. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { foldThread, readBack, renderTurn } from "../packages/avante-engine-sdk/src/thread.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const turn = (id, day, who, role, text) => renderTurn({ id, day, who, role, text });

const single = `${turn("t-000001", "2026-12-14", "andy", "user", "The licence is MIT.")}\n`;

const multi = [
  turn("t-000001", "2026-12-14", "andy", "user", "The licence is MIT."),
  turn("t-000002", "2026-12-14", "buffy", "assistant", "Banana bread is ready."),
  turn("t-000003", "2026-12-15", "andy", "user", "The licence is MIT and the floor is oak."),
  turn("t-000004", "2026-12-15", "andy", "user", "Café Zürich — ΣΟΦΊΑ — ПРИВЕТ"),
].join("\n") + "\n";

test("R-584: readBack query ignores ASCII letter case and a missing word returns nothing", () => {
  for (const query of ["the licence", "THE LICENCE", "licence", "The licence", "tHe LiCeNcE"]) {
    const found = readBack(single, { query });
    assert.equal(found.length, 1, `query ${JSON.stringify(query)} finds the turn`);
    assert.equal(found[0].id, "t-000001");
    assert.equal(found[0].text, "The licence is MIT.", "the turn text is returned byte for byte");
  }
  assert.equal(readBack(single, { query: "banana" }).length, 0, "a query that appears nowhere returns nothing");
  assert.equal(readBack(single, { query: "banana is" }).length, 0);
});

test("R-584: repeated query whitespace collapses and the whole query stays one substring", () => {
  for (const query of ["  the   licence  ", "the\tlicence", "THE\nLICENCE", " the  LICENCE "]) {
    const found = readBack(single, { query });
    assert.equal(found.length, 1, `query ${JSON.stringify(query)} finds the turn`);
    assert.equal(found[0].id, "t-000001");
  }
  assert.equal(readBack(single, { query: "licence the" }).length, 0, "word order still matters");
  assert.equal(readBack(single, { query: "licence is" }).length, 1, "a whole substring still matches");
  const separated = `${turn("t-000002", "2026-12-14", "andy", "user", "the floor is oak; licence is MIT")}\n`;
  assert.equal(readBack(separated, { query: "the licence" }).length, 0, "terms are not searched separately");
});

test("R-584: readBack query ignores non-ASCII letter case", () => {
  const found = [
    ["CAFÉ ZÜRICH", "t-000004"],
    ["café zürich", "t-000004"],
    ["ΣΟΦΊΑ", "t-000004"],
    ["σοφία", "t-000004"],
    ["ПРИВЕТ", "t-000004"],
    ["привет", "t-000004"],
  ];
  for (const [query, id] of found) {
    const rows = readBack(multi, { query });
    assert.equal(rows.length, 1, `query ${JSON.stringify(query)} finds one turn`);
    assert.equal(rows[0].id, id);
  }
  assert.equal(readBack(multi, { query: "cafe" }).length, 0, "case folding does not strip accents");
  assert.equal(readBack(multi, { query: "σοφια" }).length, 0, "case folding does not strip Greek accents");
});

test("R-584 invariant: day filter, file order, folded turns and empty query stay as before", () => {
  assert.deepEqual(readBack(multi, { query: "The licence" }).map((t) => t.id), ["t-000001", "t-000003"]);
  assert.deepEqual(readBack(multi, { query: "The licence", day: "2026-12-15" }).map((t) => t.id), ["t-000003"]);
  assert.equal(readBack(multi, { query: "The licence", day: "2026-12-16" }).length, 0);
  assert.deepEqual(readBack(multi, { query: "THE LICENCE", day: "2026-12-14" }).map((t) => t.id), ["t-000001"], "day stays an exact match");
  assert.equal(readBack(multi).length, 4, "no query returns every turn");
  assert.equal(readBack(multi, { query: "" }).length, 4, "empty query returns every turn");
  const folded = foldThread(multi, { keep: 1 }).text;
  assert.deepEqual(readBack(folded, { query: "THE LICENCE" }).map((t) => t.id), ["t-000001", "t-000003"], "folded turns stay readable in file order");
  assert.equal(readBack(folded).length, 4, "empty query still includes folded turns");
});

test("R-584 CLI: ava-history --query prints the turn and count for ASCII and non-ASCII case", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-history-query-"));
  try {
    mkdirSync(join(root, "scripts"), { recursive: true });
    mkdirSync(join(root, "packages", "avante-engine-sdk", "src"), { recursive: true });
    mkdirSync(join(root, "memory", "threads"), { recursive: true });
    mkdirSync(join(root, "vendor", "normalize-newline"), { recursive: true });
    copyFileSync(join(REPO, "scripts", "ava-history.mjs"), join(root, "scripts", "ava-history.mjs"));
    copyFileSync(join(REPO, "packages", "avante-engine-sdk", "src", "thread.js"), join(root, "packages", "avante-engine-sdk", "src", "thread.js"));
    copyFileSync(join(REPO, "packages", "avante-engine-sdk", "src", "normalize-newline.js"), join(root, "packages", "avante-engine-sdk", "src", "normalize-newline.js"));
    copyFileSync(join(REPO, "vendor", "normalize-newline", "index.js"), join(root, "vendor", "normalize-newline", "index.js"));
    const journal = `${multi}`;
    const file = join(root, "memory", "threads", "r584-fixture.jsonl");
    writeFileSync(file, journal, "utf8");

    const run = (...args) => spawnSync(process.execPath, [join(root, "scripts", "ava-history.mjs"), "r584-fixture", ...args], {
      cwd: root,
      encoding: "utf8",
    });
    const lines = (out) => out.split("\n").filter((line) => line.length > 0);
    const expectedLicence = [
      "t-000001 · 2026-12-14 · andy · user · The licence is MIT.",
      "t-000003 · 2026-12-15 · andy · user · The licence is MIT and the floor is oak.",
    ];

    for (const query of ["the licence", "THE LICENCE", "  THE   LICENCE  "]) {
      const out = run("--query", query);
      assert.equal(out.status, 0, out.stderr);
      assert.equal(out.stderr, "");
      assert.deepEqual(lines(out.stdout), [...expectedLicence, "2 turn(s) in memory/threads/r584-fixture.jsonl"]);
    }

    for (const query of ["CAFÉ ZÜRICH", "café zürich", "σοφία", "ПРИВЕТ"]) {
      const out = run("--query", query);
      assert.equal(out.status, 0, out.stderr);
      assert.deepEqual(lines(out.stdout), [
        "t-000004 · 2026-12-15 · andy · user · Café Zürich — ΣΟΦΊΑ — ПРИВЕТ",
        "1 turn(s) in memory/threads/r584-fixture.jsonl",
      ]);
    }

    const missing = run("--query", "pineapple");
    assert.equal(missing.status, 0, missing.stderr);
    assert.deepEqual(lines(missing.stdout), ["0 turn(s) in memory/threads/r584-fixture.jsonl"]);

    const dayAndQuery = run("--day", "2026-12-15", "--query", "the licence");
    assert.deepEqual(lines(dayAndQuery.stdout), [...expectedLicence.slice(1), "1 turn(s) in memory/threads/r584-fixture.jsonl"]);

    const empty = run("--query", "");
    assert.equal(empty.status, 0, empty.stderr);
    assert.equal(lines(empty.stdout).length, 5, "empty query prints every turn and the count");

    assert.equal(readFileSync(file, "utf8"), journal, "the CLI --query path never writes the journal");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
