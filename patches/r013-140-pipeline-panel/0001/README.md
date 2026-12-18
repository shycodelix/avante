# R-140 — pipeline numbers panel on shycodelix-site Desktop OS + public status bridge fix (patch set 0001)

Base: `dc4a26c0` (shycodelix-site `main`, 2026-12-18)
Claim: `d16bac871` (avante)
Content head: `59393e3a3` (avante)
Site work commits: `311bb61d` (public status fix), `4cf75e67` (Clip pipeline panel)

Patch: `0001-pipeline-panel-and-public-status.patch` (git diff --binary,
7 files, +294 / -22). It contains two site changes that must land together:

1. **R-140 C — Clip pipeline numbers panel** in the Desktop OS
   `CLIPFARM.EXE` window. `lib/desktop/clip-pipeline.js` is the pure port of
   R-137's `pipelinePanel` / `videoMetricsLine`: first cut time is the end of
   the refine step (or the first rendered export only when there is no refine
   step), render time is per output minute, and unknown output length stays
   `unknown (output length unknown)`, never zero. `components/desktop/Clipfarm.js`
   mounts the **Clip pipeline** card with one measured example row, clearly
   labelled `PIPELINE_NOTE` ("Example measurement from the Avante pipeline
   check; no render ran in this browser."); `app/desktop.css` styles it. The
   new site test `scripts/test-clip-pipeline.mjs` (wired into `scripts/test.mjs`)
   checks the known values, the unknown-output case, a 30-round property over
   random timings, the empty panel line, and source assertions for the card.
2. **R-140 F — deployed Telegram bridge public-status fix**. The public
   `status.json` was cut to build metadata (`version`, `engine.head`,
   `generated`) by avante commit `7a1bf498d`; the site bridge still read the old
   work fields. `app/api/telegram/webhook/route.server.js` now uses
   `statusSummary(status)`: legacy rich status keeps `statusBrief`, while the
   public build-metadata feed answers with version/revision/generated and says
   internal work queues and job schedules are not published. `/status`, state
   questions and `askChatRouter` use the summary; `/jobs` no longer implies an
   empty schedule. `scripts/test-telegram-webhook.mjs` adds the public build
   status test.

## Checks run locally

- `node --test scripts/test-clip-pipeline.mjs scripts/test-telegram-webhook.mjs` — 38/38 pass
- `npm test` — 793 tests, 792 pass, 1 skipped, 0 fail
- `node scripts/check-desktop.mjs` — clean (29 apps, dock 8)
- `npm run build` — exit 0 (includes `patch-opennext-bundle`)
- The same `npm test`, `npm run build:export`, `npm run build` gate runs in the
  site's `apply-set` workflow before it commits to `main`.

## Apply

Apply with the site's `Apply a published patch set` workflow:
`set = r013-140-pipeline-panel/0001`, which fetches this directory from avante
`master`, checks `git apply` on each patch, runs `npm ci`, `npm run build:export`,
`npm test` and `npm run build`, then commits and pushes site `main`. Vercel and
Freebuff Sites are published from that landing; Freemilk is not used.
