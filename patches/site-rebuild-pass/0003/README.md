# 0003 — The word rows hold one line, the ghost sits above the title

Consumer: `shycodelix/shycodelix-site` at **`12667560`**. Patch: `site-rebuild.patch`.
Files: 1 (`app/editorial.css`).

Follows `0001` (the editorial rebuild, `c2d4627`) and `0002` (the home's ink and
paper, `12667560`). No other file changes. The set is landed on the consumer's
`main` in the same pass, by the same runner.

## The two known faults

**The home's first row wrapped at 1440.** `.stmt-rows` was sized with a fixed
`clamp(2rem, 7.4vw, 6.4rem)`: at 1440 that is 102 px inside a 912 px column,
while the row `shycodelix is a video editor` is 10.6 times its font size wide
(1086 px). The browser broke the row before its last word, so the sentence read
`… is a video` / `editor` — a break the design never chose. At 390 the same row
measured 357 px and fitted by luck.

**The case-page ghost sat under a wrapped title.** `.st-ghost` was absolute at
the head's top edge and 160 px tall at 1440. Every title long enough to wrap put
its second line inside those letters: at `/work/acadarena/` the title's two
lines overlapped the ghost over 182,725 px². Measured before the fix: ghost
144 px tall, title 154 px over two lines, full overlap.

## What changed

- `.stmt` is a size container (`container-type: inline-size`) and
  `.stmt-rows` is `min(clamp(...), calc(100cqw / 10.7))`. `100cqw` is the
  statement's own column — 912 px in the hero grid at 1440, 357 px at 390 — so
  the longest row fills the column and the others sit inside it, all at one
  size. 10.7 is the measured ratio of the longest row to the font size, with
  about 1% of slack; the comment in the file says to measure it again if the
  face or the words change.
- `.stmt-row` is `white-space: nowrap`. The size above is the fit; this is the
  guard, so a row can never wrap even if the ratio is ever wrong.
- `.st-ghost` is in the flow, on its own line above the title, with a small
  margin under it and one line of height (`line-height: 1.02`). Its size drops
  one step (`clamp(2.6rem, 11vw, 9rem)`), it keeps the same right-edge crop and
  it still never touches live type: measured overlap is now 0 at 390 and 1440.

## Also fixed in the same pass, at 390 and 1440

- `.page.cr` gets `padding-bottom: var(--ed-bar)`: the fixed bottom bar no longer
  covers the last block (the `SHY* /26` foot) at the end of a scroll.
- Tap targets: the bar's mark and items carry a pseudo-element box that reaches
  12 px past the text on each side and 10 px above and below, so a 24 px word is
  a 44 px target without moving the layout; `cr-foot-links`, `cr-socials`,
  `st-foot-links` and the `view all work` link are 44 px tall
  (`inline-flex`); the about page's dense record list reaches its 44 px with the
  same negative-inset box; `.cb-desk-close` is at least 44 px wide as well as
  44 px tall.
- The `view all work` rule names the `.cr-viewall` wrapper, not `.shy-btn`:
  `check:components` reserves the shared button class to `app/shy-ui.css`.

## Measured

Headless Chromium over the exported build, full device pixel ratio, native CSS
pixels, at 390 and 1440 for `/`, `/about/`, `/work/` and `/work/acadarena/`:

- document `scrollWidth` equals the viewport on all eight runs — no horizontal
  scrollbar, and no element outside a scroll container crosses the edge.
- statement rows: 4 of 4 on one line at both widths (32 px at 390, 85 px at
  1440; `scrollWidth` 357/912, the column exactly).
- ghost against title: overlap area 0 at both widths (390: ghost 44 px, title 61
  px over two lines; 1440: ghost 147 px, title 154 px over two lines).
- no image crosses its box; no text element is cut by its own box outside the
  ghost's intended crop.
- `lab` pulled up at both widths: the desk is 390×844 and 1440×900, the frame
  390×783 and 1440×839, Close 44×44 and 44×44.

## How this was checked

Run in a checkout of `12667560` with the patch applied:

- `npm test` — exit 0.
- `npm run build` — exit 0.
- `npm run build:export` — exit 0.
- `npm run check:export` — exit 0 (27 pages, per-route budgets hold).
- `check:content` — exit 0, 16 studies, 62 clips.
- `check:components` — exit 0.
- `check:design`, `check:craft` — exit 0.
- Looked at, not inferred: the home statement and the case head at 1440 and 390,
  and the `lab` overlay at 1440.

**Stated limit.** This sandbox has no system fonts, and the display face
`app/fonts/dm-sans-variable.ttf` is refused by this Chromium build (the other
four faces load). Body copy is therefore invisible in these captures unless a
stand-in face is injected, and the bar's words measured 0 px wide for the same
reason. Every number above that depends on the display face — the statement,
the ghost, the title — was measured with the real faces loaded. The body face
loading in a normal browser is not proven here.

## Not changed, named

- The case-page ghost is still cropped at the right edge on long titles. That is
  the design of a pale repeat; it is no longer crossed by live type.
- The fixed corner bars still pass over content while the reader scrolls. That
  is the bar's design; the page now leaves the bar a lane at its end.
