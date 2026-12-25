# FREQUENCY / 07

A Next.js App Router showcase for a one-night festival on the Maasvlakte pier in Rotterdam. Three stages, eighteen acts, one running order.

All code, copy and art direction in this app are original. The stage drawings, the three headliner posters, the halftone patterns and the scroll-driven equaliser are drawn from scratch in SVG/CSS with two risograph inks (vermilion and cobalt) on warm paper and blue-black ink. Nothing was borrowed from another source, so there are no attribution links to add; there are no external images, icons or assets. Type is self-hosted through `next/font/google` (Unbounded, Space Grotesk, Space Mono).

The page composes `TextReveal`, `Reveal`, `ImageReveal`, `ScrollScrub` and `PinnedSection` from `@motion-commons/motion`; effects honour `prefers-reduced-motion`.

## Run

```bash
npm run dev -w @motion-commons/showcase-festival
npm run typecheck -w @motion-commons/showcase-festival
```
