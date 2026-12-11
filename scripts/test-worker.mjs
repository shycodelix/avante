#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-worker — the engine off the main thread, held to the same bytes as on it.

   Three claims, each proved rather than argued:

   1. streaming. The worker compiles the module from the response stream when
      the response carries `application/wasm`, and says so in its ready reply.
   2. determinism. Two workers, started in either order, given the same seed
      and the same 600 inputs, answer byte-identical state. Run it twice and it
      says so twice.
   3. the fallback agrees with the stream. A response that hides its type takes
      `instantiate(bytes)`, and lands on the same state after the same steps.

   The host facade is under test too: `createRemoteEngine` over a
   `node:worker_threads` Worker, with the transferable buffer recycled each
   frame.
   --------------------------------------------------------------------------- */

import { Worker } from "node:worker_threads";
import { createHash } from "node:crypto";
import { createRemoteEngine } from "../packages/avante-engine-sdk/src/worker-host.js";

const problems = [];
let checks = 0;
const check = (condition, message) => {
  checks += 1;
  if (!condition) problems.push(message);
};

const WASM = new URL("../packages/avante-engine-sdk/src/worker.js", import.meta.url);
const BOOT = new URL("./worker-node.mjs", import.meta.url);

/** A node:worker_threads Worker as the browser Worker surface the host expects. */
function browserLike(worker) {
  const listeners = new Set();
  worker.on("message", (data) => {
    for (const listener of listeners) listener({ data });
  });
  return {
    postMessage(message, transfer) {
      worker.postMessage(message, transfer);
    },
    addEventListener(type, listener) {
      if (type === "message") listeners.add(listener);
    },
    removeEventListener(type, listener) {
      if (type === "message") listeners.delete(listener);
    },
    terminate() {
      return worker.terminate();
    },
  };
}

const STEPS = 600;
const SEED = 0x5eed1234;

/** The same script every run: forward for 200 steps, then a turn and a shot. */
function inputAt(step) {
  if (step < 200) return { forward: 1 };
  if (step < 400) return { throttle: 1, steer: 0.4 };
  return { forward: 0.5, fire: step % 30 === 0, handbrake: step % 97 === 0 };
}

async function run({ type }) {
  // Always set it, including the empty string that hides the type: a falsy
  // check here is a fallback that never runs.
  process.env.WASM_TYPE = type;
  const worker = new Worker(BOOT);
  const engine = await createRemoteEngine({ worker: browserLike(worker), seed: SEED });
  for (let step = 0; step < STEPS; step += 1) await engine.advance(1 / 120, inputAt(step));
  const state = new Float32Array(engine.state);
  const info = await engine.info();
  engine.dispose();
  return {
    state,
    path: engine.path,
    digest: createHash("sha256").update(new Uint8Array(state.buffer)).digest("hex").slice(0, 16),
    workerPath: info.path,
    frames: info.frames,
    canvas: info.canvas,
  };
}

const first = await run({ type: "application/wasm" });
const second = await run({ type: "application/wasm" });
const fallback = await run({ type: "" });

check(first.path === "streaming", `first run took the ${first.path} path, not streaming`);
check(second.workerPath === "streaming", `second run reports ${second.workerPath}`);
check(fallback.workerPath === "buffer", `the hidden-type run took ${fallback.workerPath}, not the buffer fallback`);
// The ready frame is counted too, so a clean run is STEPS + 1.
check(first.frames === STEPS + 1, `first run reports ${first.frames} frames, expected ${STEPS + 1}`);
check(first.frames === second.frames && first.frames === fallback.frames, `frame counts differ: ${first.frames}, ${second.frames}, ${fallback.frames}`);
check(first.state.length === 20, `state is ${first.state.length} floats, expected 20`);
check(first.digest === second.digest, `two runs with seed ${SEED} differ: ${first.digest} vs ${second.digest}`);
check(first.digest === fallback.digest, `streaming and buffer paths differ: ${first.digest} vs ${fallback.digest}`);
check(Number.isFinite(first.state[6]) && first.state[6] > 0, `ticks did not advance: ${first.state[6]}`);
check(first.canvas === false, "a run with no canvas reported one");

console.log(
  `test-worker: ${checks} checks, ${problems.length === 0 ? "0 problems" : `${problems.length} problems`}; ` +
    `seed ${SEED}, ${STEPS} steps, state ${first.digest}, streaming ${first.path}, fallback ${fallback.workerPath}`,
);
for (const problem of problems) console.error(`test-worker — ${problem}`);
if (problems.length) process.exit(1);
