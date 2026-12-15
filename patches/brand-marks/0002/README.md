# 0002 — one client wall with real brand marks, one footer names strip

Consumer: `shycodelix-site` main `480c3e4ddb53f9ffb2b71781ccdbfe17e6885942`.
Patch: `0002-brand-marks.patch` (532 KB, binary patch for the PNG/SVG assets).
Dispatch `apply-set.yml` with `set=brand-marks/0002`.

Files changed (source): `app/brandWall.js`, `app/home.css`,
`components/HomeView.js`, `lib/home-data.js`, `scripts/test-home-sections.mjs`,
`scripts/measure-home-sections.mjs`.
Files added: `public/brands/axa-philippines.svg`, `whatnot.svg`, `alorica.svg`,
`intouchcx.svg`, `glitch-agency.svg`, `gazoop.png`, `nooga-taxi.png`,
`polaris-esports.png`, `lionne-esports.png`, `abaddon-esports.png` and
`PROVENANCE.md` (the 10 supplied logos + provenance, copied as supplied).

## What changed

- **Deleted the duplicate lists:** `div.ho-client-roll` (21 rolling text names),
  the footer `div.ho-foot-wall` (mark/word grid), their CSS
  (`.ho-client-roll`, `.ho-client-name`, `.ho-foot-wall`, `.ho-foot-mark`,
  `.ho-foot-word` and their mobile rules), and their old test assertions.
  "Roll on" / "roll off": the section keeps one wall, the footer keeps one
  marquee.
- **One wall, 21 slots:** `section#clients > .ho-clients-wall` now maps
  `WALL_ORDER` once. Each name resolves to either its mark or its wordmark.
  `MARKS` has 20 marks (10 existing + 10 supplied); `WORDMARKS` has only
  `UNITY Productions`; `WALL_ORDER` has all 21 in one order; `HOME_CLIENTS` is
  `WALL_ORDER`, so the footer marquee uses the same order.
- **Ten new marks in `MARKS`** with the supplied native dimensions and ink:
  AXA Philippines 100×100 dark, Whatnot 512×99 dark, Alorica 443×127 dark,
  IntouchCX 241×37 **light**, Glitch Agency 200×200 dark, Gazoop 250×200 dark,
  Nooga Taxi 1500×400 dark, Polaris Esports 4551×951 dark, Lionne Esports
  2049×2049 dark, Abaddon Esports 2048×2048 dark.
- **No recolour filter:** the old `filter: brightness(0) invert(1)` is gone.
  Dark-ink marks sit on a white plate (`#ffffff`) so they read on the black
  section; light-ink marks (IntouchCX, Tencent Games, VNG) render as supplied
  on black with no plate. Checked by eye: IntouchCX white/green knockout reads
  as is; Polaris pale blue reads on its white plate; Gazoop black/orange reads
  on its white plate; Abaddon purple square and Glitch dark square read on
  their plates.
- **Section height follows the deleted roll:** `.ho-clients` desktop height
  2471 px → 1491 px (the deleted roll was 980 px), so the media grid keeps its
  previous height. Footer height stays 573 px. `.ho-foot-marquee` is now
  width-constrained (`width: 100%; min-width: 0; max-width: 100%`), which
  fixes the 390 px footer stamp being pushed off-screen by the marquee track,
  and the mobile stamp gets `margin-right: 56px` so it clears the fixed `play`
  corner label.
- **Palette/motion:** black, white, existing `#FE3C01`/`--ed-orange`; no new
  colours. No motion removed or reduced; no `prefers-reduced-motion` branch.

## Standing rules

1. **Speed:** not speed work. No speed claim is made and no timing number is
   claimed.
2. **Lines removed vs added:** 155 removed / 158 added text lines across 7 text
   files (6 modified: `app/brandWall.js` 10/12, `app/home.css` 97/29,
   `components/HomeView.js` 27/14, `lib/home-data.js` 3/3,
   `scripts/measure-home-sections.mjs` 6/6, `scripts/test-home-sections.mjs`
   12/78; new `PROVENANCE.md` 16 added). Plus 10 binary logo files (458,445
   bytes total), not counted as text lines. Format is removed/added.
3. **Bug fix as property test:** new test in `scripts/test-home-sections.mjs`:
   "each client name shows in exactly one visible list on the home, and every
   `WALL_ORDER` name resolves to a mark or a wordmark". It failed on base
   `480c3e4` (exit 1: `ho-client-roll`/`ho-foot-wall` present; `MARKS.length`
   10, expected 20) and passes after.
4. **Invariants touched and proof:**
   - **One wall, one marquee:** source assertions (one `ho-clients-wall`, one
     `ho-foot-marquee`, zero old classes) + rendered DOM at 1440/390:
     `.ho-clients-wall` 1, `.ho-foot-marquee` 1, `.ho-client-roll` 0,
     `.ho-foot-wall` 0. Counterexample to the old test: old source contained
     all four old class names and two client lists.
   - **Every client resolves once:** `WALL_ORDER` 21 unique; property over all
     21 names: exactly one of `MARKS` or `WORDMARKS`, once in `WALL_ORDER`;
     `HOME_CLIENTS === WALL_ORDER` (property test, 84 runs per property).
   - **Supplied assets, native size:** all 10 supplied filenames exist; test
     checks `src`, `width`, `height` against the brief; PNG headers match
     2048², 2049², 1500×400, 250×200, 4551×951; SVG root sizes match 200²,
     100², 512×99, 443×127, 241×37.
   - **Marks show on black:** rendered at 1440×900 and 390×844: all 20 wall
     images complete with `naturalWidth > 0`, rendered box > 0 in both axes,
     each box inside its cell, computed `filter: none`; all 17 dark marks have
     `background: rgb(255, 255, 255)`; the 3 light marks have transparent
     background; no horizontal overflow
     (`scrollWidth - innerWidth = 0` both widths).
   - **Footer single strip:** footer marquee has `[0,1].map` (two loop copies)
     and maps `HOME_CLIENTS`; no footer mark/word block remains.

## Measured (local static export, Chromium 1440×900 and 390×844)

| Measure | 1440 | 390 |
|---|---:|---:|
| page height | 7592 px (was 8572; −980) | 6910 px |
| `#clients` y / h | 5108 / 1491 | 4885 / 1465 |
| wall box (w × h) | 1296 × 252 (7 × 3 = 21 cells) | 350 × 683 (2 × 11 rows, 21 cells) |
| footer y / h | 7019 / 573 | 6558 / 351 |
| horizontal overflow | 0 px | 0 px |
| wall marks loaded / inside cell | 20/20 | 20/20 |
| wall / marquee / old roll / old footer wall | 1 / 1 / 0 / 0 | 1 / 1 / 0 / 0 |

Captures (not in the patch): `qa/brand-marks/home-1440-full.png`,
`home-390-full.png`, `clients-1440.png`, `clients-390.png`,
`footer-1440.png`, `footer-390.png`.

Readback on the client lists: the wall has exactly one slot per brand (20
mark figures with alt + visually hidden caption, 1 visible `UNITY Productions`
wordmark); the footer track has exactly two copies per brand for its loop.
No brand name is repeated inside the wall; the old rolling text list and
footer mark/word list are absent from HTML, CSS and JS.

## Gates run on the patched clone

- `npm test`: 521 tests, 520 pass, 1 skipped, 0 fail (one earlier run hit two
  pre-existing flaky `test-room07-arcade` property cases; the focused file and
  the full rerun passed).
- `npm run typecheck`: pass.
- `npm run build:export`: pass.
- `node --test scripts/test-home-sections.mjs`: 8/8 pass.
- `git apply --check` and replay-to-identical on clean `480c3e4`: pass.

## How this was checked

- `git apply --check` on a clean tree of `480c3e4` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- The new property test fails on the base tree and passes on the patched tree.

This pass publishes a patch set into `shycodelix/avante`. It does not push to
the consumer: Buffy lands `brand-marks/0002` on `shycodelix-site` with
`apply-set.yml`.
