# home-sections 0001 — the editorial home at `/`

This set applies on top of `patches/room-quiet/0001` and `0002`. It replaces the
dark reader mount at `/` with the editorial home in the look already carried by
`app/editorial.css`: Outfit 166/166, -6.64 tracking, weight 600, 36/54
statement, black on white, one accent `#FE3C01`, asterisks on heads and
parenthetical numbering.

## What was missing on `/` and is now added

| Reference section | Before | Now |
|---|---|---|
| hero | dark reader head, no media bleed | y 45, h 810; 1500 px media band, 37.6 px bleed each side |
| intro statement + pill | statement existed inside the reader head, no pill at y 1403 | 36/54 statement at y 900, h 717; pill 260.4×54 r26 at y 1403 |
| play | missing | play circle 157.4×94 r70 at x 633.7, y 1955.9; y 1617, h 771.8 |
| featured work* | flat list of links | y 2388.8, h 2724.4, padding 130/0/80; 13 cards 327.7×306.6, gap 10 |
| what i do* | 4-row capability list | heading x 35, y 5233.1; 3 pillars (01)–(03), 18 sub-numbers (01.01)–(03.06) |
| clients* | missing | inverse band; heading x 301.4, y 6566.7; one small line; 16 real client names |
| got a project in mind? / let’s talk + email | only a small contact heading | closing block with email; footer stamp `SHY* /26` |

Content comes only from the 13 works in the record (`lib/home-data.js`) and the
real profile/roles/clients. A work with no measured number keeps the literal
`(fill: numbers)` marker in `lib/home-data.js`; the marker is not printed on the
page. `ti11` carries the verified `9–12th · The International 2022` result.

## Measured at 1440 (devicePixelRatio 2, cloud Chromium)

| section | y | h | target y | target h |
|---|---:|---:|---:|---:|
| ho-hero | 45 | 810 | 45 | 810 |
| ho-intro | 900 | 717 | 900 | 717 |
| ho-play-sec | 1617 | 771.8 | 1617 | 771.8 |
| ho-featured | 2388.8 | 2724.39 | 2388.8 | 2724.4 |
| ho-what | 5113.19 | 1453.5 | 5113.2 | 1453.5 |
| ho-clients | 6566.69 | 1260 | 6566.7 | 1260 |
| ho-close | 7826.69 | 1340 | 7826.7 | 1340 |
| ho-foot | 9166.69 | 1203.3 | 9166.7 | 1203.3 |

- Page height at 1440: **10434** (reference 10434, gap **0**).
- Headings (all four, including the hero `h1`): **166 / 166 / -6.64 / 600**,
  Outfit — delta 0 on size, line, tracking and weight.
- Statement: **36 / 54** at y 1005. Pill: **260.39 × 54**, radius **26**,
  `rgb(254, 60, 1)`, y **1403**.
- Play: **157.39 × 94**, radius **70**, at x **633.69**, y **1955.89**.
- Card: **327.69 × 306.59**, grid gap **10 px**.
- One `<h1>` on the page; horizontal overflow 0.

## Measured at 390 (devicePixelRatio 2)

Page height **9374**, horizontal overflow 0. Sections:
hero y 72 h 378.91; intro y 450.91 h 664; play y 1114.91 h 300; featured
y 1414.91 h 4314.69; what y 5729.59 h 1730.59; clients y 7460.19 h 1132.56;
close y 8592.75 h 339.31; footer y 8932.06 h 391.8. Headings 44.97/44.97/-1.8/600.

## Visual rules kept

- Four corner labels `shy*`, `work`, `lab`, `about` stay difference-blended, no
  bar background, 44 px tap targets. On the white home the fixed `.cb-set`
  wrapper was a stacking context that isolated the white labels from the page;
  it is static on this route so the labels invert over white and the dark
  clients band. `lab` opens `/os`; no link to yanxinzhang.com exists.
- Black on white, one accent, asterisks on heads, parenthetical numbering.
- Every new section is wrapped in the site's editorial `Reveal` entrance
  motion; no reduced-motion branch.
- Captures: `qa/home-sections/home-1440.png` (2880×20868, stitched from DPR-2
  viewport segments) and `qa/home-sections/home-390.png` (780×18748), plus
  segment views in `qa/home-sections/`.

## Checks

- `npm test`: 486 tests, 485 pass, 0 fail, 1 skipped.
- `npm run typecheck`: 0. `npx eslint@9.39.2 .`: 0.
- `check:motion` (full): 0. `check:content`: 0. `check:components`: 0.
- `check:design`: 0. `check:export`: 0 — `/` is 198 KiB JS gzip of 280 KiB budget.
- `npm run build:export`: 0.
- `git apply --check`: 0 on a clean tree with room-quiet 0001+0002 applied, and
  0 when all three sets are applied in order.
- Process count at end: check `ps -e --no-headers | wc -l` (recorded in the
  chat reply).

## Standing rules on this part

- **100× faster:** not met and not claimed. This is a layout and copy addition;
  no before/after keystroke timing was taken.
- **Delete half the lines touched:** not met. The set adds 613 lines and removes
  106 (net +507); the CSS boxes are what hold the page height.
- **Bug fixes as property tests:** 6 new tests in `scripts/test-home-sections.mjs`
  (13 slugs in order + existing card files, 12 `(fill: numbers)` markers plus
  the real `ti11` metric, continuous `(01.01)–(03.06)` numbering, section order
  and one `h1`, all sections revealed with no reduced-motion branch, visual
  rules and measured CSS values). The missing `scripts/test-home-review.mjs`
  reference is removed from `scripts/test.mjs` so the suite runs.
- **Implicit invariants found and proved / counterexample:** every work's
  `og` file exists (test); every pillar item has a unique continuous number
  (test); only one `h1` (test + export check); the corner labels must blend
  with the page, not a fixed wrapper — the counterexample was the white home
  where `shy*`/`work` were white on white, fixed by making `.cb-set` static on
  this route; the footer must override the global `.page footer` black band —
  found in the capture and fixed before the final build.
