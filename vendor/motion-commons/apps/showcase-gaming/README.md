# PIXEL / FORGE

A showcase site for an independent game studio, built with Next.js 16 App Router and `@motion-commons/motion`.

All code and art direction in this app are original. No components, layouts, images, fonts, or ideas were borrowed from another source, so no source links are needed. Every visual is drawn with CSS — flat solids, hard rules and oversized type. There are no external images, fonts, video, or other assets.

## Run

```bash
npm run dev -w @motion-commons/showcase-gaming
npm run typecheck -w @motion-commons/showcase-gaming
npm run build -w @motion-commons/showcase-gaming
```

## What is here

- `app/page.tsx` — server-rendered page: masthead, statement hero, field plates, studio facts, release call to action.
- `app/components/worlds.tsx` — client component. A `PinnedSection` render prop crossfades the three worlds of HOLLOW SIGNAL and drives a live traverse readout.
- `app/components/level-map.tsx` — client component. A `ScrollScrub` render prop draws a level map out of CSS blocks as the page scrolls.
- `app/globals.css` — the complete original visual system: black canvas, white type, one acid-green accent, flat solids and hard rules.

Scroll motion comes from the shared motion package. All effects respect `prefers-reduced-motion`.
