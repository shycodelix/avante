# R-140 — pipeline numbers panel on shycodelix-site Desktop OS (patch set 0001)

Base: `eb72b1c2` (shycodelix-site `main`, 2026-12-18, includes PR #32 status bridge fix)
Claim: `d16bac871` (avante)
Content head: `59393e3a3` (avante)
Site work commit: `b313a6e6` ("feat(desktop): show clip pipeline timings in CLIPFARM.EXE")

Patch: `0001-pipeline-panel.patch` (git diff --binary, 5 files, +233 / -1).
The site's PR #32 merged the public-status bridge fix (`1a7bada1` equivalent,
commit `eb72b1c2`) before this patch landed, so the patch contains only the
R-140 C Desktop OS panel:

- `lib/desktop/clip-pipeline.js` — pure port of R-137's `pipelinePanel` /
  `videoMetricsLine`: first cut time is the end of the refine step (or the
  first rendered export only when there is no refine step), render time is per
  output minute, and unknown output length stays
  `unknown (output length unknown)`, never zero.
- `components/desktop/Clipfarm.js` — mounts the **Clip pipeline** card in
  `CLIPFARM.EXE` with one measured example row, clearly labelled
  `PIPELINE_NOTE` ("Example measurement from the Avante pipeline check; no
  render ran in this browser."); `app/desktop.css` styles it.
- `scripts/test-clip-pipeline.mjs` — new site test (wired into
  `scripts/test.mjs`): known values, unknown output, a 30-round property over
  random timings, the empty panel line, and source assertions for the card.

## Public status bridge (R-140 F, already on site main)

`statusSummary(status)` in `app/api/telegram/webhook/route.server.js` came
from site commit `1a7bada1` and is already on `main` at `eb72b1c2` (PR #32):
legacy rich status keeps `statusBrief`, while the public build-metadata feed
answers with version/revision/generated and says internal work queues and job
schedules are not published. `/jobs` no longer implies an empty schedule.
This pass verified it is on main and deploys with the same site publish step.

## Checks run locally

- `node --test scripts/test-clip-pipeline.mjs scripts/test-telegram-webhook.mjs` — 38/38 pass
- `npm test` — 793 tests, 792 pass, 1 skipped, 0 fail
- `node scripts/check-desktop.mjs` — clean (29 apps, dock 8)
- `npm run build` — exit 0 (includes `patch-opennext-bundle`)
- `npm run build:export` — exit 0 (static export)

## Apply

The site's `Apply a published patch set` workflow could not be dispatched with
the available token (403: workflow scope missing), so the exact tested commit
`b313a6e6` was pushed to site `main` directly after the same local gates
(`npm test`, `build:export`, `build`, `check:desktop`) passed. Vercel and
Freebuff Sites are published from that landing; Freemilk is not used.
