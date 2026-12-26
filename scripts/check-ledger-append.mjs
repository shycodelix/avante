#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-ledger-append — prove the shared ledger only grew.

   Compares ROADMAP_LEDGER.md against a base revision (default HEAD^) and
   fails when:
     - the row count goes down;
     - any row id from the base is missing;
     - any base row status changes unless that row id is in --allow;
     - base row order is re-sorted;
     - a duplicate row id appears.
   New rows are allowed. Foreign rows are never allowed to change.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeNewline } from "../packages/avante-engine-sdk/src/normalize-newline.js";

const LEDGER_PATH = "ROADMAP_LEDGER.md";

export function parseLedgerRows(text = "") {
  const rows = [];
  for (const line of normalizeNewline(String(text ?? "")).split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 6) continue;
    const id = cells[0].replace(/^`+|`+$/g, "").trim();
    if (!/^R-\d{3}$/.test(id)) continue;
    rows.push({ id, status: cells[4] });
  }
  return rows;
}

export function compareLedger(parentText, currentText, { allow = [] } = {}) {
  const before = parseLedgerRows(parentText);
  const after = parseLedgerRows(currentText);
  const allowed = new Set(allow);
  const faults = [];
  const afterById = new Map();
  for (const row of after) {
    if (afterById.has(row.id)) faults.push(`duplicate row ${row.id} in current ledger`);
    else afterById.set(row.id, row);
  }
  if (after.length < before.length) faults.push(`row count dropped: ${before.length} -> ${after.length}`);
  let lastIndex = -1;
  for (const row of before) {
    const next = afterById.get(row.id);
    if (!next) {
      faults.push(`row ${row.id} was removed`);
      continue;
    }
    if (next.status !== row.status && !allowed.has(row.id)) {
      faults.push(`foreign row ${row.id} changed status: ${row.status} -> ${next.status}`);
    }
    const index = after.findIndex((item) => item.id === row.id);
    if (index < lastIndex) faults.push(`row ${row.id} was re-sorted out of order`);
    lastIndex = Math.max(lastIndex, index);
  }
  const added = after.filter((row) => !before.some((old) => old.id === row.id)).map((row) => row.id);
  return { ok: faults.length === 0, faults, before: before.length, after: after.length, added };
}

function main(argv = process.argv.slice(2)) {
  const flag = (name, fallback = "") => {
    const at = argv.indexOf(`--${name}`);
    return at >= 0 ? argv[at + 1] ?? fallback : fallback;
  };
  const base = flag("base", "HEAD^");
  const allow = flag("allow", "").split(",").map((item) => item.trim()).filter(Boolean);
  const fileAt = argv.indexOf("--file");
  const file = resolve(fileAt >= 0 ? argv[fileAt + 1] : LEDGER_PATH);
  let parentText = "";
  try {
    parentText = execFileSync("git", ["show", `${base}:${LEDGER_PATH}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    console.error(`ledger-append: cannot read ${base}:${LEDGER_PATH}`);
    return 2;
  }
  const currentText = readFileSync(file, "utf8");
  const result = compareLedger(parentText, currentText, { allow });
  if (!result.ok) {
    for (const fault of result.faults) console.error(`ledger-append: ${fault}`);
    console.log(`ledger-append: ${result.before} -> ${result.after} rows, ${result.faults.length} fault(s)`);
    return 1;
  }
  console.log(`ledger-append ok: ${result.before} -> ${result.after} rows, ${result.added.length} added (${result.added.join(", ") || "none"}), 0 foreign rows changed`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exit(main());
}
