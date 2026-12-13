# Room 07: the five MengTo room skills — patch for `shycodelix/shycodelix-site`

The site commit is on `main` already. This holds the same content as one patch.

- Base: `df747292` (R-064)
- Content of the head: `f2d4bb8f` (R-065)
- Apply: `git apply 0001-room-07-the-five-MengTo-skills.patch` (checked with
  `git apply --check` on the base; 8 files, +741 / −106 lines)

## What it does

Read from `MengTo/Skills`, `ROOM-07.md` and the five skill files, all MIT and
vendored under `docs/room07-skills/`. The codes give the technique; the look
stays the room's: ink, paper, the room's own light, one accent `#FE3C01`.

- **build-a-cyberpunk-room.** `pick()` returns one action per ray and stops at a
  solid surface with no action. The door behind the shelf is that surface, so a
  click that passes a book and lands on the door does nothing. `walkToDesk()`
  proves the doorway-to-desk route against the desk and arm boxes.
- **build-readable-3d-books.** The spread is two pages held at the gutter; the
  turning leaf uses `leafAt()`, which has a rotation and no scale, so the print
  cannot stretch. Arrow keys and the Previous/Next buttons turn it.
- **inspect-game-cartridges.** A case lifts out of its slot, turns in quarter
  turns to a full circle, and `setBack()` returns it to the exact slot pose.
- **model-retro-consoles.** Two vintage machines and a CRT on the shelf, keys
  and cables in their sockets, the desk monitor running the room's track list.
- **animate-a-station-sign.** Two rows held eight seconds each, wiped in 1.4 s
  per lamp, with a lamp emission floor of 0.34 so the housing never goes out.

Keyboard and touch: five buttons, each at least 44×44 on the phone (measured
69×44 … 184×44 at DPR 2), one letter key each, arrows for the page and the
cartridge, Escape to put the thing down. Escape does not reach the desk, which
would otherwise close the room's window.

The rules live in `lib/room07/skills.js`, with no three.js and no DOM, so the
traps are tests: `a click on a book never opens the door behind it`, `a page
turn never stretches the print`, `a cartridge returns to its slot`, `the sign
never blanks between labels`, `every interactive thing answers to keyboard and
to a 44 px touch target`.

The old streamer room's card-only book and cartridge are replaced, not kept:
`Room07.js` 387 lines, 318 added and 102 removed in this patch.

## Gate

`npm test` 456 tests, 455 pass, 0 fail (six new named properties); eslint 0;
`tsc` 0; `build:export` exit 0. Frame cost from the CI browser, DPR 2:
390×844 5 fps / 200.0 ms / 6 calls / 3690 triangles; 1440×900 3 fps / 333.3 ms /
6 calls / 3690 triangles (SwiftShader). Before, at DPR 1 only: 1440×900
7.7 fps / 129.65 ms / 5 calls / 1744 triangles — the same room, more pixels, one
more call for the door, and the consoles and cables. A DPR 2 "before" run was
not made: this chat has no browser, and the CI job only started printing the
room's numbers with this change.

No `prefers-reduced-motion` anywhere; motion is never reduced.
