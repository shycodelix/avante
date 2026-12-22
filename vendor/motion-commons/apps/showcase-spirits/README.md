# DISTIL / 03

An editorial single-page showcase for a fictional distillery. Ink canvas, ivory type, one brass accent, no glow. Every visual is drawn from original SVG/CSS solids, hard 1px rules and repeated texture — there are no external images, video or other assets.

## Art direction

- The house section carries a drawn 120L copper pot still: domed riveted pot, wash charge with hatch lines, thermometer, swan neck, lyne arm and condenser worm, beside a staved oak cask with hoops and a bung.
- The pinned rig adds rivets to both columns, a labelled condenser and a staved cask whose brass fill rises with the scroll.
- The three expression plates hold distinct drawn bottles — neck foil, shoulder, glass highlight, liquid level and a different label motif (staves, cut scale, still silhouette) for each one. A small drawn cut gauge drifts with `Parallax` beside the label.

## Motion

- `TextReveal` splits the wordmark into characters; `Reveal` clips in the hero statement.
- `PinnedSection` layers the distillation columns. Scroll progress raises the wash and spirit fills, opens the transfer line and brings the cask forward. Phase copy is stacked in one grid cell: the outgoing layer is hidden with `pointer-events: none` before the incoming one fades in, so headlines never overlap.
- `ScrollScrub` drives the ABV readout from 0.0 to 46.0% against a ticked scale.
- `ImageReveal` uncovers the three bottle plates; `Parallax` moves the cut gauge on each plate. No unreadable ghost numerals are used — each number belongs to a real drawn object.

## Type and colour

Display: Cormorant Garamond. Text: IBM Plex Sans. Figures and labels: IBM Plex Mono. All are self-hosted through `next/font/google`. Body copy is at least 16px and labels are at least 11px. The palette is ink, ivory and brass, with no gradients, glows or shadows.

## Copy

03 expressions. An 8-year cask. 46% ABV, bottled at the cut. A 120L still run twice a week. The footer credits the Motion Commons index, the GitHub repository and the sponsor page.

## Originality

All code, copy, and art direction in this app are original and were written for this showcase. No borrowed components, ideas, images or assets are used, so no source links or attributions are needed beyond that footer credit.

## Run

From the repository root:

```bash
npm run dev -w @motion-commons/showcase-spirits
```
