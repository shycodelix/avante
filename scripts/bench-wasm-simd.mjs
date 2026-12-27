#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bench-wasm-simd — physics tick time and frame time, scalar vs +simd128.

   Same headless setup as R-154's Kanda bench: headless Chromium (Playwright),
   software WebGL, deviceScaleFactor 1, 390x844 and 1440x900, 4 s rAF sample.
   Each module runs the same scripted world (12 targets, 2 boxes; walk with a
   ray query every fourth tick) so the only difference is the wasm build.

   Usage:
     PLAYWRIGHT_MODULE=node_modules/playwright/index.mjs \
       node scripts/bench-wasm-simd.mjs [--scalar path] [--simd path] [--json]
   --------------------------------------------------------------------------- */

import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : fallback;
};
const SCALAR = arg("--scalar", "public/avante/avante_engine.wasm");
const SIMD = arg("--simd", "public/avante/avante_engine_simd.wasm");
const JSON_OUT = process.argv.includes("--json");

for (const file of [SCALAR, SIMD]) {
  if (!existsSync(file)) {
    console.error(`bench-wasm-simd — missing ${file}`);
    process.exit(1);
  }
}

const PAGE = `<!doctype html>
<meta charset="utf-8">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#111}canvas{width:100vw;height:100vh;display:block}</style>
<canvas id="c"></canvas>
<script>
const canvas = document.getElementById("c");
const gl = canvas.getContext("webgl2", { antialias: false });
if (!gl) throw new Error("no WebGL2");
const vs = "#version 300 es\\nin vec2 p;\\nout vec2 q;\\nvoid main(){ q=p; gl_Position=vec4(p,0.,1.); }";
const fs = "#version 300 es\\nprecision highp float;\\nin vec2 q;\\nout vec4 o;\\nvoid main(){ float r=0.; for(int i=0;i<24;i++){ r += sin(q.x*float(i+1)*8.0 + q.y*float(i+1)*5.0)*0.5+0.5; } o=vec4(q*0.5+0.5, r/24.0, 1.0); }";
function sh(type, src){ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(prog);
if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const N = 128;
const verts = new Float32Array(N * N * 6 * 2);
let v = 0;
for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
  const x0 = (x / N) * 2 - 1, x1 = ((x + 1) / N) * 2 - 1;
  const y0 = (y / N) * 2 - 1, y1 = ((y + 1) / N) * 2 - 1;
  verts.set([x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1], v);
  v += 12;
}
const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, "p");
gl.enableVertexAttribArray(loc);
gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const drawCount = verts.length / 2;

function resize(){
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(innerWidth * dpr));
  canvas.height = Math.max(1, Math.round(innerHeight * dpr));
  gl.viewport(0, 0, canvas.width, canvas.height);
}
addEventListener("resize", resize);
resize();

async function instantiate(url, seed = 0x4a17) {
  const bytes = await (await fetch(url)).arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const api = instance.exports;
  api.av_init(seed);
  for (let i = 0; i < 12; i += 1) api.av_spawn_target(-8 + i * 1.4, 1.4, -8 - (i % 3) * 2, 0.4);
  api.av_spawn_box(-14, 0, -22, 14, 0.4, -21.4);
  api.av_spawn_box(-3, 0, -10, 3, 2, -9);
  return api;
}

function runTicks(api, mode, iterations) {
  const t0 = performance.now();
  if (mode === "drive") {
    api.av_set_driving(1);
    for (let i = 0; i < iterations; i += 1) {
      api.av_advance(1 / 120, 0, 0, 1, 0, 0.3, 4);
      if (i % 8 === 0) api.av_advance(1 / 120, 0, 0, 0, 0, 0, 0);
    }
    api.av_set_driving(0);
  } else {
    for (let i = 0; i < iterations; i += 1) {
      api.av_advance(1 / 120, 1, 0.3, 0, 0, 0, 2);
      if (i % 4 === 0) api.av_query(0, 1.65, 0, 0.1, 0, -1, 60);
    }
  }
  return performance.now() - t0;
}

window.bench = {
  async tick(url, mode, iterations, rounds) {
    const samples = [];
    for (let r = 0; r < rounds; r += 1) {
      const api = await instantiate(url, 0x4a17 + r);
      samples.push((runTicks(api, mode, iterations) * 1000) / iterations);
    }
    const sorted = [...samples].sort((a, b) => a - b);
    return {
      samples,
      medianUs: sorted[Math.floor(sorted.length / 2)],
      meanUs: samples.reduce((a, b) => a + b, 0) / samples.length,
    };
  },
  async frame(url, seconds) {
    const api = await instantiate(url, 0x4a17);
    return await new Promise((resolve, reject) => {
      const times = [];
      let start = 0;
      let frames = 0;
      const tick = (now) => {
        try {
          api.av_advance(1 / 60, 1, 0.3, 0, 0, 0, 2);
          if (frames % 4 === 0) api.av_query(0, 1.65, 0, 0.1, 0, -1, 60);
          gl.drawArrays(gl.TRIANGLES, 0, drawCount);
          frames += 1;
          if (frames > 30) {
            if (!start) start = now;
            times.push(now);
            if (now - start >= seconds * 1000) {
              const deltas = [];
              for (let i = 1; i < times.length; i += 1) deltas.push(times[i] - times[i - 1]);
              const sorted = [...deltas].sort((a, b) => a - b);
              const total = times[times.length - 1] - times[0];
              resolve({
                frames: deltas.length,
                seconds: total / 1000,
                avgMs: deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length),
                p95Ms: sorted[Math.floor(sorted.length * 0.95)] || 0,
                fps: deltas.length / (total / 1000),
              });
              return;
            }
          }
          requestAnimationFrame(tick);
        } catch (error) {
          reject(error);
        }
      };
      requestAnimationFrame(tick);
    });
  },
};
</script>`;

const server = createServer((req, res) => {
  const path = (req.url || "/").split("?")[0];
  try {
    if (path === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(PAGE);
      return;
    }
    if (path === "/avante/avante_engine.wasm" || path === "/avante/avante_engine_simd.wasm") {
      const body = readFileSync(path.endsWith("_simd.wasm") ? SIMD : SCALAR);
      res.writeHead(200, { "content-type": "application/wasm", "content-length": body.length });
      res.end(body);
      return;
    }
    res.writeHead(404);
    res.end("not found");
  } catch (error) {
    res.writeHead(500);
    res.end(String(error));
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const moduleSpec = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(moduleSpec ? pathToFileURL(resolve(moduleSpec)).href : "playwright");
const browser = await chromium.launch({ headless: true });
const results = [];
const TICK_MODES = ["walk", "drive"];
const TICK_ITERATIONS = 1000000;
const TICK_ROUNDS = 7;
const FRAME_SECONDS = 4;

try {
  for (const width of [390, 1440]) {
    const mobile = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
    const scalarTicks = {};
    const simdTicks = {};
    for (const mode of TICK_MODES) {
      // Alternate which module runs first so neither gets a warm-up edge.
      const first = (width + TICK_MODES.indexOf(mode)) % 2 === 0;
      const order = first
        ? [["scalar", SCALAR], ["simd", SIMD]]
        : [["simd", SIMD], ["scalar", SCALAR]];
      for (const [label, file] of order) {
        const url = label === "simd" ? "/avante/avante_engine_simd.wasm" : "/avante/avante_engine.wasm";
        const measured = await page.evaluate(
          ([u, m, iters, rounds]) => window.bench.tick(u, m, iters, rounds),
          [url, mode, TICK_ITERATIONS, TICK_ROUNDS],
        );
        (label === "scalar" ? scalarTicks : simdTicks)[mode] = measured;
      }
    }
    const scalarFrame = await page.evaluate(
      ([u, s]) => window.bench.frame(u, s),
      ["/avante/avante_engine.wasm", FRAME_SECONDS],
    );
    const simdFrame = await page.evaluate(
      ([u, s]) => window.bench.frame(u, s),
      ["/avante/avante_engine_simd.wasm", FRAME_SECONDS],
    );
    const row = { width, height: mobile ? 844 : 900, scalarTicks, simdTicks, scalarFrame, simdFrame, errors };
    results.push(row);
    for (const mode of TICK_MODES) {
      const s = scalarTicks[mode].medianUs;
      const v = simdTicks[mode].medianUs;
      const delta = ((v - s) / s) * 100;
      console.log(
        `${width}: tick ${mode}: scalar ${s.toFixed(3)} µs/tick, simd ${v.toFixed(3)} µs/tick, ${delta.toFixed(2)}%`,
      );
    }
    console.log(
      `${width}: frame: scalar ${scalarFrame.avgMs.toFixed(2)} ms (${scalarFrame.fps.toFixed(1)} fps), ` +
        `simd ${simdFrame.avgMs.toFixed(2)} ms (${simdFrame.fps.toFixed(1)} fps)`,
    );
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}

const sizeBytes = (file) => readFileSync(file).length;
const summary = {
  setup: {
    headless: true,
    softwareWebGL: "Chromium SwiftShader",
    deviceScaleFactor: 1,
    viewports: ["390x844", "1440x900"],
    frameSampleSeconds: FRAME_SECONDS,
    tickIterations: TICK_ITERATIONS,
    tickRounds: TICK_ROUNDS,
  },
  artifacts: {
    scalarBytes: sizeBytes(SCALAR),
    simdBytes: sizeBytes(SIMD),
    growthPercent: ((sizeBytes(SIMD) - sizeBytes(SCALAR)) / sizeBytes(SCALAR)) * 100,
  },
  rows: results,
};
if (JSON_OUT) console.log(JSON.stringify(summary, null, 2));
