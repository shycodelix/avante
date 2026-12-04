# Avante Esports — platform & creative studio

An esports organisation site that doubles as a creative studio portfolio and a
multi-title scene hub. Built with **Next.js 16 (App Router)**, **React 19**,
**TypeScript**, **Tailwind CSS v4**, **Lenis** and **GSAP ScrollTrigger**, with
**framer-motion** for the menu and lightbox. No environment variables, no
server to provision: `npm install && npm run dev` is the whole setup.

---

## 1. Architecture

```
src/
├─ app/
│  ├─ layout.tsx              fonts, metadata, header/footer, SmoothScroll (once)
│  ├─ page.tsx                org + studio landing (hero, wire, work, roster, hubs)
│  ├─ news/page.tsx           filterable newsroom (category · title · order · search)
│  ├─ news/[slug]/page.tsx    article template (SSG per story, related stories)
│  ├─ matches/page.tsx        live tracker + upcoming + results
│  ├─ leagues/page.tsx        circuit switcher, standings, league context
│  ├─ teams/page.tsx          live roster index (VLR.gg / Liquipedia / HLTV)
│  ├─ teams/[slug]/page.tsx   starters, substitutes, coaching staff
│  ├─ transfers/page.tsx      labelled transfer wire + roster snapshots
│  ├─ cosplay/page.tsx        editorial spread + interactive gallery
│  ├─ events/page.tsx         calendar grouped by month
│  └─ gaming-tech/page.tsx    hardware / patch / design desk
├─ components/                presentation only; no data fetching
├─ data/                      brand copy, title taxonomy, hub structure (no fixtures)
└─ lib/
   ├─ types.ts                the domain model everything is typed against
   ├─ content.ts              content adapter — the single read boundary
   ├─ format.ts               deterministic dates (Asia/Manila)
   ├─ cn.ts                   class joiner
   └─ lenis-store.ts          module-level Lenis handle
```

**Data flow:** pages → `lib/content.ts` → verified upstream sources (or an empty
list). Components never import data modules. There are no seeded articles,
fixtures, standings, transfers or rosters: when a source is unconfigured or
empty, the reader returns `[]`, `lib/availability.ts` reports the section as
unavailable, and navigation, sitemap and search hide it while a direct visit
renders an explicit empty-state notice.

**Roster sync:** `lib/esports/sync.ts` tracks teams (`TRACKED_TEAMS`), extracts
their roster with a timeout-bound polite client from one of three sources, and
writes the parsed result to a last-known-good snapshot. Players are classified as
active, substitute/inactive, coach, analyst or manager, and `/teams/[slug]`
renders those groups separately. Country codes are normalised by
`lib/esports/countries.ts` and rendered by `components/ui/country-flag.tsx`.

**Design system:** the identity is monochrome. Tokens live in `src/app/globals.css`
under `@theme` — ink-black surfaces, off-white `bone` type, one structural fill
(`chrome`, pure white) for rules, marks and focus, and one status colour (`live`
red) reserved for live state. Type is the brand kit's own faces: IT Kroxen
(display, Black for headlines) and Helvena (UI/data), self-hosted as woff2 from
`src/fonts` through `next/font/local`. The lockup in `components/brand-lockup.tsx`
is traced from `Avante-v2.2-WHITE.svg`; share cards are rendered from the same kit
by `lib/brand/og.ts`. Cards are square-cornered with 1px structural borders rather
than shadows; radius is a deliberate non-feature.

### Motion layer

| Piece | File | Behaviour |
| --- | --- | --- |
| Smooth scroll | `components/smooth-scroll.tsx` | One Lenis instance for the tab, driven by GSAP's ticker (`autoRaf: false`), synced with `ScrollTrigger.update`. Resets on route change, resolves `#hash` on navigation, intercepts in-page anchors with an 88px header offset. |
| Reveals | `components/reveal.tsx` | GSAP `fromTo` in a layout effect; supports child staggering. Hidden state is applied by JS only, so content is visible without JS or with reduced motion. |
| Parallax | `components/parallax-media.tsx` | Scrub-linked `yPercent` on an over-scanned image inside `overflow-hidden`. |
| Hero entrance | `globals.css` (`.hero-line`, `.hero-fade`) | One CSS-only orchestrated moment on first paint; no scroll dependency, no hydration cost. |
| Menu / lightbox | `framer-motion` | `AnimatePresence` overlays that pause Lenis via `lib/lenis-store.ts`. |

`prefers-reduced-motion` short-circuits Lenis, the reveals, the parallax and the
marquee. Filtering is URL-driven (plain links + a native `GET` form), so every
view works before hydration and is shareable.

### Reference patterns adopted

* **`darkroomengineering/lenis` GSAP recipe** — `lenis.on("scroll", ScrollTrigger.update)`,
  `gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)`,
  `autoRaf: false`. Never two rAF loops.
* **App Router caveat handled** — the provider lives in the root layout (survives
  navigation, no re-init flash) and resets scroll per `pathname`, followed by
  `ScrollTrigger.refresh()` after the new tree commits.
* **`next/image` everywhere** — AVIF/WebP, explicit `sizes`, `priority` only on
  the hero and article lead image.
* **ISR-friendly reads** — `revalidate` exported per route (60s matches, 120s news
  and transfers, 300s landing/leagues/tech, 600s cosplay/events). Article routes
  are statically generated from `generateStaticParams`.
* **URL as state** — no client filter store to fall out of sync with the address bar.

---

## 2. Content & API wiring

Everything renders through `src/lib/content.ts`. Each function is `async` and
returns the types in `src/lib/types.ts`; replace the body with a `fetch()` and the
UI keeps working.

| Adapter | Currently reads | Point it at | Suggested route |
| --- | --- | --- | --- |
| `getArticles`, `getArticleBySlug`, `getArticleSlugs`, `getRelatedArticles` | `data/articles.ts` | Headless CMS (Sanity, Contentful, Storyblok) | `GET /api/articles?category=&title=&sort=&q=` |
| `getMatches`, `getLiveMatches`, `getUpcomingMatches`, `getRecentResults` | `data/matches.ts` | Scores provider (PandaScore, Abios, Riot/Valve APIs, or your own poller) | `GET /api/matches?title=&status=&league=` |
| `getLeagues`, `getLeague`, `getStandings` | `data/leagues.ts` | League API or CMS | `GET /api/leagues/:id` |
| `getTransfers`, `getRosterSnapshots` | `data/transfers.ts` | Internal transfer wire / editorial tool | `GET /api/transfers?title=&status=` |
| `getCosplay`, `getCosplayFranchises` | `data/culture.ts` | CMS gallery collection | `GET /api/cosplay` |
| `getEvents`, `getUpcomingEvents` | `data/culture.ts` | Calendar / ticketing source | `GET /api/events` |
| `getStudioProjects`, `getCapabilities` | `data/studio.ts` | CMS case-study collection | `GET /api/studio` |

### Images

Every local photograph gets a 16px-wide WebP blur placeholder generated by
`npm run images:blur` into `src/lib/blur-data.ts`, applied through
`imageBlurProps()` from `src/lib/images.ts`. The map is committed, so builds need
no image toolchain; regenerate it when a photo is added or replaced. A source
without an entry simply renders without a placeholder.
| `getTitles`, `getTeam`, `getTalent` | `data/catalogue.ts` | Teams/titles reference service | `GET /api/reference` |

### Field mapping notes

* **Articles** need `slug` (unique, URL-safe), `category`, `titleIds`, `tags`,
  `author`, `publishedAt` (ISO), `readMinutes`, optional `image`/`imageAlt`,
  `featured`/`trending`, `sourcing` (`confirmed | sources | rumour`) for leak
  badges, and `blocks[]` (`heading?`, `paragraphs[]`, `quote?`). Rich text from a
  CMS maps cleanly onto blocks; keep the quote as a first-class block so pull
  quotes stay styled.
* **Matches** need `status` (`live | upcoming | completed`), ISO `startsAt`,
  `bestOf`, `home`/`away` with `teamId` + nullable `score`, plus `leagueId`,
  `tournament`, `stage`, optional `note`, `venue`, `stream`, `maps[]`.
* **Transfer status is editorial, not cosmetic.** `confirmed` must come from a
  club/player announcement; `report` from two independent sources; `rumour` is
  unverified. The UI badges these differently and the page explains the policy —
  keep that mapping when wiring a feed.
* **Events** use date-only `startDate`/`endDate` (`YYYY-MM-DD`) with a `format`
  (`lan | online | hybrid`) and `status` (`on-sale | invite-only | free-entry |
  sold-out`).

### Live behaviour

Live state comes from the scores provider (`MATCHES_SOURCE=pandascore`). With
no provider configured the board is empty and hidden. For lower latency:

1. Keep hub pages on ISR (`revalidate = 60` on `/matches`) for a cheap "near-live"
   board, **or** fetch client-side for second-by-second scores.
2. For true live, add a small client component that calls a route handler every
   N seconds and renders inside the existing `MatchCard` contract — the seed
   `status` values already drive every visual state.
3. Do provider calls server-side (route handler or server component) so API keys
   never reach the browser. Put them in `.env.local` / Vercel env vars.

### Media

Drop new artwork in `public/images` and reference it by absolute path
(`/images/foo.jpg`). `next/image` handles sizing; add `width`/`height` or use the
existing `fill` + aspect-ratio wrappers. Keep source images ≥1600px wide for
16:9 crops and ≥1200px tall for 4:5 cosplay crops.

### Expanding the hub

* **New title:** add to `titles` and `teams` in `data/catalogue.ts`, then to
  `TitleId` in `lib/types.ts`. Filters, badges and match cards pick it up.
* **New league:** add a `League` with standings to `data/leagues.ts`. The
  `/leagues` switcher and `?league=` routing are automatic.
* **New vertical:** add an entry to `data/hubs.ts` and a route under `src/app/`.
  Navigation, the footer and the landing directory are generated from that list.

---

## 3. Run & deploy

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (Turbopack)
npm start
npm run typecheck  # tsc --noEmit
```

**Vercel:** push to GitHub, import the repo, accept the detected Next.js preset —
no build settings, no environment variables, no rewrites required. Every route is
statically rendered or ISR-cached, so the default deployment is fast without a
paid tier. Fonts are self-hosted through `next/font` at build time.

**Notes on this build:** nothing is seeded. Stories, fixtures, standings,
transfers, cosplay and events appear only when a verified upstream source returns
them; rosters come from the team sources listed under `TRACKED_TEAMS`. A desk with
no data hides its homepage section, its nav entry and its sitemap URL, and says so
if visited directly.

---

## Operations

### Environment variables

All optional; the site builds and runs with none of them set. See `.env.example`.

| Variable | Purpose | Effect when unset |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for canonical links, OG URLs, `robots.txt` and `sitemap.xml` | Falls back to `https://avanteesports.vercel.app` |
| `REVALIDATE_SECRET` | Shared secret for `POST /api/revalidate` | Endpoint answers `503` and refuses to flush |
| `CONTENT_CACHE_DIR` | Directory for last-known-good content snapshots | Uses a folder in the OS temp directory |
| `CONTENT_SOURCE` / `CONTENT_ENDPOINT` | Remote editorial CMS | Editorial desks stay empty and hidden |
| `MATCHES_SOURCE` / `PANDASCORE_TOKEN` | Fixtures provider | Match board stays empty and hidden |
| `TRACKED_TEAMS` | Teams synced for rosters, `source:id/slug` | Defaults to `vlr:25782/avante-esports` |

### Endpoints

- **`GET /api/health`** — shape, freshness and configuration readout for uptime
  checks. Returns `200` when every required check passes and `503` otherwise;
  optional checks (cold snapshot cache, unset revalidate secret) are reported but
  never fail the endpoint. `no-store`, `noindex`.
- **`POST /api/revalidate`** — on-demand revalidation.
  `curl -X POST https://<host>/api/revalidate -H "x-revalidate-secret: $REVALIDATE_SECRET" -H 'content-type: application/json' -d '{"paths":["/news","/news/some-slug"]}'`
  Paths are allowlisted (hubs plus `/news/<slug>`); anything else is rejected
  with `400`. An empty body refreshes every hub. `401` without the secret,
  `503` when no secret is configured.

### Data resilience

`src/lib/http.ts` is the only outbound fetch path: a hard timeout
(`AbortSignal.timeout`), bounded retries, a validator hook, and a last-known-good
snapshot written to `CONTENT_CACHE_DIR`. `withSnapshot()` tries the live source
first and falls back to the snapshot with `stale: true`, so a slow or
rate-limited provider degrades the freshness label instead of the page.

`src/lib/validation.ts` holds the runtime guards. `validateArticleList()` drops
malformed records and reports why, which is what `/api/health` surfaces as
`content.articles`. Nothing in the render path parses unvalidated JSON.

### Commands

```bash
npm run dev          # local dev server on 0.0.0.0:3000
npm run verify       # typecheck + lint + unit tests
npm run lint         # ESLint (flat config, eslint-config-next core-web-vitals)
npm run build        # production build
npm run images:blur  # regenerate blur placeholders after adding a photo
npm run test:e2e     # Playwright + axe against the production build
```

### Content source

`src/lib/source.ts` is the only place that knows where stories come from.
`CONTENT_SOURCE=remote` + `CONTENT_ENDPOINT` switches reads to a remote payload:
each record is checked by `validateArticleList()`, the valid ones are cached as a
snapshot, and any failure falls back to the snapshot and then to an empty list.
Unset means no editorial source, so every editorial desk is empty and hidden —
there is no seed fallback to mask a broken integration.

`MATCHES_SOURCE=pandascore` does the same for fixtures: `PANDASCORE_TOKEN` +
`MATCHES_ENDPOINT`, mapped through `src/lib/adapters/pandascore.ts`, validated,
snapshotted, and falling back to an empty board. The mapping is pure and
fixture-tested (`src/lib/adapters/pandascore.test.ts`), so it can be reviewed
without a token. Clubs the provider introduces are registered at read time
(`src/lib/teams.ts`) so badges show a real name and monogram, never a raw id.

### Draft preview

`npm run new:story -- --draft …` writes a JSON draft to `content/drafts`. With
`DRAFT_SECRET` set, `/api/draft?secret=…&slug=…` enables draft mode and opens
`/preview/<slug>`; `/preview` lists every draft and `/api/draft/disable` leaves.
Previews are `noindex`, server-rendered per request, absent from the sitemap,
the feeds and the search index, and refuse to render without the draft cookie.
They use the same `ArticleBody` component as a published story, so a preview
cannot drift from the live template.

### Feeds and audits

- **`/news/feed.xml`** — RSS 2.0, built from the same articles array as the
  sitemap, cached for 10 minutes.
- **`/news/feed.json`** — the same items as JSON Feed 1.1, including the story
  body as `content_text` and the share image, so automation needs one request.
- **`npm run audit:a11y`** — crawls the sitemap of a running build and fails on
  a missing `lang`, multiple/missing `h1`, skipped heading levels, images
  without `alt`, links or buttons without an accessible name, or a positive
  `tabindex`. Contrast and focus visibility need a real browser and are not
  covered.
- **`npm run analyze`** — measures gzipped first-load JS per prerendered route
  from the built HTML (works with Turbopack, which no longer emits
  `app-build-manifest.json`) and fails above `JS_BUDGET_KB` (default 240).
- **`npm run audit:metadata`** — crawls every sitemap route of a running build and
  asserts canonical, `og:image`, `twitter:image` and NewsArticle `image` agree:
  `npm run build && npx next start -p 3000 &` then
  `BASE_URL=http://127.0.0.1:3000 npm run audit:metadata`. Currently 24/24 clean.
- **`npm run test`** — Vitest units for the validation guards, the snapshot
  fallback path, search scoring, the PandaScore mapping and the structured data.
- **`npm run test:e2e`** — Playwright against the production build: command
  palette, mobile-menu focus trap, URL filters, lightbox, plus an axe scan of
  five routes at WCAG A/AA (contrast, accessible names, ARIA). Runs in
  `.github/workflows/e2e.yml`.

CI runs all of the above in `.github/workflows/verify.yml`.

Procedures for deploys, rollback, publishing, revalidation and incidents live in
[`docs/runbook.md`](docs/runbook.md).

## 4. Aggregation, caching and cron

Rosters and match data are gathered by `api/esports-aggregator`, a Rust function
on Vercel's Rust runtime. It fetches PandaScore and OpenDota concurrently, merges
duplicate fixtures across providers, computes match points, form, map
differential and Elo power ratings, and returns one snapshot. The site never calls
a scores provider from a page render.

`src/lib/esports/cache.ts` stores that snapshot in three tiers — live (20s fresh /
5m stale), fixtures (2m / 30m), standings (5m / 2h) — in Vercel KV or Upstash when
configured, falling back to an in-process map and the `/tmp` snapshot store. A
stale snapshot is served immediately and refreshed in the background; the UI labels
it as stale instead of pretending it is current.

Without `ESPORTS_AGGREGATOR_URL` the same pipeline runs in TypeScript
(`src/lib/esports/fallback.ts`), which is what local development uses.
`ESPORTS_AGGREGATOR=off` disables aggregation entirely.

| Route | Purpose |
| --- | --- |
| `GET /api/esports-aggregator` | Rust function: snapshot + provider report |
| `GET /api/esports-aggregator/health` | Rust function: configured providers |
| `GET /api/esports/health` | freshness, per-provider latency and breaker state, per-tier cache, history, spans |
| `GET /api/esports/snapshot` | conditional snapshot feed (strong ETag, 304 support) |
| `POST /api/esports/sync` | secret-protected refresh + `revalidateTag("esports-data")` |
| `GET /api/cron/esports-sync` | Vercel cron entry (`Authorization: Bearer $CRON_SECRET`) |
| `GET /api/teams` | machine-readable roster index with source URLs |
| `GET /api/teams/[slug]/roster` | per-team roster feed (active, bench, staff, sources) |

A provider that fails three times in a row is skipped for a minute and reported as
`skipped` rather than as an empty result; a snapshot with a failed provider is
served as `degraded` and labelled "partial" in the UI. Every refresh is appended to
a 20-run history, and both runtimes compute the same fixtures against a shared
golden file (`tests/fixtures/`), gated by the `parity` job in CI.

Local commands: `npm run rust:check`, `npm run rust:test`, `npm run rust:lint`
(fmt + clippy), `npm run verify:all`, `npm run preflight` (secret presence, never
values), `npm run warm:esports` (sync a fresh deploy). Enable the pre-push gate with
`npm run hooks:install`.
