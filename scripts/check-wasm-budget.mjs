#!/usr/bin/env node
// @ts-check
/* ---------------------------------------------------------------------------
   check-wasm-budget — the module has a ceiling, and the ceiling is a file.

   `check:avante` reads `budgetKb` from the build stamp (raw only, 10 % headroom
   on the last build). That number moves with the artifact it guards, so on its
   own it only catches a doubling. This check is the other half: three ceilings
   per artifact — raw, gzip -9 and brotli q11 — written down once in
   `crates/avante-engine/wasm-budget.json`, plus the feature flags the crate
   declares — because a flag that stopped existing is a build that silently
   stopped being the build the docs describe.

   Binaryen 134's wasm-opt runs in `scripts/build-avante.sh` on the raw module
   and the bindings pair with `-Oz --enable-bulk-memory
   --enable-nontrapping-float-to-int`. `--wasm-opt` re-runs that pass in a temp
   file, prints before and after raw/gzip/brotli, and fails only if the kept
   (smaller-by-brotli) artifact would be over a ceiling (or if committed bytes
   are over it now).
   --------------------------------------------------------------------------- */

import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hasWasmOpt, WASM_OPT, reportOptimized, optimizeTo, measureBytes } from "./optimize-wasm.mjs";
import { formatBytes } from "./lib/pretty-bytes.mjs";

const BUDGET = "crates/avante-engine/wasm-budget.json";
const STAMP = "public/avante/build.json";
const RAW = "public/avante/avante_engine.wasm";
const BIND = "public/avante/pkg/avante_engine_bg.wasm";
const CRATE = "crates/avante-engine/Cargo.toml";

/** @type {string[]} */
const problems = [];
/** @param {string} message */
const fail = (message) => problems.push(message);

if (!existsSync(BUDGET)) {
  console.error(`check-wasm-budget — ${BUDGET} is missing`);
  process.exit(1);
}
/** @typedef {{ rawKb?: number, gzipKb?: number, brotliKb?: number }} Ceiling */
/** @typedef {{ bytes: number, gzip: number, brotli: number }} WasmSize */
/** @type {Ceiling} */
const emptyCeiling = {};
/** @type {{ raw?: Ceiling, bindings?: Ceiling, tiers?: string[] }} */
const budget = JSON.parse(readFileSync(BUDGET, "utf8"));
const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : {};

/**
 * @param {string} label
 * @param {WasmSize} measured
 * @param {Ceiling} ceiling
 */
function overCeiling(label, measured, ceiling) {
  if (measured.bytes / 1024 > Number(ceiling.rawKb)) {
    fail(`${label}: ${formatBytes(measured.bytes)} raw is over its ${ceiling.rawKb} KiB ceiling`);
  }
  if (measured.gzip / 1024 > Number(ceiling.gzipKb)) {
    fail(`${label}: ${formatBytes(measured.gzip)} gzip is over its ${ceiling.gzipKb} KiB ceiling`);
  }
  if (measured.brotli / 1024 > Number(ceiling.brotliKb)) {
    fail(`${label}: ${formatBytes(measured.brotli)} brotli is over its ${ceiling.brotliKb} KiB ceiling`);
  }
}

/**
 * @param {string} label
 * @param {string} file
 * @param {Ceiling} ceiling
 * @returns {WasmSize | null}
 */
function measure(label, file, ceiling) {
  if (!existsSync(file)) {
    fail(`${label}: ${file} is missing`);
    return null;
  }
  const bytes = readFileSync(file);
  const measured = measureBytes(bytes);
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  if (typeof ceiling.rawKb !== "number") fail(`${label}: no rawKb ceiling in ${BUDGET}`);
  if (typeof ceiling.gzipKb !== "number") fail(`${label}: no gzipKb ceiling in ${BUDGET}`);
  if (typeof ceiling.brotliKb !== "number") fail(`${label}: no brotliKb ceiling in ${BUDGET}`);
  if (measured.bytes / 1024 > Number(ceiling.rawKb)) {
    fail(`${label}: ${formatBytes(bytes.length)} raw is over its ${ceiling.rawKb} KiB ceiling`);
  }
  if (measured.gzip / 1024 > Number(ceiling.gzipKb)) {
    fail(`${label}: ${formatBytes(measured.gzip)} gzip is over its ${ceiling.gzipKb} KiB ceiling`);
  }
  if (measured.brotli / 1024 > Number(ceiling.brotliKb)) {
    fail(`${label}: ${formatBytes(measured.brotli)} brotli is over its ${ceiling.brotliKb} KiB ceiling`);
  }
  console.log(
    `${label}: ${formatBytes(measured.bytes)} raw / ${formatBytes(measured.gzip)} gzip / ${formatBytes(measured.brotli)} brotli, ` +
      `ceilings ${ceiling.rawKb} / ${ceiling.gzipKb} / ${ceiling.brotliKb} KiB, ${digest}`,
  );
  return measured;
}

const raw = measure("raw module", RAW, budget.raw || emptyCeiling);
const bindings = measure("bindings module", BIND, budget.bindings || emptyCeiling);

/* The stamp must agree with the file it stamps, or the ceiling guards a build
   that is no longer shipped. */
if (raw && typeof stamp.bytes === "number" && stamp.bytes !== raw.bytes) {
  fail(`build stamp says ${stamp.bytes} bytes, the committed module is ${raw.bytes}`);
}

/* Feature flags: every tier the worker advertises is a real crate feature, and
   nothing is on by default — a default feature is a build nobody chose. */
const crate = readFileSync(CRATE, "utf8");
// Line by line, because a Cargo.toml is comments and keys, and a multi-line
// regex over it is a regex that will one day eat a comment.
/** @type {string[]} */
const declared = [];
let inFeatures = false;
let defaultLine = null;
for (const line of crate.split("\n")) {
  const trimmed = line.trim();
  if (trimmed.startsWith("[")) {
    inFeatures = trimmed === "[features]";
    continue;
  }
  if (!inFeatures || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
  const name = trimmed.slice(0, trimmed.indexOf("=")).trim();
  declared.push(name);
  if (name === "default") defaultLine = trimmed.slice(trimmed.indexOf("=") + 1).trim();
}
const wanted = ["bindings", ...(budget.tiers || []).map((/** @param {string} tier */ (tier) => `tier-${tier}`))];
for (const name of wanted) {
  if (!declared.includes(name)) fail(`feature \`${name}\` is in the budget but not in ${CRATE}`);
}
if (defaultLine !== null && defaultLine !== "[]") {
  fail(`the crate declares default features (${defaultLine.trim()}); a default is a build nobody chose`);
}
console.log(`features: ${declared.join(", ")} (default empty)`);

if (process.argv.includes("--wasm-opt")) {
  if (!hasWasmOpt()) {
    console.log(`wasm-opt: ${WASM_OPT} not installed, skipped`);
  } else {
    const dir = mkdtempSync(join(tmpdir(), "avante-budget-opt-"));
    try {
      for (const [label, file, measured, ceiling] of /** @type {Array<[string, string, WasmSize | null, Ceiling]>} */ ([
        ["raw module", RAW, raw, budget.raw || emptyCeiling],
        ["bindings module", BIND, bindings, budget.bindings || emptyCeiling],
      ])) {
        if (!measured) continue;
        const out = join(dir, `${label.replace(/\s+/g, "-")}.wasm`);
        const after = optimizeTo(file, out);
        const keepOptimized = after.brotli < measured.brotli;
        const kept = keepOptimized ? "optimised" : "unoptimised";
        reportOptimized(label, measured, after, kept);
        const winner = keepOptimized ? after : measured;
        if (keepOptimized) overCeiling(`wasm-opt ${label} (kept optimised)`, winner, ceiling);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

if (problems.length) {
  for (const problem of problems) console.error(`check-wasm-budget — ${problem}`);
  process.exit(1);
}
console.log("check-wasm-budget ok");
