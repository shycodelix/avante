# Patches: licence gate and the shared licences panel

Two commits from the site checkout, on top of `7c13342` (the creator-room captures).
They are the site half of piece 4: the licence gate, the one panel, and its two doors.

- Base: `7c13342737b766aba05036ae4a57da3888a32f00`
- Head: `8a8fff485f7c829ea49ba0ccf3a1870ba772c129`
- Branch they were cut from: `freebuff/fcfe3184d43816bbaa686c38` (site, detached)

## Apply

```sh
git checkout 7c13342737b766aba05036ae4a57da3888a32f00
git am --3way patches/licences-panel/0001-*.patch patches/licences-panel/0002-*.patch
```

Both patches pass `git apply --check` against that base.

## What is in them

`0001` — one licence source, one panel, two doors:

- `licenses.json` at the site root, copied from the engine repo. The only place a
  licence is written down.
- `scripts/check-licences.mjs` — the gate. Every file under `public/assets` must be
  covered by an entry's `paths` prefix, and every entry's licence must be on the
  allowed list. A miss fails the build and names the file. Wired into `prebuild`
  and `build:export`, plus `npm run check:licences`.
- `scripts/notices.mjs` — writes `THIRD_PARTY_NOTICES.md` from the JSON.
- `packages/avante-engine/src/licences.js` — grouping, filtering, badge text and
  the copy-all string, so both surfaces show the same rows in the same order.
- `components/LicencesPanel.js` + `.module.css` — the panel. Search, group
  headings, licence badges, `Copy all`, `Download`, per-row copy, `Esc`, 44 px
  rows, no network call. The list is a build-time literal.
- `components/openworld/PauseMenu.js` — Resume, Settings, Licences, Credits, with
  the panel drawn over the frozen scene and `Esc` walking back sheet → menu → play.
- `components/desktop/Apps2.js` — the same panel under `About · Licences` in the
  desktop Settings app.
- `components/desktop/DesktopShell.js` and `components/RoomWalk.js` —
  `?panel=licences` opens the panel directly, on the desk and in the world.
- `scripts/test-licences.mjs` — 9 tests, in `scripts/test.mjs`.

`0002` — the four captures at 390 and 1440, DPR 2, in `qa-reports/licences/`.

## Checks run here

- `node scripts/check-licences.mjs --root .` → 12 entries, 47 asset files covered.
- A stray file under `public/assets` fails the gate and is named.
- `node scripts/test.mjs` → 432 pass, 0 fail.
- `npm run build:export` → clean.
