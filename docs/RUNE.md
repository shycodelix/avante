# Rune: what we take, what we do not

`anomalyco/rune` is a native GPU UI framework in Rust: its own renderer, text
layout, springs and element tree, running on macOS, Windows, Linux, iOS and the
web. It is MIT-licensed and pinned here at:

```
anomalyco/rune   branch dev   commit f0fb5e4e0e4c5ff0b994b59fb8640381b477c195
```

The pin is for reference, not a dependency: `@avante/ui-rune` is written here
from the shapes below, so nothing in this repository builds Rune. What moved
upstream since the previous pin (`72f3097`) is recorded in "What `@avante/ui-rune`
provides" so the next bump is a diff against that table rather than a re-read.

## Why it is not vendored

The upstream text is explicit that Rune "has no releases yet; consumers pin dev
revs", and the workspace reflects that: 27 member crates, a `rust-toolchain.toml`
of its own, `wgpu`/`winit` as hard dependencies, and roughly 200 MB of history.
Copying it into this repository would:

- break `cargo build --locked` for the engine, because Rune's workspace resolves
  its own dependency graph and toolchain;
- multiply the wasm artifact that `public/avante/avante_engine.wasm` budgets at
  86 kB by orders of magnitude, and that budget is a gate in `check:avante`;
- make `npm test` (which runs `cargo test --workspace`) depend on a GUI stack.

None of that serves the surfaces that wanted Rune. So the boundary is the SDK
subpath `@avante/ui-rune`, and the upstream is pinned here rather than copied.

## What `@avante/ui-rune` provides

The parts a page or an app shell actually reach for, in plain JavaScript with no
dependencies and no DOM at import time:

| concern | API | why it is not Rune |
| --- | --- | --- |
| springs | `SPRINGS`, `createSpring`, `springStep`, `springFor` | Rune's presets are springs, not durations; the integrator is the same implicit-Euler step, so a surface can match the feel without the crate |
| tokens | `TOKENS` | the semantic fields `rune-kit`'s `Kit::neutral` carries, as values a DOM/CSS fallback can use |
| colourways | `COLORWAYS`, `resolveColorway` | three accent channels per capsule, each with its own paper-legible steps, so a surface's identity is a token swap and a light theme cannot inherit a neon it cannot read |
| overlays | `createFocusStack` | Escape closes the topmost layer that opened last, and focus returns where it came from |
| motion preference | `resolveMotion` | a reduced-motion surface snaps instead of travelling |

The module is SSR-safe: it never reads `window` at module scope, so importing it
from a Next.js server component during `next build` cannot throw.

## What a surface does when WebGPU is unavailable

`@avante/ui-rune` is a fallback, not a renderer. A surface renders with Rune
where the host provides it (a native shell embedding `rune`), and with DOM and
CSS using these springs and tokens everywhere else. The visual contract is the
token set above, which is also the SDK's `render.UI_TOKENS`, so the two paths
cannot drift apart by palette.

## Attribution

Rune is MIT-licensed; see `THIRD_PARTY_NOTICES.md`. No Rune source is copied into
this repository — the commit above is a pin for reference, and the primitives in
`packages/avante-engine-sdk/src/ui-rune.js` are written here.


## What moved since the previous pin (`72f3097`)

Read from upstream's `dev` log at the pin above, not from its source:

| area | upstream API | what `@avante/ui-rune` does with it |
| --- | --- | --- |
| theming | `KitTheme`, `cx.with_kit`, `Kit::roles`, `TextRole` | `TOKENS` keeps one neutral set; a surface that overrides colour overrides the same names |
| overlays | bottom `Sheet`, `SwipeRow` actions, anchor/at(x, y) popovers | `createFocusStack` already gives the Escape order and the focus return those need |
| layout | composable docking on `SplitPane`, cross-window payload drag | not mirrored: it is a native window feature, and a DOM fallback would be a second layout engine |
| painting | `ScaledPaint`, compositor paint-at-scale, CPU fallback for effect slots | `springStep` and `TOKENS` only; resolution scaling stays in `render.js` |
| input | opt-in pointer coordinate mapping for transformed UI, touch selection handles | `pointerDrift`-style drift measurement is already in `physics-input` |

A bump means adding a row here for what moved, not re-reading the whole framework:
the shapes this package mirrors are the four rows of "What `@avante/ui-rune`
provides", and nothing else in Rune is used.


## A measurement is of the page, not of the subtree

Not about Rune, and kept here because it is the same mistake in a different
place: a contrast sweep narrowed to a subtree composites that subtree's ink
against its nearest painted ancestor. Shy's `.page.rd` was a literal white in
every theme, so a sweep of `.rd-rail-actions` measured the dark rail's clock
against `#fff` — 1.12:1 for text that is readable on the page — while the same
elements measured 18.88:1 on the light surface, which is what a harness that
falls back to white looks like. Either paint the subtree's ancestor from the
surface token, or make the sweep refuse a composite that is the collector's own
default; a sweep that silently lands on white is a false pass waiting to happen.
