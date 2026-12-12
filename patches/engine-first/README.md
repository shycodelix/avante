# engine-first — the site builds the engine from the pin

Base: `2fc5aa824b5c2b620affcbb479acab14a808b2f5` (`shycodelix/shycodelix-site`, `origin/main`, 2026-12-09 20:58)
Head: `33a9552d7307f3aa638f8ec4ce16cc96212f0e87`

Apply in order, from the base commit:

```sh
git checkout -b engine-first 2fc5aa824b5c2b620affcbb479acab14a808b2f5
git am patches/engine-first/*.patch
```

Verified: a fresh clone of `origin/main` at `2fc5aa8` takes all four patches,
builds, stamps and smokes clean, and reproduces `c2dc6ba8…`.

## What it does

`crates/avante-engine` was a fork of the engine, and the build compiled the fork.
`main` had already moved the pin to `b323d3c`, and the module was still the
fork's build — the pin was honest and the code was stale.

The crate is deleted. `scripts/fetch-engine.sh` checks out `shycodelix/avante` at
the pinned commit under `.cache/avante-engine/<sha>` (gitignored), and
`scripts/build-avante.sh` builds it there, inside the engine's own workspace so
its release profile applies.

| | before | after |
| --- | --- | --- |
| sources | `crates/avante-engine` (fork) | `shycodelix/avante@b323d3c` |
| pin | `b323d3c` | `b323d3c` |
| raw module | 88 907 B, `311aefd5…` | 88 971 B, `c2dc6ba8…` |
| `artifact.origin` | `site-fork` | `upstream` |

`c2dc6ba8…` is the module the engine publishes for `b323d3c`, byte for byte.

`check:avante` now recomputes the source digest from that checkout and holds the
module against the engine's own `avante.manifest.json`, so a pin that moved
without a rebuild fails. `check:avante:drift` compares the committed digest with
upstream's published one and no longer explains a difference away.

## Proof a pin bump changes the bytes

Built from the same recipe, in the engine's workspace:

| pin | raw module |
| --- | --- |
| `9400a3c` | 88 976 B, `57079d1b48c3f8cf6650bb77385be534dce2f9c92a3413afb8c79e882f951e09` |
| `b323d3c` | 88 971 B, `c2dc6ba86f10b3c38e5fff1282d911d34dc452d1088c19fac458723140cfbf4f` |

The engine's crate source moved 6 153 lines between those commits (`scene.rs`,
`world.rs`, `stream.rs`, `sens.rs`, `model.rs`), and the module moved with it.

## Checks run at the head

- `npm run check:avante` — ok: 25 exports, 87 kB of 96 kB, 21 engine sources verified
- `npm run check:licences` — ok
- `node scripts/verify-room.mjs` — ok: 6 props grounded, 5 destinations
- `npm test` — 437 tests, 437 pass, 0 fail
- `npm run build:export` — 31 static pages, exit 0
- `npm run engine:export` — ok
- `node scripts/check-avante-drift.mjs` — WASM digest matches upstream (`c2dc6ba8`)

## What is left

- The engine's own `avante.manifest.json` at `b323d3c` still names `4c5a59a` as
  its upstream commit, so the drift audit prints one informational line
  ("engine pin is not upstream's manifest commit"). It is not a failure and it
  goes away when the engine restamps its manifest.
- Part B of the brief (worker, streaming instantiate, typed-array protocol,
  wasm-opt budget, module layers, feature flags, benchmarks, determinism test,
  generated docs, dead modules) is not in this patch set.
- `clipfarm` and `avanteesports` were not touched.
