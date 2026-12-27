#!/usr/bin/env node
/* R-165-weekly item 1: measure brotli beside gzip and keep the smaller of the
   optimised and unoptimised wasm by brotli bytes. */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { hasWasmOpt, measureWasm, optimizeInPlace, optimizeTo } from "./optimize-wasm.mjs";

const RAW = "public/avante/avante_engine.wasm";
const BIND = "public/avante/pkg/avante_engine_bg.wasm";
const BUDGET = JSON.parse(readFileSync("crates/avante-engine/wasm-budget.json", "utf8"));

const ceil5 = (value) => Math.ceil((value / 1024) * 1.05 * 10) / 10;
const hasCargo = spawnSync("cargo", ["--version"], { stdio: "ignore" }).status === 0;
const TARGET = "target/wasm32-unknown-unknown/release/avante_engine.wasm";

function cargoBuildWasm(args = [], env = {}) {
  execFileSync("cargo", ["build", "--release", "--manifest-path", "crates/avante-engine/Cargo.toml", "--target", "wasm32-unknown-unknown", ...args], {
    stdio: "pipe",
    env: { ...process.env, ...env },
  });
  return readFileSync(TARGET);
}

test("the committed wasm is the smaller of optimised and unoptimised by brotli", { skip: (!hasWasmOpt() || !hasCargo) && "wasm-opt or cargo not installed" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-brotli-test-"));
  try {
    // Raw build: no features, so the crate has no wasm imports.
    const rawUnoptimised = cargoBuildWasm();
    const rawOptimised = optimizeTo(join(process.cwd(), TARGET), join(dir, "raw-opt.wasm"));
    writeFileSync(join(dir, "raw-unopt.wasm"), rawUnoptimised);
    const rawUnoptMeasured = measureWasm(join(dir, "raw-unopt.wasm"));
    // Bindings build: the pair is built without stripping so wasm-bindgen reads it.
    const bindUnoptimised = cargoBuildWasm(["--features", "bindings"], { CARGO_PROFILE_RELEASE_STRIP: "false" });
    writeFileSync(join(dir, "bind-unopt.wasm"), bindUnoptimised);
    const bindOptimised = optimizeTo(join(process.cwd(), TARGET), join(dir, "bind-opt.wasm"));
    const bindUnoptMeasured = measureWasm(join(dir, "bind-unopt.wasm"));
    for (const [label, file, unoptimised, optimised] of [
      ["raw", RAW, rawUnoptMeasured, rawOptimised],
      ["bindings", BIND, bindUnoptMeasured, bindOptimised],
    ]) {
      const committed = measureWasm(file);
      assert.equal(typeof committed.brotli, "number", `${label}: measureWasm must report brotli bytes`);
      assert.ok(
        committed.brotli <= unoptimised.brotli && committed.brotli <= optimised.brotli,
        `${label}: committed brotli ${committed.brotli} is not the smaller of unoptimised ${unoptimised.brotli} and optimised ${optimised.brotli}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("optimizeInPlace keeps the unoptimised artifact when optimised brotli is larger", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-brotli-keep-"));
  try {
    const file = join(dir, "module.wasm");
    const original = readFileSync(RAW);
    writeFileSync(file, original);
    const fake = join(dir, "fake-opt.mjs");
    // A valid wasm custom section with incompressible bytes: raw gzip/brotli
    // grow, so the smaller-by-brotli rule must keep the original.
    writeFileSync(
      fake,
      `#!/usr/bin/env node\n` +
        `import { readFileSync, writeFileSync } from "node:fs";\n` +
        `const args = process.argv.slice(2);\n` +
        `const at = args.indexOf("-o");\n` +
        `const input = args[at - 1];\n` +
        `const out = args[at + 1];\n` +
        `const src = readFileSync(input);\n` +
        `let x = 0x9e3779b9;\n` +
        `const extra = Buffer.alloc(4096);\n` +
        `for (let i = 0; i < extra.length; i += 1) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; extra[i] = x & 255; }\n` +
        `const section = Buffer.concat([Buffer.from([0, 0x82, 0x20, 1, 0x78]), extra]);\n` +
        `writeFileSync(out, Buffer.concat([src, section]));\n`,
    );
    chmodSync(fake, 0o755);
    const result = optimizeInPlace("test module", file, fake);
    assert.ok(result.after.brotli > result.before.brotli, "fixture must make optimised brotli larger");
    assert.equal(result.kept, "unoptimised", "kept must name the unoptimised winner");
    assert.equal(result.winner.brotli, result.before.brotli, "winner reports the unoptimised brotli bytes");
    assert.ok(readFileSync(file).equals(original), "the committed bytes must stay the unoptimised module");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("wasm-budget.json sets brotliKb to measured plus 5 percent", () => {
  for (const [label, file, ceiling] of [
    ["raw", RAW, BUDGET.raw],
    ["bindings", BIND, BUDGET.bindings],
  ]) {
    const measured = measureWasm(file);
    assert.equal(typeof ceiling.brotliKb, "number", `${label}: brotliKb ceiling missing`);
    assert.equal(ceiling.brotliKb, ceil5(measured.brotli), `${label}: brotliKb is not measured +5%`);
  }
});
