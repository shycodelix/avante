# CARRY / 04

A Next.js App Router showcase for a small backpack workshop. The page is a product manual in scroll form: an oversized opening statement, a pinned section that opens the main, laptop and pocket compartments in sequence, four carry-mode figures, three material plates and a particulars table.

All drawings are original inline SVG — the blueprint elevation, the three section studies, the carry-mode figures and the material swatches — using flat fills, rules, dashes, hatching and dimension lines. No images, video or external assets are loaded.

## Motion

Built with `@motion-commons/motion`: `TextReveal` and `Reveal` for the typed statement and headings, `PinnedSection` with a progress render prop for the three-compartment opening study, `ImageReveal` for the material plates, and `Parallax` for the oversized edition number. All effects honor `prefers-reduced-motion`.

## Type and colour

Type is self-hosted through `next/font/google`: Bebas Neue for display, IBM Plex Sans for text and IBM Plex Mono for labels and specifications. Body copy is never below 16px and labels are never below 11px. The palette is black, blueprint blue and chalk.

## Originality

All code, copy, art direction and illustration in this app are original and were written and drawn for this showcase. Nothing was borrowed from another source, so no attribution links are needed; there are no external images, icons or font files beyond `next/font/google`.

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-backpack
```
