#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-engine-sweep — the gates for the 2026-12-16 engine sweep.

   Item 1: the committed raw and bindings wasm are already optimised, so
   re-running Binaryen 134's wasm-opt with the project's flags changes each by
   under 2 percent, and wasm-budget.json is measured size +5 percent.
   Item 2: no page requests `/avante/pkg/` on the default engine path, while the
   bindings source feature and consumer shims remain intact.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { hasWasmOpt, measureWasm, optimizeTo } from "./optimize-wasm.mjs";

const RAW = "public/avante/avante_engine.wasm";
const BIND = "public/avante/pkg/avante_engine_bg.wasm";
const BUDGET = JSON.parse(readFileSync("crates/avante-engine/wasm-budget.json", "utf8"));
const SDK = readFileSync("packages/avante-engine-sdk/src/engine.js", "utf8");
const ceil5 = (value) => Math.ceil((value / 1024) * 1.05 * 10) / 10;

test("the committed wasm is already optimised, so re-running wasm-opt changes it by under 2 percent", { skip: !hasWasmOpt() && "wasm-opt not installed" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-sweep-test-"));
  try {
    for (const [label, file] of [["raw", RAW], ["bindings", BIND]]) {
      const before = measureWasm(file);
      const after = optimizeTo(file, join(dir, `${label}.wasm`));
      const rawChange = Math.abs(after.bytes - before.bytes) / before.bytes;
      const gzipChange = Math.abs(after.gzip - before.gzip) / before.gzip;
      assert.ok(rawChange < 0.02, `${label} raw changed ${(rawChange * 100).toFixed(2)}% on re-optimisation`);
      assert.ok(gzipChange < 0.02, `${label} gzip changed ${(gzipChange * 100).toFixed(2)}% on re-optimisation`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the budget check matches the measured size plus 5 percent", () => {
  for (const [label, file, ceiling] of [
    ["raw", RAW, BUDGET.raw],
    ["bindings", BIND, BUDGET.bindings],
  ]) {
    const measured = measureWasm(file);
    assert.equal(ceiling.rawKb, ceil5(measured.bytes), `${label} rawKb is not measured +5%`);
    assert.equal(ceiling.gzipKb, ceil5(measured.gzip), `${label} gzipKb is not measured +5%`);
    assert.equal(ceiling.brotliKb, ceil5(measured.brotli), `${label} brotliKb is not measured +5%`);
  }
});

test("the bindings source feature stays, and the default engine path does not request /avante/pkg/", () => {
  for (const token of ["class BindingsBackend", "async function loadBindings", "const GLUE_URL = \"/avante/pkg/avante_engine.js\"", "const GLUE_WASM = \"/avante/pkg/avante_engine_bg.wasm\""]) {
    assert.ok(SDK.includes(token), `source feature lost: ${token}`);
  }
  assert.match(SDK, /export async function createEngine\([^)]*bindings = false[^)]*\)/, "bindings must be opt-in");
  assert.match(SDK, /if \(bindings\) \{\s*try \{\s*backend = await loadBindings\(seed\)/, "default path must not call loadBindings");
});

test("no page requests /avante/pkg/", async () => {
  const seen = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    throw new Error("fixture has no network");
  };
  try {
    const { createEngine, TIERS } = await import("../packages/avante-engine-sdk/src/engine.js");
    for (const tier of Object.keys(TIERS)) {
      const engine = await createEngine({ tier });
      engine.dispose?.();
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.deepEqual(seen.filter((url) => url.includes("/avante/pkg/")), [], "default createEngine requested /avante/pkg/");
  assert.ok(seen.length >= 4, "not every profile requested the raw module");
  assert.ok(seen.every((url) => url === "/avante/avante_engine.wasm"), `unexpected wasm requests: ${JSON.stringify(seen)}`);
});

test("no consumer import path breaks", () => {
  // Every published SDK subpath still has its re-export shim, so no consumer
  // import path moved when the bindings default changed.
  const pkg = JSON.parse(readFileSync("packages/avante-engine-sdk/package.json", "utf8"));
  for (const key of Object.keys(pkg.exports || {})) {
    if (key === ".") continue;
    const module = key.replace(/^\.\//, "");
    const shim = readFileSync(`lib/avante/${module}.js`, "utf8");
    assert.match(shim, /export \*/, `${shim} is not a re-export shim`);
    assert.ok(shim.includes(`packages/avante-engine-sdk/src/${module}.js`), `${shim} no longer re-exports ${module}`);
  }
  assert.ok(readdirSync("lib/avante").length > 0, "consumer shims are missing");
});

test("Binaryen probes the extracted binary before GitHub applies PATH to later steps", () => {
  const workflow = readFileSync(".github/workflows/engine.yml", "utf8");
  const installs = workflow.matchAll(/echo "([^"]+\/bin)" >> "\$GITHUB_PATH"\n\s+(.+ --version)/g);
  const probes = [...installs].filter(([, dir]) => dir.includes("binaryen-version_"));
  assert.ok(probes.length > 0);
  for (const [, dir, command] of probes) assert.equal(command, `"${dir}/wasm-opt" --version`);
});
