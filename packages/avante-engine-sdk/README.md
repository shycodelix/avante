# Avante Engine SDK

The browser half of Avante Engine. The other half is Rust in
[`crates/avante-engine`](../../crates/avante-engine), compiled to a raw-ABI
WebAssembly module and committed as `public/avante/avante_engine.wasm`.

This package exists so that the engine can be lifted into a standalone
repository without untangling it from the site. It knows nothing about the
site: no copy, no framework, no `next/*`, no personal lore.

## What it contains

| File | Role |
| --- | --- |
| `src/engine.js` | The runtime: `createEngine`, the WebAssembly backend, the deterministic JavaScript mirror, `STATE`, `TIERS`. |
| `src/facade.js` | Device tier detection (`detectTier`), the frame governor (`createGovernor`), and `createAvante` — the entry point a surface should use. |
| `src/core.js` | `createStore` (reports changed keys), `validateManifest` (no schema dependency), `createScheduler` (`active` frame loop vs `idle` dirty-only loop). |
| `src/async-io.js` | `createCommandBus`, `createTaskScheduler` (priority + queued-task cancellation), `chunkBuffer`/`readInChunks`, `createTelemetrySocket` (jittered backoff), `createWorkerPool`. |
| `src/render.js` | `detectBackend` (WebGPU → WebGL2 → WebGL → 2D), `resolutionScale`/`pixelSize`, `adaptResolution`, `frustumPlanes`/`sphereInFrustum`, `PRESETS` including `psx`. |
| `src/physics-input.js` | `createSpatialHash` broadphase, `sweepRay`, `cm360`/`sensitivityFor`/`convertSensitivity`, `normalizeMove`, `createRoomPhysics` (fixed 120 Hz prop simulation with impulses, spring mounts and sleeping) and `LOOK_SENSITIVITY`. |
| `src/media-compute.js` | `peaks`, `rms`, `downmix`, `meanAbsDiff`, `sceneCuts`, `timelineSegments`, `toTransferable` — mirrors `avante_runtime::media`. Plus `scoreWindow` (the same score as clipfarm's Rust scorer, attributed to hook/pacing/clarity/retention), `captionLines`/`withoutFillers`, `SAFE_ZONES`/`captionBox`, `reframeCrops` (crops, never scales) and `mapPool`. |
| `src/web.js` | `createSelector` (a subscription wakes for its own key), `createDirtyRegions`, `onIdle`, `createWriteBudget`, `isServer`. |
| `src/app.js` | `detectPlatform`, `createCancellation`, `createHost` (commands and events routed over the same `createCommandBus`, so it is a namespace on the bus rather than a second one). |
| `src/ui-rune.js` | `SPRINGS`/`createSpring`/`springStep`, `TOKENS`, `createFocusStack`, `resolveMotion` — Rune-shaped primitives, no Rune crates. |
| `src/index.js` | Barrel export over all of the above. |

## Moving from the single-file imports

Nothing has to be rewritten at once: each old path keeps working and each new
module is additive.

| Old import | New import | Why |
| --- | --- | --- |
| `../lib/avante/engine` | `@shy/avante-engine-sdk/engine` | same file; the entry point now has a name and types |
| `../lib/avante/facade` | `@shy/avante-engine-sdk/facade` | unchanged behaviour, `pace()` now reports `{ tier, label, scale, motion }` |
| — | `@shy/avante-engine-sdk/core` | store, manifest validation, active/idle scheduler |
| — | `@shy/avante-engine-sdk/async-io` | bus, task scheduler, chunked IO, socket, workers |
| — | `@shy/avante-engine-sdk/render` | backend ladder, resolution, culling, contrast |
| — | `@shy/avante-engine-sdk/physics-input` | broadphase, swept rays, cm/360, room prop physics |
| — | `@shy/avante-engine-sdk/media-compute` | peaks, loudness, scene cuts, clip scoring, captions, framing, bounded pool |

Every module is dependency-free and browser-guarded: no `window`, `document`,
`navigator` or `WebSocket` is touched until a function is called, and each one
degrades (no WebSocket → status `unavailable`, no Worker → inline task) instead
of throwing. That is what lets `npm run smoke:sdk` import and exercise all of
them in Node.

## Use

```js
import { createAvante } from "@shy/avante-engine-sdk";

const engine = await createAvante({ seed: 0x4a17 });
engine.spawnTarget(0, 1.5, -8, 0.45);
engine.advance(dt, { forward: 1 });
const hit = engine.fire({ x: 0, y: 0, z: -1 }, 40);
engine.dispose(); // on unmount, always
```

`createAvante` judges the device with `detectTier()` (`ultra` / `high` /
`performance` / `potato`), hands back the engine, and attaches a governor. Feed
it frame durations and it demotes the tier when the budget is missed:

```js
const change = engine.pace(frameMs); // null, or { tier, label }
```

## Artifacts

Two modules are built, and they are not interchangeable. Since R-123 the raw
module is the deployed artifact; the bindings pair is an opt-in source feature
(not served under `/avante/pkg/`, and `createEngine({ bindings: true })` is the
explicit way to try it).

| Path | Built with | Imports | Used as |
| --- | --- | --- | --- |
| `public/avante/avante_engine.wasm` | `cargo build` (no features), then `wasm-opt -Oz --enable-bulk-memory --enable-nontrapping-float-to-int` | none | only rung: instantiated with `{}`, read through typed views |
| `public/avante/pkg/avante_engine_bg.wasm` + `pkg/avante_engine.js` | `cargo build --features bindings`, `wasm-bindgen --target web`, same wasm-opt pass | 2 (`__wbindgen_*`) | opt-in first rung: `Avante` class, typed arguments |

`scripts/build-avante.sh` builds both, copies the raw one before the bindings
build overwrites the target path, generates the glue, runs Binaryen 134 over
both, and stamps the pair. The `bindings` feature is what keeps the wasm-bindgen
imports out of the raw module; without it the raw artifact could not be
instantiated with an empty import object, and the fallback chain would be a lie.

`scripts/smoke-avante.mjs` instantiates the generated glue in Node and drives a
world (spawn, fire, uncounted query, respawn, throttle, state, cartridge, free),
so glue/module drift fails a check instead of a canvas.

## The contract that must not drift

`STATE` in `src/engine.js` is the layout of the float block `av_state` returns,
and the export list in `crates/avante-engine/src/abi.rs` is the call surface.
Both sides must change together. `npm run check:avante` at the site root guards
the committed module: wasm magic, the export set, the stamp digest and the size
budget.

Memory rules, briefly:

- One `Float32Array` view over `av_state()` per read; never allocate per frame
  if a value can be read from the same view.
- `av_json` hands back a pointer and a length into linear memory. Decode it, do
  not retain it: the next spawn may move the buffer.
- `Transferable` snapshots are for workers; the main-thread path is synchronous.

## Extraction checklist (to a standalone proprietary repo)

1. Copy `crates/avante-engine/` and this package (`packages/avante-engine-sdk/`).
2. Move the built modules to whatever the new host serves, and change three
   constants in `src/engine.js`: `WASM_URL`, `GLUE_URL` and `GLUE_WASM`.
   Nothing else in the SDK knows a URL.
3. Copy the build command out of the site's `scripts/build-avante.sh`: `cargo
   build --release --target wasm32-unknown-unknown`, copy the `.wasm`, write the
   `build.json` stamp. The site's `public/` path is the only site-specific part.
4. Copy `scripts/check-avante.mjs` (adjust the paths in its three constants) so
   the new repo can prove its module matches its source.
5. The SDK has no runtime dependencies. If the new repo targets a bundler, keep
   `"sideEffects": false` — the runtime is pure.
6. Licensing: the Rust crate and this SDK are proprietary. The site's
   `public/avante/` copy is a build artifact; treat it as one, and keep the
   source of truth in the crate.

## Fallback behaviour

`createEngine` never throws. If WebAssembly is unavailable, blocked by policy,
or the module is missing, it constructs the JavaScript `Mirror`, which answers
every documented call with the same maths over the same `STATE` shape. A game
therefore always boots; `engine.backend` tells the HUD which one it got.

## Media compute

`media-compute` is the one place a clip is scored, captioned and framed, on both
sides of the boundary. Clipfarm's Rust scorer
(`crates/clipfarm-core/src/analyze.rs`) and `crates/avante-engine/src/media.rs`
share its table with `scoreWindow` here, term for term, and all three pin the
same golden vector in their tests.

| Term | Signal | Points | When |
| --- | --- | --- | --- |
| `platform-length` | retention | +9 | window is 18–52 s |
| `dense-speech` | pacing | +8 | ≥72 % of the window is speech |
| `loose-speech` | pacing | −6 | <40 % of the window is speech |
| `high-energy` | pacing | +5 | peak loudness above −24 dBFS |
| `opens-with-question` | hook | +6 | a `?` in the first 8 s |
| `niche-keywords` | hook | +3 each (max 3) | niche words spoken |
| `reaction` | hook | +5 | `haha`/`laugh`/`applause`/`crowd` |
| `strong-opening` | hook | +4 | opens with `never`/`nobody`/`the truth`/`how`/`why`/`actually` |
| `built-cuts` | pacing | +5 | both edges land within 0.24 s of a cut point (`snapToCut`) |
| `speech-pace` | pacing | +5 | 2.2–5.2 words per second |
| `profile-cadence` | pacing | +4 | window ≤ 1.25 × the profile's `cut_every` |
| `over-ceiling` | retention | −8 | longer than the profile's ceiling |

The base is **28**. `total` is the sum clamped to 0–100; `hook`, `pacing` and
`retention` are that window's points for one signal spread onto 0–100 (50 means
no term for it fired); `clarity` is the mean word confidence, or `null` when the
transcript kept none, and never moves the total.

Scoring a batch: build `clipContext({ words, speech })` once and pass it as
`context` (or call `scoreWindows(windows, { words, speech })`), which reads the
transcript once instead of once per candidate.

Captions: `captionLines` breaks the window's words into timed lines inside
`captionBox`, and `captionSrt` prints them with the clip's start as zero.

```js
const lines = captionLines(words, { start: 71.4, end: 89.9 });
// "1\n00:00:00,000 --> 00:00:02,180\nthe first line of the clip\n\n2\n..."
const srt = captionSrt(lines, 71.4);
```

Crops only: `reframeCrops` returns rectangles inside the source, never a scale,
so an exported clip keeps the pixels it was shot at.

`docs/MEDIA.md` is the longer version.

## Timer adapter

`timer.js` exposes the whole vendored ISC `d3-timer` 3.0.2 part at pin
`9791611274aa7ab05f2a1015b27e4a0aa7181284` without copying vendor code into
MIT source. `nowMs()` reads the clock; `startTimer(callback, delay, time)`
schedules one real timer and rejects invalid callbacks, negative/non-finite
delays and non-finite start times instead of coercing them.
