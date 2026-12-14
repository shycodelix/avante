# 0002 — Spotlight finds files, Finder is a tile grid, the room has three display modes

Applies on top of `0001` (base `1e37767`). `git apply --check` on a tree with
`0001` applied: exit 0.

## 1. Spotlight finds files and folders

- `lib/desktop/fileindex.js`: one walk of the home tree on the first open of
  Spotlight, into a flat index of `{ path, name, folder, kind }`.
  **The cap is 50 000 entries** (`INDEX_CAP`), and a walk that stops says so in
  the dialog.
- One worker: `createHomeIndex` answers the same promise to every caller while
  the walk runs, and a new tree starts a new walk.
- Rank: exact name 1000, name prefix 800, name substring 600, path prefix 400,
  path substring 200, plus a shorter-path tie-break.
- Each hit shows its folder under the name. Enter opens the folder that holds
  the hit in Finder; a click still opens the file.
- Measured in the browser: `Cmd/Ctrl+Shift+K` → type `notes` → four rows, the
  file row `notes.txt` under `/home/shy` → Enter → Finder at `/home/shy`,
  Spotlight closed.

**Bug found and fixed:** the site's command palette listened for Cmd/Ctrl+K in
the capture phase on `window`, so it took the key before the desk ever saw it,
and Cmd+Shift+K opened "Site commands" instead of Spotlight. The rule is now
`SHORTCUTS.sitePalette(event, { desk })`: the desk owns the key while it is on
screen. Property test in `scripts/test-desk-repair.mjs`.

Property tests (`scripts/test-desk-fileindex.mjs`, 6): every indexed path is
inside the home root; a child named `..`, `.` or `a/b` is refused, so a path
never escapes; 120 random trees stay inside the root, under the cap, with no
duplicate path; the cap stops and says so; the ranking order; one walk for two
callers.

## 2. Finder is a tile grid

Measured with `getComputedStyle` and `getBoundingClientRect` in the browser:

| | 390 × 844 | 1440 × 900, window 520 px | 1440 × 900, window 1320 px |
|---|---|---|---|
| columns | **3** | 3 | **7** |
| column width | 103.3 px | 167.3 px | 144.8 px |
| tile | **96 × 96 px** | 96 × 96 px | 96 × 96 px |
| tile radius | **12 px** | 12 px | 12 px |
| gap | **12 px** | 12 px | 12 px |
| name under the tile | **11 px** | 11 px | 11 px |

Hover, measured: `transform: matrix(1, 0, 0, 1, 0, -2)` (a 2 px lift) and the
border goes from `rgba(0, 0, 0, 0)` to the line colour. Double click opens.
The size and the modified time moved into the tile's tooltip; the header row is
gone.

## 3. Three display modes for the room

`lib/desktop/display.js`, wired into `components/room07/Room07.js`. **F** cycles
windowed → borderless → fullscreen → windowed. **Shift+F** also writes the mode
down. Measured in the browser, one page, one canvas:

| press | `data-display` | browser full screen | canvas node | fps | draws |
|---|---|---|---|---|---|
| start | windowed | no | `ru5ub71pnfh` | 16 | 5 |
| F | borderless | no | `ru5ub71pnfh` | 16 | 5 |
| F | fullscreen | **yes** | `ru5ub71pnfh` | 21 | 5 |
| F | windowed | no | `ru5ub71pnfh` | 18 | 5 |

The canvas element is the same node through all three, and the frame counter
keeps running: no reload, no re-init, no lost state.

Saved mode: Shift+F wrote `shy.room.display = "fullscreen"`; a reload came back
as **borderless** with the stored value intact, because a load has no gesture
for the browser's full screen. A plain F writes nothing.

Property tests (`scripts/test-desk-display.mjs`, 5): the cycle is a cycle of
three; F does not write the store and Remember does; a wrong or throwing store
reads as windowed (200 random strings); a saved fullscreen loads as borderless;
full-screen state is read from the document, not assumed.

## 4. Lab grid hover and route transitions

Lab tile hover, measured: `transform: matrix(1, 0, 0, 1, 0, -2)`, border
`dashed` → `solid`, colour → `rgb(254, 60, 1)` (the accent). Route transitions
already existed (`main, .cs, .desk { animation: routeIn 400ms ease-out both }`);
no change was needed, and none was made.

## 5. The yxz re-measure, measured vs stored

`refs/yxz-measured-1440.json`, read on `/` in this build. Tolerance is 1 px.

| value | stored | measured 1440 | delta | measured 390 | delta |
|---|---|---|---|---|---|
| `body.fontFamily` | Outfit | Outfit | 0 | Outfit | 0 |
| `hero.h1.fontSize` | 166 | 166 | **0** | 44.967 | −121.033 |
| `hero.h1.lineHeight` | 166 | 166 | **0** | 44.967 | −121.033 |
| `hero.h1.letterSpacing` | −6.64 | −6.64 | **0** | −1.79868 | +4.84132 |
| `hero.h1.fontWeight` | 600 | 600 | 0 | 600 | 0 |
| `hero.h1.lines` | 3 | 3 | 0 | 3 | 0 |
| `statement.fontSize` | 36 | 36 | **0** | 20 | −16 |
| `statement.lineHeight` | 54 | 54 | **0** | 30 | −24 |
| `accent` | #fe3c01 | #fe3c01 | 0 | #fe3c01 | 0 |
| `page.height` | 10434 | 7429 | **−3005** | 8317 | −2117 |
| `paper` | #ffffff | #0b0c0b | not carried | #0b0c0b | not carried |

At 1440 every type value is exact. Two values are off and are named:

1. **`page.height` is 7429 against 10434, −3005 px.** The page is 3005 px
   shorter than the reference. That is a content-length difference, not a type
   or spacing one: the reference's own page carries more sections.
2. **`paper` is `#0b0c0b`, not `#ffffff`.** The reader is a dark page on
   purpose; the reference's white paper is not carried. This is a design
   difference, and it is reported, not passed.

At 390 the type is fluid by design, so every size differs from the 1440
reference; the accent and the face are the same.

## Gate

| check | result |
|---|---|
| `npm test` | 480 tests, 479 pass, 0 fail, 1 skipped |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build:export` | exit 0 |
| `git apply --check` on `0001` | exit 0 |

## Not done

- The 100× rule: no part of this pass is a 100× speed-up. The file index is one
  walk instead of one walk per keystroke, which is a constant-factor change; the
  measured cost of a keystroke before and after was not taken, so no speed-up is
  claimed.
- The room's frame rate is untouched, as asked.
