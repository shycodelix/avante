# Creator room — patches for `shycodelix/shycodelix-site`

The sandbox cannot push to `shycodelix/shycodelix-site`, so the three commits of
the creator room travel as patches. They apply on top of the world asset pass,
which is already on `main`.

## Where they go

- Repo: `shycodelix/shycodelix-site`
- Base commit: `076d67905379791e242bb9034761498a7813e624`
  (`build(export): rebuild out/ for the world asset pass`)
- Head after apply: `7c13342737b766aba05036ae4a57da3888a32f00`
  (the author's tree; a copy can have a different hash, the content is the same)

## Apply

From the root of the `shycodelix-site` checkout, on the base commit:

```sh
git checkout 076d67905379791e242bb9034761498a7813e624
git am --3way patches/creator-room/*.patch
npm ci
npm run build:export
```

`npm run build:export` rebuilds `out/` and runs the room gate
(`scripts/verify-room.mjs`). The patches do not carry `out/`: it is build
output.

## The three commits

1. `feat(engine): a fixed 60 Hz room step, because a room is not a car`
2. `feat(room): the creator room, composed after the reference and rebuilt as a place`
3. `docs(room): the frames the room is judged on`

## What to look at

- Route: `/room` — one room, first person, eye at 1.65 m.
- Five props, five destinations: monitor → `/work`, poster → `/`, lava lamp →
  `/os?mode=world`, phone → `/links`, game box on the shelf →
  `/os/desktop/?win=games`.
- Engine addition: `packages/avante-engine/src/room.js` (capsule, bodies, door,
  drawer, lift). It is exported from the package barrel and has 16 tests in
  `scripts/test-room.mjs`.

## Checks that passed on the author's tree

- `node scripts/test.mjs` — 423 pass.
- `node scripts/verify-room.mjs` — table matched, 6 props grounded, 5
  destinations, licence list clean.
- `npm run build:export` — clean.

## Known gaps, stated plainly

- The window's skyline reads as a dark sky with a few lit windows. The building
  silhouettes are there but not prominent.
- No measured frame time on a mid phone yet (the brief asks for under 16.6 ms at
  `Balanced`). The sandbox only has a software rasteriser, so a number from it
  would be meaningless.
- The physics runs in JavaScript. The brief asks for the rigid-body step in
  Rust; the engine's Rust core has no room step yet, so `room.js` is the source
  of truth and the port target.
