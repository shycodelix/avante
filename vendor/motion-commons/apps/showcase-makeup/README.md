# PIGMENT

A single-page editorial showcase for a fictional makeup brand. The palette is white canvas, black type and one vermilion accent; every visual is an original SVG or CSS drawing built from hairline rules, flat solids, repeated strokes and type. There are no images, video or external assets.

## Type

Display: DM Serif Display. Text: Manrope. Labels and readouts: Space Mono. All three are self-hosted through `next/font/google` in `app/layout.tsx` and exposed as `--font-display`, `--font-text` and `--font-mono`. Body copy is 16px or larger and labels are at least 11px.

## Motion

- `TextReveal` splits the oversized PIGMENT wordmark into characters; `Reveal` clips in the hero statement.
- `ScrollScrub` drives the 24-pan spectrum: the swatch bar expands around the active pan while the readout tracks its name, formula, undertone, finish and pigment code.
- `PinnedSection` holds the base / colour / finish chapter walk. Each chapter has its own vector study (brush and pan, contact sheet of 24 pans, finish comparison); the outgoing study is fully hidden before the next one fades in.
- `ImageReveal` uncovers the shell, formula and finish plates; `Parallax` drifts their background numerals behind the cards on desktop only.

## Originality

All code, copy, illustrations and art direction are original. Nothing is borrowed, so no attribution links to outside sources are required. The footer carries a back-link to the Motion Commons index plus GitHub and sponsor links.

## Run

From the repository root:

```bash
npm run dev -w @motion-commons/showcase-makeup
```
