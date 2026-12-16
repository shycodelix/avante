#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-wasm-budget — the module has a ceiling, and the ceiling is a file.

   `check:avante` reads `budgetKb` from the build stamp (raw only, 10 % headroom
   on the last build). That number moves with the artifact it guards, so on its
   own it only catches a doubling. This check is the other half: two ceilings
   per artifact, raw and gzip, written down once in
   `crates/avante-engine/wasm-budget.json`, plus the feature flags the crate
   declares — because a flag that stopped existing is a build that silently
   stopped being the build the docs describe.

   Binaryen 134's wasm-opt runs in `scripts/build-avante.sh` on the raw module
   and the bindings pair with `-Oz --enable-bulk-memory
   --enable-nontrapping-float-to-int`. `--wasm-opt` re-runs that pass in a temp
   file, prints before and after raw/gzip, and fails only if the optimised
   artifact would be over its ceiling (or if committed bytes are over it now).
   --------------------------------------------------------------------------- */

import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hasWasmOpt, WASM_OPT, reportOptimized, optimizeTo } from "./optimize-wasm.mjs";

const BUDGET = "crates/avante-engine/wasm-budget.json";
const STAMP = "public/avante/build.json";
const RAW = "public/avante/avante_engine.wasm";
const BIND = "public/avante/pkg/avante_engine_bg.wasm";
const CRATE = "crates/avante-engine/Cargo.toml";

const problems = [];
const fail = (message) => problems.push(message);
const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;

if (!existsSync(BUDGET)) {
  console.error(`check-wasm-budget — ${BUDGET} is missing`);
  process.exit(1);
}
const budget = JSON.parse(readFileSync(BUDGET, "utf8"));
const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : {};

function measure(label, file, ceiling) {
  if (!existsSync(file)) {
    fail(`${label}: ${file} is missing`);
    return null;
  }
  const bytes = readFileSync(file);
  const gzip = gzipSync(bytes, { level: 9 }).length;
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  if (typeof ceiling.rawKb !== "number") fail(`${label}: no rawKb ceiling in ${BUDGET}`);
  if (typeof ceiling.gzipKb !== "number") fail(`${label}: no gzipKb ceiling in ${BUDGET}`);
  if (bytes.length / 1024 > ceiling.rawKb) {
    fail(`${label}: ${kb(bytes.length)} kB raw is over its ${ceiling.rawKb} kB ceiling`);
  }
  if (gzip / 1024 > ceiling.gzipKb) {
    fail(`${label}: ${kb(gzip)} kB gzip is over its ${ceiling.gzipKb} kB ceiling`);
  }
  console.log(`${label}: ${kb(bytes.length)} kB raw / ${kb(gzip)} kB gzip, ceilings ${ceiling.rawKb} / ${ceiling.gzipKb} kB, ${digest}`);
  return { bytes: bytes.length, gzip };
}

const raw = measure("raw module", RAW, budget.raw || {});
const bindings = measure("bindings module", BIND, budget.bindings || {});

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
const wanted = ["bindings", ...(budget.tiers || []).map((tier) => `tier-${tier}`)];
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
      for (const [label, file, measured, ceiling] of [
        ["raw module", RAW, raw, budget.raw || {}],
        ["bindings module", BIND, bindings, budget.bindings || {}],
      ]) {
        if (!measured) continue;
        const out = join(dir, `${label.replace(/\s+/g, "-")}.wasm`);
        const after = optimizeTo(file, out);
        reportOptimized(label, measured, after);
        if (after.bytes / 1024 > ceiling.rawKb) {
          fail(`wasm-opt ${label}: ${kb(after.bytes)} kB raw is over the ${ceiling.rawKb} kB ceiling`);
        }
        if (after.gzip / 1024 > ceiling.gzipKb) {
          fail(`wasm-opt ${label}: ${kb(after.gzip)} kB gzip is over the ${ceiling.gzipKb} kB ceiling`);
        }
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
