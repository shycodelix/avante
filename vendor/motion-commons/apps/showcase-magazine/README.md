# SECTION

An independent architecture magazine showcase built on `@motion-commons/motion`: six issues a year, 180 pages per issue, four correspondents, print and digital.

All code, copy and art direction in this app are original. No components, layouts, copy or ideas were borrowed from another source, so no source links are needed. Every visual — the plan, elevation and section studies, the three typeset covers with their own line drawings, and the correspondents' route diagram — is drawn from scratch in SVG with flat geometry, rules, hatch texture and dimension lines. There are no external images or assets; type is self-hosted through `next/font/google` (Libre Baskerville, IBM Plex Sans, IBM Plex Mono).

## Motion

- `TextReveal` opens the issue with an oversized statement; `Reveal` marks the section breaks, and the editorial headline is fully legible at rest.
- `PinnedSection` spreads a single issue across plan, elevation and section columns while the stage is held in place; on narrow screens the columns swap as absolutely stacked layers with hidden outgoing steps.
- `ImageReveal` uncovers the cover plates; `Parallax` drifts their ghost numerals at low opacity behind the artwork.

## Commands

From the repository root:

- `npm run dev -w @motion-commons/showcase-magazine`
- `npm run typecheck -w @motion-commons/showcase-magazine`
- `npm run build -w @motion-commons/showcase-magazine`
