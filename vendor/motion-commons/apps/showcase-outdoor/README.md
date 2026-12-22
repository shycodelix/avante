# FIELD / 12

A Next.js App Router showcase for a fictional outdoor kit brand. Warm paper canvas, forest-green accent and condensed display type. Every visual is an original SVG or CSS drawing — ridgelines, pack / shelter / repair plates, and kit glyphs. No stock images or borrowed assets.

## Type

Display: Oswald. Text: Source Sans 3. Labels and readouts: IBM Plex Mono. All three are self-hosted through `next/font/google` in `app/layout.tsx` and exposed as `--font-display`, `--font-text` and `--font-mono`. Body copy is 16px or larger; labels are at least 11px.

## Motion

- `TextReveal` splits the hero statement; `Reveal` brings in the lead and CTA.
- `PinnedSection` drives the twelve-kilometre traverse: four filled SVG planes move at different rates with a live kilometre readout.
- `ImageReveal` uncovers the three gear plates; `Parallax` drifts the FIELD outline behind them.
- Kit list rows carry small filled SVG icons by group (Carry, Shelter, Sleep, Camp, Care).

## Originality

All code, copy, illustrations and art direction are original. The footer carries a back-link to the Motion Commons index plus GitHub and sponsor links.

## Run

From the repository root:

```bash
npm run dev -w @motion-commons/showcase-outdoor
```
