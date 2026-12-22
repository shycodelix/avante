# ARCHIVE

A Next.js App Router showcase for a fictional design museum in Rotterdam. White canvas, black type and a burnt-clay accent. Galleries, objects and catalogue plates are drawn as original SVG studies — chairs, posters, packaging systems and a floor plan. No stock images.

## Type

Display: Libre Baskerville. Text: IBM Plex Sans. Labels and readouts: IBM Plex Mono. All three are self-hosted through `next/font/google` in `app/layout.tsx` and exposed as `--font-display`, `--font-text` and `--font-mono`. Body copy is 16px or larger; labels are at least 11px.

## Motion

- `TextReveal` and `Reveal` for the editorial opening.
- `PinnedSection` walks galleries 01 / 02 / 03. Bay titles hide while a hall is sliding so type never clips mid-transition; the HUD carries the settled gallery name.
- `ImageReveal` uncovers the three catalogue plates; `Parallax` drifts the oversized “220” behind the section head.

## Originality

All code, copy, illustrations and art direction are original. The footer carries a back-link to the Motion Commons index plus GitHub and sponsor links.

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-museum
```
