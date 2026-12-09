# Media compute

The clip pipeline is one table, implemented three times, pinned once.

| Implementation | Where | What it does |
| --- | --- | --- |
| Rust, engine | `crates/avante-engine/src/media.rs` | `score_window`, `caption_lines`, `crop_rect` — no dependencies, native and wasm32 |
| Rust, clipfarm | `crates/clipfarm-core/src/analyze.rs` | the original scorer the table came from |
| TypeScript | `packages/avante-engine-sdk/src/media-compute.js` | the same table for a tab, a Worker or a Tauri webview |

## The table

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
| `built-cuts` | pacing | +5 | both edges within 0.24 s of a cut point |
| `profile-cadence` | pacing | +4 | window ≤ 1.25 × the profile's `cut_every` |
| `speech-pace` | pacing | +5 | 2.2–5.2 words per second |
| `over-ceiling` | retention | −8 | longer than the profile's ceiling |

Base **28**, total clamped to 0–100. This table is the source of truth: the SDK
README repeats it for readers who never open this file, and all three
implementations test the same golden vector below.

## Why three

The scorer started in clipfarm, because that is where the product is. A window
ranked in the desktop app and the same window ranked in a browser preview used
to disagree the moment either side was tuned, and a disagreeing rank is a bug
the user sees as "the good clip moved". So the table lives in one document (the
README section above), every implementation tests the same golden vector, and a
change that moves one number fails a build on whichever side did not move.

The golden vector:

```
words:  why(0–0.3) does(0.3–0.6) this(0.6–0.9) haha(0.9–1.2)
speech: 0–30 s, window 0–30 s, niche ["this"], peak −10 dBFS
→ total 62, hook 75, pacing 86, retention 76
→ hook line "why does this haha…"
→ reasons: platform-length, almost no dead air, high energy,
           1 niche hook words, reaction in the clip, strong opening line
```

## Built cuts

A clip that starts and ends on a cut point — a scene change, a loudness jump, or
the end of a word — is worth pacing points the pace band alone cannot award:
`built-cuts`, +5, when `snapToCut(signals, start)` and `snapToCut(signals, end)`
both land within `CUT_SLACK` (0.24 s). The pace band stays a separate term, so a
score can be explained line by line: "it cut on the beat" and "it talks at a
good rate" are different compliments.

`snapToCut` is also the nudge a timeline uses: it returns the cut nearest an edge
or `null`, so a drag that comes within a quarter second of a beat visibly clicks
onto it, and one that does not stays where the user put it.

## The profile's cadence

`profile-cadence`, +4, fires when a window is no longer than 1.25 × the profile's
`cut_every` — a 6 s feed rewards a 6 s clip, a podcast feed does not pretend to.
It is a claim about the feed, which is why it is a separate term from the clip's
own pace band and from its built cuts, and why a window scored without a profile
(`cutEvery: 0`) never gets it.

## Batches

`clipContext` is the window-independent half of a scan: the transcript in time
order, a lowercased copy for keyword probes, and the speech spans — sorted, with
a running total of their lengths — for density. Building it once turns 2,000
candidate windows from 2,000 transcript sweeps into two binary searches each.
Measured on a 10,000-word transcript with 300 speech spans, 2,000 windows take
47 ms through the sweep and 29 ms through a shared context on this machine — a
real saving, not an order of magnitude, and the test only asserts the ceiling.

Density is the part that used to walk: the prefix sum answers the spans that sit
wholly inside a window in one subtraction, and only the two edges are measured
by hand — the spans already running when the window opens (their fronts clip)
and any span that runs past its end (its tail is dropped). On the same 10,000
words and 300 spans, 2,000 windows cost 10.0 ms as a span walk and 7.3 ms with
the prefix sum. The saving is small because the walk was never the whole cost
and 300 spans is a small list; the reason to keep it is that the span count is
the one input that grows with recording length, so a three-hour stream pays for
it in the search, not in the sweep. It is also an optimisation only: overlapping
spans are summed raw, exactly as the Rust scorer sums them, and an exhaustive
edge test plus a randomised one hold the two answers to each other.

## Frames

`reframeCrops` never scales. Every rectangle it returns is inside the source, so
a 4K clip exports 4K pixels and a phone recording is never stretched to fill a
9:16 frame. The templates are:

| Preset | Mode | What it shows |
| --- | --- | --- |
| `full-crop` | crop | largest rect of the target aspect, centred |
| `focus-left` / `focus-right` | crop | the same rect slid to the speaker |
| `split-facecam` | split | gameplay band above a facecam band, both cropped |
| `blurred-backdrop` | fit | the whole frame, letterboxed on a blur |

## One fixture, two languages

`crates/avante-engine/tests/fixtures/media-golden.json` holds one window and every
number both implementations must answer for it: the total, the three display
sub-scores, the terms in order, the reasons, the hook line, one caption line and
one crop rect. `crates/avante-engine/src/media.rs` reads it through `serde_json`
(a dev-dependency, so the built artifacts stay dependency-free) and
`scripts/test-media-golden.mjs` reads the same file in Node.

That is what stops the two ports from drifting: changing a term, a reason string
or a rounding rule on either side moves a number the other side has recorded.

## Off the main thread

`mapPool` bounds the export queue: `mapPool(clips, 3, render)` runs three at a
time and keeps their order. `MediaCompute` is the whole module as one frozen
namespace, so a Worker can be handed a single import.

## Off the main thread

`mapPool` bounds the export queue: `mapPool(clips, 3, render)` runs three at a
time and keeps their order. `MediaCompute` is the whole module as one frozen
namespace, so a Worker can be handed a single import.

## The world vocabulary

The simulation half of the engine (`anim`, `body`, `colliders`, `driving`,
`nav`, `stream`, `world`) shares the media side's rule: one term table, one
document, implementations pinned to one golden vector. The terms a consumer
plan or HUD may quote, and where they live:

| Term | Where | What it is |
| --- | --- | --- |
| `advance(frame_dt)` | `body.rs`, `world.rs` | whole 1/120 s steps for one frame, clamped; a stall costs one clamped frame, never a fast-forward |
| `Handle { id, gen }` | `world.rs`, `stream.rs` | the stable reference across sector loads; a stale `gen` is refused, not followed |
| `sleeping` | `body.rs` | a body whose velocity died stops being integrated until woken |
| `nav.link` | `nav.rs` | a traversable edge between two nav nodes, the town's walkable graph |
| `drive.step(throttle)` | `driving.rs` | one fixed-step of the vehicle model the site's cars and garage share |
| `stream.sector(id)` | `stream.rs` | a deterministic chunk load keyed by `xxHash`; the same seed builds the same sector |
| `stream-golden.json` | `tests/fixtures/` | the one scripted sector both the Rust test and `scripts/test-sim.mjs` replay |

Two rules carry over from the scorer side. Nothing is invented: a consumer that
needs a figure the engine does not publish asks for it rather than
recomputing it. And the page never waits: a world read sits behind the same
bounded queue, so a slow sector surfaces as an explicit state, not a hang.

The TypeScript mirror of the simulation surface is `sim.js` + `sim.d.ts`; its
parity cases live in `scripts/test-sim.mjs` and replay the same fixture the
Rust side records.