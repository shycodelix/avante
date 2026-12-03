# Runbook

Operational procedures for the Avante Esports site. The site is a Next.js app on
Vercel with seed-or-remote content, resolved entirely from environment variables
(see `.env.example`). Nothing here needs a database.

---

## 1. Deploy

Production is Vercel's `main` branch deployment.

1. `npm ci --no-audit --no-fund`
2. `npm run verify` — typecheck, lint, image check, unit tests.
3. `npm run build` — `prebuild` warns about stories without a photo, `next build`
   must finish without errors.
4. `npm run analyze` — every prerendered route must stay inside `JS_BUDGET_KB`
   (default 240 kB gzip). It exits non-zero when a route is over.
5. Merge to `main`. CI (`.github/workflows/verify.yml`) runs the same gates plus
   the metadata and accessibility audits against a real `next start`.

### Post-deploy verification

Against the deployed origin:

```bash
curl -fsS https://<host>/api/health | jq
BASE_URL=https://<host> npm run audit:metadata
BASE_URL=https://<host> npm run audit:a11y
curl -fsSI https://<host>/news/feed.xml   # application/rss+xml
curl -fsSI https://<host>/news/feed.json  # application/feed+json
```

`/api/health` returns `200` with `ok: true` when every required check passes. A
`503` names the failing check in the body; the health JSON is the first thing to
read in an incident.

### Rollback

Vercel → Deployments → the last known-good deployment → **Promote to
Production**. Nothing in the app holds client state that a rollback would
strand. If the rollback is caused by a content change, revert the content commit
rather than the app.

---

## 2. Content

### Publishing a story

```bash
npm run new:story -- --slug my-story --title "My story" --category news \
  --author marta --title-id league-of-legends --tags "LCP,AVT" --image /images/arena.jpg
```

The scaffolder inserts a valid record at the top of `src/data/articles.ts` and
refuses duplicate slugs. Write the body, then `npm run verify` and commit. The
slug becomes the URL and must never change after publication — a changed slug
requires a redirect, and the sitemap will otherwise drop the old URL silently.

Stories without `image` still publish and share with
`/images/brand-card.jpg`. `npm run check:images` lists them as warnings; it never
fails a build.

### Adding a photograph

1. Drop the file in `public/images` (≥1600px wide for 16:9, ≥1200px tall for 4:5).
2. `npm run images:blur` — regenerates `src/lib/blur-data.ts` so the new photo
   gets a blur placeholder. Commit the regenerated file.
3. Reference it as `/images/<file>` in the story or cosplay record.

`next.config.ts` serves `/images/*` with a month-long immutable cache, so
replacing a file in place will not reach browsers that already cached it. Add a
new filename instead.

### Revalidating without a deploy

```bash
curl -X POST https://<host>/api/revalidate \
  -H "x-revalidate-secret: $REVALIDATE_SECRET" \
  -H 'content-type: application/json' \
  -d '{"paths":["/news","/news/my-story"]}'
```

Paths are allowlisted to the hubs plus `/news/<slug>`. An empty body refreshes
every hub. Without `REVALIDATE_SECRET` the endpoint answers `503` by design.

### Switching to a remote content source

Set `CONTENT_SOURCE=remote` and `CONTENT_ENDPOINT` in Vercel. Reads then go
through `fetchJson` (6s timeout, one retry), every record is validated, and a
failure falls back to the last-known-good snapshot and then to an empty list — a
provider outage degrades freshness, and a cold outage hides the desk rather than
inventing content for it. `CONTENT_CACHE_DIR`
controls where snapshots live; on Vercel leave it unset (the temp directory is
per-instance, which is fine for a fallback).

---

## 3. Pre-merge gates

| Command | Fails when |
| --- | --- |
| `npm run typecheck` | any TypeScript error |
| `npm run lint` | any ESLint error |
| `npm run test` | any Vitest unit fails |
| `npm run analyze` | a prerendered route exceeds the gzip budget |
| `npm run audit:metadata` | canonical, `og:image` or `twitter:image` missing/mismatched |
| `npm run audit:a11y` | a page misses `lang`, one `h1`, alt text, or an accessible name |
| `npm run test:e2e` | a browser interaction breaks, or axe finds a WCAG A/AA violation |

Lighthouse runs in `.github/workflows/lighthouse.yml` (report only, all
assertions are warnings). Locally: `npm run build && npx @lhci/cli autorun`.
Measured on a CPU-throttled single-core sandbox: performance 53 (LCP 4.9s,
CLS 0, TBT 2.3s), accessibility 95, best-practices 100, SEO 100. The two
deductions are understood and not regressions: the footer logotype is 5.5%
opacity by design (WCAG 1.4.3 exempts logotypes), and the LCP figure is a cold
image optimiser plus software rendering on a shared runner.

`npm run audit:metadata` and `npm run audit:a11y` need a running build:

```bash
npx next start -p 3000
BASE_URL=http://127.0.0.1:3000 npm run audit:metadata
BASE_URL=http://127.0.0.1:3000 npm run audit:a11y
```

---

## 4. Incident playbook

### Site returns 500 on every route

Check the Vercel build log first — a build-time crash (bad font fetch, malformed
seed record) fails the deploy, so a healthy deployment returning 500 usually
means a runtime environment change. `GET /api/health` distinguishes content
failure from configuration failure.

### Content is stale

1. `/api/health` → `content.updatedAt` and `content.source`.
2. If `source: remote`, the snapshot may be serving. Look for
   `[content] serving stale snapshot` in the function logs.
3. POST `/api/revalidate` with the affected paths.

### Share cards are missing or wrong

`npm run audit:metadata` against the deployed origin. `openGraphBase()` in
`src/lib/site.ts` is the only source of share images; a page that builds its own
`openGraph` object loses it. The brand card is the intended fallback, so a
missing photo is not a missing `og:image`.

### Bundle budget regression

`npm run analyze` prints the heaviest route first. Usual causes: a `"use client"`
boundary moved above a data read, a server-only module imported from a client
component, or a heavy dependency added to a shared layout. Fix the boundary
rather than raising `JS_BUDGET_KB`.

---

## 5. Draft previews

```bash
npm run new:story -- --draft --slug my-draft --title "My draft" --category news
# with DRAFT_SECRET set and the server running:
open "http://localhost:3000/api/draft?secret=$DRAFT_SECRET&slug=my-draft"
```

Drafts live in `content/drafts` and are only readable in draft mode, which sets
an http-only cookie. `/preview` lists them, `/api/draft/disable` exits. They are
not in the sitemap, feeds or search index, are marked `noindex`, and a preview
without the cookie 404s. Fill the body in, then move the record into
`src/data/articles.ts` (or re-run the scaffolder without `--draft`) to publish.

## 6. Switching the match board to a provider

Set `MATCHES_SOURCE=pandascore`, `PANDASCORE_TOKEN` and (optionally)
`MATCHES_ENDPOINT`. `/api/health` reports `content.matches_source`; if the token
is missing the site stays on seed fixtures and the check says so. The adapter
maps only the states it understands (`running`, `not_started`, `finished`) and
drops everything else rather than inventing a status. If the provider returns an
empty payload the snapshot is reused and then the seed — the board never blanks.

## 7. Known gaps

- Visual regression and interaction coverage is limited to the Playwright smoke
  suite; layout at odd widths and motion still need a human look. The axe scan
  covers five routes, not every page.
- Real content ingestion (CMS, scores provider) is adapter-shaped but not wired:
  it needs credentials and a payload contract.
- Stories without photography still fall back to the brand card. That is a
  content task, not a bug.

## 8. Aggregation pipeline

The match board, standings and stats come from a snapshot, not from a provider
call during a page render.

- **Rust function:** `api/esports-aggregator` (`cargo test` before a deploy).
  Deployed URL goes in `ESPORTS_AGGREGATOR_URL`; without it the TypeScript
  fallback in `src/lib/esports/fallback.ts` runs.
- **Cache tiers:** live 20s/5m, fixtures 2m/30m, standings 5m/2h, in KV/Upstash
  when `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or the Upstash aliases) exist,
  otherwise in memory plus `/tmp`.
- **Health:** `GET /api/esports/health` returns freshness, per-provider latency and
  cache counters. A snapshot with zero fixtures makes the match board and
  standings disappear from navigation by design.
- **Manual refresh:** `POST /api/esports/sync` with `x-sync-secret` (or
  `Authorization: Bearer`). Refreshes the snapshot first, then flushes the
  `esports-data` tag and `/`, `/matches`, `/leagues`, `/teams`.
- **Cron:** `vercel.json` schedules `/api/cron/esports-sync` hourly (requires
  `CRON_SECRET` and a plan that allows hourly cron). Without cron the cache still
  refreshes on read.

If the board is empty: check `/api/esports/health`, then the provider report. A
`pandascore` entry with `skipped: true` means `PANDASCORE_TOKEN` is unset; an
`opendota` entry with an error means the public API is rate-limiting. Neither is a
reason to seed fixtures — the section stays hidden until a provider answers.
