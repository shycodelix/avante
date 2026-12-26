#!/usr/bin/env node
// @ts-check
/* ---------------------------------------------------------------------------
   optimize-wasm — run Binaryen 134's wasm-opt with the project's flags.

   The engine's artifacts are committed, so optimisation is reproducible from
   the build: build-avante.sh runs this on the raw module and the bindings pair,
   and check-wasm-budget.mjs --wasm-opt re-runs it without touching the files.

   Flags are part of the contract: bulk-memory and nontrapping-float-to-int are
   the proposals the Rust wasm target emits, and -Oz is the size setting every
   recorded number uses.
   --------------------------------------------------------------------------- */

import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { formatBytes } from "./lib/pretty-bytes.mjs";

/** @typedef {{ bytes: number, gzip: number }} WasmSize */

export const WASM_OPT = process.env.WASM_OPT || "wasm-opt";
export const WASM_OPT_FLAGS = ["-Oz", "--enable-bulk-memory", "--enable-nontrapping-float-to-int"];

/**
 * @param {string} [opt]
 * @returns {boolean}
 */
export const hasWasmOpt = (opt = WASM_OPT) =>
  spawnSync(opt, ["--version"], { stdio: "ignore" }).status === 0;

/**
 * @param {string} file
 * @returns {WasmSize}
 */
export function measureWasm(file) {
  const bytes = readFileSync(file);
  return { bytes: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length };
}

/**
 * @param {string} file
 * @param {string} out
 * @param {string} [opt]
 * @returns {WasmSize}
 */
export function optimizeTo(file, out, opt = WASM_OPT) {
  execFileSync(opt, [...WASM_OPT_FLAGS, file, "-o", out], { stdio: "pipe" });
  return measureWasm(out);
}

/**
 * @param {string} label
 * @param {WasmSize} before
 * @param {WasmSize} after
 */
export function reportOptimized(label, before, after) {
  const rawPct = ((after.bytes - before.bytes) * 100) / before.bytes;
  const gzipPct = ((after.gzip - before.gzip) * 100) / before.gzip;
  console.log(
    `${label}: ${formatBytes(before.bytes)} raw / ${formatBytes(before.gzip)} gzip -> ` +
      `${formatBytes(after.bytes)} raw / ${formatBytes(after.gzip)} gzip ` +
      `(raw ${rawPct >= 0 ? "+" : ""}${rawPct.toFixed(2)}%, gzip ${gzipPct >= 0 ? "+" : ""}${gzipPct.toFixed(2)}%)`,
  );
}

/**
 * @param {string} label
 * @param {string} file
 * @param {string} [opt]
 * @returns {{ before: WasmSize, after: WasmSize }}
 */
export function optimizeInPlace(label, file, opt = WASM_OPT) {
  const before = measureWasm(file);
  const dir = mkdtempSync(join(tmpdir(), "avante-wasm-opt-"));
  const out = join(dir, "out.wasm");
  try {
    const after = optimizeTo(file, out, opt);
    renameSync(out, file);
    reportOptimized(label, before, after);
    return { before, after };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const isCli = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isCli) {
  if (!hasWasmOpt()) {
    console.error(`optimize-wasm: ${WASM_OPT} (Binaryen 134) is not installed — install it from its GitHub release tarball`);
    process.exit(1);
  }
  /** @type {Array<[string, string]>} */
  const entries = process.argv.slice(2).map((arg) => {
    const at = arg.indexOf("=");
    if (at < 0) {
      console.error(`optimize-wasm: expected label=path, got ${arg}`);
      process.exit(2);
    }
    return [arg.slice(0, at), arg.slice(at + 1)];
  });
  for (const [label, file] of entries) optimizeInPlace(label, file);
}
