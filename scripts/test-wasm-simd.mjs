#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-wasm-simd — the gates for the 2026-12-21 SIMD measurement.

   The +simd128 module was built and measured. Its tick time did not drop by
   more than 5 % on the arena workload (and was slower on three of four rows),
   so the tier is not shipped: no simd artifact, no SDK selection. This file
   keeps the property that would allow a tier to be shipped later — both builds
   must give the exact same simulation result for the same scripted inputs —
   and proves boot works in every profile and the JS mirror fallback still runs.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const RAW = "public/avante/avante_engine.wasm";
const SDK = "packages/avante-engine-sdk/src/engine.js";
const SIMD = "public/avante/avante_engine_simd.wasm";
const BUDGET = JSON.parse(readFileSync("crates/avante-engine/wasm-budget.json", "utf8"));
const hasCargo = spawnSync("cargo", ["--version"], { stdio: "ignore" }).status === 0;

function cargoBuild(targetDir, extraEnv = {}) {
  execFileSync(
    "cargo",
    [
      "build",
      "--release",
      "--manifest-path",
      "crates/avante-engine/Cargo.toml",
      "--target",
      "wasm32-unknown-unknown",
      "--target-dir",
      targetDir,
    ],
    { stdio: "pipe", env: { ...process.env, ...extraEnv } },
  );
  return readFileSync(join(targetDir, "wasm32-unknown-unknown", "release", "avante_engine.wasm"));
}

async function instantiate(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const api = instance.exports;
  const state = () => Array.from(new Float32Array(api.memory.buffer, api.av_state(), api.av_state_len()));
  const stats = () => Array.from(new Float32Array(api.memory.buffer, api.av_stats(), api.av_stats_len()));
  const sector = (seed, sx, sy, lod = 0) => {
    const pointer = api.av_sector(seed >>> 0, sx | 0, sy | 0, lod | 0);
    if (!pointer) return null;
    return Array.from(new Float32Array(api.memory.buffer, pointer, api.av_sector_len()));
  };
  const json = () => {
    const bytesOut = new Uint8Array(api.memory.buffer, api.av_json(), api.av_json_len());
    return new TextDecoder().decode(bytesOut);
  };
  api.av_init(0x4a17);
  for (let i = 0; i < 12; i += 1) api.av_spawn_target(-8 + i * 1.4, 1.4, -8 - (i % 3) * 2, 0.4);
  api.av_spawn_box(-14, 0, -22, 14, 0.4, -21.4);
  api.av_spawn_box(-3, 0, -10, 3, 2, -9);
  const snapshots = [];
  const capture = (label) => {
    snapshots.push({
      label,
      state: state(),
      stats: stats(),
      json: json(),
      lastHit: api.av_last_hit(),
      lastHitTarget: api.av_last_hit_target(),
    });
  };
  capture("initial");
  // Walk, jump and fire, with ray queries mixed in.
  for (let i = 0; i < 300; i += 1) {
    const flags = (i % 60 === 0 ? 2 : 0) | (i % 30 === 0 ? 1 : 0) | 4;
    api.av_advance(1 / 60, 1, 0.25, 0, 0, 0, flags);
    if (i % 10 === 0) api.av_query(0, 1.65, 0, 0.05, 0, -1, 60);
    if (i % 37 === 0) api.av_ray(0, 1.65, 0, -0.1, 0, -1, 60);
  }
  capture("walk");
  api.av_move_target(0, 1.5, 1.5, -5, 0, 0, 0);
  api.av_av_respawn_target?.();
  capture("after-move");
  // Drive through the gears, with handbrake and a shift.
  api.av_set_driving(1);
  for (let i = 0; i < 900; i += 1) {
    const flags = (i % 3 === 0 ? 4 : 0) | (i > 500 && i < 540 ? 8 : 0);
    api.av_advance(1 / 60, 0, 0, 1, i > 700 ? 0.4 : 0, i < 200 ? 0.35 : -0.2, flags);
    if (i === 400) api.av_shift(1);
    if (i === 800) api.av_shift(0);
  }
  capture("drive");
  api.av_set_driving(0);
  capture("walk-again");
  const probes = {
    heights: [
      api.av_height(0x4a17, 0, 0),
      api.av_height(0x4a17, 123.5, -88.25),
      api.av_height(0x12345678, -500, 900),
    ],
    biomes: [api.av_biome(0x4a17, 0, 0), api.av_biome(0x4a17, -3, 2)],
    sectors: [sector(0x4a17, 0, 0, 0), sector(0x4a17, 2, -1, 1), sector(0xdeadbeef, -4, 5, 2)],
    digests: [
      api.av_sector_digest(0x4a17, 0, 0, 0) >>> 0,
      api.av_sector_digest(0x4a17, 2, -1, 1) >>> 0,
      api.av_sector_digest(0xdeadbeef, -4, 5, 2) >>> 0,
    ],
  };
  return { snapshots, probes };
}

test("simd and scalar builds give the same simulation result for the same inputs", { skip: !hasCargo && "cargo not installed" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-simd-test-"));
  try {
    const target = join(dir, "target");
    const scalarBytes = cargoBuild(target);
    const simdBytes = cargoBuild(target, { RUSTFLAGS: "-C target-feature=+simd128" });
    assert.notDeepEqual(simdBytes, scalarBytes, "the +simd128 build produced the same bytes as the scalar build");
    assert.ok(WebAssembly.validate(scalarBytes), "scalar module does not validate");
    assert.ok(WebAssembly.validate(simdBytes), "simd module does not validate");
    const scalar = await instantiate(scalarBytes);
    const simd = await instantiate(simdBytes);
    assert.deepEqual(simd, scalar, "simd and scalar builds gave different simulation results");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the simd tier is not shipped after missing the 5 percent tick-time bar", () => {
  assert.equal(existsSync(SIMD), false, "a simd artifact was committed after the tier failed its bar");
  assert.deepEqual(
    readdirSync("public/avante").filter((name) => /simd/i.test(name)),
    [],
    "public/avante contains a simd artifact",
  );
  assert.equal(/simd/i.test(readFileSync(SDK, "utf8")), false, "the SDK references a simd artifact");
  assert.equal("simd" in BUDGET, false, "wasm-budget.json guards a simd artifact that is not shipped");
});

test("boot works in every profile and the mobile mirror fallback still runs", async () => {
  const raw = readFileSync(RAW);
  const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const seen = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    return { ok: true, status: 200, arrayBuffer: async () => bytes.slice(0) };
  };
  let sdk;
  try {
    sdk = await import("../packages/avante-engine-sdk/src/engine.js");
    for (const tier of Object.keys(sdk.TIERS)) {
      const engine = await sdk.createEngine({ tier, seed: 0x4a17 });
      assert.ok(["wasm", "js"].includes(engine.backend), `${tier}: engine did not boot (${engine.backend})`);
      assert.equal(engine.tier, tier);
      engine.spawnTarget(0, 1.5, -8, 0.45);
      engine.advance(1 / 60, { forward: 1 });
      assert.ok(engine.state().ticks > 0, `${tier}: simulation did not advance`);
      engine.dispose();
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.ok(seen.length > 0, "the wasm path never fetched");
  assert.deepEqual(seen.filter((url) => url.includes("/avante/pkg/")), [], "a profile requested /avante/pkg/");
  assert.ok(seen.every((url) => url === "/avante/avante_engine.wasm"), `unexpected wasm requests: ${JSON.stringify(seen)}`);

  globalThis.fetch = async () => {
    throw new Error("offline");
  };
  try {
    for (const tier of Object.keys(sdk.TIERS)) {
      const engine = await sdk.createEngine({ tier, seed: 0x4a17 });
      assert.equal(engine.backend, "js", `${tier}: mirror fallback did not boot`);
      engine.spawnTarget(0, 1.5, -8, 0.45);
      engine.advance(1 / 60, { forward: 1 });
      assert.ok(engine.state().ticks > 0, `${tier}: mirror simulation did not advance`);
      engine.dispose();
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("no consumer import path changed", () => {
  const pkg = JSON.parse(readFileSync("packages/avante-engine-sdk/package.json", "utf8"));
  for (const key of Object.keys(pkg.exports || {})) {
    if (key === ".") continue;
    const module = key.replace(/^\.\//, "");
    const shim = readFileSync(`lib/avante/${module}.js`, "utf8");
    assert.match(shim, /export \*/, `${shim} is not a re-export shim`);
    assert.ok(shim.includes(`packages/avante-engine-sdk/src/${module}.js`), `${shim} no longer re-exports ${module}`);
  }
});
