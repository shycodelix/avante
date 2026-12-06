# Avante Engine

Standalone extraction of the Avante Engine from `shycodelix-site`, pinned to commit `222f4e4177b4ff134b53d48bfc2c18de0cd0831c`.

The Rust core lives in `crates/avante-engine`; the browser SDK is in `packages/avante-engine-sdk`. The checked-in WebAssembly artifacts are in `public/avante/`.

## Build and test

The root Cargo workspace exposes `avante-engine` as a native Rust library and owns
its lockfile and release profile. Install Node.js and Rust, then prepare the
WebAssembly target and matching binding generator:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130
cargo test --workspace --locked
cargo check --locked -p avante-engine --target wasm32-unknown-unknown --features bindings
npm run build
npm test
```

`npm run build` compiles both the raw ABI WASM module and the wasm-bindgen module,
regenerates `public/avante/build.json`, and verifies the artifacts. `npm test` runs
the locked Rust tests, artifact/ABI checks, and the headless WASM smoke test. CI also
checks the wasm-bindgen target and runs the native query benchmark.

To repeat the collision/raycast scaling measurements locally, run:

```sh
cargo bench --locked -p avante-engine --bench queries
```

The benchmark reports median query time at 16, 128, 1,024 and 4,096 shapes per
kind (targets plus boxes for raycasts, walls for body steps), including ray misses
and body steps with and without contact. It establishes the current linear-query
baseline without selecting a broad-phase design.

The raw module is the JavaScript runtime's fallback; the bindings module and
generated glue provide the typed `Avante` class. Keep the SDK's `STATE` layout and
Rust ABI in sync.

## The async runtime (`crates/avante-runtime`)

`avante-engine` is the deterministic world: one fixed step, no clock, no I/O.
Everything *around* a frame — asset streaming, background media work, telemetry
sockets, cancellation on unmount — belongs to `avante-runtime`, which is written
once and compiled for two schedulers:

| Target | Tasks | Timers | Blocking work |
| --- | --- | --- | --- |
| native | tokio's work-stealing multi-thread pool | `tokio::time` | `tokio::task::spawn_blocking` |
| `wasm32` | microtask queue via `wasm-bindgen-futures` | host `setTimeout` | inline, after a yield |

`rt::{Channel, Hub, Watch, CancellationToken}` are the shared vocabulary, so a
subsystem that loads a chunk, respects a cancel and fans out an event compiles
for a Tauri backend, a Linux server, an Android app and a Web Worker without a
`cfg` of its own. `jobs::JobQueue` is cancellable queue data (not a thread pool),
and `media::{peaks, rms, downmix, scene_cuts}` are pure functions mirrored line
for line by `packages/avante-engine-sdk/src/media-compute.js`.

Tokio is declared only under `[target.'cfg(not(target_arch = "wasm32"))'.dependencies]`,
so no native scheduler, socket or thread can reach a browser bundle:

```sh
cargo test -p avante-runtime                                  # native, tokio-backed
cargo check -p avante-runtime --target wasm32-unknown-unknown  # browser, no tokio
```

## The SDK modules

`packages/avante-engine-sdk` is the browser half, split by domain:

| Module | Role |
| --- | --- |
| `engine` | runtime, WASM backends, deterministic JavaScript mirror, `STATE`, `TIERS` |
| `facade` | device tier detection and the frame governor |
| `core` | reactive store, `.avante.json` manifest validation, active/idle scheduler |
| `async-io` | command bus, bounded task scheduler, chunked IO, telemetry socket, worker pool |
| `render` | WebGPU→WebGL2→2D detection, resolution scaling, frustum culling, `psx` preset |
| `physics-input` | spatial hash broadphase, swept box rays, `cm/360` sensitivity solver |
| `media-compute` | waveform peaks, loudness, downmix, scene cuts, transferable buffers |

`lib/avante/*.js` re-export each module under the site's existing import path, so
a consumer never has to rewrite an import while the source of truth stays here.
`npm run smoke:sdk` runs every module headlessly, checks the media maths against
`cargo run --example media_dump`, and asserts the HUD palette against the WCAG AA
contrast floor.

### Which module do I need?

| I want to… | Import | Smallest call |
| --- | --- | --- |
| boot a world and step it | `engine` | `await createEngine({ tier: "high" })` then `advance(dt, input)` |
| decide what a device can draw, and watch the budget | `facade` | `await createAvante()` then `pace(frameMs)` |
| keep app state and only redraw when it changes | `core` | `createStore()` + `createScheduler({ mode: "idle" })` |
| load a file, run work off-thread, stay connected | `async-io` | `createTaskScheduler({ concurrency: 2 })` / `readInChunks(blob, { onChunk })` |
| draw at the right resolution and skip what is off-screen | `render` | `pixelSize({ width, height })` / `isVisible({ planes, position })` |
| hit-test, cull pairs, or convert mouse settings | `physics-input` | `createSpatialHash()` / `sweepRay()` / `convertSensitivity()` |
| index a clip without touching the main thread | `media-compute` | `peaks(samples, 256)` / `sceneCuts(luma)` |

A reader page needs `core` only. A 3D game needs `engine` + `render` and gets
`facade` for free by using `createAvante`. A clipper needs `async-io` +
`media-compute`. Nothing imports a module it does not use: every file is ESM and
`"sideEffects": false`, and `types/` ships hand-written declarations for all eight
entry points (`"types"` condition on each export), so a TypeScript consumer gets
autocomplete without adding a build step here.

## Releasing to the consumers

`avante.manifest.json` is the version lock: engine and SDK versions, the upstream
commit, and the digests of both WASM artifacts and the SDK tree.

```sh
npm run manifest     # stamp avante.manifest.json from what is on disk
npm run sync         # move every consumer pin to HEAD
npm run sync:build   # the same, plus a consumer's own wasm rebuild
npm run sync:check   # exit non-zero if a consumer has drifted
```

Consumers are located from `--root <dir>`, the `AVANTE_CONSUMERS` environment
variable (`id=path` pairs), the `.consumers/` scratch directory, or a sibling
checkout beside this repository, for `shycodelix-site`, `clipfarm` and
`avanteesports`. They do not vendor an SDK tree, so a sync speaks each
repository's own pin language:

| consumer | pin | a sync writes |
| --- | --- | --- |
| `shycodelix-site` | `engine.lock.json` | the revision, then its own wasm build restamps `public/avante/build.json` (`--build`) |
| `clipfarm` | workspace `avante-engine` git rev | `Cargo.toml`, the revision `Cargo.lock` resolved, and the manifest its script bakes |
| `avanteesports` | `engine.lock.json` | the revision |

A pin counts as current when the crate and the served modules are unchanged since
it, not only when it equals `HEAD`: a push is followed by a rebuild commit that
reproduces both modules byte for byte, and that is the same engine. Every write
is re-read and checked: a consumer left internally inconsistent is reported as a
failure and its files are restored, and `--check` names the file that drifted. `--pr` leaves one reviewable commit per repository, `--push` adds
the push, and `--emit <dir>` writes the same change as one JSON payload per
repository for a writer that holds a GitHub credential instead of a git remote.
