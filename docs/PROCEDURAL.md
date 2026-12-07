# The procedural contract

A world in Avante is a number, not a file. This document says what that number
guarantees, so a generator change is a versioned decision rather than a silent
world change that invalidates every saved seed.

## What is promised

For a fixed `(seed, sectorX, sectorY, lod)`:

1. `heightCm`, `biomeAt`, `climateAt`, `landmarks`, `scatter` and `sectorPlan`
   return identical values on every machine, in every engine version that keeps
   this contract's digest. They are pure integer/fixed-point functions: no
   floats, no clock, no `Math.random`, no locale.
2. Terrain is a function of **world position**, not of a sector. Two adjacent
   sectors meet without a seam because they sample the same function at the
   boundary; `heightCm(63.9)` and `heightCm(64.1)` differ by the slope, not by a
   sector edge.
3. A landmark's `yCm` equals `heightCm(seed, x, z)`. Anything placed by the plan
   sits on the ground the plan itself reports.
4. A sector can be generated, dropped and regenerated in any order. There is no
   accumulation: the 10 000th sector costs the same as the first and depends on
   nothing before it.

## What the digest covers

`plan.digest` is a 32-bit hash of `(seed, sx, sy)`. It is what a cache, a log or
a test compares. If a change to the generator alters **any** field of any sector
for any seed, the digest for the affected sectors changes, and
`scripts/smoke-sdk.mjs` fails on the pinned fixture (`sectorPlan(7, 0, 0)` →
`1238538846`, biome `toxic`, `heightCm(7, 0, 0) === 438`).

`node scripts/procgen-report.mjs --check` is the wider net: it regenerates the
pinned patches recorded in `docs/procgen-golden.json` — seed 24301 across a
9×9 patch, 9719 alone, and 424242 centred on negative sectors — and fails on
any drift in their distributions, height envelopes or landmark rates. That
golden file is checked in, so a port can diff against recorded numbers rather
than re-deriving them; re-recording it with `--write` after a deliberate
tuning change is the same world-breaking decision as editing the pinned
fixture below.

Changing those pinned values is allowed — it is sometimes the point — but it is a
**world-breaking change**:

- update the pinned fixture and the golden check file in the same commit;
- bump the SDK minor version, because saved seeds will render differently;
- note it in `CHANGELOG.md` under a `Changed` heading.

Changing a value that is *not* pinned (a new biome reaching an existing seed, a
different palette order) also changes plans. When in doubt, treat it as breaking.

## What may change without breaking the contract

- Adding a new exported helper (`createSectorCache`, `buildSectorMesh`,
  `batchInstances`, `describeStreamPlan`) that computes from plans rather than
  changing them.
- Adding a biome, landmark kind or catalogue id, **provided** the existing
  selection arithmetic is unchanged. `BIOMES.length` is part of the hash's
  modulo, so appending a biome *reassigns every sector*. That is breaking: change
  the biome modulus deliberately, or version it with a salt.
- Performance work: memoising `heightCm`, caching plans, vectorising the mesh
  builder. Results must stay bit-identical, and the smoke fixtures will say so.

## LOD is a view, not a world

`lod` only thins `props` (0 keeps every prop, 1 every other, 2 none). Terrain,
biome, climate, landmarks and the digest are **identical at every LOD**: a sector
does not become a different place because it is far away.

## Helpers must not change results

`createSectorCache`, `createHeightSampler` and `buildSectorMesh` exist to make the
same numbers cheaper. They are covered by the same fixtures:

- the cache must return a plan equal to a fresh `sectorPlan` for the same key;
- the sampler must answer `heightCm(seed, floor(x), floor(z))` for every point it
  is given, at any metre, before and after eviction;
- the mesh must place every vertex at `heightCm / 100` and address only vertices
  it created.

If a performance change alters one of those, it is a generation change wearing a
performance commit's clothes, and the pinned digest is what catches it.

## Streaming policy is not part of the contract

`planStream` is a *policy*: what is loaded this frame and what is evicted. It can
change freely without touching generation. `lodBias` is part of the policy, not
the world: a photo-mode frame asks for a denser far ring, but the sector it gets
is the same sector at the same LOD rule, just requested at a different level. It answers from the camera, its
velocity and the resident set, and it never mutates state — the caller owns the
set, which is what makes it testable and what makes a rollback trivial.

## The generator exists twice, and the tests make them one

`crates/avante-engine/src/procgen.rs` is the Rust twin of `procgen.js`. It is not
a second opinion: `cargo test -p avante-engine` runs vectors recorded from the
JavaScript generator (the seed-7 sector digest, its height envelope, climate and
counts, a nine-sector biome histogram), and `scripts/smoke-sdk.mjs` runs
`examples/procgen_dump.rs` and the committed `.wasm` to compare both against the
JavaScript side. A port that drifts fails a test instead of a player's terrain.

The reason it is in the module at all: a physics probe, a ground snap and the
renderer all need the same height, and a frame that crosses the JS boundary for
each of them pays for a copy. The ABI is small on purpose:

| export | answer |
| --- | --- |
| `av_height(seed, x, z)` | height in centimetres, the same integer as `heightCm` |
| `av_sector(seed, sx, sy, lod)` | pointer to twelve floats: origin, min/max/mean cm, temperature, humidity, biome index, landmark count, prop count, samples, lod |
| `av_sector_len()` | twelve, the length of that block |
| `av_sector_digest(seed, sx, sy, lod)` | the sector's identity hash, full 32 bits |

`av_sector` allocates the plan's vectors, so it is an inspection call — a HUD, a
streamer's decision, a bug report — not a per-frame one. The SDK's `sectorPlan`
remains the thing a renderer streams from, because the full prop list is far
larger than twelve floats.

The fixed point is the whole point. Every step is a 32-bit wrap or an integer
division, so `Math.imul` on one side and `wrapping_mul` on the other produce the
same words. Heights are centimetres, scales are Q8, yaw is milli-degrees: no
epsilon anywhere for two machines to disagree about.

## Rounding is part of the contract

The terrain is integer, so every step that could round has one documented rule
and both implementations follow it:

- `smoothstepQ16` divides a non-negative numerator, so truncation and flooring
  agree; the port still writes it as a plain `/`.
- `lerpQ16` can subtract, so it uses **Euclidean** division on both sides
  (`Math.floor` in JavaScript, `i64::div_euclid` in Rust). Rust's `/` truncates
  toward zero, which would differ for a negative delta — a subtle seam down one
  side of every hill.
- The mean height is `Math.round(sum / samples)`, written as
  `(2*sum + n) / 2n` so a half rounds up instead of vanishing.
- The height scale multiplies by 256 and divides by `377 * 65536` in `i64`,
  never in `f64`: `f32` loses the last centimetre above 16 777 216, and a
  centimetre is the unit.

Points are quantised only where the API says so: `createHeightSampler` floors to
the metre (that is what makes its cache honest), and `heightCm` itself takes
fractional metres so two adjacent sectors agree at their shared edge. The Rust
`height_cm` takes `f64` for the same reason and floors the cell coordinates
identically.

## Rounding is part of the contract

A world position names a sector by floor, not truncation: `x = -0.5` is sector
`-1`, and `x = 63.999` is still sector `0`. Truncation — what `as i32` does in
Rust and `| 0` does in JavaScript — puts the strip between `-64` and `0` in
sector `0` twice and skips sector `-1` entirely, which shows up as a seam that
only exists west and south of the origin.

Use `sector_of(x, z)` / `sectorOf(x, z)` instead of dividing yourself; the Rust
test `a_position_names_its_sector` pins the four cases, and `av_sector_at`
applies the same rule in the module.

## Worked example: the same sector from both sides

One sector, two callers, one answer. The browser generates a plan; the module
answers the same twelve numbers without one:

```js
import { sectorPlan, BIOMES } from "@avante/sdk";

const plan = sectorPlan(7, 0, 0, 0);          // { digest: 1238538846, biome: "toxic", ... }
const engine = await createEngine({ seed: 7 });
const summary = engine.sector(0, 0, 0);       // the module's av_sector block

summary.originM;       // [0, 0]          plan.originM
summary.minCm;         // 139             plan.height.minCm
summary.maxCm;         // 741             plan.height.maxCm
summary.meanCm;        // 470             plan.height.meanCm
summary.temperatureC;  // 4               plan.temperatureC
summary.humidity;      // 31              plan.humidity
summary.biome;         // 5               BIOMES.indexOf(plan.biome)
summary.landmarks;     // 1               plan.landmarks.length
summary.props;         // 8               plan.props.length
summary.samples;       // 25              plan.height.samples
summary.lod;           // 0               plan.lod
```

The digest is not in that block: it is a full 32-bit word, and a float would
lose the top bits, so `engine.sectorDigest(0, 0, 0)` returns it separately (and
masks with `>>> 0`, because a wasm `i32` arrives signed in JavaScript).

`engine.heightCm(64, 64)` is `741` on both sides, and `engine.biomeIndex(0, 0)`
is `5` — the same answers `heightCm(7, 64, 64)` and `BIOMES.indexOf(...)` give.
The smoke suite asserts every one of these, plus 200 pseudo-random sectors, so
this table is a description of a test rather than a hope.
