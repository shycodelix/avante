# 0011 — image generation and editing (Ava part 11)

- Base: `b80d2c6` (master at the start of this pass)
- Content head: `f5b7d8d`
- Apply: `git apply patches/ava-parity/0011/0011-image-generation.patch`
- Lines: **+413 / −0** (6 files)

Ledger row: **R-117**.

## What it adds

Image generation and editing through a lane that is **off until a free or local
image model is installed**. With no lane ready, Ava says so in one line and makes
nothing.

- **`registry/image-lanes.json`** — the lane list as data: a `local`
  Stable-Diffusion-compatible lane (ready when `AVANTE_IMAGE_BASE_URL` is set) and
  a free `api` lane (ready only when `AVANTE_IMAGE_FREE_LANE` is set). No lane on
  without its env.
- **`packages/avante-engine-sdk/src/image.js`** — the shared, file-free logic:
  `assertLanes`, `laneReady`, `readyLane`, `planImage`, `planImageEdit`,
  `imageStatus`, `NO_IMAGE_LANE_LINE`, `NO_SOURCE_LINE`. A plan, not a call.
- **`scripts/ava-image.mjs`** — the CLI (`status`/`gen`/`edit`/`--check`); with
  no lane it prints one line and exits 0.

## Tests

`scripts/test-ava-image.mjs`, **7/7**, wired as the `image` part of
`scripts/test-parts.mjs`.

## Not run here

The live call to a local SD server (`/sdapi/v1/txt2img`) or the free lane is
best-effort and has **not** been run against a model in this environment; any
failure falls back to one clean line. The tested, verified surface is the
planning, the readiness gate, and the honest no-lane / no-source lines.
`npm run typecheck` was not run locally (no `tsc` installed this session); it
runs in CI, and `image.js` adds no new `.d.ts`.

## Speed

No speed target: image generation waits on a model, not on this code.

## Lines

New module, table, docs, tests and CLI; nothing existing was deleted, so the
change cannot be halved: **+413 / −0** over 6 files.

## Invariants (each proved in the test)

1. Off by default — no env, no lane, one clean line, no throw, no half-made file.
2. Env-gated — a lane is ready only when its env is set; no paid, always-on lane.
3. Full size — an edit keeps the original and never carries a width, height,
   scale or resize. Native resolution is the contract.
4. No secret — no plan, status or line carries an env value.
