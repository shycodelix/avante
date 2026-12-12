# Reference tokens — yanxinzhang.com, measured

The measured values the editorial absorption reads from. Every number below was
read from computed styles or the loaded bundles of the live reference on
2026-12-12, at **1280×800** (desktop window available) and **393×852** (phone).
Values above those windows are *authored* in the source (the `min(100vw, 1500px)`
container, the 1440×660 hero video) and are marked as such. Nothing here is
estimated from a screenshot.

Sources: <https://yanxinzhang.com/>, <https://yanxinzhang.com/work>,
<https://yanxinzhang.com/work/jinqiu-jiayuan-by-bytedance>,
<https://yanxinzhang.com/about>, <https://yanxinzhang.com/lab> — all measured
2026-12-12. Re-verified by computed styles on 2026-12-12 at 1280×800 and
393×852 (nav `yx` 30/25px at 800 with 0.7px tracking, bottom `about`/`lab`
29/24px at 700, case title 100px/94px at −5px on the ByteDance case, heads
166/60 at −0.04em, lab labels 14px/12.6px at x=50 inset — every value below
unchanged; the re-read found no drift).

## The build

A published **Framer** site (`framerusercontent.com/sites/2avjraXXIc4mbHdEzkxWNk`) —
one inlined stylesheet, 613 rules, and almost all motion in JS (Framer Motion).
That decides what can be copied verbatim: the CSS contains **exactly one
transition** and **no `cubic-bezier()` anywhere**.

## Type

One family does everything: **Outfit 400–900** (300 declared, unloaded, unused).
The alternate cut is **EB Garamond 700 italic**, used inline for a handful of
words inside Outfit sentences (8 on home, 2 on /about). Inter is declared in the
bundle but every face is `unloaded` — not used.

| Role | Size (1280 / 393) | Line-height | Tracking | Weight | Case |
| --- | --- | --- | --- | --- | --- |
| Nav wordmark `yx` (`yx*` after intro) | 30px / 25px | 60 / 50 | 0.7px | 800 | lowercase |
| Nav `work` (centred) | 30 / 25 | 60 / 50 | normal | 700 | lowercase |
| Bottom bar `about` / `lab` | 29 / 24 | 58 / 48 | normal | 700 | lowercase; current page in `rgb(255,117,246)` |
| Hero word rows (home, about greeting) | **36 / 18** | 36 / 19.8 | normal | 400 | as written |
| ↳ alternate cut inside those rows | 36 / 18 | 36 / 18 | normal | 700 italic | EB Garamond |
| Section head (`featured work*` …) | **166 / 60** | 166 / 60 | **−0.04em** (−6.64px / −2.4px) | 600 | lowercase |
| Descriptor under a head | 13 | 15.6 | normal | 500 | leading `*` at 900, orange |
| Work row name | 26 / 20 | 26 / 20 | normal | 600 | as written |
| Client line | 13 / 11 | 15.6 / 11 | normal | 500 / 400 | as written |
| Row tags | 13 / 11 | 15.6 / 11 | normal | 500 | `rgb(171,171,171)` |
| Case chip `Case Study` | 13 / 11 | 15.6 / 13.2 | normal | 500 | white on `rgb(254,60,1)`, 85×40, padding 12px 10px |
| Row-hover `enter` | 12 | 32 | normal | 700 | white |
| Pillar head (`versatility` …) | 50 | 50 / 27 | −0.02em (−1px) | 700 | lowercase |
| Pillar body / `<span>` numbers | 13 | 19.5 (about) / 15.6 (home) | −0.03em / 0.1px | 400 / **900** | numbers in `rgb(11,29,255)` |
| `digital ( ) experiences` | 50 / 30 | 45 / 27 | normal | 500 | `(` and `)` are own 15px spans |
| `Singapore (+65)` | 20 | 16 | −0.4px | 500 | — |
| Closing `got a project in mind?` | 50 / 26.65 | 50 / 26.65 | −0.02em | 700 | white |
| Email line | 50 | 50 | −0.02em | 700 | `rgb(254,60,1)` |
| Footer stamp `YX*` / `/26` | **200 / 90** | **180 / 80** | normal | **900** | both lines 376px wide (169 at 390) |
| Case title | **100 / 60** | 94 / 56.4 | **−0.05em** (−5px / −3px) | **400** | as written, w585 / 345 |
| Case pill `read case study` | 25 | 50 | normal | 500 | 3px solid border, radius `12.556% / 51.85%`, padding `0 25px 4px`, 173×50 |
| Case meta `(BD01)` + `Client / ByteDance` | 13 / 10 | 14.3 / 10 | 0.1px | 700 orange + 500 | w350 |
| Case paragraph | 13 / 10 | 14.3 / 10 | 0.1px | 500 | w350 |
| Case tag lines | 13 / 10 | 14.3 / 10 | 0.1px | 500 | `rgb(171,171,171)` |
| `see the thinking behind it` | 50 | 50 | −0.04em | 300 | `rgb(171,171,171)` |
| `next / The Rev Playground!` | 50 | 50 | −0.04em | 500 | white; `next / ` is part of the sentence |
| Lab file labels | 14 | 12.6 | normal | 400 | 60px icons |
| Lab nav / clock | 13 | 11.7 | normal | 500 | `#000` |

Case treatment is sentence/lowercase everywhere; there is no uppercase display
type. The asterisk is a literal `*` span at the head's size (its own line box,
raised ~22px): orange `rgb(254,60,1)` on paper, blue `rgb(11,29,255)` on dark.

## Grid and chrome

- **Fixed top bar 64px** (`padding: 15px 50px 0`, z-index 3); **fixed bottom bar
  64px** (top edge at y=736 of an 800px viewport). Phone: both **50px**.
- Nav inset **50px**.
- `/work` rows are full-bleed 1280 wide, `padding: 30px 100px 15px` → 1080
  content, **media column 648 = 0.6 × 1080**, **25px gutter**, text at x773.
  Authored container: `min(100vw, 1500px)` with 100px padding — the design is
  authored for **1500px**, not 1440.
- Home featured rows inset **24px**, media 619×372, text x768 w388.
- Case page: 24px gutters; media singles 1232×693, pairs 604×332 (24px between),
  one tall 604×680, one 1232×823.
- Two columns (media | text) on home and /work rows and the case page; single
  flow for pillars; lab is free-positioned.
- Breakpoints exist (166→60, 36→18, 29→24, 200→90) but the exact media-query
  widths are **not observed** — Framer's runtime rules are not in the readable
  style tag. Our site chooses its breakpoint; the two measured sizes are the
  contract.

## Motion, verbatim

CSS (the whole of it):

```css
transition: opacity 0.4s ease-out;
```

No cubic-bezier in CSS. No site `@keyframes` (the only one is Framer editor
chrome). Everything else is JS spring config, all of it **bounce 0 except one
0.2**:

| Where | Config, verbatim |
| --- | --- |
| Page intro variant | `{"transition":{"bounce":0,"delay":3.6,"duration":0.4,"type":"spring"}}` (3.5 on the other page) |
| `QGzoyu2RM…mjs` | `__framer__spring:{bounce:.2, damping:60, delay:0, duration:.4, stiffness:500, type:"spring"}`, easing `[.44,0,.56,1]` |
| `yk6i18qEx…mjs` | `{duration:.2}`, `{duration:.4}`, `{duration:.5}` — all `type:"spring"`, bounce 0 |
| `ScrollText…mjs` | `{duration:.4, type:"spring"}`, stiffness 100 / damping 20 defaults |
| `motion…mjs` table | ease `[.25,.1,.35,1]`, ease `[.4,0,.1,1]`; spring defaults `{stiffness:100, damping:10, mass:1, duration:800, bounce:.3}` |

So the reference's durations are **200 / 400 / 500 / 800 ms**, its curves are
`[.25,.1,.35,1]`, `[.4,0,.1,1]`, `[.44,0,.56,1]`, and **nothing overshoots**.
There is no route transition in the reference (navigation is full page loads),
no cursor-following preview, and no reduced-motion handling observed — those
three are our own additions when we absorb it, and are labelled as such.

## Punctuation

- Heads carry a literal `*`: `featured work*`, `what i do*`, `clients*`. The
  descriptor line *starts* with a `*` at weight 900 in orange.
- Numbering: home `(01 )`, `(01.01 )` — **space before the closing bracket**,
  none after the opening. /about `(01)` — **no space**. The difference is the
  reference's own inconsistency; we keep both forms as measured, per page.
- Empty slots `(04)`…`(08)` on /about are kept as design elements: 13px/13px,
  weight 900, blue.
- Floating parentheses: in `digital ( ) experiences`, `(` and `)` are their own
  15px spans sitting beside the word.
- Broken-word rows in the lab: `RenderMo/dule.jpg`, `ByteEvent/s.gif`,
  `UberRide./mp4`, `Potato.m/p4`, `PanicCre/w.jpg`.
- Chips: the orange `Case Study` pill sits +20/+19 from the media origin.
  The case-page `(BD01)` is bare text, 700 orange, no box.
- Wordmark becomes `yx*` after the intro; the footer stamp is `YX*` over `/26`.

## Media

- The hero kinetics on home and /work are **video, not DOM type**: home hero
  `<video>` intrinsic 1366×1000 displayed 1440×660 (overhangs a 1280 window),
  GIF poster 1196×674, paused at t=8.49 s. The words exist only in that frame.
  /work hero is a 16:9 video (1024×543 rendered) plus a 50×50 play-button video
  (428×238 intrinsic) behind the pause key.
- Case media: `autoplay=false, loop=true, muted=true, controls=false` —
  **click-to-play**, a 50px `play` word overlaid; one still sits under a video
  as the poster. No poster is ever a downscale of the video's first frame beyond
  what the file itself holds.
- Hover on a /work row: the button layer goes from
  `matrix(1,0,0,1,-2.28,-16)` to `matrix(2.35,0,0,1.125,15.57,-16.5)` and the
  media layer from `matrix(1,0,0,1,-8,-8)` to `matrix(2.35,0,0,1.125,-8,-8.5)`,
  opacity 0→1 — a left-anchored squash-and-stretch, **2.35× wide × 1.125× tall**,
  −16px y. The accessible name gains `enter` (12px/32px, 700, white).
- Case pill hover: `translate3d(-7px,0,0) scale(0.940928,1)`, the label swaps
  `read case study` → `yes, there's more`, and the inner text counter-scales
  `scale(1.06278,1)` so the words do not squeeze. Keyboard focus was **not**
  verified on the reference; we give focus the same state.

## Not measured / not observed

- Internal type sizes inside the hero videos (artwork, not DOM).
- Exact `@media` breakpoint widths (Framer runtime rules unreadable).
- `/lab` renders two different things (a desktop-OS scene at 1280, a tomato
  scene at 390); only the desktop-OS form — 60px folder icons, 14px/12.6 labels,
  broken file names, clock and status icons — is absorbed here.
- Reduced-motion behaviour and keyboard-focus states (not present/verifiable
  on the reference).

## What we take, and what we keep as ours

Taken verbatim: Outfit + EB Garamond italic; the 166/60 head scale at −0.04em;
26px row names; 13px/15.6 descriptors and meta; the 100/60 case title at
−0.05em weight 400; 200/90 stamp at weight 900; 64px (50px phone) difference
bars; the 0.6 media split with a 25px gutter inside a 1500px container; the
asterisk at 900 in the accent; `(01 )` on home, `(01)` on about; durations
200/400/500/800ms and the three curve arrays; the 2.35×1.125 row hover; the
pill hover transform and label swap; click-to-play muted looping case media.

Kept as ours because the reference has none: the reduced-motion collapse to the
final state, the route fade-and-rise (400ms, the reference's own intro
duration), the motion scale in settings, and no-downscale at full
`devicePixelRatio` including video posters.
