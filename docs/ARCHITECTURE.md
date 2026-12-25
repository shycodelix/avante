# Architecture

Avante Engine is four cores over one Rust heart. Everything a consumer touches
is a package with a contract; nothing lives only in a site.

## The four cores

| Core | Where it lives | What it is |
|---|---|---|
| **AI (Ava)** | `packages/avante-engine-sdk/src/{policy,compaction,ava-stops,ads-ledger,absorb-url,ai-cli}.js`, `crates/avante-engine/src/{absorb,telegram}.rs` | The manager: model policy and free-first lane ranking, the one compaction path, Andrew's four stops, the sponsor ledger, `/absorb`, the ledger and heartbeat, seven runtime plugins. Surfaces: the Telegram bot and the Desktop OS terminal — same brain, same ledger. |
| **Web** | `packages/avante-editorial`, `packages/avante-motion`, `packages/avante-engine-sdk/src/{web,assets,facade,engine}.js`, `examples/site-min` | Consumer sites built from engine packages alone: editorial tokens, motion primitives, data adapters, the feed. `examples/site-min` is the starter an adopter copies. |
| **App** | `packages/avante-app`, `packages/avante-engine-sdk/src/{app,core}.js` | One app shell (window frame, menus, crash-safe settings store, updater hook) shared by the Desktop OS surfaces and clipfarm. Tauri stays the desktop shell; the package never depends on it. |
| **Game** | `crates/avante-engine/src/{scene,world,procgen,model,stream}.rs`, `packages/avante-engine-sdk/src/{sandbox,procgen,render,physics-input,sim}.js`, `examples/sandbox-space` | The sandbox: scene format, prefab pipeline, rules layer, level tool — data files, hot-reloaded, over the Rust core's deterministic simulation. |

## The Rust heart

`crates/avante-engine` is dependency-free std Rust compiled to WASM (raw and
wasm-bindgen bindings) and native. It owns the simulation (ECS, broadphase,
colliders, vehicle, navigation, animation, streaming, procgen, the scene
reader) and the agent policy mirror (`absorb.rs`, `telegram.rs`). The JS SDK
mirrors it module for module; `scripts/check-avante.mjs` holds the two halves
to the same ABI, exports and source digest, so they cannot drift silently.

## Packages and their contracts

| Package | Contract |
|---|---|
| `@shy/avante-engine-sdk` | The browser SDK: runtime, tiers, governor, and the web/app/ui-rune/AI entry points. `docs/API.md`. |
| `@avante/editorial` | Measured tokens + primitives; `packages/avante-editorial/REFERENCE-TOKENS.md`, `apps/web/ENGINE_WEB_CONTRACT.md`. |
| `@avante/motion` | Springs, reveal/stagger, follower, route transition, reduced-motion guard, frame budget. |
| `@avante/app` | The app shell: windows, menus, settings store, updater hook. `packages/avante-app/README.md`. |
| `@avante/embedded` | The SDK copied whole with a digest manifest, for consumers building with the engine repo unreachable (`scripts/build-embedded.mjs`). |

## Consumers and pins

Two consumers pin this repository by commit: shycodelix-site (WASM artifact +
stamp) and avanteesports (lock). Clipfarm is vendored whole under
`vendor/clipfarm/` inside Avante Engine; its repo is sunsetting and it is not
a consumer, so no sync or patch is sent to it. Pins move only through the
gate: `scripts/dispatch-consumers.mjs` asks each consumer to move its own pin
after a green build on master, and `scripts/pin-guard.mjs` +
`scripts/consumer-convergence.mjs` verify drift and convergence. A pin is
never edited by hand in another repo from here.

## Gates

Every claim names its check. The full list — cargo, tsc, WASM budget, licence,
motion, data, pin, drift, convergence, captures — is wired in `.github/`:
`ci.yml` (engine job), `engine.yml` (build + consumer dispatch), and the
site-side workflows for the consumers' own builds.

## Weight

Published numbers, measured on the CI software renderer and in the committed
stamp (`bash scripts/build-avante.sh`; `node scripts/check-wasm-budget.mjs`):

| Measure | Value (2026-12-16, Binaryen 134) | Gate |
|---|---|---|
| Raw WASM | 77,558 bytes raw / 34,470 gzip (was 88,971 / 35,891) | `crates/avante-engine/wasm-budget.json`: ≤79.6 kB raw, ≤35.4 kB gzip (+5%) |
| Bindings WASM pair (upstream artifact, opt-in; not deployed) | 131,156 bytes raw / 56,306 gzip (was 189,789 / 63,333) | same file: ≤134.5 kB raw, ≤57.8 kB gzip (+5%) |
| Node suites | cargo workspace tests, 518 SDK smoke checks, the four-core proofs (`cores` part) | `npm test` (`scripts/test-parts.mjs`) |
| Captures | sandbox at 390 + 1440, DPR 2, SwiftShader | `captures` job in `ci.yml` — a blank or rule-less frame fails |
| Cold start | 67 ms | `numbers` job 157433656495 in CI run [50994816086](https://github.com/shycodelix/avante/actions/runs/50994816086), artifact `runner-numbers`, measured 2026-12-22T06:56:45.943Z on linux SwiftShader (software), DPR 2, 1440x900 |
| Idle memory | 10,000,000 bytes heap / 136,818,688 bytes RSS (9.5 MiB / 130.5 MiB) | same run and artifact |
| Sandbox frames | 60 fps | same run and artifact |

Cold start, idle memory and sandbox fps are measured by the `numbers` job in
`ci.yml`; the values above come from the `runner-numbers` artifact of CI run
50994816086 (job 157433656495, measured 2026-12-22T06:56:45.943Z). No figure is
invented here. A change that grows either artifact past its ceiling fails
`check-wasm-budget` before it lands; a change that slows either committed bench
baseline (queries, media) by more than its gate fails `ci.yml`'s bench steps.
