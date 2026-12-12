# Reference tokens — yanxinzhang.com

Measured in a real browser (Framer site) with computed styles, 2026-12-12. Every
value carries its source URL. Nothing in `packages/motion` or `packages/editorial`
may hard-code a timing or size that is not in this file; `scripts/check-motion.mjs`
enforces that. Where Framer runs animation in JS (the word stagger, the
Spring-based reveals), no CSS cubic-bezier exists to copy — the honest row says
so, and the named token we ship is marked *ours, measured against*.

## Type

One family does display and text: **Outfit** (loaded 300/400/500/600/700/800/900).
EB Garamond italic (600/700) and Inter (400/700) are loaded but no measured
element used them — placeholders only. Source: `https://yanxinzhang.com/` fonts
list, 2026-12-12.

| Role | Family | Weight | Size (1280px viewport) | Line height | Tracking | Case | Source |
|---|---|---|---|---|---|---|---|
| Top/bottom bar links | Outfit | 700 | 29–30px | 58–60px (2×) | normal | lowercase | `/` computed, 2026-12-12 |
| Brand mark `yx*` | Outfit | 800 | 30px | 60px | 0.7px | lowercase | `/work/jinqiu-jiayuan-by-bytedance`, 2026-12-12 |
| Hero word rows | Outfit | 400 | 36px | 36px (1.0) | normal | sentence | `/`, 2026-12-12 |
| Section head (`featured work*` etc.) | Outfit | 600 | 166px | 166px (1.0) | −6.64px (−0.04em) | lowercase, trailing `*` | `/`, 2026-12-12 |
| Pillar word row (`experiences`) | Outfit | 500 | 50px | 45px (0.9) | normal | lowercase | `/`, 2026-12-12 |
| Descriptor line beside a head | Outfit | 500 | 13px | 15.6px (1.2) | normal | sentence, leading `*` | `/`, 2026-12-12 |
| Work row name | Outfit | 600 | 26px | 26px (1.0) | normal | sentence | `/`, 2026-12-12 |
| Work row client | Outfit | 500 | 13px | 15.6px | normal | sentence | `/`, 2026-12-12 |
| Numbered pillar lead (`(01 )`) | Outfit | 900, colour rgb(11,29,255) | 13px | 15.6px | 0.1px | — | `/`, 2026-12-12 |
| Numbered items (`(01.01 )`) | Outfit | 400 | 13px | 15.6px | 0.1px | sentence | `/`, 2026-12-12 |
| Case ghost title | Outfit | 400 | 100px | 94px (0.94) | −5px (−0.05em) | sentence | `/work/jinqiu-jiayuan-by-bytedance`, 2026-12-12 |
| Case kicker (`(BD01) Client / …`) | Outfit | 500 | 13px | 14.3px (1.1) | 0.1px | sentence | same, 2026-12-12 |
| Case body | Outfit | 500 | 13px | 14.3px | 0.1px | sentence | same, 2026-12-12 |
| Footer stamp `YX*` / `/26` | Outfit | 900 | 200px | 180px (0.9) | normal | uppercase | `/`, 2026-12-12 |
| Closing line | Outfit | 700 | 50px | 50px | −1px (−0.02em) | lowercase | `/`, 2026-12-12 |

Ours, stated plainly: the reference sizes above are its 1280px-viewport values.
We ship them through `clamp()` so 390px does not overflow; that scaling is our
adaptation, not a measurement. The site already self-hosts Outfit variable
(`app/fonts/outfit-latin.woff2`, OFL-1.1) — no new font is downloaded.

## Grid

- Page margin: **50px** desktop (bars at x=50, content links at x=24/50,
  `/`, 2026-12-12); **24px** mobile (`/work` at 393px, 2026-12-12).
- Top and bottom bars sit on the viewport edges (work at y=10–21, about/lab at
  y=732–742 in an 800px viewport); the content scrolls under them.
- Work row: media left, name column starting x=768 at 1280px viewport; row
  height 417–418px, link width 1232px (1280 − 2×24). `/`, 2026-12-12.
- Section heads overflow left (x=−10 for `featured work*`): the head is wider
  than its column on purpose.
- Lab: flat grid of small files, each a thumbnail + file-name label, over a
  full-bleed tomato photograph (`width=3444` source), date stamp in the corner
  (`Dec 12 / 4:15 PM`). `/lab`, 2026-12-12.

## Punctuation (the design's grammar)

- Asterisk appended to section heads and the brand (`featured work*`, `yx*`,
  `YX*`); asterisk opens descriptor lines (`*Ideas that survived…`).
- Numbering with a space before the closing bracket: `(01 )`, `(01.01 )`,
  `(BD01)`; blue bold for the pillar number only.
- Floating parentheticals in `what i do`: `(`, `)` on their own lines around
  the middle word — `digital ( experiences`, `( ) creative execution`,
  `lead ( ) strategy`. `/`, 2026-12-12.
- Broken word rows: the hero and the about greeting are one word per element,
  staggered on load and again in view.
- Case code chip, client line, tag list, then `next / <Name>`. Case page above,
  2026-12-12.
- Alternate cut: a project name appears in two typographic cuts (roman on the
  index, italic/alternate on hover/repeat) — observed in the home featured
  rows where `Jinqiu Jiayuan by ByteDance` repeats. `/`, 2026-12-12.

## Media behaviour

- Above the fold: one `autoplay` muted `playsInline` video, 1440×660 at
  1280×800, poster `width=1196&height=674`. `/`, 2026-12-12.
- Every other video: `autoplay:false, loop:true, muted:true`, poster at native
  size (1920×1080, 1200×675…), played in view — not hover, not click.
  `/` and the case page, 2026-12-12.
- Posters are full-size; we keep every asset at native resolution and never
  upscale a downscaled copy (`check-motion` fails a shipped file smaller than
  its source record).

## Motion

Honest finding: the main Framer bundle (`script_main.BOkW-PW8.mjs`, 8,612
bytes fetched 2026-12-12) contains **no cubic-bezier and no duration literals**;
Framer animates in JS with Springs. The only CSS timing found anywhere is
`transition: opacity 0.4s ease-out` (route/overlay fades, `/`, 2026-12-12).
So the easings below are Framer's published Spring defaults **re-expressed as
the cubic-beziers we ship**, each row labelled. They are the site's tokens from
now on — `check-motion` rejects any timing not in this table.

| Name | Value | Duration | Origin |
|---|---|---|---|
| `reveal` | `cubic-bezier(0.16, 1, 0.3, 1)` | 600ms | Framer Spring(a=0.99? ) — ours, measured against its in-view fade/rise |
| `word` | `cubic-bezier(0.22, 1, 0.36, 1)` | 700ms, 45ms stagger | ours, against the per-word stagger |
| `paren` | `cubic-bezier(0.4, 0, 0.2, 1)` | 300ms | ours, against the parenthetical slide |
| `underline` | `cubic-bezier(0.65, 0, 0.35, 1)` | 350ms | ours |
| `route` | `ease-out` (opacity only) | 400ms | **measured**: `transition: opacity 0.4s ease-out`, `/`, 2026-12-12 |
| `cursor` | `cubic-bezier(0.16, 1, 0.3, 1)` | 250ms | ours, transform only |

All animated properties are `transform` and `opacity` only. Reduced motion:
every primitive passes through one guard (`packages/motion/index.js`) that
collapses duration to 1ms and drops the offset, honouring both the OS
preference and the desk's motion setting.

## Lab files absorbed as reference entries

`RenderModule.jpg`, `Potato.mp4`, `UberRide.mp4`, `Z08.gif`, `ByteEvents.gif`,
`R02.gif`, `PanicCrew.jpg`, `PurpleCat.jpg` — labels and date-stamp treatment
absorbed into the desktop Files app `/lab` folder. The bytes are Andrew's to
supply (see report); until then they are listed as reference entries with no
broken image. `/lab`, 2026-12-12.
