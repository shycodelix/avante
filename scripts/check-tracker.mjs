#!/usr/bin/env node
// @ts-check
/* ---------------------------------------------------------------------------
   check-tracker — the shared work tracker guard.

   `ROADMAP_LEDGER.md` is the one list every tool reads and updates. This guard
   checks the status grammar and the row invariants:

   - one lock per row (no two `[~]` marks on one row, no duplicate locked id);
   - a lock names a known tool, a run id and a UTC time;
   - a done row has a commit sha, a UTC time and a non-empty proof;
   - tool names are from the six-tool list;
   - every row uses a known status mark.

   Usage:
     node scripts/check-tracker.mjs [--file path] [--json]
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { normalizeNewline } from "../packages/avante-engine-sdk/src/normalize-newline.js";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TRACKER_PATH = "ROADMAP_LEDGER.md";
export const TOOL_NAMES = Object.freeze(["buffy", "hosanna", "freebuff", "freemilk", "gemini", "ava", "avantev2bot", "codex", "claude"]);
const TOOLS = new Set(TOOL_NAMES);
const SHA_RE = /^[0-9a-f]{7,40}$/;
const TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z$/;

/** @typedef {{ id: string, status: string, proof: string, line: number }} TrackerRow */

/** @param {unknown} value */
const cleanCell = (value) => String(value ?? "").trim().replace(/^`+|`+$/g, "").trim();

/** @param {string} value */
function validTime(value) {
  if (!TIME_RE.test(value)) return false;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return false;
  const date = new Date(parsed);
  const want = value.length === 17 ? date.toISOString().slice(0, 16) + "Z" : date.toISOString().slice(0, 19) + "Z";
  return want === value;
}

/**
 * Check one ledger text and return every fault it has.
 * Pure: the same text always returns the same rows and faults.
 */
/**
 * @param {string} [text]
 * @returns {{ ok: boolean, rows: TrackerRow[], faults: string[] }}
 */
export function checkTracker(text = "") {
  const lines = normalizeNewline(String(text ?? "")).split("\n");
  /** @type {TrackerRow[]} */
  const rows = [];
  /** @type {string[]} */
  const faults = [];
  /** @type {Map<string, number>} */
  const lockedIds = new Map();
  /** @type {Map<string, number>} */
  const seenIds = new Map();

  /**
   * @param {number} line
   * @param {string} id
   * @param {string} message
   */
  const fail = (line, id, message) => faults.push(`${line}: ${id ? `${id}: ` : ""}${message}`);

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    if (!raw.trim().startsWith("|")) continue;
    const cells = raw.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 6) continue;
    const id = cleanCell(cells[0]);
    if (!/^R-\d{3}$/.test(id)) continue;

    const status = cleanCell(cells[4]);
    const proof = cleanCell(cells[5]);
    const line = i + 1;
    rows.push({ id, status, proof, line });

    if (seenIds.has(id)) fail(line, id, `duplicate item id (first at line ${seenIds.get(id)})`);
    else seenIds.set(id, line);

    const locks = (status.match(/\[~\]/g) || []).length;
    if (locks > 1) {
      fail(line, id, `two locks on one row (${locks} [~] marks)`);
      continue;
    }

    if (status === "[ ]") continue;
    if (status === "[!] waiting-on-andy") continue;

    if (status.startsWith("[~]")) {
      const tokens = status.split(/\s+/);
      const tool = tokens[1];
      const run = tokens[2];
      const time = tokens[3];
      if (!tool) fail(line, id, "lock has no tool name");
      else if (!TOOLS.has(tool)) fail(line, id, `unknown tool name ${JSON.stringify(tool)}`);
      if (!run) fail(line, id, "lock has no run id");
      if (!time) fail(line, id, "lock has no UTC time");
      else if (!validTime(time)) fail(line, id, `lock has an invalid UTC time ${JSON.stringify(time)}`);
      if (tokens.length > 4) fail(line, id, "lock has extra text after the UTC time");
      if (tool && TOOLS.has(tool)) {
        const previous = lockedIds.get(id);
        if (previous && previous !== line) fail(line, id, `second lock on the same item (first at line ${previous})`);
        else lockedIds.set(id, line);
      }
      continue;
    }

    if (status.startsWith("[x]")) {
      const tokens = status.split(/\s+/);
      const sha = tokens[1];
      const time = tokens[2];
      const tool = tokens[3];
      if (!sha) fail(line, id, "done row has no commit sha");
      else if (!SHA_RE.test(sha)) fail(line, id, `done row has an invalid commit sha ${JSON.stringify(sha)}`);
      if (!time) fail(line, id, "done row has no UTC time");
      else if (!validTime(time)) fail(line, id, `done row has an invalid UTC time ${JSON.stringify(time)}`);
      if (tool && !TOOLS.has(tool)) fail(line, id, `unknown tool name ${JSON.stringify(tool)}`);
      if (tokens.length > 4) fail(line, id, "done row has extra text after the status");
      if (!proof || /^[—–-]$/.test(proof)) fail(line, id, "done row has no proof");
      continue;
    }

    fail(line, id, `unknown status ${JSON.stringify(status)}`);
  }

  return { ok: faults.length === 0, rows, faults };
}

/**
 * @param {string[]} [argv]
 * @returns {number}
 */
function main(argv = process.argv.slice(2)) {
  const fileAt = argv.indexOf("--file");
  const file = fileAt >= 0 ? argv[fileAt + 1] : TRACKER_PATH;
  if (!file) {
    console.error("check-tracker: --file needs a path");
    return 2;
  }
  const result = checkTracker(readFileSync(resolve(file), "utf8"));
  if (argv.includes("--json")) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else if (result.ok) {
    process.stdout.write(`tracker: ${result.rows.length} rows checked, 0 faults\n`);
  } else {
    for (const fault of result.faults) console.error(`tracker: ${fault}`);
    process.stdout.write(`tracker: ${result.rows.length} rows checked, ${result.faults.length} fault(s)\n`);
  }
  return result.ok ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main());
}
