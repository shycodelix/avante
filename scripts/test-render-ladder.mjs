#!/usr/bin/env node
/* R-573: the device ladder keeps iOS and iPadOS on WebGL2 until a Safari 26
   smoke run passes at 390. This guard reads the ladder table and checks the
   real detectBackend path with a phone that advertises WebGPU. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const render = await import("../packages/avante-engine-sdk/src/render.js");

const IPHONE_SAFARI_26 = {
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  platform: "iPhone",
  maxTouchPoints: 5,
  gpu: { requestAdapter: () => Promise.resolve(null) },
};

const IPAD_SAFARI_26 = {
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
  platform: "MacIntel",
  maxTouchPoints: 5,
  gpu: { requestAdapter: () => Promise.resolve(null) },
};

const DESKTOP_WEBGPU = {
  userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0.0.0 Safari/537.36",
  platform: "Linux x86_64",
  maxTouchPoints: 0,
  gpu: { requestAdapter: () => Promise.resolve(null) },
};

function fakeCanvas() {
  const asked = [];
  return {
    asked,
    getContext(kind) {
      asked.push(kind);
      return { kind };
    },
  };
}

test("R-573 guard: the ladder table maps both iOS profiles to WebGL2", () => {
  assert.ok(render.BACKEND_LADDER, "render.js exports the device ladder table");
  assert.equal(render.BACKEND_LADDER.ios[0], "webgl2", "iOS starts on WebGL2");
  assert.equal(render.BACKEND_LADDER.ipados[0], "webgl2", "iPadOS starts on WebGL2");
  assert.ok(!render.BACKEND_LADDER.ios.includes("webgpu"), "iOS has no WebGPU rung yet");
  assert.ok(!render.BACKEND_LADDER.ipados.includes("webgpu"), "iPadOS has no WebGPU rung yet");
  assert.equal(render.BACKEND_LADDER.desktop[0], "webgpu", "desktop keeps WebGPU first");
});

test("R-573 property: an iPhone or iPad that advertises WebGPU is still offered WebGL2", () => {
  for (const [name, nav] of [
    ["iPhone Safari 26", IPHONE_SAFARI_26],
    ["iPad Safari 26", IPAD_SAFARI_26],
  ]) {
    const canvas = fakeCanvas();
    assert.equal(render.detectBackend(canvas, nav), "webgl2", `${name} resolves to WebGL2`);
    assert.ok(canvas.asked.includes("webgl2"), `${name} probes WebGL2`);
  }
});

test("R-573 boundary: desktop WebGPU is unchanged and the 390 smoke rule is written down", () => {
  const desktop = render.detectBackend(fakeCanvas(), DESKTOP_WEBGPU);
  assert.equal(desktop, "webgpu", "desktop WebGPU remains the first rung");

  const source = readFileSync(join(ROOT, "packages", "avante-engine-sdk", "src", "render.js"), "utf8");
  assert.match(source, /iOS and iPadOS stay on WebGL2 until a Safari 26 smoke run passes at 390/);
  for (const note of ["Queue::submit", "Option<SubmissionIndex>", "parking_lot", "swizzle", "present_with_damage"]) {
    assert.ok(source.includes(note), `wgpu 31 note names ${note}`);
  }
});
