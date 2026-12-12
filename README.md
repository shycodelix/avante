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
regenerates `public/avante/build.json`, and verifies the artifacts. The stamp's
source digest covers only code that compiles into the module: `#[cfg(test)]` items
are stripped first (`scripts/sources.mjs`), so adding a test no longer demands a
rebuild that would produce the same bytes. CI can be run on demand with
`workflow_dispatch`, which takes a **ref** — a branch or tag, not a commit — so a
head that landed without a run of its own is verified through the ref that carries it. `npm test` runs
the locked Rust tests, artifact/ABI checks, and the headless WASM smoke test. CI also
checks the wasm-bindgen target and runs the native query benchmark.

To repeat the collision/raycast scaling measurements locally, run:

```sh
cargo bench --locked -p avante-engine --bench queries
cargo bench --locked -p avante-engine --bench media
```

The two tables those runs print are committed as the gate
(`crates/avante-engine/benches/*.baseline.tsv`), and `ci.yml` checks every push
against them with the harness's own calibration and three-attempt retry. When
the code outgrows its recorded numbers the gate goes red until someone asks for
the numbers the current code produces: `engine.yml`'s **Record the bench
baselines** job (a manual `workflow_dispatch`, or a push whose message carries
`[record-benches]`) runs both benches with `--baseline` on a real runner and
commits the two tables, so a regression is told apart from a change the
baseline predates by a deliberate act rather than a nightly.

The benchmark reports query time at 16, 128, 1,024, 4,096 and 10,000
shapes per kind (targets plus boxes for raycasts, walls for body steps). It
measures both borrow flavours of the raycast on a near miss, on a hit, through a
hundred metres of open ground and down a street lined with buildings, the box
query on its own, the free `step_body` handed every wall in the scene, and
`World::step_walk`, which asks the grid for the cells a body can reach. The two raycast flavours run one walk — the shared path used to carry a
second copy of it, tolerance for duplicate shapes and all — so their rows are two
signatures of one cost. Median of three runs at 10,000 shapes, before that
change and after it:

| query | before | after |
| --- | --- | --- |
| `raycast` miss, 100 m (shared borrow) | 6.5 µs | 2.7 µs |
| `raycast_mut` miss | 4.5 µs | 2.7 µs |
| `raycast` hit | 0.67 µs | 0.30 µs |
| `raycast_mut` hit | 0.58 µs | 0.32 µs |
| `raycast` lane miss, 100 m of open ground | — | 0.04 µs |
| `step_body` over 10,000 walls | 38 µs | 30 µs |
| `step_walk` (grid-backed) | 0.19 µs | 0.09 µs |

The box query a body step uses walks the same plane lists: a bucket needs a
coordinate on all three axes, so the step looks up the cells that exist instead
of the cube its reach spans, and the query hands each shape over once — the sort
and dedup that ran on every fixed step are gone. The benchmark also fires down a
street, a building either side of every block, where the façades sit in the ray's
own cells and only the stretch of z between blocks is free. That is the case the
plane skip exists for: the lane above only measures the easier one, where the
ray's whole line is empty. Median of three runs at 10,000 shapes, before that
change and after it:

| query | before | after |
| --- | --- | --- |
| `step_walk` (grid-backed) | 113 ns | 34 ns |
| `raycast` street miss, 100 m | 1.04 µs | 0.93 µs |
| `raycast` lane miss, 100 m | 46 ns | 39 ns |

The plane search is not what is left in the street row. Removing the axis skip
entirely costs the row about a tenth of its time, and replacing the per-gap
binary search with a cursor that only steps forward over the planes the walk has
passed made no measurable difference, at 100 m or across a kilometre of the same
street (best of five batches, 10,000 shapes: 9.15 µs with the search, 9.17 µs
with the cursor). What the row paid was the bucket lookup: a binary search over
every occupied cell, once for each cell the walk crossed. The cell map is now an
open-addressed table keyed by a fixed mixing hash, and its slots are named by
position rather than kept sorted, so that lookup is one probe of a flat array.
Best of five batches at 10,000 shapes, minimum of five alternating runs of the
two builds on one host:

| query | bucket binary search | cell index |
| --- | --- | --- |
| `raycast` street miss, 100 m | 1.01 µs | 0.54 µs |
| `raycast` miss, 100 m | 2.64 µs | 2.42 µs |
| `query_aabb`, one body's reach | 27 ns | 30 ns |

The box row is the one that got slower, by about one hash: a box that small
touches a few warm cells, where a dozen L1 probes beat six multiplies. A walk
pays that hash once per cell across a whole district, which is the case the
index exists for — and `query_aabb` is now a row of its own, so the next change
to it is measured instead of inferred from `step_walk`.

Maintaining the index had a worse cost than querying it. Re-inserting a shape
where it already was — which is what a body stepping a few centimetres inside
its own cell asks for on every fixed tick — went through a full remove and
re-insert: two memmoves of the sorted ownership list, one per edit. Buckets name
ids rather than boxes, so an edit that lands in the same cells needs to change
nothing at all, and is now a comparison per cell. Best of five batches, 10,000
shapes: **18 128 ns → 42 ns** per in-place re-insert (×430).

| `grid reinsert`, one body in its own cell | remove + re-insert | compared |
| --- | --- | --- |
| 16 shapes | 117 ns | 28 ns |
| 1 024 shapes | 1 009 ns | 35 ns |
| 10 000 shapes | 18 129 ns | 42 ns |

The host moves by tens of percent between identical runs — the `step_body` rows
above move most, and nothing in that change touched them — so treat those numbers
as a shape rather than a contract. Each row reports the best of five timed
batches, which is the batch that ran while the machine was quiet.
`crates/avante-engine/benches/queries.baseline.tsv` is a committed run: `--check
<file>` compares a later one against it and fails on a regression past 25 % plus
two nanoseconds — or past twice the baseline for a row cheaper than 150 ns,
where most of the number is the cost of calling into the query at all and two
hosts disagree about it more than they disagree about the engine. The first row is a fixed lump of integer work that touches no
engine code, sampled at the start, middle and end of a pass; every other row is
compared after dividing by the worst of those samples, so a slower laptop or a
busier CI runner is not read as a slower engine. A check that finds a regression
takes up to three passes before it reports one and keeps each row's fastest
result, because a host shared with another build can be slow for longer than a
row's whole measurement while a real regression reproduces on every pass. CI runs
that check on every push, so the committed numbers are the gate rather than a
paragraph.

The media half has its own table, `--bench media`: one ten-thousand-word
transcript, three hundred speech spans and two thousand candidate windows — a
twenty-minute recording ranked in one pass. It shares the harness in
`benches/support/` (the calibration row, the best-of-five timing, the retry), so
`benches/media.baseline.tsv` is checked in CI exactly like the query table. The
committed run: 13.5 ms to score 2 000 windows against the whole transcript,
0.7 ms to group ten thousand words into caption lines, and 9 ns for a 4K 9:16
crop rect.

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
| `procgen` | deterministic sectors, terrain, biomes, landmarks, scatter, LOD streaming policy |
| `assets` | CC0 catalogue validation, digest-deduplicated pool, priority queue, frame budget, fallbacks |
| `web` | selector subscriptions, dirty regions, idle work, write budget, SSR guard |
| `app` | host command bus, cancellation, window lifecycle, offline manifest |
| `ui-rune` | Rune-shaped springs, theme tokens, focus/escape stack, motion preference |

`lib/avante/*.js` re-export each module under the site's existing import path, so
a consumer never has to rewrite an import while the source of truth stays here.
One shim per published subpath, which `check:avante` enforces: a missing shim is
not a build error anyone sees, it is an import the next release cannot make.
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
| stream an endless world from a seed | `procgen` | `sectorPlan(seed, sx, sy)` / `planStream({ camera, velocity })` |
| dress it with open-licensed assets without re-fetching | `assets` | `createAssetPool({ load })` + `validateCatalog(json)` |
| wake a page only for the key it renders | `web` | `createSelector(store, select)` + `createDirtyRegions()` |
| host the engine in a desktop or mobile shell | `app` | `detectPlatform()` / `createCancellation()` / `createHost({ commands })` |
| match Rune's motion and overlay rules with no Rune crates | `ui-rune` | `createSpring({ preset: "SNAPPY" })` / `createFocusStack()` |

A reader page needs `core` only. A 3D game needs `engine` + `render` and gets
`facade` for free by using `createAvante`. A clipper needs `async-io` +
`media-compute`. Nothing imports a module it does not use: every file is ESM and
`"sideEffects": false`, and `types/` ships hand-written declarations for all ten
entry points (`"types"` condition on each export), so a TypeScript consumer gets
autocomplete without adding a build step here.

## Procedural worlds and free asset streaming

A world is a number. `procgen.js` derives terrain, biome, landmarks, props and a
sector digest from `(seed, sectorX, sectorY)` alone, so nothing stores a world:
sectors are generated on approach and dropped behind. The maths is integer
(`Math.imul`, `>>> 0`, fixed-point Q16), which is what makes two machines agree
exactly instead of approximately.

```js
import { sectorPlan, planStream, heightCm, SECTOR_M } from "@avante/sdk";

const plan = sectorPlan(0x5eed, 12, -4, 0); // biome, heights, landmarks, props
const altitude = heightCm(0x5eed, 12 * SECTOR_M + 8, -4 * SECTOR_M + 8);

// Each frame: nearest first, the sector ahead of the camera pre-loaded, the
// tail evicted within a budget. Pure — the caller owns the resident set.
const { load, evict } = planStream({
  camera: { x: 800, z: -230 },
  velocity: { x: 24, z: -3 },
  loaded: resident,
  budget: 2,
});
```

A whole frame is four calls, and none of them allocate a world:

```js
import { createSectorCache, planStream, commitStream, buildSectorMesh } from "@avante/sdk";

const cache = createSectorCache({ limit: 256 });
const meshes = new Map();
let resident = new Set();
const camera = { x: 0, z: 0 };

function frame(dt) {
  camera.x += 24 * dt;
  const plan = planStream({ camera, velocity: { x: 24, z: 0 }, loaded: resident, budget: 2 });
  for (const entry of plan.load) {
    const sector = cache.get(0x5eed, entry.sx, entry.sy, entry.lod);
    meshes.set(entry.key, buildSectorMesh(sector, { stride: entry.lod === 0 ? 8 : 4 }));
  }
  for (const key of plan.evict) meshes.delete(key);
  resident = commitStream(plan, resident).resident;
}
requestAnimationFrame(function loop() { frame(1 / 60); requestAnimationFrame(loop); });
```

Which sector a position is in is `sectorOf(x, z)` — or `procgen::sector_of` in
Rust, or `av_sector_at` if you want its summary — rather than a division by 64,
because the floor for negative coordinates is the part a caller gets wrong.
Terrain is a global function of world position, not of a sector, so two sectors
meet without a seam. Landmarks sample the same function, so a monolith sits on
its hill. LOD 0 keeps every prop, LOD 1 every other one, LOD 2 landmarks and
terrain only: a far horizon costs plans, not instances.

The frame loop only crosses into `procgen.js`; the same generator also ships in
the module, which is what a ground snap, a collision proxy or a coordinate
readout should use — it is a call, not a rebuild of the plan:

| export | answers |
| --- | --- |
| `av_height(seed, x, z)` | height in centimetres, the same integer as `heightCm` |
| `av_biome(seed, sx, sy)` | the biome index, without sampling a plan |
| `av_sector(seed, sx, sy, lod)` | pointer to the twelve-float summary block |
| `av_sector_len()` | twelve, the length of that block |
| `av_sector_digest(seed, sx, sy, lod)` | the sector's identity hash, full 32 bits |

```js
const ground = engine.heightCm(103.5, -12.25); // cm, no plan built
const label = engine.biomeIndex(1, 0); // index into BIOMES
const box = engine.sector(1, 0).props; // prop count, from twelve floats
const here = sectorOf(103.5, -12.25); // { sx: 1, sy: -1 }, floored
```

`assets.js` is the other half. A catalogue is validated once (licence, ids,
digests, byte sizes, kinds), and the pool loads each **digest** once no matter how
many ids, sectors or instances point at it. Requests are prioritised and started
inside a per-frame item and byte budget, so a streaming burst cannot eat a frame;
a cancelled request aborts; an unreachable pack resolves to a procedural
descriptor instead of rejecting into the frame loop.

```js
import { createAssetPool, validateCatalog } from "@avante/sdk";

const pool = createAssetPool({
  load: (entry, signal) => fetch(entry.url, { signal }).then((r) => r.arrayBuffer()),
  budget: { perFrame: 3, bytesPerFrame: 6_000_000 },
});
pool.use(validateCatalog(catalogueJson));

const handle = pool.request("flora.conifer", { priority: 5 });
pool.pump(); // once per frame: the download governor
const bytes = await handle.promise;
pool.release("flora.conifer");
```

A plan is small and fully described:

| field | type | meaning |
| --- | --- | --- |
| `seed`, `sx`, `sy`, `lod` | integers | the whole identity of the sector |
| `originM` | `[x, z]` | world metres of the sector's corner |
| `biome` | label | one of `BIOMES` |
| `temperatureC`, `humidity` | integers | climate, deterministic per sector |
| `height` | `{ minCm, maxCm, meanCm, samples }` | the envelope over a 5×5 sample grid |
| `landmarks` | `{ kind, x, z, yCm, radiusM }[]` | 0–2, each on the terrain |
| `props` | `{ asset, x, z, yCm, scaleQ8, yawMilli }[]` | 3–12, thinned by LOD |
| `digest` | 32-bit word | cheap identity for caches, logs and regressions |

Around those two primitives:

- `createSectorCache({ limit })` keeps the last N plans and hands back the *same*
frozen object, so the streamer and the renderer do not both generate a sector.
- `buildSectorMesh(plan, { stride })` turns a plan into world-space
`Float32Array` positions plus a `Uint32Array` index buffer — a sector is drawable
with no per-renderer mapping code. One mesh is cached between calls (a stationary
sector is re-drawn every frame), so treat the buffers as read-only.
- `createHeightSampler(seed)` memoises `heightCm` per integer metre, so a ground
snap or a physics probe is a `Map` lookup instead of three octaves of hashing;
an evicted point recomputes to the same value.
- `commitStream(plan, resident)` applies a plan — evictions first, then loads —
returning a new `Set`, so a frame's decision and its effect stay separable.
- `batchInstances(props, { planes, origin })` (in `render`) groups scatter into
one batch per asset id, culls whole batches against the frustum, and sorts each
batch front-to-back from `origin` when one is given.
- `sectorPlanAsync(seed, sx, sy, lod, { yieldTo })` builds the identical plan off
the frame that asked for it, for a far ring that would otherwise hitch.
- `planStream({ lodBias })` shifts this frame's detail without touching the
policy: `-2` is photo-mode density on the far ring, `+1` is a cheaper horizon.
Every load entry also carries `fade` (1 at LOD 0 down to 0.15 at LOD 3), so a
renderer can cross-fade a sector in instead of popping it.
- `engine.heightCm(x, z)`, `engine.biomeIndex(sx, sy)`, `engine.sectorDigest(sx, sy, lod)`
and `engine.sector(sx, sy, lod)` answer from the module's own generator, so a
ground snap or a debug overlay does not have to cross into JavaScript to learn
what the world is; on a backend without the generator they read the same values
off `procgen.js` (the smoke suite compares the two).
- `describeStreamPlan(plan)` is the one-line HUD: `4 load / 2 evict / 169 resident`.
- `governor.observeStream({ deferred, queued, budget })` tracks a streaming
backlog on its own counter — deliberately not folded into frame time, because a
comfortable frame decays that counter and would hide the backlog — and demotes
when the ring cannot stay resident, before it stutters. `pace(frameMs, { stream })`
feeds both in one call so a surface cannot report one and forget the other.
- `pool.pump({ deadlineMs })` adds a wall-clock budget to the item and byte
budgets, `pool.stats().latency` reports p50/p95 load times, `pool.credits()`
returns one attribution line — with the catalogue's licence — per settled digest,
and `pool.creditsBlock()` wraps them in a heading plus lines a screen can render
without dropping the required credit — attribution, licence and the source URL
the credit is owed for.

`npm run smoke:sdk` exercises both modules headlessly: determinism across seeds,
integer heights in range, seam continuity, LOD thinning, predictive prefetch,
eviction order, catalogue rejection, digest dedupe, priority, cancellation,
fallback and eviction. `npm run procgen:report -- --seed 9719 --radius 8` prints
what a seed actually generates — biome shares, height envelope, props and
landmarks per sector — so tuning is reviewed as numbers, and it flags a biome no
sector reaches; `--json` and `--csv` give the same numbers to a chart or a diff.

`avante.manifest.json`'s `sdk.modules` is read from `src/*.js`, never listed by
hand, and `npm run sync:check` fails when the committed manifest no longer
describes the tree — an SDK-only change cannot pass as "nothing to do".

## The `.avante.json` input schema

Two documents point in opposite directions. `World::to_json` writes a
**cartridge** (`format: "avante.cartridge"`, version 1): state a studio reads
back. `SceneDocument::parse` reads an **input scene** (`format: "avante.scene"`,
version 1): the step, the player and the shapes a host loads before a world has
run. They are validated separately on purpose, so a state dump can never be
loaded as a scene definition — a cartridge handed to the parser is refused with
the format it actually carries.

```json
{
  "format": "avante.scene",
  "version": 1,
  "fixed": 0.008333,
  "player": [0.0, 1.65, 0.0],
  "driving": false,
  "targets": [{ "p": [1.0, 1.2, -4.0], "r": 0.4 }],
  "boxes": [{ "min": [-2.0, 0.0, -9.0], "max": [2.0, 3.0, -8.0] }]
}
```

Every field is required and an unknown field is refused, so a misspelt key is an
error rather than a scene that quietly loses its walls. `fixed` is above 0 and at
most 0.1 s (the accumulator's clamp); `player`, `p`, `min` and `max` are three
finite coordinates within 100 km of the origin; a radius is above 0 and at most
1000 m; a box's `min` is at or below its `max` on every axis. A document is at
most 256 KiB and may declare at most 4096 targets and 4096 boxes — the byte
budget is checked before the document is parsed, and both counts before the
shapes are read. A document that names any other `version` is refused with the
version it asked for (`SceneError::UnsupportedVersion`) instead of being guessed
at. The reader is dependency-free because it ships inside the raw WASM module.

## The agent layer

`packages/avante-engine-sdk/src/ai-cli.js` is two halves. The CLI registry at the
top is what `docs/CLI.md` documents and what `crates/avante-cli` compiles
against. Everything below it is the **agent layer**: the pure JavaScript a
surface imports when it wants an agent without a second implementation.

```sh
node scripts/test-ai-cli.mjs   # both halves, in one suite
```

What the layer holds, and where it is used:

| part | what it answers | the surface that reads it |
| --- | --- | --- |
| `pickModel`, `describeModel`, `MODEL_POOL`, `EDGE_MODEL` | which open-weight model the next turn uses, offline first | the desk's terminal pill, the site's ask route |
| `PERMISSION_MODES`, `cyclePermission` | Ask Before Edits → Auto-Accept → Bypass | the permission pill |
| `traceStep`, `formatElapsed` | the turn's trace lines and the elapsed stamp | the scrollback |
| `consolidate`, `renderPlan` | one ordered plan from every open row, with dependencies | `/ava`, `/plan` (`/buffy` is the same command, kept working) |
| `SPONSORS`, `sponsorFor`, `adsEnabled` | one disclosed sponsor card per turn, never a blocker | the desk's agent stream only |
| `MODEL_LANES`, `DATA_HANDLING`, `laneOf`, `handlingOf`, `describeLane`, `modelsForLane` | which lane a model is in and what happens to a prompt there | the free-tier ledger and the pill |
| `FREE_TIER`, `createAllowance` | 40 free turns a day, priced per lane, persisted | `/allowance` |
| `JOB_STATUS`, `planJobs`, `startJob`, `finishJob`, `jobNote` | the strip of work a session is carrying | `/sessions` |
| `SESSION_VIEWS`, `RAIL_GROUPS`, `railGroups`, `relativeAge` | the rail: pinned, project, active, history | the desktop agent's rail |
| `PROMPT_PROFILES`, `profileById`, `SAFETY` | four developer prompt presets and the one safety line above them | the composer's profile pill, `/prompt` |
| `parseStructured`, `planEnsemble`, `judgeCandidates` | split an answer, fan out a critical turn, crown only a verified candidate | the terminal's patch view, the ensemble path |

`shycodelix-site` vendors the pure half as `packages/avante-engine/src/agent.js`
(a hand-kept copy: upstream wins on disagreement) and holds it to the same
claims with `scripts/test-agent.mjs` — its export set is fixed and its tables
are pinned by value, so this suite and that one fail on whichever side a change
lands on first. The CLI's own command set stays here: the site never imports
`COMMANDS` or `renderHelp`.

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

A pin counts as current when the Rust the module is built from (`SOURCES` in
`scripts/sources.mjs`) and the served modules are unchanged since it, not only
when it equals `HEAD`: a push is followed by a rebuild commit that
reproduces both modules byte for byte, and that is the same engine. Every write
is re-read and checked: a consumer left internally inconsistent is reported as a
failure and its files are restored, and `--check` names the file that drifted. `--pr` leaves one reviewable commit per repository, `--push` adds
the push, and `--emit <dir>` writes the same change as one JSON payload per
repository for a writer that holds a GitHub credential instead of a git remote.
That payload is read back: `--apply <dir>` writes those payloads into the
checkouts under `--root`, refuses any path that leaves its consumer, and re-reads
every consumer afterwards — a payload that leaves a lock and its stamp
disagreeing fails there instead of in a release. The test suite drives that path
with the emitted payloads themselves (base64 included) and requires the family
check to pass on the tree it produces, so a payload that disagrees with a local
sync cannot ship.

`scripts/fixture-consumers.mjs` writes the three-consumer tree those checks run
against. Pass `--drift <id>` (with `--drift-to <revision>`) to leave exactly one
consumer on another pin: the family check has to name that one and blame neither
of the others, which is the failure path no hand-edited fixture can cover.

### Automatic sync

A passing build on `master` is what makes a new engine real, so the engine's own
workflow asks each consumer to move its pin once that build has finished — it
never writes a sha into three repositories itself:

| consumer | its own workflow | it moves |
| --- | --- | --- |
| `shycodelix-site` | `build-engine.yml` | the pin, then rebuilds the artifact and verifies it |
| `clipfarm` | `avante-relock.yml` | the pin, the lock and the baked manifest, verified |
| `avanteesports` | `engine-pin.yml` | the pin, verified |

`scripts/dispatch-consumers.mjs` starts those workflows through the GitHub API.
It skips a consumer that already pins the revision, and skips all of them when
the push changed no path the module or the SDK is built from (`crates/`,
`packages/avante-engine-sdk`, `public/avante`, `avante.manifest.json`), so a docs
push cannot spend three Rust builds. It needs a token with `actions: write` on
the three consumer repositories, stored as the `AVANTE_SYNC_TOKEN` secret:
`GITHUB_TOKEN` belongs to this repository and cannot start a workflow anywhere
else. Without that secret the run says so and dispatches nothing.

A dispatch that is missed, or one that a consumer failed, is caught up by
running the engine workflow by hand — `workflow_dispatch` always asks, and each
consumer's workflow is the catch-up path on its own when dispatched with the
revision from this repository's Actions tab.

### Checking pins

`npm run pins` prints every revision the consumers pin and whether the remote
serves it. It fetches once when a revision is missing from the last fetch, and
says so — `on the fetched remote after fetching (the cached ref was stale)` is
a pass, `the remote does not serve it` is not. `npm run sync:check` chases it,
so a push followed by a pin looks current without a manual fetch.

A consumer should not need a checkout of this repository to make the same claim.
`check-engine-pin --remote` fetches `origin/master` itself, in a throwaway clone,
and reports the two failures separately: a revision the remote has never served,
and one it serves but not on `master` — the second is the one that survives until
the next rebase and then disappears. Pass `--json` to `npm run pins` to read the
same entries from a script.

A pin to a commit this checkout has never fetched is not the same failure as an
invented sha, so the scan asks the remote for that one object
(`git fetch <remote> <sha>`) before calling it unreachable, and prints
`was not in this checkout; fetched the commit itself`. A remote that will not
serve a bare sha (they are not all GitHub) gets one full fetch instead, and the
line says `fetched the remote for it`, so the two are never confused.

`--check` reports how far behind a pin is as well as how old: `pinned bed29e27c552
(3d old, 5 commits behind), upstream d7aad7c`. Only an ancestor has a distance, so
a pin on a side branch or one this checkout never fetched shows no number rather
than a wrong one. `--check --json` writes the same rows — upstream, state, commit,
detail, behind — for a workflow, and prints no table. `npm run pins --json` carries
the same `behind` for every pin it scanned, because "the remote serves it" and
"it is where the release is" are separate questions. It carries `sameEngine`
too, read from the same rule `--check` applies: a pin forty commits back that
still ships the bytes `HEAD` builds is one to move with the next release, and one
with a different engine is drift, and the table prints `same engine` beside the
distance to say which.

### Moving a pin

A pin moves by the machinery its own repository already has, never by a
hand-edited sha:

| consumer | how the pin moves |
| --- | --- |
| `shycodelix-site` | dispatch `build-engine.yml` with the ref, which rebuilds the artifact and restamps `public/avante/build.json` in the same commit |
| `clipfarm` | dispatch `avante-relock.yml`, which moves the `Cargo.toml` rev, re-resolves `Cargo.lock` and bakes `avante.manifest.json` |
| `avanteesports` | `npm run engine:pin`, then commit `engine.lock.json`; its `check-engine-pin` verifies the lock against the remote |

`workflow_dispatch` takes a ref, not a sha: a pin can only be moved to a commit a
branch already carries, and a `--check` failure naming an unfetched sha means the
push that created it has not finished landing yet. Each moved pin is confirmed by
the consumer's own check (`node scripts/check-engine-pin.mjs`,
`npm run engine:pin --check`, or the workflow run), not by this repository's
opinion of what it wrote.

A pin that ships the same engine from far enough back is still wrong, so
`--check` fails one sitting more than `--max-behind` commits behind (25 by
default) even though the module bytes match. Raise it deliberately for a release
train that is mid-flight; do not raise it to make a red check green.

## The open-world modules

The arena modules above (`ecs`, `physics`, `broadphase`, `vehicle`, `procgen`)
are what the shooting gallery needs. A city needs seven more, and each is its own
module with its own tests:

| Module | What it owns | The test that keeps it honest |
| --- | --- | --- |
| `world` | Sparse-set entity/component storage, typed handles, dense-order queries, a 120 Hz `World::step` | `iteration_order_is_the_insertion_and_removal_sequence`, `seven_step_proves_the_same_inputs_replay_to_the_same_hash` |
| `colliders` | Capsules and discs, exact capsule-vs-box sweep, exact distance, the ground query | `a_walk_stops_a_radius_from_the_wall`, `distance_is_exact_for_a_capsule_beside_and_above_a_box` |
| `body` | Fixed-step bodies, gravity, friction, restitution, sleeping, tabletop props | `a_dropped_sphere_lands_and_rests_then_sleeps`, `the_same_inputs_make_the_same_bodies_hash` |
| `driving` | Torque curve, gearbox with shift points, per-wheel grip/slip, handbrake, speed-sensitive lock, `wheelRadius` contact | `the_gearbox_upshifts_at_its_point_and_does_not_hunt`, `the_contact_solver_reports_contact_and_wheelspin` |
| `nav` | Waypoint graph + A*, seek/arrive/avoid/follow-lane, a crowd with local avoidance | `a_star_finds_the_shortest_grid_route_in_a_stable_order`, `a_crowd_walking_at_one_goal_never_interpenetrates` |
| `anim` | Named states, cross-fade transitions, blend tree, clip-time `Mixer` | `a_cross_fade_moves_the_weight_from_one_clip_to_the_other`, `the_blend_tree_interpolates_between_authored_speeds` |
| `stream` | `(worldSeed, sectorX, sectorZ, slotIndex)` placement, ring loader, recycled counter | `placement_is_a_pure_function_of_the_four_numbers`, `one_sector_forward_recycles_one_column_and_instantiates_one` |

None of them touches a GPU, a window, a file or the clock: they compile for
`wasm32-unknown-unknown` without a feature flag and run in a worker. The three
rules they share are the same three the arena keeps — no `HashMap` iteration in a
simulation path, no wall-clock time inside a step, and a state hash that a replay
can compare.

### From JavaScript

`packages/avante-engine-sdk/src/sim.js` is the JavaScript side of the same
modules, exported through `@avante/engine`:

* **Pure functions are mirrored in full** — sector placement, the ring loader's
  bookkeeping, the blend tree and the fixed-step accumulator — and held to
  `crates/avante-engine/tests/fixtures/stream-golden.json`, the same file
  `tests/stream.rs` reads. `scripts/test-sim.mjs` fails if the two ports drift.
* **Simulations are delegated** to the typed module through `attachSim(wasm)`,
  which returns adapters for `Streamer`, `Rig`, `Nav`, `WheeledCar` and
  `ground_query`, or `null` when the module was built without the `bindings`
  feature. A second physics engine in JavaScript would be a second set of
  physics, so the seam is explicit instead.

The typed exports are additive: the 25 raw ABI functions are unchanged, and
`avante.manifest.json` lists every new binding under `bindings`.

## The `avante` command line

`crates/avante-cli` builds the `avante` binary over the engine core — no
dependency of its own beyond the path to the crate. Every command answers one
JSON document on stdout; `--help` is prose. Nothing it does touches the
network, the clock or a file, so it runs identically on a laptop, in CI and
inside an agent:

```sh
cargo run -p avante-cli -- caps                                            # the capability table
cargo run -p avante-cli -- sens --from valorant --to cs2 --sens 0.382      # cm/360° conversion
cargo run -p avante-cli -- device --cores 8 --memory 8 --refresh 240       # the scaling profile
cargo run -p avante-cli -- sector --seed 24301 --x 0 --z -1                # one deterministic sector
cargo run -p avante-cli -- yaw --game cs2                                  # the yaw table, or one row
cargo run -p avante-cli -- look --game valorant --sens 0.382               # the engine's look gain
```

The registry (`COMMANDS` in the library) is the whole contract: a command's
id, its parameters, their kinds and their defaults. That is what makes the CLI
safe for an LLM to call — a caller can read `caps`, validate an argument set
against the schema without spawning anything, and get the same answer a script
would. The schema is mirrored in the SDK as `@avante/ai-cli`, which validates
in a browser and is held to the CLI by `scripts/test-ai-cli.mjs` through
`docs/CLI.md`.

## Device scaling profiles

`crates/avante-engine/src/device.rs` is the Rust home of the profile
decision: signals in (cores, memory, gpu tier, measured refresh, reduced
motion, mobile), one of four tiers out — `Low`, `Balanced`, `High`, `Ultra`.
The browser still owns the measuring (`packages/avante-engine/src/device.js`
reads `requestAnimationFrame` deltas and `navigator`), and the Rust module
owns the answering, so a native CLI, a worker and a tab cannot disagree about
what a device can afford.

The profiles never trade resolution for frame time: the render scale only goes
up (1.0 → 1.15 → 1.35, i.e. supersampling on a device with headroom), and a
weak device gives up shadows, bloom, draw distance and worker count instead.
Full native resolution and `devicePixelRatio` crispness are the contract, so
`scale < 1.0` does not exist in the table.

## Sensitivity, in the engine

`crates/avante-engine/src/sens.rs` is the canonical home of the cm/360°
converter that used to live in a React component: `cm_per_360`, `edpi`,
`convert_sensitivity`, `look_gain` and the yaw table, native-tested. The
converter's only unit is the distance a hand travels, so a visitor who moves
their VALORANT preset across moves their head the same distance per count.
## The data model, and a build that caps itself

The scene tree a creator already knows is now a type. `model::DataModel` holds
the six roots (`Workspace`, `Players`, `Lighting`, `ReplicatedStorage`,
`ServerScriptService`, `StarterGui`) plus whatever a script hangs under them.
`path()` gives the `/`-separated path (`Workspace/Street/Car1`) and `find()`
resolves it back, in creation order, so the answer is the same on every client.

`model::Signal<T>` is how the tree announces a change. Listeners are `FnMut(&T)`,
they run in connection order, and a disconnected listener is inert rather than
dangerous. `model::Signal` is the typed event; `media::Signal` is the clip-scoring
signal, which is a different thing with a different job.

The device ladder has a compile-time half as well as a runtime one. The
`tier-low`, `tier-balanced`, `tier-high` and `tier-ultra` features set
`device::CEILING`; `profile_for` lowers any profile above it through
`cap_to_ceiling`. A module built for a kiosk therefore reports Low on a
workstation. The cap never lowers the render scale: what a weaker profile gives
up is effects, draw distance and workers, never pixels.
