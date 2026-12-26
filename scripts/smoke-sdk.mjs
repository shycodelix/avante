#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   smoke-sdk — every SDK module, actually run.

   `check:avante` proves the WASM artifacts exist and match their stamp. This
   proves the modules around them are the shapes their callers expect: a store
   that reports changed keys, a scheduler that idles, a task scheduler that
   honours priority and cancellation, chunked IO, a reconnecting socket, a
   worker pool, capability and resolution maths, frustum culling, the cm/360
   solver, the broadphase, and the media maths that has to agree with Rust.

   Headless on purpose: no browser, no DOM, no site code.

   Adding checks: they must run before the check-inventory block near the end —
   the golden only counts the checks that have executed by then.
   --------------------------------------------------------------------------- */

const problems = [];
const labels = [];
let checks = 0;
let skipped = 0;
const skipReasons = new Set();
const check = (condition, message, detail = "") => {
  checks += 1;
  labels.push(message);
  if (!condition) problems.push(detail ? `${message} — ${detail}` : message);
};
const equal = (actual, expected, message) => {
  checks += 1;
  labels.push(message);
  if (!(Object.is(actual, expected) || JSON.stringify(actual) === JSON.stringify(expected))) {
    problems.push(`${message} — got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  }
};
const skip = (message, reason) => {
  checks += 1;
  labels.push(message);
  skipped += 1;
  skipReasons.add(reason);
};

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const SDK = "../packages/avante-engine-sdk/src";

/* The only external binary the smoke run needs is cargo; probe it once here. */
const cargoProbe = spawnSync("cargo", ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const hasCargo = !cargoProbe.error && cargoProbe.status === 0;
const CARGO_SKIP_REASON = hasCargo
  ? ""
  : cargoProbe.error?.code === "ENOENT"
    ? "cargo is not installed or not on PATH"
    : `cargo is not usable (exit ${cargoProbe.status ?? "error"})`;

const core = await import(`${SDK}/core.js`);
const io = await import(`${SDK}/async-io.js`);
const render = await import(`${SDK}/render.js`);
const physics = await import(`${SDK}/physics-input.js`);
const media = await import(`${SDK}/media-compute.js`);
const procgen = await import(`${SDK}/procgen.js`);
const assets = await import(`${SDK}/assets.js`);
const barrel = await import(`${SDK}/index.js`);
const facade = await import(`${SDK}/facade.js`);

/* ---------- barrel ---------- */
for (const name of [
  "createEngine", "createAvante", "createStore", "validateManifest", "createScheduler",
  "createCommandBus", "createTaskScheduler", "detectBackend", "PRESETS", "cm360",
  "createSpatialHash", "peaks", "sceneCuts", "TIERS", "STATE",
  "sectorPlan", "planStream", "validateCatalog", "createAssetPool",
]) {
  check(name in barrel, `the barrel does not export ${name}`);
}
check(typeof facade.detectTier === "function", "the facade lost detectTier");

/* ---------- core: store ---------- */
{
  const store = core.createStore({ a: 1, b: 2 });
  const seen = [];
  const off = store.subscribe((state, changed) => seen.push([state.a, changed]));
  equal(store.set({ a: 1 }), [], "setting an unchanged value reports no change");
  equal(store.set({ a: 5 }), ["a"], "setting one key reports one key");
  store.set((state) => ({ a: state.a + 1, b: 9 }));
  equal(seen.length, 2, "two real changes reach the subscriber");
  equal(seen[1][1], ["a", "b"], "the second change reports both keys");
  off();
  store.set({ a: 100 });
  equal(seen.length, 2, "unsubscribing stops delivery");
  check(Object.isFrozen(store.snapshot()), "snapshot is frozen");
}

/* ---------- core: manifest ---------- */
{
  const good = core.validateManifest({ format: "avante.game", version: 1, fixed: 1 / 120, quality: "high", roots: ["Workspace"] });
  check(good.ok, `a valid manifest was rejected: ${good.errors.join("; ")}`);
  equal(good.manifest.roots, ["Workspace"], "roots survive validation");

  const defaults = core.validateManifest({ format: "avante.app", version: 2 });
  check(defaults.ok && defaults.manifest.fixed > 0, "omitted fields take documented defaults");
  equal(defaults.manifest.roots.length, 6, "all six roots are defaulted");

  const bad = core.validateManifest({ format: "nope", version: 0, quality: "cinematic", roots: ["Nowhere"], fixed: 1 });
  check(!bad.ok, "an invalid manifest was accepted");
  check(bad.errors.length >= 5, `expected at least five problems, got ${bad.errors.length}`);
  check(!core.validateManifest(null).ok, "a null manifest is rejected");
}

/* ---------- core: scheduler ---------- */
{
  let pending = null;
  let clock = 0;
  const scheduler = core.createScheduler({
    mode: "idle",
    now: () => clock,
    frame: (callback) => {
      pending = callback;
      return 1;
    },
    cancel: () => {
      pending = null;
    },
  });

  let ticks = 0;
  scheduler.start(() => {
    ticks += 1;
  });
  check(typeof pending === "function", "start scheduled a frame");

  clock = 16;
  pending(16);
  equal(ticks, 1, "the first idle tick always runs");

  clock = 32;
  pending(32);
  equal(ticks, 1, "an idle scheduler does not tick without a dirty mark");

  scheduler.markDirty();
  clock = 48;
  pending(48);
  equal(ticks, 2, "markDirty causes exactly one tick");

  equal(scheduler.stats().skipped, 1, "the skipped frame is counted");
  scheduler.setMode("active");
  clock = 64;
  pending(64);
  equal(ticks, 3, "active mode ticks unconditionally");
  scheduler.stop();
  check(!scheduler.running && pending === null, "stop clears the pending frame");
}

/* ---------- async-io: command bus ---------- */
{
  const bus = io.createCommandBus();
  const heard = [];
  const off = bus.on("seek", (payload) => heard.push(payload));
  bus.once("seek", () => heard.push("once"));
  equal(bus.send("seek", 1), 2, "both handlers received the command once-prefixed");
  equal(bus.send("seek", 2), 1, "the once handler is gone");
  equal(heard, [1, "once", 2], "the bus delivered in subscription order");
  off();
  equal(bus.send("seek", 3), 0, "an unsubscribed handler is not called");
  bus.on("boom", () => {
    throw new Error("handler failure");
  });
  const errors = [];
  const listener = (error) => errors.push(error.message);
  process.on("uncaughtException", listener);
  bus.send("boom", null);
  await new Promise((r) => setTimeout(r, 5));
  process.off("uncaughtException", listener);
  equal(errors.length, 1, "a throwing handler is isolated and reported");
  bus.close();
  equal(bus.send("seek", 4), 0, "a closed bus delivers nothing");
}

/* ---------- async-io: task scheduler ---------- */
{
  const scheduler = io.createTaskScheduler({ concurrency: 2 });
  const order = [];
  const slow = (label, ms) => () => new Promise((resolve) => setTimeout(() => { order.push(label); resolve(label); }, ms));

  const a = scheduler.submit(slow("a", 12), { priority: 0 });
  const b = scheduler.submit(slow("b", 1), { priority: 0 });
  const c = scheduler.submit(slow("c", 1), { priority: 9 });
  equal(scheduler.running, 2, "concurrency is capped");
  equal(scheduler.pending, 1, "the third task waits");

  const cancelled = scheduler.submit(slow("d", 1), { priority: 99 });
  const cancellation = cancelled.promise.then(
    () => "resolved",
    (error) => error.name,
  );
  equal(cancelled.cancel(), true, "a queued task can be cancelled");
  equal(cancelled.cancel(), false, "a cancelled task cannot be cancelled twice");
  equal(a.cancel(), false, "a running task is not falsely reported as cancelled");
  equal(await cancellation, "AbortError", "cancellation settles the queued task promise");

  const results = await Promise.all([a.promise, b.promise, c.promise]);
  equal(results, ["a", "b", "c"], "every uncancelled task resolved");
  check(order[0] === "c" || order[0] === "b", `the highest priority task ran first, order was ${order.join(",")}`);
  check(!order.includes("d"), "a cancelled task never ran");
  check(scheduler.peak <= 2, `peak concurrency stayed within the limit, saw ${scheduler.peak}`);

  const failure = scheduler.submit(() => {
    throw new Error("nope");
  });
  let rejected = false;
  await failure.promise.catch(() => {
    rejected = true;
  });
  check(rejected, "a failing task rejects its promise");
}

/* ---------- async-io: chunked IO ---------- */
{
  const bytes = new Uint8Array(10);
  const sizes = [...io.chunkBuffer(bytes, 4)].map((chunk) => chunk.length);
  equal(sizes, [4, 4, 2], "chunkBuffer covers the buffer without copying");

  const source = new Uint8Array(1000);
  const seen = [];
  const result = await io.readInChunks(source, {
    size: 300,
    onChunk: (chunk, meta) => {
      seen.push([chunk.length, meta.offset, meta.end]);
    },
  });
  equal(seen.length, 4, "four chunks for a 1000 byte read");
  equal(result.bytes, 1000, "every byte was delivered");
  equal(result.aborted, false, "an unaborted read says so");

  const controller = new AbortController();
  controller.abort();
  const stopped = await io.readInChunks(source, { size: 300, onChunk: () => {}, signal: controller.signal });
  check(stopped.aborted && stopped.bytes === 0, "an aborted read delivers nothing");

  const zeroSize = [];
  await io.readInChunks(new Uint8Array(4), { size: 0, onChunk: (chunk) => zeroSize.push(chunk.length) });
  equal(zeroSize, [1, 1, 1, 1], "a zero chunk size still makes progress");
}

/* ---------- async-io: telemetry socket ---------- */
{
  class FakeSocket {
    static instances = [];
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      FakeSocket.instances.push(this);
    }
    send(payload) {
      this.sent.push(payload);
    }
    close() {
      this.readyState = 3;
      this.onclose?.({});
    }
  }

  const statuses = [];
  const events = [];
  const socket = io.createTelemetrySocket({
    url: "ws://telemetry.test",
    WebSocketImpl: FakeSocket,
    onStatus: (status) => statuses.push(status),
    onEvent: (event) => events.push(event),
  });

  socket.open();
  const wire = FakeSocket.instances.at(-1);
  equal(wire.url, "ws://telemetry.test", "the socket connected to the given url");
  equal(socket.send({ hello: 1 }), false, "a message sent before open is queued");
  equal(socket.queued, 1, "the queue holds it");

  wire.readyState = 1;
  wire.onopen();
  equal(wire.sent.length, 1, "opening flushes the queue");
  equal(socket.status, "open", "status reports open");
  socket.send({ hello: 2 });
  equal(wire.sent.length, 2, "a message sent while open goes straight out");

  wire.onmessage({ data: JSON.stringify({ tick: 1 }) });
  equal(events[0].tick, 1, "a JSON frame is parsed");
  wire.onmessage({ data: "not json" });
  check(typeof events[1].parseError === "string", "an unparsable frame is reported, not thrown");

  socket.close();
  equal(socket.status, "idle", "closing returns the socket to idle");
  check(statuses.includes("open"), "the status stream saw the open");

  const unavailable = io.createTelemetrySocket({ url: "ws://none", WebSocketImpl: null });
  unavailable.open();
  equal(unavailable.status, "unavailable", "no WebSocket means unavailable, not a throw");
}

/* ---------- async-io: worker pool ---------- */
{
  const spawned = [];
  const pool = io.createWorkerPool({
    size: 2,
    spawn: () => {
      const worker = {
        load: 0,
        terminate() {},
        postMessage(message) {
          setTimeout(() => worker.onmessage({ data: { id: message.id, result: message.value * 2 } }), 1);
        },
      };
      spawned.push(worker);
      return worker;
    },
  });

  const doubles = await Promise.all([pool.run({ value: 21 }), pool.run({ value: 2 }), pool.run({ value: 5 })]);
  equal(doubles, [42, 4, 10], "every worker reply resolves its own promise");
  equal(pool.size, 2, "the pool never creates more workers than its size");
  check(spawned.length === 2, "two workers were spawned");

  const dead = io.createWorkerPool({});
  let refused = false;
  await dead.run({}).catch(() => {
    refused = true;
  });
  check(refused, "a pool without a factory rejects instead of hanging");

  const throwing = io.createWorkerPool({
    spawn: () => ({ postMessage() { throw new Error("post failed"); }, terminate() {} }),
  });
  let postFailed = false;
  await throwing.run({}).catch((error) => {
    postFailed = error.message === "post failed";
  });
  check(postFailed, "a synchronous worker error rejects its promise");
  throwing.terminate();

  const waiting = io.createWorkerPool({ spawn: () => ({ postMessage() {}, terminate() {} }) });
  const terminated = waiting.run({});
  const settled = terminated.then(
    () => "resolved",
    (error) => error.message,
  );
  waiting.terminate();
  equal(await settled, "worker pool terminated", "termination rejects every in-flight promise");
}

/* ---------- render ---------- */
{
  equal(render.detectBackend(), "none", "no canvas and no WebGPU detects as none");
  equal(render.PRESETS.psx.id, "psx", "the PSX preset exists");
  equal(Object.keys(render.PRESETS).length, 5, "five quality presets");

  equal(render.resolutionScale({ dpr: 3, preset: "ultra" }), 2, "ultra caps the device pixel ratio at 2");
  equal(render.resolutionScale({ dpr: 1, preset: "psx" }), 0.4, "psx renders at 0.4 scale");
  check(render.resolutionScale({ dpr: 1, width: 3840, height: 2160, maxPixels: 2_073_600 }) < 1, "a pixel budget lowers the scale");

  const size = render.pixelSize({ width: 1920, height: 1080, dpr: 2, preset: "high" });
  equal(size.scale, 1.49, "high at dpr 2 renders at a 1.49 device pixel ratio");
  equal([size.drawWidth, size.drawHeight], [Math.round(1920 * 1.49), Math.round(1080 * 1.49)], "the canvas gets device pixels, not CSS pixels");

  equal(render.adaptResolution(1, { frameMs: 40 }), 0.94, "a slow frame drops the scale one step");
  equal(render.adaptResolution(1, { frameMs: 8 }), 1, "a fast frame cannot exceed the ceiling");
  equal(render.adaptResolution(0.35, { frameMs: 40 }), 0.35, "the floor holds");
  equal(render.adaptResolution(0.5, { frameMs: 16.6 }), 0.5, "an on-budget frame changes nothing");

  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const planes = render.frustumPlanes(identity);
  equal(planes.length, 6, "six frustum planes");
  check(planes.every((plane) => Math.abs(Math.hypot(plane[0], plane[1], plane[2]) - 1) < 1e-9), "every plane is normalised");
  check(render.sphereInFrustum(planes, { x: 0, y: 0, z: 0 }, 0.5), "the origin is inside an identity frustum");
  check(!render.sphereInFrustum(planes, { x: 9, y: 0, z: 0 }, 0.5), "a far sphere is culled");
  check(render.isVisible({ planes, position: { x: 0, y: 0, z: 0 }, distance: 3, drawDistance: 10 }), "inside the draw distance");
  check(!render.isVisible({ planes, position: { x: 0, y: 0, z: 0 }, distance: 30, drawDistance: 10 }), "beyond the draw distance");
}

/* ---------- physics-input ---------- */
{
  const cm = physics.cm360({ dpi: 800, sensitivity: 2 });
  check(cm !== null && cm > 0, "cm/360 solves for a real setup");
  const back = physics.sensitivityFor({ dpi: 800, cm360: cm });
  check(Math.abs(back - 2) < 0.001, `the solver round-trips, got ${back}`);

  equal(physics.cm360({ dpi: 0, sensitivity: 2 }), null, "a zero dpi is rejected, not approximated");
  equal(physics.cm360({}), null, "missing input is rejected");

  const converted = physics.convertSensitivity({ from: "source", to: "valorant", dpi: 800, sensitivity: 2 });
  check(converted && converted.sensitivity > 0, "a cross-game conversion answers");
  check(Math.abs(converted.cm360 - cm) < 0.01, "a conversion preserves the 360 distance");
  const atNewDpi = physics.convertSensitivity({ from: "source", to: "source", dpi: 800, sensitivity: 2, targetDpi: 1600 });
  check(atNewDpi.sensitivity < 2, "doubling dpi halves the sensitivity");

  equal(physics.normalizeMove({ forward: 3, right: 4 }), { forward: 0.6, right: 0.8 }, "a diagonal is normalised");
  equal(physics.normalizeMove({ forward: 0.2, right: 0 }), { forward: 0.2, right: 0 }, "a short move is left alone");

  const grid = physics.createSpatialHash({ cell: 4 });
  grid.insert(1, { x: -1, y: 0, z: -1 }, { x: 1, y: 2, z: 1 });
  grid.insert(2, { x: 40, y: 0, z: 40 }, { x: 42, y: 2, z: 42 });
  equal(grid.size, 2, "both boxes were indexed");
  equal([...grid.query({ x: 0, y: 0, z: 0 }, { x: 0.5, y: 0.5, z: 0.5 })], [1], "the nearby query finds only the near box");
  equal([...grid.query({ x: 39, y: 0, z: 39 }, { x: 41, y: 1, z: 41 })], [2], "the far query finds only the far box");
  equal([...grid.ray({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { max: 12 })], [1], "a ray collects the cells it crosses");
  grid.remove(1);
  equal(grid.size, 1, "removing an id clears its cells");
  equal([...grid.query({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 })], [], "a removed id is not returned");

  const hit = physics.sweepRay({ origin: { x: 0, y: 1, z: 0 }, dir: { x: 0, y: 0, z: -1 } }, { min: { x: -1, y: 0, z: -6 }, max: { x: 1, y: 3, z: -5 } });
  check(Math.abs(hit - 5) < 1e-6, `the swept ray reaches the near face at 5, got ${hit}`);
  equal(physics.sweepRay({ origin: { x: 0, y: 1, z: 0 }, dir: { x: 0, y: 0, z: -1 }, max: 4 }, { min: { x: -1, y: 0, z: -6 }, max: { x: 1, y: 3, z: -5 } }), null, "a short ray misses");
}

/* ---------- media-compute (must match the Rust tests) ---------- */
{
  const samples = [0, 0.5, -0.25, 0.1, -0.9, 0.2, 0.3, 0.4];
  // A Float32Array cannot hold 0.9 exactly, so compare within f32 tolerance.
  const loud = [...media.peaks(samples, 4)];
  const expectedPeaks = [0.5, 0.25, 0.9, 0.4];
  equal(loud.length, expectedPeaks.length, "one peak per bucket");
  check(
    loud.every((value, index) => Math.abs(value - expectedPeaks[index]) < 1e-6),
    `peaks match the Rust implementation bucket for bucket — got ${loud.join(",")}, expected ${expectedPeaks.join(",")}`,
  );
  equal(media.peaks([], 4).length, 0, "peaks of nothing are empty");
  equal(media.peaks(samples, 0).length, 0, "zero buckets are empty");

  check(Math.abs(media.rms([1, -1, 1, -1]) - 1) < 1e-6, "rms of a full square wave is 1");
  equal(media.rms([]), 0, "rms of nothing is 0");

  equal([...media.downmix([1, 0, 0.5, 0.5], 2)], [0.5, 0.5], "stereo folds to mono");
  equal([...media.downmix([1, 0.5], 1)], [1, 0.5], "mono downmix is a copy");

  const luma = [0.1, 0.12, 0.11, 0.85, 0.84, 0.1];
  equal(media.meanAbsDiff(luma).length, 5, "one difference per frame boundary");
  equal(media.sceneCuts(luma, 0.2), [3, 5], "scene cuts match the Rust implementation");
  equal(media.sceneCuts(luma, 2), [], "a high threshold sees no cut");

  const segments = media.timelineSegments(luma, { fps: 2 });
  equal(segments.length, 3, "three segments from two cuts");
  equal(segments[1].startFrame, 3, "the second segment starts at the cut");
  equal(segments[1].start, 1.5, "frames convert to seconds");

  const buffer = media.toTransferable(new Float32Array([1, 2, 3]));
  check(buffer instanceof ArrayBuffer && buffer.byteLength === 12, "a transferable buffer is a copy with the right size");
  equal([...media.fromTransferable(buffer)], [1, 2, 3], "the buffer round-trips");
}

/* ---------- engine: the mirror backend and the ray batch ---------- */
{
  // In Node there is no DOM and no `/avante/…` asset, so the runtime must land
  // on the deterministic JavaScript mirror rather than throwing.
  const engine = await barrel.createEngine({ seed: 1, tier: "high" });
  equal(engine.backend, "js", "with no wearable module the engine falls back to the mirror");

  engine.spawnTarget(0, 1.65, -8, 0.5);
  const batch = engine.raycastBatch([{ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }], 60);
  equal(batch.length, 2, "one result per direction");
  check(batch[0] && batch[0].t > 0, "the batch finds the target ahead");
  equal(batch[1], null, "the batch reports a miss behind");
  equal(engine.raycastBatch([], 60), [], "an empty batch is empty, not undefined");

  engine.advance(1 / 60, { forward: 1 });
  check(engine.state().ticks > 0, "the batched read did not disturb the world");

  // The mirror counts like the module does, so a profiler HUD works on either.
  const stats = engine.stats();
  check(stats !== null, "the mirror reports stats rather than nothing");
  equal(stats.shapes, 1, "the mirror counts the spawned shape");
  check(stats.queries >= 2, `the mirror counted the batch queries (saw ${stats.queries})`);
  equal(stats.broadphase, false, "the mirror has no broadphase");

  engine.dispose();
  equal(engine.backend, "disposed", "dispose really drops the world");
  equal(engine.stats(), null, "a disposed engine has no stats");
}

/* ---------- core: visibility and reduced motion ---------- */
{
  equal(core.prefersReducedMotion(), false, "no matchMedia means no reduced-motion preference");

  const listeners = new Map();
  const doc = {
    visibilityState: "visible",
    addEventListener: (name, handler) => listeners.set(name, handler),
    removeEventListener: (name) => listeners.delete(name),
  };

  let pending = null;
  const scheduler = core.createScheduler({
    mode: "active",
    now: () => 0,
    frame: (callback) => {
      pending = callback;
      return 1;
    },
    cancel: () => {
      pending = null;
    },
  });
  scheduler.start(() => {});

  const off = core.bindVisibility(scheduler, doc);
  check(listeners.has("visibilitychange"), "visibility changes are observed");
  doc.visibilityState = "hidden";
  listeners.get("visibilitychange")();
  check(!scheduler.running && pending === null, "a hidden tab stops ticking");
  doc.visibilityState = "visible";
  listeners.get("visibilitychange")();
  check(scheduler.running, "showing the tab resumes the loop");
  off();
  check(!listeners.has("visibilitychange"), "unbinding removes the listener");
  scheduler.stop();
}

/* ---------- render: contrast is measured, not assumed ---------- */
{
  check(Math.abs(render.contrastRatio("#000000", "#ffffff") - 21) < 0.01, "black on white is the maximum ratio");
  equal(render.contrastRatio("nope", "#ffffff"), null, "an invalid colour has no ratio");
  check(render.luminance("#ffffff") > 0.99, "white is the brightest luminance");

  for (const surface of ["ink", "panel", "raised"]) {
    for (const foreground of ["text", "muted", "accent", "warning"]) {
      const ratio = render.contrastRatio(render.UI_TOKENS[foreground], render.UI_TOKENS[surface]);
      check(
        render.meetsContrast(render.UI_TOKENS[foreground], render.UI_TOKENS[surface]),
        `${foreground} on ${surface} must clear the ${render.CONTRAST.normal}:1 AA floor (it is ${ratio?.toFixed(2)})`,
      );
    }
  }
  check(render.meetsContrast(render.UI_TOKENS.muted, render.UI_TOKENS.ink, { size: "large" }), "large text uses the 3:1 floor");
}

/* ---------- core: mode changes are announced, no-ops are not ---------- */
{
  const changes = [];
  const scheduler = core.createScheduler({
    mode: "active",
    now: () => 0,
    frame: () => 1,
    cancel: () => {},
    onIdle: (info) => changes.push(["idle", info.ticks]),
    onActive: (info) => changes.push(["active", info.ticks]),
  });

  equal(scheduler.setMode("idle"), "idle", "setMode returns the mode it switched to");
  equal(changes.length, 1, "one transition, one hook");
  equal(changes[0][0], "idle", "the idle hook names its mode");
  check(typeof changes[0][1] === "number", "the hook receives the tick count");
  scheduler.setMode("idle");
  equal(changes.length, 1, "setting the same mode again fires nothing");
  scheduler.setMode("active");
  equal(changes.length, 2, "switching back fires the active hook");
  equal(scheduler.setMode("nonsense"), "active", "an unknown mode is ignored");
}

/* ---------- core: the page lifecycle, not just visibility ---------- */
{
  const listeners = new Map();
  let resumed = 0;
  const doc = {
    visibilityState: "visible",
    addEventListener: (name, handler) => listeners.set(name, handler),
    removeEventListener: (name) => listeners.delete(name),
  };

  let pending = null;
  const scheduler = core.createScheduler({
    mode: "active",
    now: () => 0,
    frame: (callback) => {
      pending = callback;
      return 1;
    },
    cancel: () => {
      pending = null;
    },
  });
  scheduler.start(() => {});

  const off = core.bindVisibility(scheduler, doc, { onResume: () => (resumed += 1) });
  for (const name of ["visibilitychange", "pagehide", "pageshow", "freeze", "resume"]) {
    check(listeners.has(name), `the visibility binder listens for ${name}`);
  }

  listeners.get("pagehide")();
  check(!scheduler.running, "navigating away stops the loop");
  listeners.get("pageshow")();
  check(scheduler.running && resumed === 1, "a restored page resumes and reports it");

  listeners.get("freeze")();
  check(!scheduler.running, "a frozen tab stops the loop");
  listeners.get("resume")();
  check(resumed === 2, "thawing reports a resume");

  off();
  equal(listeners.size, 0, "unbinding removes every lifecycle listener");
  scheduler.stop();
}

/* ---------- render: presets keep their own resolution band ---------- */
{
  equal(render.adaptResolution(0.85, { frameMs: 8, preset: "high" }), 0.85, "a preset's scale is the ceiling");
  equal(render.adaptResolution(0.85, { frameMs: 99, preset: "high" }), 0.79, "a slow frame steps down inside the band");
  equal(render.adaptResolution(0.4, { frameMs: 99, preset: "psx" }), 0.34, "psx steps down from its own scale");
  equal(render.adaptResolution(0.2, { frameMs: 99, preset: "psx" }), 0.2, "psx bottoms out at half its scale");
  equal(render.adaptResolution(1, { frameMs: 99 }), 0.94, "without a preset the band is 0.35..1");

  for (const [id, colour] of Object.entries(render.PRESET_BADGE)) {
    check(render.meetsContrast(colour, render.UI_TOKENS.ink), `${id} badge must clear AA on ink`);
    check(render.meetsContrast(colour, render.UI_TOKENS.panel), `${id} badge must clear AA on panel`);
  }
}

/* ---------- async-io: one telemetry write per frame ---------- */
{
  class FakeSocket {
    static last = null;
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      FakeSocket.last = this;
    }
    send(payload) {
      this.sent.push(payload);
    }
    close() {
      this.readyState = 3;
      this.onclose?.({});
    }
  }

  const socket = io.createTelemetrySocket({ url: "ws://batch.test", WebSocketImpl: FakeSocket, coalesce: true });
  socket.open();
  const wire = FakeSocket.last;
  wire.readyState = 1;
  wire.onopen();

  equal(socket.send({ tick: 1 }), true, "a coalesced send is accepted");
  equal(socket.send({ tick: 2 }), true, "a second frame is accepted");
  equal(wire.sent.length, 0, "nothing is written before the flush");

  await new Promise((resolve) => setTimeout(resolve, 40));
  equal(wire.sent.length, 1, "two frames become one write");
  equal(JSON.parse(wire.sent[0]), [{ tick: 1 }, { tick: 2 }], "the batch is an ordered JSON array");

  socket.send({ tick: 3 });
  equal(socket.flush(), 1, "flush forces the batch out early");
  equal(JSON.parse(wire.sent[1]), [{ tick: 3 }], "the forced batch holds the last frame");
  socket.close();
}

/* ---------- the committed raw module, driven through its ABI ---------- */
{
  const { readFileSync } = await import("node:fs");
  const bytes = readFileSync(new URL("../public/avante/avante_engine.wasm", import.meta.url));
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const api = instance.exports;

  // The count comes from the SDK's own `STATE` table rather than from a
  // literal typed here: a float added on one side and not the other is a wrong
  // eye height in a browser, and this is the place the two sides meet.
  const { STATE } = await import(`${SDK}/engine.js`);
  equal(api.av_state_len(), Object.keys(STATE).length, "the committed module reports the twenty-float state block");
  api.av_init(7);
  const id = api.av_spawn_target(0, 1.65, -8, 0.5);

  const t = api.av_query(0, 1.65, 0, 0, 0, -1, 60);
  check(t > 0 && t < 60, `av_query answers from an explicit origin (got ${t})`);
  equal(api.av_last_hit(), id, "av_query reports the spawned target");
  equal(api.av_last_hit_target(), 1, "av_query reports a target hit");
  equal(api.av_query(0, 1.65, 0, 0, 0, 1, 60), -1, "a query behind the player misses");
  equal(api.av_query(0, 1.65, 0, 0, 0, -1, 60), t, "a repeated query is stable, which the batch path relies on");
  equal(api.av_query(0, 1.65, 0, 0, 0, -1, 60), t, "the reused candidate buffer does not change the answer");

  // The stats block is an ABI of its own: six floats in a documented order.
  equal(api.av_stats_len(), 6, "the raw module publishes six stats floats");
  const pointer = api.av_stats();
  const stats = new Float32Array(api.memory.buffer, pointer, api.av_stats_len());
  equal(stats[3], 1, "the module indexes the one spawned shape");
  check(stats[0] >= 3, `every query was counted (saw ${stats[0]})`);
  check(stats[1] >= 1, "the narrow phase saw at least one candidate");
  equal(stats[5], 0, "a single shape takes the linear path, not the grid");

  // The sector generator lives in the module as well as in `procgen.js`: a
  // physics probe and the terrain the renderer drew have to be the same integer.
  equal(api.av_height(7, 0, 0), procgen.heightCm(7, 0, 0), "av_height agrees with the JavaScript twin");
  equal(api.av_height(7, 64, 64), procgen.heightCm(7, 64, 64), "av_height agrees away from the origin");
  const reference = procgen.sectorPlan(7, 0, 0, 0);
  equal(api.av_sector_digest(7, 0, 0, 0) >>> 0, reference.digest, "av_sector_digest names the sector the SDK generates");
  equal(
    api.av_sector_digest(0, -3, -2, 0) >>> 0,
    procgen.sectorPlan(0, -3, -2, 0).digest,
    "a digest above 2^31 comes back unsigned once masked",
  );
  check((api.av_sector_digest(7, 1, 0, 0) >>> 0) !== reference.digest, "a neighbouring sector has its own digest");
  equal(api.av_sector_len(), 12, "the module publishes a twelve-float sector block");
  equal(api.av_biome(7, 0, 0), procgen.BIOMES.indexOf(reference.biome), "av_biome names the biome without a plan");

  // Two hundred pseudo-random sectors: one pinned digest proves the arithmetic
  // for one seed, not for every seed a world will be streamed from.
  let disagreements = 0;
  for (let index = 0; index < 200; index += 1) {
    const seed = Math.imul(index, 0x9e3779b1) >>> 0;
    const sx = (index % 7) - 3;
    const sy = (Math.floor(index / 7) % 5) - 2;
    // `>>> 0`: a wasm i32 result is signed in JavaScript, and half the digest
    // space is negative until it is masked. The SDK masks for the same reason.
    if ((api.av_sector_digest(seed, sx, sy, 0) >>> 0) !== procgen.sectorPlan(seed, sx, sy, 0).digest) disagreements += 1;
    if (api.av_height(seed, sx * 64 + 32, sy * 64 + 32) !== procgen.heightCm(seed, sx * 64 + 32, sy * 64 + 32)) disagreements += 1;
  }
  equal(disagreements, 0, "200 sectors and 200 heights agree between the module and the twin");
  const sectorView = new Float32Array(api.memory.buffer, api.av_sector(7, 0, 0, 0), api.av_sector_len());
  equal(
    [...sectorView],
    [
      reference.originM[0], reference.originM[1], reference.height.minCm, reference.height.maxCm,
      reference.height.meanCm, reference.temperatureC, reference.humidity,
      procgen.BIOMES.indexOf(reference.biome), reference.landmarks.length, reference.props.length,
      reference.height.samples, reference.lod,
    ],
    "the sector block matches the plan field for field",
  );

  // The same block, asked for by world position rather than by sector index.
  const fromPoint = [...new Float32Array(api.memory.buffer, api.av_sector_at(7, 70.5, 5.0, 0), api.av_sector_len())];
  const fromSector = [...new Float32Array(api.memory.buffer, api.av_sector(7, 1, 0, 0), api.av_sector_len())];
  equal(fromPoint, fromSector, "av_sector_at answers for the sector a point is in");
  equal(
    fromPoint[0],
    64,
    "the block still reports the sector origin, not the point",
  );

  // A summary a HUD logs has to survive the trip out: a NaN in the block would
  // print as null and nobody would notice until the screenshot.
  const summary = {
    originM: [sectorView[0], sectorView[1]],
    minCm: sectorView[2],
    maxCm: sectorView[3],
    meanCm: sectorView[4],
    temperatureC: sectorView[5],
    humidity: sectorView[6],
    biome: sectorView[7],
    landmarks: sectorView[8],
    props: sectorView[9],
    samples: sectorView[10],
    lod: sectorView[11],
  };
  equal(JSON.parse(JSON.stringify(summary)), summary, "the summary survives a JSON round trip");
  check(
    Object.values(summary).flat().every(Number.isFinite),
    "every value in the summary is a finite number, so nothing logs as null",
  );
}

/* ---------- the mirror and the module, given the same world ---------- */
{
  // The floats cannot be compared bit for bit: the mirror runs f64, the module
  // f32, and the last digit of a position is the difference between them. The
  // counters are integers, though — the same ticks, the same shots, the same
  // hits — and this is the one place both implementations are asked the same
  // question, so a rule that lives on only one side fails here instead of in a
  // browser.
  const bytes = readFileSync(new URL("../public/avante/avante_engine.wasm", import.meta.url));
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const api = instance.exports;
  api.av_init(11);
  // The target sits at the walker's resting eye — its radius above the ground
  // plane — because a walking body sinks to that height over the walk below,
  // and a shot from the resting eye must be a clean hit on both sides rather
  // than a hit that depends on how far gravity has taken the body.
  api.av_spawn_target(0, 0.35, -8, 0.5);
  api.av_spawn_target(3, 1.4, -10, 0.5);
  api.av_spawn_box(2, 0, -6, 4, 2, -5);

  const { STATE } = await import(`${SDK}/engine.js`);
  const readModule = () => {
    const view = new Float32Array(api.memory.buffer, api.av_state(), api.av_state_len());
    const out = {};
    for (const [name, index] of Object.entries(STATE)) out[name] = view[index];
    return out;
  };

  const mirror = await barrel.createEngine({ seed: 11, tier: "high" });
  equal(mirror.backend, "js", "the parity engine runs on the mirror in Node");
  mirror.spawnTarget(0, 0.35, -8, 0.5);
  mirror.spawnTarget(3, 1.4, -10, 0.5);
  mirror.spawnBox({ x: 2, y: 0, z: -6 }, { x: 4, y: 2, z: -5 });

  // Forty walking frames at exactly one fixed step each: the accumulator is
  // exact on both sides (the frame's dt equals the step), so the tick counts
  // have to be the same integer, not approximately the same float.
  for (let frame = 0; frame < 40; frame += 1) {
    api.av_advance(1 / 120, 1, 0, 0, 0, 0, 4);
    mirror.advance(1 / 120, { forward: 1 });
  }
  equal(readModule().ticks, mirror.state().ticks, "the module and the mirror count the same ticks for the same script");

  // Forty flat-ground frames sink a grounded walker from eye height on both
  // sides by the same gravity rule, and the shot is asked from eye height on
  // both sides: `setDriving(false)` restores each walker to the same 1.65, and
  // each side's ray origin is read from its own state rather than hard-coded,
  // so the two implementations are always asked the same question. Without the
  // reset the module fired from eye height while the mirror fired from wherever
  // the walk had sunk to, and the same question got two different answers —
  // and without keeping the shot at eye height both sides miss, which turns
  // the hit, headshot and standing checks into zeros compared with zeros.
  api.av_set_driving(0);
  mirror.setDriving(false);

  // Two shots down one line, each from its own side's resting player: both
  // sides must fire, hit and headshot the same way, or the arena would answer
  // differently by backend.
  api.av_ray(0, readModule().py, readModule().pz, 0, 0, -1, 60);
  api.av_ray(0, readModule().py, readModule().pz, 0, 0, -1, 60);
  mirror.fire({ x: 0, y: 0, z: -1 }, 60);
  mirror.fire({ x: 0, y: 0, z: -1 }, 60);
  const afterShots = { module: readModule(), mirror: mirror.state() };
  equal(afterShots.mirror.fired, afterShots.module.fired, "the same shots are counted once on each side");
  equal(afterShots.mirror.hits, afterShots.module.hits, "the same target hits are counted once on each side");
  equal(afterShots.mirror.headshots, afterShots.module.headshots, "the same headshots are counted on both sides");
  equal(afterShots.mirror.alive, afterShots.module.alive, "the same targets are left standing on both sides");

  // Brake from rest in gear: the floor is reverse on both sides, not zero, and
  // the two speeds agree to within the f32 rounding the module is allowed.
  api.av_set_driving(1);
  mirror.setDriving(true);
  for (let frame = 0; frame < 60; frame += 1) {
    api.av_advance(1 / 120, 0, 0, 0, 1, 0, 4);
    mirror.advance(1 / 120, { brake: 1 });
  }
  const afterReverse = { module: readModule(), mirror: mirror.state() };
  check(afterReverse.module.speed < -0.05 && afterReverse.mirror.speed < -0.05, "brake from rest is a reverse on both sides, not a stall at zero");
  check(
    Math.abs(afterReverse.module.speed - afterReverse.mirror.speed) < 0.05,
    "the mirror's reverse speed tracks the module's through f32",
  );

  // The cartridge is where a HUD reads the gear's direction from.
  const moduleCartridge = JSON.parse(
    new TextDecoder().decode(new Uint8Array(api.memory.buffer, api.av_json(), api.av_json_len())),
  );
  equal(mirror.cartridge().car.reverse, true, "the mirror's cartridge says reverse");
  equal(moduleCartridge.car.reverse, true, "the module's cartridge says reverse too");
  check(
    Math.abs(mirror.cartridge().car.heading - moduleCartridge.car.heading) < 0.01,
    "the headings agree with no steering input",
  );
  mirror.dispose();
}

/* ---------- the manifest publishes the cartridge shape ---------- */
{
  // `sync-avante --write` publishes the scene format beside the ABI, so a
  // consumer can validate a cartridge without importing the engine. This is
  // where the published shape is held against the shape the mirror answers.
  const manifest = JSON.parse(readFileSync(new URL("../avante.manifest.json", import.meta.url), "utf8"));
  const engine = await barrel.createEngine({ seed: 3, tier: "high" });
  const cartridge = engine.cartridge();
  equal(cartridge.format, manifest.cartridge.format, "the manifest names the cartridge format the mirror writes");
  equal(cartridge.roots, manifest.cartridge.roots, "the manifest publishes the cartridge's roots");
  equal(Object.keys(cartridge.car).sort(), [...manifest.cartridge.car].sort(), "the manifest publishes the car's fields");
  equal(Object.keys(cartridge.counters).sort(), [...manifest.cartridge.counters].sort(), "the manifest publishes the counters' fields");
  engine.dispose();
}

/* ---------- Rust and JavaScript parity checks ---------- */

/* Stable labels, so a missing cargo skips exactly the Rust golden labels and
   a real Rust mismatch still fails one named check. */
const RUST_LABEL = Object.freeze({
  procgenDigest: "the Rust generator produces the SDK's sector digest",
  procgenBiome: "both generators name the same biome",
  procgenEnvelope: "the height envelope agrees",
  procgenClimate: "the climate agrees",
  procgenCounts: "the landmark and prop counts agree",
  procgenHeights: "every Rust height sample is the JavaScript one",
  procgenBiomeIndex: "the biome index agrees",
  procgenNearest: "both sides find the same nearest prop",
  procgenAabbsCount: "both sides box every prop in the pinned sector",
  procgenAabbsBox: "every prop box agrees to the millimetre",
  procgenDistribution: "the patch's biome distribution agrees",
  mediaPeakCount: "both sides produce one peak per bucket",
  mediaPeaks: "peaks agree with Rust",
  mediaRms: "rms agrees with Rust",
  mediaFoldCount: "both sides fold to the same frame count",
  mediaDownmix: "downmix agrees with Rust",
  mediaCuts: "scene cuts agree with Rust",
});
const RUST_PROCGEN_LABELS = Object.freeze([
  RUST_LABEL.procgenDigest,
  RUST_LABEL.procgenBiome,
  RUST_LABEL.procgenEnvelope,
  RUST_LABEL.procgenClimate,
  RUST_LABEL.procgenCounts,
  RUST_LABEL.procgenHeights,
  RUST_LABEL.procgenBiomeIndex,
  RUST_LABEL.procgenNearest,
  RUST_LABEL.procgenAabbsCount,
  RUST_LABEL.procgenAabbsBox,
  RUST_LABEL.procgenDistribution,
]);
const RUST_MEDIA_LABELS = Object.freeze([
  RUST_LABEL.mediaPeakCount,
  RUST_LABEL.mediaPeaks,
  RUST_LABEL.mediaRms,
  RUST_LABEL.mediaFoldCount,
  RUST_LABEL.mediaDownmix,
  RUST_LABEL.mediaCuts,
]);
const skipBlock = (blockLabels, reason) => {
  for (const label of blockLabels) skip(label, reason);
};
const failBlock = (blockLabels, reason) => {
  for (const label of blockLabels) {
    checks += 1;
    labels.push(label);
    problems.push(`${label} — ${reason}`);
  }
};

/* ---------- Rust and JavaScript procedural worlds, compared ---------- */
{
  const { execFileSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const root = fileURLToPath(new URL("..", import.meta.url));

  if (!hasCargo) {
    skipBlock(RUST_PROCGEN_LABELS, CARGO_SKIP_REASON);
  } else {
    let rust = null;
    let failure = "";
    try {
      const output = execFileSync(
        "cargo",
        ["run", "--quiet", "-p", "avante-engine", "--example", "procgen_dump"],
        { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 120000 },
      );
      rust = JSON.parse(output.trim());
    } catch (error) {
      failure = String(error?.message || error).split("\n")[0];
    }

    if (!rust) {
      failBlock(RUST_PROCGEN_LABELS, `cargo procgen_dump could not run: ${failure || "no JSON output"}`);
    } else {
      const plan = procgen.sectorPlan(7, 0, 0, 0);
      equal(rust.sector.digest, plan.digest, RUST_LABEL.procgenDigest);
      equal(rust.sector.biome, plan.biome, RUST_LABEL.procgenBiome);
      equal(
        [rust.sector.minCm, rust.sector.maxCm, rust.sector.meanCm],
        [plan.height.minCm, plan.height.maxCm, plan.height.meanCm],
        RUST_LABEL.procgenEnvelope,
      );
      equal(
        [rust.sector.temperatureC, rust.sector.humidity],
        [plan.temperatureC, plan.humidity],
        RUST_LABEL.procgenClimate,
      );
      equal(
        [rust.sector.landmarks, rust.sector.props],
        [plan.landmarks.length, plan.props.length],
        RUST_LABEL.procgenCounts,
      );
      equal(
        rust.heights.map(([, , cm]) => cm),
        rust.heights.map(([x, z]) => procgen.heightCm(7, Math.fround(x), Math.fround(z))),
        RUST_LABEL.procgenHeights,
      );
      equal(rust.sector.biomeIndex, procgen.BIOMES.indexOf(plan.biome), RUST_LABEL.procgenBiomeIndex);
      equal(
        rust.sector.nearest,
        (() => {
          const near = procgen.nearestProp(7, 0, 0, 0, 16, 16);
          return near ? [near[0], near[1].x, near[1].z] : null;
        })(),
        RUST_LABEL.procgenNearest,
      );
      const rustPlan = procgen.sectorPlan(424242, 0, 0, 0);
      equal(rust.aabbs.length, rustPlan.props.length, RUST_LABEL.procgenAabbsCount);
      check(
        rust.aabbs.every((box, index) => {
          const [min, max] = procgen.propAabb(rustPlan.props[index]);
          const expected = [min[0], min[1], min[2], max[0], max[1], max[2]];
          return expected.every((value, slot) => Math.abs(value - box[slot]) <= 0.002);
        }),
        RUST_LABEL.procgenAabbsBox,
      );
      equal(
        rust.counts,
        procgen.BIOMES.map((biome) => {
          let sectors = 0;
          for (let sy = -4; sy <= 4; sy += 1) {
            for (let sx = -4; sx <= 4; sx += 1) if (procgen.biomeAt(9719, sx, sy) === biome) sectors += 1;
          }
          return sectors;
        }),
        RUST_LABEL.procgenDistribution,
      );
    }
  }
}

/* ---------- Rust and JavaScript media maths, compared ---------- */
{
  const { execFileSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const root = fileURLToPath(new URL("..", import.meta.url));

  if (!hasCargo) {
    skipBlock(RUST_MEDIA_LABELS, CARGO_SKIP_REASON);
  } else {
    let rust = null;
    let failure = "";
    try {
      const output = execFileSync(
        "cargo",
        ["run", "--quiet", "-p", "avante-runtime", "--example", "media_dump"],
        { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 120000 },
      );
      rust = JSON.parse(output.trim());
    } catch (error) {
      failure = String(error?.message || error).split("\n")[0];
    }

    if (!rust) {
      failBlock(RUST_MEDIA_LABELS, `cargo media_dump could not run: ${failure || "no JSON output"}`);
    } else {
      // The same formulas `crates/avante-runtime/examples/media_dump.rs` uses.
      const samples = Array.from({ length: 64 }, (_, index) => ((((index * 37 + 11) % 101) - 50) / 50));
      const luma = Array.from({ length: 48 }, (_, index) => (Math.floor(index / 16) % 2 === 0 ? 0.2 : 0.9));
      const near = (a, b) => Math.abs(a - b) <= 1e-4;

      const jsPeaks = [...media.peaks(samples, 8)];
      equal(jsPeaks.length, rust.peaks.length, RUST_LABEL.mediaPeakCount);
      check(
        jsPeaks.every((value, index) => near(value, rust.peaks[index])),
        RUST_LABEL.mediaPeaks,
        `js ${jsPeaks.join(",")} vs rust ${rust.peaks.join(",")}`,
      );
      check(
        near(media.rms(samples), rust.rms),
        RUST_LABEL.mediaRms,
        `js ${media.rms(samples)} vs rust ${rust.rms}`,
      );

      const jsFold = [...media.downmix(samples, 2)];
      equal(jsFold.length, rust.downmix.length, RUST_LABEL.mediaFoldCount);
      check(jsFold.every((value, index) => near(value, rust.downmix[index])), RUST_LABEL.mediaDownmix);

      equal(media.sceneCuts(luma, 0.2), rust.cuts.map(Number), RUST_LABEL.mediaCuts);
    }
  }
}

/* ---------- render: the plane cache ---------- */
{
  const matrix = Array.from({ length: 16 }, (_, index) => (index % 5) * 0.25);
  const planes = render.frustumPlanes(matrix);
  equal(planes.length, 6, "a matrix produces six planes");
  check(render.frustumPlanes(matrix) === planes, "the same matrix reuses its planes");
  const moved = matrix.map((value) => value + 1);
  check(render.frustumPlanes(moved) !== planes, "a changed matrix recomputes");
  equal(render.frustumPlanes([]).length, 0, "a missing matrix produces no planes");

  equal(render.presetBadge("high"), render.PRESET_BADGE.high, "a known preset gets its badge colour");
  equal(render.presetBadge("cinematic"), render.UI_TOKENS.muted, "an unknown preset falls back to muted");
}

/* ---------- facade: one tier change per cooldown ---------- */
{
  let clock = 5000;
  const engine = { tier: "high", setTier(next) { this.tier = next; } };
  const governor = facade.createGovernor(engine, {
    patience: 2,
    cooldown: 2000,
    scale: 0.85,
    now: () => clock,
  });

  for (let index = 0; index < 40; index += 1) governor.measure(16);
  check(!governor.overBudget, "warm-up frames are not judged");

  let changes = 0;
  for (let index = 0; index < 10; index += 1) {
    clock += 100;
    const before = engine.tier;
    governor.measure(40);
    if (engine.tier !== before) changes += 1;
  }
  equal(changes, 1, "the cooldown allows one demotion and holds the rest");
  check(governor.motion === "full" || governor.motion === "reduced", "the governor reports a motion preference");
  governor.reset();
  equal(governor.scale, 0.85, "reset returns to the preset's own scale");
}

/* ---------- facade: a long comfortable run undoes one demotion ---------- */
{
  let clock = 0;
  const engine = { tier: "high", setTier(next) { this.tier = next; } };
  const governor = facade.createGovernor(engine, {
    patience: 2,
    cooldown: 100,
    promoteAfter: 3,
    scale: 0.85,
    now: () => clock,
  });

  for (let index = 0; index < 40; index += 1) governor.measure(16);

  for (let index = 0; index < 5; index += 1) {
    clock += 50;
    governor.measure(60);
  }
  equal(engine.tier, "performance", "a sustained overrun demotes one tier");

  // Every tier change restarts the warm-up window, so recovery is a long run of
  // comfortable frames after a fresh 40-sample warm-up — never a single lurch.
  for (let index = 0; index < 25; index += 1) {
    clock += 50;
    governor.measure(6);
  }
  equal(engine.tier, "performance", "warm-up frames do not promote on their own");

  for (let index = 0; index < 30; index += 1) {
    clock += 50;
    governor.measure(6);
  }
  equal(engine.tier, "high", "a comfortable run undoes the demotion");

  for (let index = 0; index < 60; index += 1) {
    clock += 50;
    governor.measure(6);
  }
  equal(engine.tier, "high", "the governor never promotes past the starting tier");
}

/* ---------- procgen: a world that is a number ---------- */
{
  equal(procgen.mix32(0xffff_ffff), 1734902346, "mix32 of all ones is its documented word");
  equal(procgen.mix32(-1), procgen.mix32(0xffff_ffff), "a negative input is the same word as its unsigned form");
  check(procgen.mix32(1) !== procgen.mix32(2), "neighbouring inputs do not collide");
  equal(procgen.hash2(7, 3, -4, 9), procgen.hash2(7, 3, -4, 9), "a coordinate hash is stable");
  check(procgen.hash2(7, 3, -4, 9) !== procgen.hash2(7, 3, -4, 10), "the salt changes the word");
  check(procgen.hash2(7, 3, -4) !== procgen.hash2(8, 3, -4), "the seed changes the word");
  check(procgen.hashUnit(7, 1, 2) >= 0 && procgen.hashUnit(7, 1, 2) < 1, "hashUnit stays in [0, 1)");

  equal(procgen.sectorKey(3, -4), "3,-4", "a sector key is sx,sy");
  equal(procgen.parseSectorKey("3,-4"), { sx: 3, sy: -4 }, "a sector key round-trips");
  equal(procgen.parseSectorKey("nope"), null, "an unparsable key is null, not a guess");
  equal(procgen.sectorOf(-1, -65), { sx: -1, sy: -2 }, "sectorOf floors into the negative sectors");

  const plan = procgen.sectorPlan(7, 0, 0, 0);
  const again = procgen.sectorPlan(7, 0, 0, 0);
  equal(plan.digest, again.digest, "the same seed and sector give the same digest");
  equal(plan.digest, 1238538846, "the digest is pinned: an algorithm change is a visible decision");
  equal(plan.biome, "toxic", "the sector's biome is pinned too");
  equal(plan.originM, [0, 0], "the origin is the sector's corner");
  check(procgen.BIOMES.includes(plan.biome), "the biome is one of the declared biomes");
  check(plan.temperatureC > -20 && plan.temperatureC < 40, `temperature is plausible (${plan.temperatureC})`);
  equal(plan.props.length, procgen.scatter(7, 0, 0, 0).length, "the plan carries the sector's scatter");
  check(plan.props.every((prop) => procgen.BIOME_PROPS[plan.biome].includes(prop.asset)), "every prop comes from the biome's palette");
  check(plan.props.every((prop) => prop.scaleQ8 >= 128 && prop.scaleQ8 <= 512), "every prop scale is inside 0.5x..2.0x");
  check(plan.landmarks.length <= 2, "a sector holds at most two landmarks");
  const S = procgen.SECTOR_M;
  check(plan.landmarks.every((mark) => mark.x >= 0 && mark.x < S && mark.z >= 0 && mark.z < S), "every landmark is inside its sector");
  check(plan.landmarks.every((mark) => mark.yCm === procgen.heightCm(7, mark.x, mark.z)), "every landmark sits on the terrain, not above it");

  const half = procgen.scatter(7, 0, 0, 1);
  equal(half.length, Math.ceil(plan.props.length / 2), "LOD 1 keeps every other prop");
  equal(procgen.scatter(7, 0, 0, 2).length, 0, "LOD 2 keeps no scatter");

  let sawDifferentBiome = false;
  for (let sy = 0; sy < 8; sy += 1) for (let sx = 0; sx < 8; sx += 1) {
    const biome = procgen.biomeAt(7, sx, sy);
    if (!procgen.BIOMES.includes(biome)) problems.push(`biomeAt(${sx},${sy}) returned ${biome}`);
    if (biome !== plan.biome) sawDifferentBiome = true;
  }
  check(sawDifferentBiome, "the biome varies across a patch of sectors");

  const heights = [];
  for (let x = -200; x <= 200; x += 37) for (let z = -200; z <= 200; z += 41) heights.push(procgen.heightCm(7, x, z));
  check(heights.every((cm) => Number.isInteger(cm) && cm >= 0 && cm <= procgen.HEIGHT_CM), "every height is an integer inside 0..HEIGHT_CM");
  equal(procgen.heightCm(7, 0, 0), 438, "the height at the origin is pinned");
  const across = Math.abs(procgen.heightCm(7, 63.9, 63.9) - procgen.heightCm(7, 64.1, 64.1));
  check(across <= 120, `terrain is continuous across a sector border (jumped ${across} cm)`);
  equal(procgen.heightM(7, 0, 0), 4.38, "the metre helper is the centimetre value over 100");

  equal([0, 50, 96, 97, 288, 289, 704, 705].map(procgen.lodFor), [0, 0, 0, 1, 1, 2, 2, 3], "lodFor steps at each documented distance");
  equal([0, 1, 2, 3, 9].map(procgen.lodRadius), [1, 2, 4, 6, 6], "lodRadius clamps to the last ring");

  const cold = procgen.planStream({ camera: { x: 0, z: 0 }, budget: 3 });
  equal(cold.centre, { sx: 0, sy: 0 }, "the stream centres on the camera's sector");
  equal(cold.load.length, 3, "the budget caps what starts this frame");
  check(cold.deferred > 0, "the sectors held back are reported, not silently dropped");
  check(!cold.load.some((entry) => entry.reason === "predictive"), "a still camera pre-loads nothing ahead of it");

  const moving = procgen.planStream({ camera: { x: 0, z: 0 }, velocity: { x: 32, z: 0 }, loaded: ["0,0"], budget: 4 });
  equal(moving.load[0].reason, "predictive", "the sector ahead of the velocity vector is requested first");
  check(moving.load[0].sx > 0, `prefetch leads the camera (sx ${moving.load[0].sx})`);
  check(!moving.load.some((entry) => entry.key === "0,0"), "an already resident sector is not requested again");
  equal(moving.evict, [], "nothing is evicted while everything is still inside a ring");

  const pending = new Set([moving.load[0].key]);
  check(procgen.planStream({ camera: { x: 0, z: 0 }, velocity: { x: 32, z: 0 }, pending, budget: 4 }).load.every((entry) => !pending.has(entry.key)), "a pending sector is not requested twice");

  const far = procgen.planStream({ camera: { x: 0, z: 0 }, loaded: ["0,0", "40,40", "bad"], evictBudget: 2 });
  equal(far.evict, ["bad", "40,40"], "eviction drops unparsable keys first, then the farthest");

  const blind = procgen.planStream({ camera: { x: Number.NaN, z: 0 } });
  equal([blind.centre, blind.load.length], [null, 0], "a camera with no position plans nothing instead of throwing");
}

/* ---------- assets: one fetch per digest, inside a frame budget ---------- */
{
  const digestA = "a".repeat(64);
  const digestB = "b".repeat(64);
  const entry = (id, digest, extra = {}) => ({ id, url: `https://cdn.test/${id}.glb`, kind: "model", bytes: 10, digest, ...extra });
  const valid = assets.validateCatalog({
    format: "avante.assets",
    version: 1,
    license: "CC0-1.0",
    entries: [entry("flora.conifer", digestA), entry("rock.moss", digestA), entry("rock.basalt", digestB)],
  });
  check(valid.ok, `a valid catalogue is accepted: ${valid.errors.join("; ")}`);
  equal(valid.byId.size, 3, "the validator indexes every entry by id");

  const rejected = assets.validateCatalog({
    format: "avante.asset",
    version: 2,
    license: "AllRightsReserved",
    entries: [entry("Bad Id", "nope", { url: "file:///x", kind: "mesh", bytes: 0 }), entry("Bad Id", digestA)],
  });
  check(!rejected.ok, "a broken catalogue is rejected");
  check(rejected.errors.length >= 8, `every problem is reported at once (${rejected.errors.length})`);
  check(!assets.validateCatalog(null).ok, "a null catalogue is rejected");
  check(!assets.validateCatalog({ format: "avante.assets", version: 1, license: "CC0-1.0", entries: [] }).ok, "an empty catalogue is rejected");

  const loads = [];
  const pool = assets.createAssetPool({
    load: async (asset) => {
      loads.push(asset.id);
      return { bytes: asset.bytes };
    },
    budget: { perFrame: 2, maxConcurrent: 1 },
  });
  equal(pool.use(valid), 3, "the pool adopts the catalogue");
  const missing = pool.request("missing.asset").promise;
  equal(missing instanceof Promise, true, "an unknown id still returns a promise");
  equal(await missing.then(() => "resolved", (error) => error.message), "unknown asset missing.asset", "an unknown id rejects with its name");
  equal(pool.entry("nope.asset"), null, "an unknown id has no entry");

  const first = pool.request("flora.conifer");
  const shared = pool.request("rock.moss", { priority: 5 });
  const firstPump = pool.pump();
  equal([firstPump.started, firstPump.bytes, firstPump.queued], [1, 10, 0], "one load starts inside a budget of two and a cap of one");
  check(firstPump.elapsedMs >= 0, "the pump reports the time it spent");
  equal(loads, ["flora.conifer"], "two ids that share a digest make one fetch");
  equal(await first.promise, await shared.promise, "the shared request resolves to the same asset");
  equal(pool.stats().deduped, 1, "the reuse is counted as a dedupe");

  const low = pool.request("rock.basalt", { priority: 1 });
  pool.pump();
  await low.promise;
  equal(pool.stats().cached, 2, "two digests are cached");
  equal(pool.stats().hits, 0, "a fresh load is not a cache hit");
  const hit = pool.request("rock.basalt");
  equal(pool.stats().hits, 1, "a settled asset is a cache hit");
  await hit.promise;

  pool.dispose();

  const slowLoads = [];
  const ordered = assets.createAssetPool({
    load: async (asset) => {
      slowLoads.push(asset.id);
      return asset.id;
    },
    budget: { perFrame: 1 },
  });
  ordered.use(valid);
  const cancelme = ordered.request("flora.conifer", { priority: 1 });
  const urgent = ordered.request("rock.basalt", { priority: 9 });
  equal(cancelme.cancel(), true, "a queued request can be cancelled");
  equal(cancelme.cancel(), false, "a cancelled request cannot be cancelled twice");
  equal(await cancelme.promise.then(() => "resolved", (error) => error.name), "AbortError", "cancelling settles the queued promise");
  ordered.pump();
  equal(slowLoads, ["rock.basalt"], "the cancelled load never ran and priority decided the rest");
  await urgent.promise;
  ordered.dispose();

  const failing = assets.createAssetPool({
    load: async () => {
      throw new Error("pack unreachable");
    },
  });
  failing.use(valid);
  const offline = failing.request("flora.conifer");
  failing.pump();
  const fallback = await offline.promise;
  check(fallback.procedural === true && fallback.kind === "model", "an unreachable pack falls back to a procedural descriptor");
  equal(fallback.tags, [], "the fallback has the entry's (empty) tags");
  equal(failing.stats().failures, 0, "a fallback is not counted as a failure");
  failing.dispose();

  const strict = assets.createAssetPool({
    load: async () => {
      throw new Error("pack unreachable");
    },
    fallback: false,
  });
  strict.use(valid);
  const strictRequest = strict.request("rock.moss");
  strict.pump();
  let strictError = null;
  await strictRequest.promise.catch((error) => {
    strictError = error.message;
  });
  equal(strictError, "pack unreachable", "with fallback disabled the real error surfaces");
  equal(strict.stats().failed, 1, "a strict failure is counted");
  strict.dispose();

  const evicting = assets.createAssetPool({
    load: async (asset) => asset.id,
    cacheBudgetBytes: 15,
  });
  evicting.use(valid);
  const one = evicting.request("flora.conifer");
  evicting.pump();
  await one.promise;
  equal(evicting.release("flora.conifer"), false, "an idle asset under the cache budget is kept");
  const two = evicting.request("rock.basalt");
  evicting.pump();
  await two.promise;
  equal(evicting.release("flora.conifer"), true, "an idle asset over the cache budget is evicted");
  equal(evicting.stats().cached, 1, "eviction really removed the slot");
  evicting.dispose();

  const seeded = assets.createAssetPool({ load: async (asset) => asset.id });
  seeded.use(valid);
  const waiting = seeded.request("flora.conifer");
  equal(seeded.seed("flora.conifer", "from-memory"), true, "a slot can be seeded with bytes already in hand");
  equal(await waiting.promise, "from-memory", "the queued request resolves from the seeded slot");
  equal(seeded.stats().queued, 0, "seeding removes the queued ticket");
  seeded.dispose();

  const disposing = assets.createAssetPool({ load: async (asset) => asset.id });
  disposing.use(valid);
  const doomed = disposing.request("rock.moss");
  disposing.dispose();
  equal(await doomed.promise.then(() => "resolved", (error) => error.name), "AbortError", "disposing settles queued requests");
}

/* ---------- procgen: cache, mesh, async plans and the HUD line ---------- */
{
  const cache = procgen.createSectorCache({ limit: 2 });
  const first = cache.get(7, 0, 0);
  check(cache.get(7, 0, 0) === first, "a resident sector is handed back as the same object");
  equal(cache.size, 1, "two reads of one sector are one entry");
  cache.get(7, 1, 0);
  cache.get(7, 2, 0);
  equal(cache.size, 2, "the cache never exceeds its limit");
  check(!cache.has(7, 0, 0), "the least recently used sector is the one evicted");
  equal(cache.get(7, 0, 0).digest, first.digest, "an evicted sector regenerates identically");
  check(Object.isFrozen(first), "a cached plan is frozen so a renderer cannot corrupt the cache");
  cache.clear();
  equal(cache.size, 0, "clear empties the cache");

  const plan = procgen.sectorPlan(7, 0, 0, 0);
  const mesh = procgen.buildSectorMesh(plan, { stride: 4 });
  equal(mesh.positions.length, 25 * 3, "a stride of four is five vertices a side");
  equal(mesh.indices.length, 16 * 6, "two triangles per cell, three indices each");
  equal([mesh.vertices, mesh.triangles], [25, 32], "the counts agree with the buffers");
  equal([mesh.positions[0], mesh.positions[2]], [0, 0], "the mesh starts on the sector's corner");
  check(Math.abs(mesh.positions[1] - procgen.heightCm(7, 0, 0) / 100) < 1e-6, "the first vertex sits on the terrain");
  check(Math.abs(mesh.positions[73] - procgen.heightCm(7, 64, 64) / 100) < 1e-6, "the last vertex is the far corner at the same height as the function");
  equal(mesh.positions[74], 64, "the last vertex is a full sector out in z");
  check(mesh.indices.every((index) => index < mesh.vertices), "every index addresses a real vertex");
  equal(procgen.buildSectorMesh(plan, { stride: 0 }).stride, 1, "a stride below one is clamped, not a division by zero");

  // The mesh can be sampled through the module. A counting sampler proves the
  // path is really taken, and the heights prove it is still the same terrain.
  let sampled = 0;
  const heights = procgen.sectorMeshHeights(plan, {
    stride: 3,
    sample: (x, z) => {
      sampled += 1;
      return procgen.heightCm(7, x, z);
    },
  });
  equal(heights.length, 16, "a stride of three is four vertices a side");
  equal(sampled, 16, "every vertex is asked for exactly once");
  equal(heights[0], procgen.heightCm(7, 0, 0), "the first height is the corner's");
  equal(heights[15], procgen.heightCm(7, 64, 64), "the last height is the far corner's");
  const viaModule = procgen.buildSectorMesh(plan, { stride: 3, sample: (x, z) => procgen.heightCm(7, x, z) });
  const viaTwin = procgen.buildSectorMesh(plan, { stride: 3 });
  equal([...viaModule.positions], [...viaTwin.positions], "a sampled mesh is the same mesh");
  check(procgen.buildSectorMesh(plan, { stride: 3 }) === viaTwin, "the sampled mesh did not poison the cache");

  // The same boxes the Rust grid indexes, built in the browser.
  const boxes = procgen.indexSectorProps(plan);
  equal(boxes.length, plan.props.length, "every prop gets a box");
  equal(boxes[0].index, 0, "the boxes keep plan order");
  check(
    boxes.every((box) => box.min[0] < box.max[0] && box.min[1] < box.max[1] && box.min[2] < box.max[2]),
    "every box has a positive extent",
  );
  const bigBox = procgen.propAabb({ ...plan.props[0], scaleQ8: 512 });
  const smallBox = procgen.propAabb({ ...plan.props[0], scaleQ8: 128 });
  check(bigBox[1][0] - bigBox[0][0] > smallBox[1][0] - smallBox[0][0], "a bigger prop has a bigger footprint");

  // A coarse LOD keeps a subset of the scatter, in plan order; a UI that maps a
  // box index back to a prop index has to keep working at every LOD.
  const coarsePlan = procgen.sectorPlan(424242, 0, 0, 1);
  const coarseBoxes = procgen.indexSectorProps(coarsePlan);
  equal(
    coarseBoxes.map((box) => box.index),
    coarsePlan.props.map((_, index) => index),
    "the boxes keep plan order at LOD 1",
  );
  check(
    coarsePlan.props.length < procgen.sectorPlan(424242, 0, 0, 0).props.length,
    "LOD 1 keeps less scatter than LOD 0",
  );

  // The sweep is the box-overlap filter the Rust grid applies, not a radius.
  const sweptBoxes = procgen.queryProps(plan, [0, 0, 0], [64, 64, 64]);
  const sweptByHand = plan.props
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate }) => {
      const [min, max] = procgen.propAabb(candidate);
      return min[0] <= 64 && max[0] >= 0 && min[2] <= 64 && max[2] >= 0;
    })
    .map(({ index }) => index);
  equal(sweptBoxes, sweptByHand, "queryProps is exactly the box overlap");
  equal(procgen.propAt(plan, 1000, 1000), null, "a point outside the scatter picks nothing");
  check(
    plan.props.every((candidate) => {
      const picked = procgen.propAt(plan, candidate.x, candidate.z);
      const [min, max] = procgen.propAabb(picked);
      return candidate.x >= min[0] && candidate.x <= max[0] && candidate.z >= min[2] && candidate.z <= max[2];
    }),
    "picking a prop's own centre lands in a box that covers it",
  );

  // The nearest prop is arithmetic, not a scan a caller has to reimplement.
  const nearest = procgen.nearestProp(7, 0, 0, 0, 16, 16);
  equal(nearest[0], 0, "the nearest prop reports its index in the plan");
  equal([nearest[1].x, nearest[1].z], [18, 25], "the nearest prop is the one under the point");
  equal(procgen.nearestProp(7, 0, 0, 2, 16, 16), null, "a sector with no scatter has no nearest prop");

  equal(
    procgen.describeStreamPlan(procgen.planStream({ camera: { x: 0, z: 0 }, budget: 2 })),
    "2 load / 0 evict / 169 resident / 167 deferred",
    "the HUD line reports load, evict, resident and deferred",
  );
  equal(procgen.describeStreamPlan(procgen.planStream({ camera: { x: Number.NaN, z: 0 } })), "no camera", "a plan with no camera says so");

  const asyncPlan = await procgen.sectorPlanAsync(7, 0, 0, 0, { yieldTo: () => Promise.resolve() });
  equal(asyncPlan.digest, plan.digest, "the async plan is exactly the sync plan");
}

/* ---------- render: instancing batches ---------- */
{
  const plan = procgen.sectorPlan(7, 0, 0, 0);
  const everything = render.batchInstances(plan.props);
  equal(everything.visible, plan.props.length, "without a frustum every prop is drawn");
  equal(everything.culled, 0, "nothing is culled without planes");
  check(everything.batches.size <= 4, "props collapse into the biome's palette of batches");
  check([...everything.batches.values()].every((batch) => batch.length > 0), "no batch is empty");

  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const culled = render.batchInstances(plan.props, { planes: render.frustumPlanes(identity) });
  equal(culled.visible + culled.culled, plan.props.length, "every prop is either drawn or culled, never both");
  const none = render.batchInstances([], { planes: render.frustumPlanes(identity) });
  equal([none.visible, none.batches.size], [0, 0], "no props means no batches");
}

/* ---------- assets: deadline budget, latency, credits ---------- */
{
  let clock = 0;
  const digest = "c".repeat(64);
  const catalogue = assets.validateCatalog({
    format: "avante.assets",
    version: 1,
    license: "CC0-1.0",
    entries: [
      { id: "flora.conifer", url: "https://cdn.test/conifer.glb", kind: "model", bytes: 10, digest, attribution: "Kenney (CC0)" },
      { id: "flora.fern", url: "https://cdn.test/fern.glb", kind: "model", bytes: 10, digest, attribution: "Kenney (CC0)" },
    ],
  });
  check(catalogue.ok, `attribution is accepted: ${catalogue.errors.join("; ")}`);
  check(!assets.validateCatalog({
    format: "avante.assets", version: 1, license: "CC0-1.0",
    entries: [{ id: "x.y", url: "https://x/y", kind: "model", bytes: 1, digest, attribution: 7 }],
  }).ok, "a non-string attribution is rejected");

  const pool = assets.createAssetPool({
    load: async (entry) => {
      clock += 5;
      return entry.id;
    },
    budget: { perFrame: 5 },
    now: () => clock,
  });
  pool.use(catalogue);
  const conifer = pool.request("flora.conifer");
  pool.request("flora.fern");
  const pumped = pool.pump({ deadlineMs: 1 });
  equal(pumped.started, 1, "the wall-clock budget stops the second load in the same frame");
  equal(pumped.elapsedMs, 5, "the frame reports what it spent");
  await conifer.promise;
  equal(pool.stats().latency.p50, 5, "the load duration is measured, not guessed");
  equal(pool.stats().latency.samples, 1, "one load, one sample");
  equal(pool.credits().length, 1, "a shared digest is credited once, not once per id");
  equal(pool.credits()[0].attribution, "Kenney (CC0)", "the credit line comes from the catalogue");
  equal(pool.credits()[0].url, "https://cdn.test/conifer.glb", "a credit names the file it is owed for");
  pool.dispose();
}

/* ---------- facade: streaming pressure reaches the governor ---------- */
{
  const engine = { tier: "high", setTier(next) { this.tier = next; } };
  const governor = facade.createGovernor(engine, { patience: 3, cooldown: 0, now: () => 0 });
  const calm = governor.observeStream({ deferred: 1, queued: 2, budget: 4 });
  check(!calm.crowded && calm.pressure === 0, "a small backlog is not pressure");
  const crowded = governor.observeStream({ deferred: 40, queued: 0, budget: 4 });
  check(crowded.crowded && crowded.pressure === 2, "a backlog past twice the budget is pressure");
  equal(governor.observeStream({ deferred: 0, queued: 20, budget: 4 }).pressure, 4, "a deep request queue is pressure too");
  equal(governor.observeStream({ deferred: 0, queued: 3, budget: 4 }).pressure, 3, "one calm frame relieves one unit");
  governor.reset();
  equal(governor.observeStream({}).pressure, 0, "reset clears the pressure, not just the frame counter");
}

/* ---------- procgen: the height sampler and the stream commit ---------- */
{
  const sampler = procgen.createHeightSampler(7, { limit: 2 });
  equal(sampler.cm(0, 0), procgen.heightCm(7, 0, 0), "the sampler starts from the same function");
  equal(sampler.size, 1, "one metre, one entry");
  equal(sampler.cm(0.9, 0.2), procgen.heightCm(7, 0, 0), "a sub-metre position quantises to its metre");
  equal(sampler.size, 1, "and reuses that entry");
  equal(sampler.m(4, 4), procgen.heightCm(7, 4, 4) / 100, "the metre helper divides the cached centimetres");
  sampler.cm(9, 9);
  sampler.cm(20, 20);
  equal(sampler.size, 2, "the sampler respects its limit");
  equal(sampler.cm(2, 2), procgen.heightCm(7, 2, 2), "an evicted point recomputes identically");
  sampler.clear();
  equal(sampler.size, 0, "clear empties the sampler");

  const plan = procgen.planStream({ camera: { x: 0, z: 0 }, loaded: ["0,0"], budget: 3 });
  const before = new Set(["0,0"]);
  const committed = procgen.commitStream(plan, before);
  equal(committed.added, 3, "the plan's loads enter the resident set");
  equal(committed.size, 4, "the sector that was already resident is kept");
  equal(before.size, 1, "the caller's set is never mutated");
  const twice = procgen.commitStream(plan, committed.resident);
  equal([twice.added, twice.evicted], [0, 0], "committing the same plan twice changes nothing");
  const pruned = procgen.commitStream({ load: [], evict: ["0,0", "missing"] }, committed.resident);
  equal([pruned.evicted, pruned.size], [1, 3], "eviction removes only what is actually resident");
}

/* ---------- render: draw order and reduced motion ---------- */
{
  const props = [
    { asset: "a", x: 30, z: 0, yCm: 0, scaleQ8: 256, yawMilli: 0 },
    { asset: "a", x: 5, z: 0, yCm: 0, scaleQ8: 256, yawMilli: 0 },
    { asset: "a", x: 12, z: 0, yCm: 0, scaleQ8: 256, yawMilli: 0 },
  ];
  const sorted = render.batchInstances(props, { origin: { x: 0, z: 0 } }).batches.get("a").map((prop) => prop.x);
  equal(sorted, [5, 12, 30], "a batch is sorted front-to-back from the camera");
  const kept = render.batchInstances(props).batches.get("a").map((prop) => prop.x);
  equal(kept, [30, 5, 12], "without an origin the caller's order is kept");

  equal(render.adaptResolution(1, { frameMs: 40, motion: "reduced" }), 0.97, "reduced motion halves the resolution step");
  equal(render.adaptResolution(1, { frameMs: 40 }), 0.94, "full motion keeps the whole step");
  equal(render.adaptResolution(0.5, { frameMs: 8, motion: "reduced" }), 0.53, "reduced motion climbs at half speed too");
}

/* ---------- facade: one pace call carries the backlog ---------- */
{
  const bare = await facade.createAvante({ tier: "high", govern: false });
  equal(bare.governor, null, "a facade without a governor says so");
  equal(bare.pace(16), null, "pace without a governor is a no-op, not a throw");
  bare.dispose();

  const engine = { tier: "high", setTier(next) { this.tier = next; } };
  const governor = facade.createGovernor(engine, { patience: 3, cooldown: 0, now: () => 0 });
  for (let index = 0; index < 45; index += 1) governor.measure(16);
  equal(engine.tier, "high", "comfortable frames never demote on their own");
  for (let index = 0; index < 3; index += 1) {
    governor.measure(16);
    governor.observeStream({ deferred: 40, budget: 4 });
  }
  equal(engine.tier, "performance", "a sustained backlog demotes even while frames are comfortable");
}

/* ---------- a pinned seed, and the streaming controls around it ---------- */
{
  // The report's numbers are a regression pin: a generator tweak that shifts a
  // biome share is a world change, and this is where it shows up as a diff.
  const counts = new Map(procgen.BIOMES.map((biome) => [biome, 0]));
  for (let sy = -4; sy <= 4; sy += 1) {
    for (let sx = -4; sx <= 4; sx += 1) {
      const biome = procgen.biomeAt(9719, sx, sy);
      counts.set(biome, counts.get(biome) + 1);
    }
  }
  equal(
    procgen.BIOMES.map((biome) => counts.get(biome)),
    [16, 18, 13, 16, 10, 8],
    "seed 9719 on a 9x9 patch has the pinned biome distribution",
  );

  const plan = procgen.sectorPlan(7, 0, 0, 0);
  const mesh = procgen.buildSectorMesh(plan, { stride: 6 });
  check(procgen.buildSectorMesh(plan, { stride: 6 }) === mesh, "a re-drawn sector reuses its mesh buffers");
  check(procgen.buildSectorMesh(plan, { stride: 3 }) !== mesh, "a different stride is a different mesh");
  check(procgen.buildSectorMesh(procgen.sectorPlan(7, 1, 0, 0), { stride: 6 }) !== mesh, "a different sector is a different mesh");

  const far = { camera: { x: 0, z: 0 }, budget: 400 };
  const plain = procgen.planStream(far);
  const dense = procgen.planStream({ ...far, lodBias: -2 });
  const findLod = (stream, key) => stream.load.find((entry) => entry.key === key)?.lod;
  equal(findLod(plain, "-4,-4"), 2, "a mid-ring sector is LOD 2 by policy");
  equal(findLod(dense, "-4,-4"), 0, "a negative lodBias increases detail without touching the policy");
  equal(findLod(procgen.planStream({ ...far, lodBias: 9 }), "0,0"), 3, "bias is clamped at the far end too");

  const engine = { tier: "high", setTier(next) { this.tier = next; } };
  const governor = facade.createGovernor(engine, { patience: 3, cooldown: 0, now: () => 0 });
  governor.observeStream({ deferred: 40, budget: 4 });
  equal(governor.streamPressure, 2, "the governor exposes the pressure that caused the demotion");

  const props = [
    { asset: "a", x: 30, z: 0, yCm: 0, scaleQ8: 256, yawMilli: 0 },
    { asset: "a", x: 5, z: 0, yCm: 0, scaleQ8: 256, yawMilli: 0 },
  ];
  const still = render.batchInstances(props, { origin: { x: 0, z: 0 }, motion: "reduced" }).batches.get("a");
  equal(still.map((prop) => prop.x), [30, 5], "reduced motion skips the front-to-back reorder");

  const uncredited = assets.validateCatalog({
    format: "avante.assets",
    version: 1,
    license: "CC-BY-4.0",
    entries: [{ id: "x.y", url: "https://x/y.glb", kind: "model", bytes: 4, digest: "d".repeat(64) }],
  });
  check(!uncredited.ok && uncredited.errors.some((error) => error.includes("CC-BY")), "CC-BY without an attribution is rejected, not warned about");
  check(assets.validateCatalog({
    format: "avante.assets", version: 1, license: "CC-BY-4.0",
    entries: [{ id: "x.y", url: "https://x/y.glb", kind: "model", bytes: 4, digest: "d".repeat(64), attribution: "Poly Haven" }],
  }).ok, "CC-BY with an attribution is accepted");
}

/* ---------- batching shortcuts that must not change results ---------- */
{
  const plan = procgen.sectorPlan(7, 0, 0, 0);
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const planes = render.frustumPlanes(identity);
  const full = render.batchInstances(plan.props, { planes });
  const still = render.batchInstances(plan.props, { planes, motion: "reduced" });
  equal([still.visible, still.culled], [full.visible, full.culled], "reduced motion changes the order, never what is drawn");
  check(full.culled > 0, "the identity frustum culls the far side of a sector");
  equal(full.visible + full.culled, plan.props.length, "the batch test and the per-instance test account for every prop exactly once");

  const firstMesh = procgen.buildSectorMesh(plan, { stride: 5 });
  const secondMesh = procgen.buildSectorMesh(procgen.sectorPlan(7, 1, 0, 0), { stride: 5 });
  check(firstMesh !== secondMesh, "two sectors have two meshes");
  check(procgen.buildSectorMesh(plan, { stride: 5 }) === firstMesh, "building a second sector does not evict the first");
  check(procgen.buildSectorMesh(procgen.sectorPlan(7, 1, 0, 0), { stride: 5 }) === secondMesh, "alternating between two sectors keeps both");

  const near = procgen.planStream({ camera: { x: 0, z: 0 }, budget: 4 });
  equal(near.load[0].fade, 1, "a near sector fades in fully");
  const wide = procgen.planStream({ camera: { x: 0, z: 0 }, budget: 400 });
  check(wide.load.every((entry) => entry.fade >= 0.15 && entry.fade <= 1), "every fade stays inside 0.15..1");
  check(new Set(wide.load.map((entry) => entry.fade)).size > 1, "fades differ by LOD");
}

/* ---------- credits a screen can render ---------- */
{
  const pool = assets.createAssetPool({ load: async (entry) => entry.id });
  pool.use(assets.validateCatalog({
    format: "avante.assets",
    version: 1,
    license: "CC0-1.0",
    entries: [{ id: "flora.conifer", url: "https://cdn.test/conifer.glb", kind: "model", bytes: 8, digest: "e".repeat(64), attribution: "Kenney (CC0)" }],
  }));
  pool.seed("flora.conifer", { id: "flora.conifer" });
  const block = pool.creditsBlock();
  equal(block.heading, "Asset credits", "the credits block has a default heading");
  equal(block.lines.length, 1, "one settled asset is one line");
  check(block.lines[0].includes("Kenney") && block.lines[0].includes("CC0-1.0"), "a credit line carries the attribution and the licence");
  check(block.lines[0].includes("https://cdn.test/conifer.glb"), "a credit line carries the source URL");
  equal(pool.creditsBlock({ heading: "Kit" }).heading, "Kit", "the heading is the caller's to set");
  pool.dispose();
}

/* ---------- ui-rune: the colourway record, counted before the inventory ---------- */
{
  const ui = await import(`${SDK}/ui-rune.js`);

  // Four capsules, each carrying three dark-ground and three paper channels
  // with real hex values, and an unknown or missing id resolving to the
  // default instead of undefined tokens. This sits before the check
  // inventory: the golden contract only counts the checks that have run so
  // far, and the springs section below the inventory is outside its count.
  equal(Object.keys(ui.COLORWAYS).length, 4, "four colourway capsules ship");
  equal(ui.COLORWAY_IDS.length, 4, "the capsule id list names four capsules");
  equal(ui.COLORWAY_IDS[0], "core", "the id list starts on the default capsule");
  for (const id of ["core", "volt-cobalt", "sunset-mint", "carbon-lime"]) {
    const capsule = ui.resolveColorway(id);
    check(
      capsule.accent.length === 3 &&
        capsule.paper.length === 3 &&
        [capsule.accent, capsule.paper].every((steps) =>
          steps.every((hex) => /^#[0-9a-f]{6}$/.test(hex)),
        ),
      `${capsule.label} carries three dark and three paper channels`,
    );
  }
  equal(ui.resolveColorway("gone"), ui.COLORWAYS.core, "an unknown capsule id resolves to the default");
  equal(ui.resolveColorway(undefined).id, ui.DEFAULT_COLORWAY, "a missing capsule id resolves to the default too");
}

/* ---------- the check inventory is a contract of its own ---------- */
{
  const golden = new URL("./sdk-checks.golden.json", import.meta.url);
  if (process.env.SMOKE_UPDATE === "1") {
    writeFileSync(golden, `${JSON.stringify({ checks, labels }, null, 2)}\n`);
    console.log(`smoke-sdk: recorded ${checks} checks in scripts/sdk-checks.golden.json`);
  } else {
    let recorded = null;
    try {
      recorded = JSON.parse(readFileSync(golden, "utf8"));
    } catch {
      recorded = null;
    }
    if (!recorded) {
      problems.push("scripts/sdk-checks.golden.json is missing; run SMOKE_UPDATE=1 npm run smoke:sdk");
    } else {
      const missing = recorded.labels.filter((label) => !labels.includes(label));
      const added = labels.filter((label) => !recorded.labels.includes(label));
      if (missing.length) problems.push(`${missing.length} check(s) disappeared since the golden file (first: ${missing[0]})`);
      if (added.length) problems.push(`${added.length} unrecorded check(s) (first: ${added[0]})`);
      if (recorded.checks !== checks) problems.push(`the check count moved from ${recorded.checks} to ${checks}`);
    }
  }
}

/* ---------- ui-rune: springs arrive, tokens are readable ---------- */
{
  const ui = await import(`${SDK}/ui-rune.js`);

  // A spring stepped at a fixed 120 Hz step must reach its target and settle;
  // one that creeps forever repaints forever.
  const spring = ui.createSpring({ preset: "SNAPPY", value: 0 });
  spring.set(100);
  let steps = 0;
  while (!spring.settled && steps < 600) {
    spring.step(1 / 120);
    steps += 1;
  }
  check(spring.settled, `a SNAPPY spring settles (reached ${spring.value.toFixed(3)} after ${steps} steps)`);
  equal(spring.value, 100, "a settled spring sits exactly on its target");
  check(steps < 120, `it settles inside a second (${steps} steps)`);

  // A stiff spring is faster than a gentle one, which is the whole difference.
  const count = (preset) => {
    const s = ui.createSpring({ preset, value: 0 });
    s.set(50);
    let n = 0;
    while (!s.settled && n < 600) {
      s.step(1 / 120);
      n += 1;
    }
    return n;
  };
  check(count("SNAPPY") < count("GENTLE"), "SNAPPY arrives before GENTLE");

  // Reduced motion must not travel at all.
  const reduced = ui.springFor("reduced", "SMOOTH");
  reduced.set(8);
  equal(reduced.value, 8, "a reduced-motion spring snaps to its target");
  equal(reduced.step(1 / 60), 8, "and keeps it when stepped");
  equal(ui.resolveMotion(true), "reduced", "resolveMotion names the reduced preference");

  check(ui.TOKENS.accent.startsWith("#"), "the token set carries a real colour");
  equal(ui.TOKENS.radii.pill, 999, "the pill radius is the token components expect");
  check(ui.SPRINGS.SNAPPY.stiffness > ui.SPRINGS.GENTLE.stiffness, "presets are ordered by stiffness");

  // The focus stack: Escape closes what opened last, and only that.
  const seen = [];
  const stack = ui.createFocusStack({ onChange: (state) => seen.push(state.depth) });
  stack.push("settings");
  stack.push("audio");
  equal(stack.depth, 2, "two layers are open");
  equal(stack.top, "audio", "the topmost layer is the one named last");
  equal(stack.handle({ key: "Escape" }), true, "Escape is consumed by an open layer");
  equal(stack.top, "settings", "Escape closed the top layer, not the first one");
  equal(stack.handle({ key: "Enter" }), false, "a key that is not Escape is left alone");
  equal(stack.pop("missing"), false, "closing a layer that is not open reports it");
  stack.clear();
  equal(stack.depth, 0, "clear empties the stack");
  check(seen.length >= 3, "every change was announced");
}

/* ---------- web: a selector wakes for its own key only ---------- */
{
  const web = await import(`${SDK}/web.js`);
  const store = core.createStore({ health: 100, ammo: 30, district: "neon" });
  const health = web.createSelector(store, (state) => state.health, { keys: ["health"] });

  const seen = [];
  const off = health.subscribe((value) => seen.push(value));
  equal(seen, [100], "subscribing delivers the current value once");

  store.set({ ammo: 29 });
  equal(seen.length, 1, "a change to another key does not wake the selector");
  store.set({ health: 90 });
  equal(seen, [100, 90], "a change to its own key does");
  store.set({ ammo: 28 });
  equal(seen.length, 2, "the selector stays quiet afterwards");
  off();
  store.set({ health: 1 });
  equal(seen.length, 2, "unsubscribing stops delivery");

  // A selector without a key list still filters by equality, so a store that
  // re-reports the same value cannot cause a render.
  const all = web.createSelector(store, (state) => state.district);
  const districts = [];
  const un = all.subscribe((value) => districts.push(value));
  store.set({ health: 2 });
  equal(districts.length, 1, "an unchanged derived value is not delivered");
  equal(all.refresh(), "neon", "refresh re-reads without a change");
  un();

  const regions = web.createDirtyRegions();
  regions.mark("hud");
  regions.mark("hud");
  regions.mark("minimap");
  equal(regions.size, 2, "marking the same region twice counts once");
  equal(regions.drain(), ["hud", "minimap"], "draining reports mark order");
  equal(regions.drain(), [], "a drained set is empty");
  check(web.isServer(), "node has no document, so isServer is true");

  const budget = web.createWriteBudget({ perFrame: 2, gapMs: 16, now: () => 0 });
  equal([budget.take(), budget.take(), budget.take()], [true, true, false], "the budget allows two writes a frame");

  let idle = 0;
  const cancel = web.onIdle(() => (idle += 1), { timeout: 5 });
  await new Promise((resolve) => setTimeout(resolve, 30));
  equal(idle, 1, "the timer fallback runs the idle work");
  cancel();
}

/* ---------- app: a host refuses what it was never taught ---------- */
{
  const app = await import(`${SDK}/app.js`);
  equal(app.detectPlatform({ document: {}, __TAURI__: {} }), "tauri", "the injected bridge means the shell");
  equal(app.detectPlatform({ document: {} }), "web", "a document without the bridge is a browser");
  equal(app.detectPlatform({ process: { versions: { node: "20" } } }), "node", "a node process is neither");
  equal(app.detectPlatform(null), "unknown", "no scope is unknown, not a guess");

  const host = app.createHost({ invoke: async (command) => `native:${command}` });
  host.command("open", async (path, { invoke }) => invoke("open", path));
  equal(await host.dispatch("open", "a.txt"), "native:open", "a command reaches the native invoke");

  let refused = null;
  await host.dispatch("close").catch((error) => {
    refused = error.name;
  });
  equal(refused, "UnknownCommandError", "an unregistered command fails with its own name");

  const events = [];
  const off = host.on("saved", (payload) => events.push(payload));
  equal(host.emit("saved", 1), 1, "the event reached one handler");
  off();
  equal(host.emit("saved", 2), 0, "an unsubscribed handler is not called");

  const cancellation = app.createCancellation();
  const already = app.createCancellation();
  already.cancel();
  let aborted = null;
  await host.dispatch("open", "b.txt", { cancellation: already }).catch((error) => {
    aborted = error.name;
  });
  equal(aborted, "AbortError", "a cancelled token refuses to start");
  equal(cancellation.cancel(), true, "the first cancel reports the change");
  equal(cancellation.cancel(), false, "the second does not");

  // The host is a router over the SDK's own bus, not a second bus: registering
  // a command does not count as an event, and the two namespaces cannot collide
  // when a command and an event share a name.
  equal(host.size, 1, "one command is registered, events are not commands");
  const crossed = [];
  host.on("open", (payload) => crossed.push(["event", payload]));
  let commandSaw = 0;
  host.command("open", (payload) => {
    commandSaw += 1;
    return `cmd:${payload}`;
  });
  equal(await host.dispatch("open", "x"), "cmd:x", "the command handler answered");
  equal(crossed, [], "dispatching a command never fires the event of the same name");
  equal(host.emit("open", "y"), 1, "the event reached its own handler only");
  equal(crossed, [["event", "y"]], "and the command did not run for it");
  equal(commandSaw, 1, "the command ran once, for the dispatch");
  equal(host.size, 1, "re-registering a command replaces it rather than stacking a second handler");
  host.command("boom", () => {});
  equal(host.size, 2, "a second name is a second command");

  // A handler that throws rejects the dispatch rather than escaping the bus.
  host.command("boom", () => {
    throw new Error("handler failed");
  });
  let threw = null;
  await host.dispatch("boom").catch((error) => {
    threw = error.message;
  });
  equal(threw, "handler failed", "a throwing command rejects its dispatch");

  // An async command is awaited, and its rejection is the dispatch's rejection.
  host.command("slow", async (value) => value * 2);
  equal(await host.dispatch("slow", 21), 42, "an async command resolves with its result");

  host.close();
  equal(host.emit("open", "z"), 0, "a closed host delivers no events");
  let afterClose = null;
  await host.dispatch("slow", 1).catch((error) => {
    afterClose = error.name;
  });
  equal(afterClose, "UnknownCommandError", "a closed bus has no commands left to route to");
}

/* ---------- report ---------- */

if (skipped > 0) {
  for (const reason of skipReasons) {
    console.log(`smoke-sdk — skipped ${skipped} Rust golden check(s): ${reason}`);
  }
}
const checked = checks - skipped;
if (problems.length) {
  console.error(
    `smoke-sdk — ${problems.length} of ${checks} checks failed (checked ${checked}, skipped ${skipped}, failed ${problems.length}):`,
  );
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(
  `smoke-sdk ok: checked ${checked}, skipped ${skipped}, failed 0 of ${checks} checks across core, async-io, ` +
    `render, physics-input, media-compute, procgen, assets, web, app, ui-rune`,
);
