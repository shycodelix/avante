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


// R-403: the public loader must boot the actual deployed raw module, rather
// than pass parity by silently selecting the JavaScript implementation.
async function withWasmFetch(fetchImpl, run) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("the SDK and generated embedded loader boot real raw wasm and match seeded mirror movement", async () => {
  const raw = readFileSync(RAW);
  const entries = [
    ["SDK", await import("../packages/avante-engine-sdk/src/engine.js")],
    ["embedded", await import("../packages/avante-embedded/src/engine.js")],
  ];
  for (const [name, { createEngine }] of entries) {
    for (const seed of [24301, 424242]) {
      const requests = [];
      const wasm = await withWasmFetch(async (url) => {
        requests.push(String(url));
        return new Response(raw, { headers: { "content-type": "application/wasm" } });
      }, () => createEngine({ seed, tier: "high" }));
      const mirror = await withWasmFetch(async () => { throw new Error("offline"); },
        () => createEngine({ seed, tier: "high" }));
      try {
        assert.equal(wasm.backend, "wasm", name + " fell back despite valid raw bytes");
        assert.equal(wasm.telemetry().bindings, false, "default path must remain raw");
        assert.deepEqual(requests, ["/avante/avante_engine.wasm"]);
        assert.equal(mirror.backend, "js");
        const initial = wasm.state();
        assert.equal(initial.ticks, 0, "fresh world must be initialized");
        assert.ok(Math.abs(initial.py - 1.65) < 1e-5);
        assert.equal(wasm.heightCm(-193, 17), mirror.heightCm(-193, 17));
        assert.equal(wasm.biomeIndex(-3, -2), mirror.biomeIndex(-3, -2));
        for (const lod of [0, 1, 2]) {
          assert.equal(wasm.sectorDigest(-3, -2, lod), mirror.sectorDigest(-3, -2, lod));
        }
        // The same noncombat fixed-step walk and the same tolerances used by
        // scripts/test-engine-golden.mjs, across the actual loader boundary.
        for (let frame = 0; frame < 40; frame += 1) {
          assert.equal(wasm.advance(1 / 120, { forward: -1 }), 1);
          assert.equal(mirror.advance(1 / 120, { forward: -1 }), 1);
        }
        const a = wasm.state(), b = mirror.state();
        assert.equal(a.ticks, 40);
        assert.equal(a.ticks, b.ticks);
        for (const key of ["px", "py", "pz", "vx", "vy", "vz", "distance", "fixed"]) {
          assert.ok(Number.isFinite(a[key]));
          assert.ok(Math.abs(a[key] - b[key]) <= 8e-4 + Math.abs(b[key]) * 1e-4,
            name + " " + key + ": raw " + a[key] + ", mirror " + b[key]);
        }
        assert.equal(wasm.cartridge().format, "avante.cartridge");
        assert.equal(wasm.cartridge().ticks, 40);
      } finally {
        wasm.dispose();
        mirror.dispose();
      }
      assert.equal(wasm.backend, "disposed");
    }
  }
});

test("missing, malformed and unreachable raw wasm deliberately fall back to the live mirror", async () => {
  const { createEngine } = await import("../packages/avante-engine-sdk/src/engine.js");
  for (const [label, response] of [
    ["404", () => new Response(null, { status: 404 })],
    ["malformed bytes", () => new Response("not wasm")],
    ["missing ABI", () => new Response(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0))],
    ["offline", () => { throw new Error("offline"); }],
  ]) {
    const urls = [];
    const engine = await withWasmFetch(async (url) => {
      urls.push(String(url));
      return response();
    }, () => createEngine({ seed: 24301 }));
    try {
      assert.equal(engine.backend, "js", label);
      assert.equal(engine.telemetry().bindings, false);
      assert.deepEqual(urls, ["/avante/avante_engine.wasm"]);
      assert.equal(engine.advance(1 / 120, { forward: -1 }), 1);
      assert.equal(engine.state().ticks, 1);
    } finally {
      engine.dispose();
    }
  }
});
