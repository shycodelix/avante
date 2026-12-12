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

   wasm-opt is not installed here; when it is, `--wasm-opt` prints the size
   binaryen would reach and fails only if that is over the ceiling too.
   --------------------------------------------------------------------------- */

import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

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
  const opt = "wasm-opt";
  try {
    const out = `${RAW}.opt.wasm`;
    execFileSync(opt, ["-Oz", RAW, "-o", out], { stdio: "pipe" });
    const bytes = readFileSync(out).length;
    console.log(`wasm-opt -Oz: ${kb(bytes)} kB (${Math.round((1 - bytes / raw.bytes) * 1000) / 10} % smaller)`);
    if (budget.raw && bytes / 1024 > budget.raw.rawKb) fail(`wasm-opt -Oz is ${kb(bytes)} kB, over the ${budget.raw.rawKb} kB ceiling`);
  } catch {
    console.log("wasm-opt: not installed, skipped");
  }
}

if (problems.length) {
  for (const problem of problems) console.error(`check-wasm-budget — ${problem}`);
  process.exit(1);
}
console.log("check-wasm-budget ok");
