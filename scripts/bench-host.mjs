#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bench-host — what the worker move costs and what it buys, in numbers.

   Two rows are a before/after pair and one is the price:

   load, buffer      fetch → arrayBuffer → WebAssembly.instantiate
   load, streaming   fetch → WebAssembly.instantiateStreaming  (the worker's path)
   step, main thread av_advance in the caller's thread
   step, worker      postMessage → av_advance → transferable state back

   Median of N runs, because the first run pays for the disk and the last pays
   for the GC. `--write` records `benches/worker-load.baseline.tsv`; `--check`
   holds a later run to it at 3× (this is a VM, not a console: the check is for
   a path that disappeared, not for a 20 % wobble).
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { Worker } from "node:worker_threads";
import { createRemoteEngine } from "../packages/avante-engine-sdk/src/worker-host.js";

const WASM = new URL("../public/avante/avante_engine.wasm", import.meta.url);
const BOOT = new URL("./worker-node.mjs", import.meta.url);
const BASELINE = new URL("../benches/worker-load.baseline.tsv", import.meta.url);

const bytes = readFileSync(WASM);
const response = () => new Response(bytes, { status: 200, headers: { "content-type": "application/wasm" } });
const ITERATIONS = 15;
const STEPS = 400;

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

async function timeLoad(path) {
  const runs = [];
  for (let i = 0; i < ITERATIONS; i += 1) {
    const started = performance.now();
    const reply = path === "streaming"
      ? await WebAssembly.instantiateStreaming(response(), {})
      : await WebAssembly.instantiate(await response().arrayBuffer(), {});
    reply.instance.exports.av_init(0x5eed1234);
    runs.push(performance.now() - started);
  }
  return median(runs);
}

async function timeMainThreadStep() {
  const { instance } = await WebAssembly.instantiateStreaming(response(), {});
  const api = instance.exports;
  api.av_init(0x5eed1234);
  const runs = [];
  for (let i = 0; i < STEPS; i += 1) {
    const started = performance.now();
    api.av_advance(1 / 120, 1, 0, 0, 0, 0, 4);
    runs.push((performance.now() - started) * 1000);
  }
  return median(runs);
}

async function timeWorkerStep() {
  const worker = new Worker(BOOT);
  const listeners = new Set();
  worker.on("message", (data) => {
    for (const listener of listeners) listener({ data });
  });
  const like = {
    postMessage: (message, transfer) => worker.postMessage(message, transfer),
    addEventListener: (type, listener) => type === "message" && listeners.add(listener),
    removeEventListener: (type, listener) => type === "message" && listeners.delete(listener),
    terminate: () => worker.terminate(),
  };
  const engine = await createRemoteEngine({ worker: like });
  const runs = [];
  for (let i = 0; i < STEPS; i += 1) {
    const started = performance.now();
    await engine.advance(1 / 120, { forward: 1 });
    runs.push((performance.now() - started) * 1000);
  }
  engine.dispose();
  // The first calls pay for the worker heating up; the median is the loop.
  return median(runs);
}

const rows = [
  ["load, buffer", "ms", await timeLoad("buffer")],
  ["load, streaming", "ms", await timeLoad("streaming")],
  ["step, main thread", "us", await timeMainThreadStep()],
  ["step, worker", "us", await timeWorkerStep()],
];

console.log(`# avante-engine host benchmark — ${ITERATIONS} loads, ${STEPS} steps, median`);
for (const [name, unit, value] of rows) console.log(`${name}\t${unit}\t${value.toFixed(2)}`);

if (process.argv.includes("--write")) {
  const body = [
    "# avante-engine host baseline (medians; load = ms, step = us)",
    ...rows.map(([name, unit, value]) => `${name}\t${unit}\t${value.toFixed(3)}`),
  ].join("\n");
  mkdirSync(new URL("../benches/", import.meta.url), { recursive: true });
  writeFileSync(BASELINE, `${body}\n`);
  console.log(`wrote ${BASELINE.pathname}`);
}

if (process.argv.includes("--check")) {
  if (!existsSync(BASELINE)) {
    console.error(`bench-host — ${BASELINE.pathname} is missing; run with --write`);
    process.exit(1);
  }
  const baseline = new Map(
    readFileSync(BASELINE, "utf8")
      .split("\n")
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const [name, , value] = line.split("\t");
        return [name, Number(value)];
      }),
  );
  const problems = [];
  for (const [name, , value] of rows) {
    const recorded = baseline.get(name);
    if (recorded === undefined) {
      problems.push(`${name} is not in the baseline`);
      continue;
    }
    if (value > recorded * 3 + 1) problems.push(`${name} is ${value.toFixed(2)}, baseline ${recorded.toFixed(2)} (over 3x)`);
  }
  for (const name of baseline.keys()) {
    if (!rows.some(([row]) => row === name)) problems.push(`${name} is in the baseline but no longer measured`);
  }
  if (problems.length) {
    for (const problem of problems) console.error(`bench-host — ${problem}`);
    process.exit(1);
  }
  console.log(`bench-host ok against ${baseline.size} baseline rows`);
}
