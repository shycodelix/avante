# Avante Esports Design System

## Direction
A Cebu-born esports newsroom built like an arena-side editorial desk: graphite surfaces, warm paper text, restrained Avante gold, and compact data that stays legible under live updates. Target qualities: editorial hierarchy, reliable score reading, and regional character. Avoid cropped pubmats, decorative neon, and fabricated competition facts.

## Foundations

- **Fonts:** Bricolage Grotesque for display headings; Instrument Sans for UI and body. Both load through `next/font/google`, with system sans fallbacks.
- **Colors:** Dark mode uses `--color-ink` `#0a0c0d` canvas; `--color-ink-2` `#0e1214`, `--color-ink-3` `#161d20`, `--color-ink-4` `#1f282c` surfaces; `--color-bone` `#f1ede3` primary text, `--color-bone-2` `#d6d0c1`, `--color-bone-3` `#9c978b`; `--color-cobalt` `#cbb776`, `--color-cobalt-2` `#a88b4f` accents and `--color-live` `#ff3d2e` live status. Light mode swaps to paper surfaces (`#f6f3ec`, `#ede8dc`, `#e2dccd`, `#d4cdbb`), dark text (`#12171a`, `#2b3336`, `#535c5f`), darker gold (`#76581d`, `#6b5119`) and `#d42a1c` live status. Theme-specific muted-text opacity mappings live in `src/app/globals.css`; these source tokens are not a rendered contrast audit.
- **Type roles:** `.display-hero`, `.display-xl`, `.display-lg`, then the existing Tailwind text-size utilities for page titles, body, and metadata. Use `tnum` for comparable figures.
- **Layout:** `.wrap` is fluid, capped at 96rem, with 1.25rem / 2.5rem / 3.5rem inline gutters at the existing 768px and 1280px breakpoints. Use CSS grid/flex gaps for sibling spacing.
- **Shape and borders:** square-cornered surfaces; 1px bone-tinted structural borders; no card shadows. Match existing `border-bone/*` and `bg-ink-*` utilities.
- **Motion:** inherit existing short color/transform transitions and the header's 220ms menu transition. First-load card grids use opacity plus an 8px settle over 260ms, staggered by 40ms for at most five items; skeleton blocks pulse opacity on an 1.8s cycle. A live badge breathes on a 2.6s cycle (`.live-breathe`) with its dot on 2.4s (`.live-pulse`); nothing else animates on a loop. Every one of these is static under reduced motion. Tokens live in `src/app/globals.css`.
- **Editorial media:** news pubmats use `object-contain` in a framed image area; never crop text, sponsors, or roster art.
- **Data integrity:** show provider-returned competition records only. Unknown team logos fall back to the monochrome Avante mark; missing provider data is an empty state, not sample data. A team profile read from a public page shows only the fields that page publishes, and names its source and licence beside them.

## Code mapping

- Global tokens and base styles: `src/app/globals.css`
- Shared brand shell: `src/components/site-header.tsx`, `src/components/live-ticker.tsx`, `src/components/title-filter-bar.tsx`
- Team logo fallback: `src/lib/team-logos.ts`, `src/components/team-badge.tsx`
- Direct team extraction: `src/lib/esports/web-extractors/` (Liquipedia, VLR.gg, HLTV), rendered by `src/app/teams/[slug]/page.tsx` with `src/components/player-portrait.tsx`
- Title circuits and stat parameters: `src/lib/esports/circuits.ts`
- News pubmat layout: `src/components/article-card.tsx`, `src/app/news/[slug]/page.tsx`

## Known limits

- Text contrast across existing opacity utility classes has not been measured in a rendered browser. Do not claim a complete contrast or WCAG audit from these source tokens alone.
- No third-party local logo assets are currently present in `public/teams`; provider logos are preferred, with the Avante mark as the failure fallback.
