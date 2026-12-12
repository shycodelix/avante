# Engine web contract — look, motion and desktop in a few lines

Every number comes from **packages/editorial/REFERENCE-TOKENS.md**, measured
from yanxinzhang.com on 2026-12-12 with source URLs. The site reads its
numbers from that file, never from feel. `scripts/check-motion.mjs` fails the
build on a layout-property animation, a primitive that ignores reduced
motion, a timing not in the tokens file, or a shipped file smaller than its
source record.

## The look

One family, Outfit, does display and text. Section heads are 166px/600 with a
trailing `*`; descriptors open with `*`; numbering carries a space before the
closing bracket — `(01 )`, `(01.01 )`; the case ghost title is 100px/400 at
−0.05em; the stamp is `SHY*` over `/26` at 200px/900. Grid: 50px margins on
desktop, 24px on mobile, 64px top/bottom bars. Case order: kicker, code chip,
client line, paragraph, tag chips, media, next link, stamp.

## The motion

Transform and opacity only. Easings and durations are the six rows of the
tokens file (`reveal`, `word`, `paren`, `underline`, `route`, `cursor`), and
every primitive passes through the one guard in `packages/motion`:
`guarded(scale, prefersReduced, primitive)` collapses to the end state when
motion is off. Hero rows stagger per word (45ms), marks on their own delay.
Route transition is the measured 400ms opacity ease-out — no white flash.

## The desktop

`packages/desktop` is the store and the geometry: one localStorage key
(`shycodelix.desk.v3`) shared with the phone, per-app window rects, snap,
and the keyboard map (Cmd/Ctrl+W close, +M minimise, +Q quit, Esc close
front, Cmd/Ctrl+Space launcher, Tab cycle, arrows move the focused window).
`AVANTE_OPEN_WORLD.EXE` is the only door to the world; it opens as a normal
window with windowed / borderless / fullscreen modes and says it is the web
build in a tab.

## One working example

```jsx
import { guarded } from "avante-engine/packages/motion/index.js";
import { heroRow } from "avante-engine/packages/editorial/index.js";
import WordRows from "components/WordRows"; // the site's binding of both

// A new section: broken rows, measured stagger, one guard.
<WordRows rows={["operations,", "production,", "content*"]} />
```

A new site copies `packages/{motion,editorial,desktop}`, pins the engine
commit in `engine.lock.json`, and runs `node scripts/check-motion.mjs`.
