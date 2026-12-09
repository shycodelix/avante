# Patches: room fixes (monitor, prop keys, skyline)

Three commits from the site checkout, cut from `origin/main` as it was when this
batch started. Not based on `7c13342`.

- Base: `871b67d` — `build(export): rebuild out/ for the creator room`
- Head: `07e7473f7b17dfc79d228764de7b67c350abced2`
- Branch they were cut from: `room-fixes` (local, in the site checkout)

## Apply

```sh
git checkout 871b67d
git am --3way patches/room-fixes/0001-*.patch patches/room-fixes/0002-*.patch patches/room-fixes/0003-*.patch
```

All three pass `git apply --check` against that base.

## What is in them

`0001` — five destinations open without aiming:

- `components/creator-room/destinations.js` (new): the one mapping from prop to
  destination, from number key to destination, and the list the HUD draws.
- `components/creator-room/scene.js` (keys only, in `0002`): number keys 1 to 5
  call the same action the crosshair calls.
- `components/CreatorRoom3D.js`: a five-item list in the pause menu, each row a
  button, 44 px tall, plus the line "Or press 1 to 5 anywhere in the room".
- `app/room/room.css`: the list's styles.
- `scripts/test-room.mjs`: five tests — each prop opens its own destination, each
  key opens the right one, the list matches the props, every href has a page in
  `out/`, and the monitor's screen faces the room.

`0002` — the screen faces the room, and the window is a city:

- The screen plane moved from `monitorZ + 0.012` facing `+Z` (behind its own
  bezel) to `monitorZ - 0.012` turned to face `-Z`, into the room.
- The skyline is three ranks instead of two, closer to the glass, with the
  roofline inside the window opening and a grid of small lit windows merged into
  two draw calls. The key light, the fill and the practicals are unchanged.
- `scripts/verify-room.mjs` fails if the screen turns back to the wall, if the
  screen sits behind the bezel, or if the skyline loses its ranks.

`0003` — `out/` rebuilt, and the captures in `qa-reports/room-fixes/`.

## Checks run here

- `node scripts/test.mjs` → 428 pass, 0 fail (base had 423).
- `node scripts/verify-room.mjs` → 6 props grounded, 5 destinations, 4 credits.
- `npm run build:export` → clean.
- Live, in the browser: keys 1 to 5 went to `/work/`, `/`, `/os/?mode=world`,
  `/links/`, `/os/desktop/?win=games`.
