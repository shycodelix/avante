# Wangan: a run with an end — patches for `shycodelix/shycodelix-site`

The site commit is on `main` already. This holds the same content as one patch.

- Base: `b5fa48d7` (R-013 #22)
- Content of the head: `3d0e055e` (R-013 #23)
- Apply: `git am 0001-*.patch`

## What it does

- A clock with an end: three minutes or 5.2 km, whichever comes first.
- A pause on P or Escape, and a result plate with time, distance and top speed
  that offers Race again.
- The card is versioned, and the old cabinet's save (`shycodelix.wmmt.card`,
  no version field) is read once and copied forward. A truncated file, a file
  that is not a save and a newer build's card never wipe anything.
- No binary WMMTD_XYZ.EXE save format exists in this repository, so none was
  invented; the card shape is the one the code reads.
- No `prefers-reduced-motion` handling, anywhere.

## Gate

`npm test` 445 tests, 444 pass, 0 fail. eslint 0, `tsc` 0, `build:export` exit 0.
Added frame cost: 72.6 ns per frame for the race clock. Not viewed in a browser.
