# Avante Esports — platform & creative studio

An esports organisation site that doubles as a creative studio portfolio and a
multi-title scene hub. Built with **Next.js 16 (App Router)**, **React 19**,
**TypeScript**, **Tailwind CSS v4**, **Lenis** and **GSAP ScrollTrigger**, with
**framer-motion** for the menu and lightbox. `npm install && npm run dev` is the
local setup; runtime data feeds are enabled by default, with credentialed sources
skipped until configured — see section 3.

---

## 1. Architecture

```
src/
├─ app/
│  ├─ layout.tsx              fonts, metadata, header, live ticker, title pills, footer
│  ├─ page.tsx                org + studio landing (hero, wire, work, roster, hubs)
│  ├─ news/page.tsx           newsroom: lead story, breaking rail, feed, filters
│  ├─ news/[slug]/page.tsx    article template (SSG per story, related stories)
│  ├─ matches/page.tsx        live tracker + upcoming + results (feeds + curated)
│  ├─ tournaments/page.tsx    circuits with bracket and group snapshots
│  ├─ transfers/page.tsx      labelled transfer wire + roster snapshots
│  ├─ stats/page.tsx          team and player tables on one rating scale
│  ├─ about/page.tsx          agency portfolio: four pillars, work, roster, inquiry
│  ├─ leagues/page.tsx        circuit switcher, standings, league context
│  ├─ cosplay/page.tsx        editorial spread + interactive gallery
│  ├─ events/page.tsx         calendar grouped by month
│  ├─ gaming-tech/page.tsx    hardware / patch / design desk
│  └─ api/                    ticker · matches · tournaments · transfers · stats · health
├─ components/                presentation only; no data fetching
├─ data/                      seed datasets (the only files tied to fixtures)
└─ lib/
   ├─ types.ts                the domain model everything is typed against
   ├─ content.ts              content adapter — the single read boundary
   ├─ clock.ts                the fixed "now" the seed fixtures are anchored to
   ├─ esports/                free provider layer: cache, http, normalize, providers
   ├─ format.ts               deterministic dates (Asia/Manila) and countdowns
   ├─ cn.ts                   class joiner
   └─ lenis-store.ts          module-level Lenis handle
```

**Data flow:** pages → `lib/content.ts` → curated data and the esports provider
layer. Components never import seed arrays (except `data/catalogue.ts` for static
lookups such as team monograms), so provider changes stay behind one read boundary.

**Design system:** tokens live in `src/app/globals.css` under `@theme` — graphite
surfaces (`ink`), warm paper (`bone`), one structural accent (`cobalt`) used for
links, structure and focus, and one status colour (`live` red) reserved for live
state. Type is Bricolage Grotesque (display) and Instrument Sans (UI/data), both
loaded through `next/font` and self-hosted at build time. Cards are square-cornered
with 1px structural borders rather than shadows; radius is a deliberate non-feature.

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
| `getMatches`, `getLiveMatches`, `getUpcomingMatches`, `getRecentResults` | `data/matches.ts` plus `lib/esports` feed | PandaScore, OpenDota and VLR live rows alongside curated fixtures | `GET /api/matches?title=&status=&league=` |
| `getLeagues`, `getLeague`, `getStandings` | `data/leagues.ts` | League API or CMS | `GET /api/leagues/:id` |
| `getTransfers`, `getTransferTeams`, `getTransferCredibility`, `getRosterSnapshots` | `data/transfers.ts` | Internal transfer wire / editorial tool | `GET /api/transfers?title=&status=&team=` |
| `getLiveBoard` | `lib/esports` (four providers, curated fallback) | PandaScore + OpenDota + VLR + Liquipedia | `GET /api/ticker`, `GET /api/matches?title=&status=` |
| `getTournamentList`, `getTournament`, `getActiveTournaments` | `data/tournaments.ts` + `lib/esports` | PandaScore upcoming tournaments, Liquipedia LPDB | `GET /api/tournaments?title=&status=` |
| `getTeamStats`, `getPlayerStats` | `data/stats.ts`; stats page adds OpenDota panel | Curated cross-title tables; live Dota 2 rankings and selected pro-player aggregates | `GET /api/stats?title=&team=` |
| `getAgencyPillars`, `getServiceLines`, `getCaseHighlights`, `getCreators`, `getProcessSteps`, `getInquiryRoutes` | `data/agency.ts` | CMS portfolio collection | `GET /api/about` |
| `getCosplay`, `getCosplayFranchises` | `data/culture.ts` | CMS gallery collection | `GET /api/cosplay` |
| `getEvents`, `getUpcomingEvents` | `data/culture.ts` | Calendar / ticketing source | `GET /api/events` |
| `getStudioProjects`, `getCapabilities` | `data/studio.ts` | CMS case-study collection | `GET /api/studio` |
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

The board is read, not polled, and it has one entry point: `getLiveBoard()` in
`src/lib/esports/index.ts`. PandaScore, OpenDota, VLR and Liquipedia contribute in
parallel, each allowed to fail on its own. Match results are normalised, cached, de-duplicated and split
into live / upcoming / results; tournaments supplement the curated schedule. The
board falls back to fixture matches when providers return none, while `/matches`
keeps its curated archive alongside available provider rows.

Client-side polling is not wired. If you want second-by-second scores, add a
small client component that fetches `/api/ticker` every N seconds and renders
inside the existing `MatchCard` contract — the seed `status` values already drive
every visual state. Keep `/matches` on ISR (`revalidate = 60`) for the cheap
"near-live" board.

Provider calls are always server-side, so keys never reach the browser. Put them
in `.env.local` / Vercel env vars.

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

## 3. The free esports data layer

`src/lib/esports/` is a self-contained adapter layer with no dependencies beyond
`fetch`. It exists so the hub can show real competition data on a zero budget
without any page becoming fragile.

### What each provider gives, and what it costs

| Provider | Key | Free tier | Contributes |
| --- | --- | --- | --- |
| **PandaScore** | `PANDASCORE_TOKEN` | 1,000 req/hour; schedules and results are free | Running, upcoming and past matches plus upcoming tournaments across LoL, VALORANT, CS2, Dota 2 and Rocket League |
| **OpenDota** | none | Keyless public API | Dota 2 pro matches, team ratings and selected pro-player aggregates |
| **Liquipedia (LPDB v3)** | `LIQUIPEDIA_API_KEY` | Free for non-commercial use; access by request | Tournament records for supported wikis |
| **VLR community mirror** | none | Shared mirror | VALORANT live and upcoming match list |

OpenDota's `/live` endpoint carries no team names, so match results come from
`/proMatches`; its separate stats panel uses team rankings and selected pro-player
aggregates. PandaScore per-map performance stats are not part of the free feed, so
the cross-title stats tables remain curated fixtures. Liquipedia's LPDB access and
transfer schema require approval; this integration currently maps tournament data
only. Transfers and roster snapshots remain editorial fixtures until a verified
source and schema are available. MediaWiki returns wikitext, which is fine for resolving a
circuit to a page and not fine for a scoreboard (see `scripts/liquipedia-probe.mjs`
for the check that established this).

### Live switch

```
ESPORTS_LIVE=0        # disable runtime provider calls; unset enables them
```

Production builds use fixtures so CI and preview builds never depend on an
upstream service. At runtime the feeds are enabled by default; set the switch to
`0` to disable outbound requests. Providers that need credentials are skipped
until configured, and `/api/health` reports which providers answered.

### Caching

`lib/esports/cache.ts` is a stale-while-revalidate TTL cache: a fresh value is
served directly, a stale one is served *and* refreshed behind the response, and
concurrent readers share one in-flight request. Windows are per collection —
5min for live, upcoming and match results, 1h for tournaments and OpenDota stats —
which keeps the 1,000/hour PandaScore quota comfortable while the UI stays
current. `lib/esports/http.ts` adds a 3.5s timeout, one retry on 5xx/429 only (never on a 4xx, because a bad
token is not transient), and a two-second gate for Liquipedia.

The cache is per server instance. That is the right trade at this scale: a cold
start costs one upstream request, and no shared store is needed. If it ever is,
swap the `store` in `cache.ts` for Redis behind the same `cached()` signature.

### Normalisation and failure

Every provider response passes through `lib/esports/normalize.ts`, the only place
a raw JSON field is read. Guards are hand-written rather than schema-library
based specifically so `npm ci` stays honest — no new dependency, no lockfile
churn. A record that does not fit returns `null` and is dropped; a provider that
throws contributes an empty array and a health note. If every provider fails, the
curated fixtures are served and `LiveBoard.degraded` is `true`, which the
`DataFreshness` component renders as "Curated fixture set" instead of a green
dot next to a stale score.

### Attribution

Liquipedia content is CC-BY-SA. Any page that renders it names Liquipedia and
links back — the `/tournaments` footer does this, and it must stay.

### Env reference

| Variable | Required | Purpose |
| --- | --- | --- |
| `ESPORTS_LIVE` | no | Runtime feeds are enabled by default; `0` disables provider calls. Production builds always use seeds |
| `PANDASCORE_TOKEN` | only for PandaScore | Bearer token from `pandascore.co` |
| `LIQUIPEDIA_API_KEY` | only for LPDB | Requested from Liquipedia for non-commercial use |
| `VLR_API_URL` | no | Point at your own mirror in production |
| `ESPORTS_USER_AGENT` | no | Descriptive UA with a contact address (Liquipedia requires one) |
| `NEXT_PUBLIC_SITE_URL` | no | Canonical origin for metadata, robots and the sitemap |

---

## 4. Run & deploy

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (Turbopack)
npm start
npm run typecheck  # tsc --noEmit
```

**Vercel:** push to GitHub, import the repo, accept the detected Next.js preset —
no build settings or rewrites are required. A basic deployment works without
credentials; PandaScore and Liquipedia feeds start once their tokens are configured.
Fonts are self-hosted through `next/font` at build time.

Runtime feeds are enabled by default. OpenDota and the VLR mirror need no key;
add `PANDASCORE_TOKEN` to enable PandaScore's broader schedule and tournament
coverage. `.env.example` lists the optional settings and `ESPORTS_LIVE=0` disables
all provider calls.

**Container:** the repo ships a `Dockerfile` at its root, because this is a server
app — ISR and the `/api/*` route handlers mean `next start`, not a static export.
Three stages: lockfile install, `npm run build`, then a runtime image carrying
only `node_modules`, `.next`, `public` and the config. The base is pinned to
`node:22-slim`, the app listens on `0.0.0.0` at `${PORT:-8080}`, and no secret is
baked in — provider keys arrive as environment variables at runtime. Publishing
builds this file and runs the image; Vercel ignores it, so both paths keep
working. `.dockerignore` keeps `.git`, `.next`, `node_modules`, `artifacts` and
local `.env*` files out of the build context so the lockfile install is the only
one that happens.

**Notes on this build:** match and tournament feeds are live where a provider is
available; Dota 2 rankings and selected pro-player aggregates come from OpenDota.
Cross-title stats, transfers, roster snapshots, standings and stories remain curated
fixtures. Liquipedia transfers are not mapped until approved access and a verified
schema are available. `SEED_NOW` in `lib/clock.ts` fixes fixture dates to 22 Nov 2026
so the calendar and countdowns stay deterministic in builds.
