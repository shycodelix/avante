# STEEP / 12

A single-page showcase for a fictional Edinburgh tea house. The leaf, water and cup studies, the engraved seal, the twelve-lot rail and the three garden scenes on the tins are all original inline SVG: flat fills, rules, hatching, dimension lines and repeated strokes. No images or external assets are loaded.

## Motion

- `TextReveal` splits the hero statement into characters.
- `PinnedSection` holds the leaf / water / cup chapters while scroll progress selects the scene; outgoing copy is fully hidden before the next step appears.
- `ScrollScrub` drives the three-minute steeping timer and the temperature readout.
- `ImageReveal` uncovers the tin-label plates; `Parallax` drifts the oversized numeral behind them.

## Type and colour

Type is self-hosted through `next/font/google`: Fraunces for display, DM Sans for text and Space Mono for labels and specifications. Body copy is never below 16px and labels are never below 11px. The palette is paper, ink and deep green.

## Originality

All code, copy, art direction and illustration are original and were written and drawn for this showcase. Nothing was borrowed from another source, so no source links or attribution are needed; there are no external images, icons or font files beyond `next/font/google`.

## Run

From the repository root:

```bash
npm run dev -w @motion-commons/showcase-tea
```
