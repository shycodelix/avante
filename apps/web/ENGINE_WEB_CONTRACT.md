# Getting the editorial look and its motion in a few lines

This is the whole recipe for a new site that should read and move like this one.
Two packages, one stylesheet, one component, one function. If a site needs more
than this to look like the house, the packages are wrong, not the site.

Every number in the packages is **measured**, not chosen: see
`packages/avante-editorial/REFERENCE-TOKENS.md` (yanxinzhang.com, read
2026-12-12 at 1280×800 and 393×852). The site reads its values from there; a
surface that wants a different value changes the token file, not a component.

## 1. The tokens

```js
import "@avante/editorial/tokens.css";
```

Black ink on white paper (`--ed-ink` / `--ed-paper`), Outfit for display and
text, EB Garamond italic for the alternate cut, the 4 px grid, the 64 px bars
(50 px on a phone). The measured scale: section heads 166px at −0.04em weight
600 (60px at 393), work row names 26px weight 600, case titles 100px at
−0.05em weight 400, the footer stamp 200px at weight 900, labels 13px/15.6px.
Two accents only: `--ed-accent` `rgb(254,60,1)` and `--ed-blue`
`rgb(11,29,255)`. A section that inverts gets `data-ed-ground="inverse"`, and
the ink, the paper and the hairlines invert with it — there is no
half-inverted block.

Do not write a colour, a duration or a size a second time. `@avante/editorial`
exports `token("bar")` → `var(--ed-bar)` for the places a value has to reach
inline: a measurement, a test, a canvas.

## 2. The motion

```js
import { Reveal, pickScale, scaledSpring, staggerStyle } from "@avante/motion";
import { REVEAL_CSS } from "@avante/motion";

const scale = pickScale(profileFromDevice());   // one per page, on mount

<Reveal scale={scale} step={55}>
  <li data-reveal style={staggerStyle(0, { step: 55, scale })}>…</li>
  <li data-reveal style={staggerStyle(1, { step: 55, scale })}>…</li>
</Reveal>
```

- **One scale per page**, chosen once from the device (`pickScale`), and walked
  *down* one rung when the sampler sees the frame budget overrun
  (`createFrameSampler().advise(scale)`, `FRAME_BUDGET_MS`). It never climbs on
  its own: an interface that speeds back up after one good second is the one that
  stutters on the next scroll.
- **`none` is reduced motion.** `motionAllowed("none")` is false, `Reveal`
  renders its children settled on the first paint, and `SCALE_FACTORS.none`
  zeroes duration, stagger and distance. Never write a second reduced-motion
  path.
- **Reveals play once.** `Reveal` disconnects its observer on the first
  intersection. A row that replays every time it scrolls back is a twitch.
  (Word rows are the exception: they replay on re-entry, because a statement
  the reader left and returned to is read again — `wordStyle` in
  `@avante/motion`.)
- **Never animate a layout property.** `transform` and `opacity`, or the state
  change is not worth the reflow. `scripts/check-motion.mjs` fails a commit that
  does otherwise.
- **Timings come from the tokens.** The four measured durations (200 / 400 /
  500 / 800 ms) and the three measured curves (`[.25,.1,.35,1]`,
  `[.4,0,.1,1]`, `[.44,0,.56,1]`) live in `REFERENCE_EASE` /
  `REFERENCE_DURATIONS` in `@avante/motion`. The gate fails a typed number.

## 3. The two fixed bars

```html
<div class="ed-bar" data-edge="top">…</div>
<div class="ed-bar" data-edge="bottom">…</div>
```

64 px (50 px on a phone), `position: fixed`, `mix-blend-mode: difference`,
`pointer-events: none` with the links and buttons back on `auto`. Difference
means one bar reads on paper, on a photograph and on the inverted ground
without a second colour. The bar's content clears itself with
`calc(var(--ed-bar) + env(safe-area-inset-top, 0px) + …)`; a page that pads
without the env inset hides its own first line under the notch.

## 4. The editorial primitives

```js
import { CLASS, ghostTitle, numberedPillar, pad2, workRow } from "@avante/editorial";

<a {...workRow({ index, href: `/work/${slug}/` })}>
  <span className={CLASS.rowN} aria-hidden="true">{pad2(index + 1)}</span>
  <span className={CLASS.rowName}>{title}</span>
  …
</a>

<span {...ghostTitle({ text: title })}>{title}</span>
<section {...numberedPillar({ n: 3, of: 7 })}>…</section>
```

`PRIMITIVES_CSS` is exported from `@avante/editorial` (and from
`@avante/editorial/primitives`): it is the only stylesheet that styles these
classes. The work row's hover is a parenthesis that slides and an underline that
draws — both `transform`, both gone under reduced motion. The reference's row
hover is a 2.35×1.125 squash-and-stretch media layer at −16px y; the cursor
follower (`useCursorFollower`, `@avante/motion`) is ours, timed to the same
200 ms spring, and is off on touch and under reduced motion. The row and its
case share one title through View Transitions: put
`sharedTitle(slug)`'s `viewTransitionName` on the row's name and on the case's
`h1`, and the title travels on browsers that support it; everywhere else the
400 ms route fade-and-rise (`routeTransition`) carries the move.

## 5. A working example page

`apps/web/example.html` is the whole recipe in one file: tokens, bars, word
rows with an inline mark and an alternate cut, one revealed work row, and the
scale stamp. It loads the two packages from `../../packages/` by relative
path, so it runs from any static server with no build.

## 6. The two rules that are not negotiable

1. **The bars are 64 px and they blend by difference.** No scrim, no backdrop
   blur, no colour that exists only for the bar.
2. **No downscale.** Media is served and drawn at its own resolution, and
   `devicePixelRatio` is never capped — `renderer.setPixelRatio(devicePixelRatio)`,
   never `Math.min(devicePixelRatio, 2)`. The gate fails the second one.

## What is checked, and where

| Check | Command | Fails when |
| --- | --- | --- |
| Design lint | `node scripts/design-lint.mjs <dir>` | a generated-screen tell: pure black, `transition: all`, gradient text, an off-grid pad |
| Motion gate | `node scripts/check-motion.mjs <dir>` | an animated layout property, an animation with no reduced-motion guard, a capped pixel ratio or a scaled-down picture, a hardcoded timing (`design/motion-gate.js`, four rules) |
| Licences | `node scripts/check-licences.mjs` | a dependency or asset with no entry |

The rules for both lints live beside each other in
`packages/avante-engine/src/design/`: `lint.js` is the design lint,
`motion-gate.js` is the gate. They are separate modules and separate rule sets
on purpose — a tree adopts the design lint once, and adopts the gate when it is
ready to be held to it — so a consumer vendors whichever of the two it has
signed up for and runs exactly the list in the file it copied.
