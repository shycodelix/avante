# Image generation and editing (Ava part 11)

Ava makes and edits images through a lane that is **off until a free or local
image model is installed**. With no lane ready she says so in one line and makes
nothing — no paid API, no silent failure, no half-made file. An edit keeps the
original at full size, because this repo never downscales an asset and an edit is
an asset.

## The two files

- `registry/image-lanes.json` — the lane list as data. A `local` lane runs an
  open image model on the person's own computer and is ready when its endpoint
  env (`AVANTE_IMAGE_BASE_URL`) is set; an `api` lane is a free, no-card lane and
  is ready only when its enable env (`AVANTE_IMAGE_FREE_LANE`) is set, so it is
  off by default. No lane is on without its env — that is the whole point.
- `packages/avante-engine-sdk/src/image.js` — the shared, file-free logic every
  entry point imports: `assertLanes`, `laneReady`, `readyLane`, `planImage`,
  `planImageEdit`, `imageStatus`, and the two fixed lines `NO_IMAGE_LANE_LINE`
  and `NO_SOURCE_LINE`.

The node runner that actually calls a lane is `scripts/ava-image.mjs`.

## The functions

| Function | What it does |
|---|---|
| `assertLanes(doc)` | Refuses a broken table (empty, duplicate id, unknown type, a local lane with no endpoint env, an api lane with no enable/key env). |
| `laneReady(lane, env)` | Whether one lane is ready: a local lane when its endpoint env is set, an api lane when its key or enable env is set. Nothing is ready by default. |
| `readyLane(doc, env)` | The first ready lane in table order, or `null`. |
| `planImage({ prompt, doc, env })` | `{ ok: true, lane, type, request }` when a lane is ready; `{ ok: false, line }` — one honest line — when none is, or when the prompt is empty. A plan, not a call. |
| `planImageEdit({ source, prompt, doc, env })` | The same, for an edit. The source is a link or a local file; the request always carries `keepOriginal: true` and never a width, height, scale or resize. No source is one line; no lane is one line. |
| `imageStatus(doc, env)` | One line: the ready lane's name, or the no-lane line. |

## The CLI

```sh
node scripts/ava-image.mjs status                       # the lane, or the no-lane line
node scripts/ava-image.mjs gen "a quiet harbour at dawn" out.png
node scripts/ava-image.mjs edit <link|file> "pink sky" out.png
node scripts/ava-image.mjs --check                      # the table is valid
```

With no lane set, every path prints one line and exits 0 — "off" is a normal
state, not an error. The live call to a local Stable-Diffusion server
(`/sdapi/v1/txt2img`) or the free lane is best-effort and has **not** been run
against a model here; any failure falls back to one clean line. No endpoint or
key is ever printed.

## The four invariants, each proved

`scripts/test-ava-image.mjs` (the `image` part of `scripts/test-parts.mjs`):

1. **Off by default** — with no env, no lane is ready and the plan is one clean
   line, never a throw and never a half-made file.
2. **Env-gated** — a lane is ready only when its env is set; no paid, always-on
   lane.
3. **Full size** — an edit plan always keeps the original and never carries a
   width, height, scale or resize. Native resolution is the contract.
4. **No secret** — the plan, the status and the lines carry no env value.

## Speed

No speed target: image generation waits on a model, not on this code. No
before/after claim.
