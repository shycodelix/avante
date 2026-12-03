# Roadmap

The desk's follow-up work, by category, with what has already shipped marked.
Open items distinguish evidence and engineering constraints from configuration
that only an operator can provide.

## Performance

- **Shipped — responsive editorial images.** Local pubmats carry their native
  dimensions (`src/lib/image-dimensions.ts`), so `Pubmat` serves sized variants
  through `next/image` instead of shipping a 3.7 MB PNG. Division portraits use
  the same path.
- **Shipped — no oversized remote through the optimizer.** Source CDNs for
  portraits are not in `images.remotePatterns`, so `PlayerPortrait` requests them
  `unoptimized` and a blocked or slow host cannot stall the optimizer.
- **Shipped — AVIF and WebP output**, with `poweredByHeader` off
  (`next.config.ts`).
- **Shipped — field Web Vitals samples.** `PerformanceMetrics` reports LCP, INP,
  CLS, FCP and TTFB to `/api/performance`; validated, query-free samples go to the
  deployment logs without a user identifier. The host controls log retention.
- **Open — measure before changing anything else.** Compare real route-level LCP
  and command-palette INP samples over time. The homepage remains unchanged until
  field data shows a specific bottleneck; no production p75 has been measured here.

## UX & motion

- **Shipped — mobile header reflow.** Phone widths use the brand mark and compact,
  44px touch targets; the menu panel respects the device's bottom safe area.
- **Shipped — unverified cosplay desk disabled.** Its seed-only page is removed from
  the homepage, hub grid, footer, mobile menu and sitemap until a verified source is
  connected.
- **Shipped — one motion vocabulary.** Grid entrances, skeleton pulses, the live
  badge and the ticker all read their timing from tokens in `globals.css`
  (`--motion-grid-*`, `--motion-enter-ease`, `--motion-skeleton-cycle`), and every
  loop is off under `prefers-reduced-motion`.
- **Shipped — route-specific skeletons** (`route-skeleton.tsx` plus each route's
  `loading.tsx`), so a slow provider shows the shape of the page it is filling.
- **Shipped — keyboard paths**: `Cmd/Ctrl + K` search, `Esc` dismiss, arrow
  navigation inside the palette, a skip link, and a `:focus-visible` ring on
  every interactive element.
- **Shipped — theme contrast guard.** `scripts/check-theme-contrast.mjs` checks
  solid text, muted text and accent tokens against dark and light surfaces in CI.
  Light-mode muted text has its own stronger alpha steps; the muted text on the
  dark-theme paper section is also lifted. The lightest muted token was darkened.
- **Open — visual QA.** Automated token checks do not replace browser sampling of
  all component states, or a screen-reader/accessibility audit.

## Automation

- **Shipped — CI** (`.github/workflows/ci.yml`): install, lint, typecheck and
  build on every push to `main` and every pull request.
- **Shipped — scheduled board sync** (`.github/workflows/sync.yml`): calls
  `GET /api/esports/sync` every six hours, which forces every provider read and
  the team extractors, and exits quietly when `CRON_SECRET` is not set.
- **Shipped — source health** at `/status` and in the sync response: each
  provider and each extracted page reports its own rows and failure note.
- **Shipped — failure and empty-roster alerts.** The sync endpoint returns 503
  for configured-provider errors, failed team pages, zero-row parses or stats
  errors; the scheduled workflow posts the report to Discord when configured.
- **Shipped — run summaries and retained reports.** Each scheduled run writes a
  GitHub Actions summary and archives its response for 30 days, including degraded
  and failed runs.
- **Open — production observation.** Add `CRON_SECRET` and
  `DISCORD_SYNC_WEBHOOK` to GitHub Actions secrets, then review the scheduled run
  history over time. No week of production sync health is claimed yet.

## SEO & data

- **Shipped — per-route cards.** Articles, authors, teams and the division each
  render their own Open Graph and Twitter image from the brand mark
  (`src/lib/og.tsx`, `src/lib/editorial-social-image.tsx`), with alt text and a
  canonical URL on every route.
- **Shipped — structured data**: `Organization`, `NewsArticle` +
  `BreadcrumbList`, `SportsTeam` with athletes and coaches.
- **Shipped — sitemap and robots** driven by live state: the transfers entry
  disappears with the feed, and the division's `lastModified` follows its scraper
  health rather than `now`.
- **Shipped — web app manifest** (`src/app/manifest.ts`) and an
  `apple-icon.tsx` rendered from the same mark, so a home-screen tile and a
  crawler both get the brand rather than a fallback.
- **Shipped — Search Console verification hook.** Set
  `GOOGLE_SITE_VERIFICATION` to publish Google's ownership meta tag; sitemap
  submission and index coverage still require an owner to use Search Console.
- **Shipped — provider tournament standings.** `/leagues` reads PandaScore's
  all-plans tournament standings endpoint, normalizes group/bracket rows, preserves
  tied ranks, caches results, and shows per-title filters and source attribution.
  It does not relabel event ranks as circuit points.
- **Open — circuit points and invite states.** PandaScore exposes event standings,
  not the VCT regional points, Dota invite states, Valve regional rankings, or
  cross-season MPL points described in `/stats`. Those still need an authorized
  source that publishes those exact values.

## Developer experience

- **Shipped — one extraction boundary.** Liquipedia, VLR.gg and HLTV all reduce
  to `TeamProfile` before anything above them sees a payload
  (`src/lib/esports/web-extractors/`), and one shared fetch path owns the
  User-Agent, per-host spacing, timeout and 429 handling.
- **Shipped — parser versioning.** Every cache key carries its parser version, so
  a fixed parser is not stuck behind a stale snapshot for its whole window.
- **Shipped — typography and tokens documented** in `DESIGN.md`; extraction and
  provider behaviour in `docs/content-pipeline.md`.
- **Shipped — parser fixtures.** `npm test` exercises HLTV, Liquipedia and VLR
  extraction against checked-in response fixtures without contacting those sites.
- **Open — lockfile-backed ESLint.** Lint still uses pinned `npm exec` tooling.
  Move ESLint and `eslint-config-next` into `devDependencies` only when npm can
  regenerate `package-lock.json`; editing that dependency graph by hand is unsafe.

## Waiting on an operator

These production checks and data sources need operator access or configuration:

- `TEAM_EXTRACTOR_TARGETS` — more team pages to read.
- `WORDPRESS_API_URL`, `WORDPRESS_WEBHOOK_SECRET` — the headless CMS.
- `PANDASCORE_TOKEN` — fixtures and tournament windows.
- An authorized source for circuit points/invite states — PandaScore event
  standings are now live, but do not contain the circuit-level values.
- `CRON_SECRET` and `DISCORD_SYNC_WEBHOOK` — GitHub Actions secrets for scheduled
  sync and Discord failure alerts.
- `GOOGLE_SITE_VERIFICATION` — a Search Console owner must provide the HTML
  verification token; sitemap submission and index coverage are still manual.
- A production social-preview debugger/account — required for real platform unfurl
  checks; metadata in source alone is not proof of a live unfurl.
- `TRANSFERS_FEED_URL` — a verified roster-change feed; until then the tab stays
  switched off by design.
