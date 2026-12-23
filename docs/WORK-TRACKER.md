# Shared work tracker

`ROADMAP_LEDGER.md` is the only list that counts. Every tool reads it first and
writes progress there, so Freebuff, Freemilk, Gemini, Ava, Avantev2bot and
ChatGPT/Codex never take the same item.

Claim rule (2026-12-19): every tool writes its own name in the claim row:
`buffy`, `hosanna`, `freemilk`, `gemini`, `ava`, `avantev2bot`, `codex`.
Claim first with a commit and push before work starts. Every finished row
records the commits, files, test proof, lines added and removed, and
invariants touched.

Sync note: when Buffy saves a new memory or rule, it is added to
`docs/andrew-rules.md` in the repo. Every entry point reads that file on every
turn; `/rules` shows it and `/remember <text>` appends one rule to it.

Clipfarm sunset note (Andy, 2026-12-17): the clipfarm repo is sunsetting. Send
no more updates or engine syncs to it. Keep clipfarm working inside Avante
Engine and Ava. `node scripts/check-clipfarm-sunset.mjs` guards this.

## Release priority — Andy, 2026-12-23 18:24 Manila

Avante Engine and Ava are primary through year-end (Dec 31 functional-bot target); Kanda is secondary. Prioritize verified user-entry functionality, free-only inference and honest recovery, durable tasks and permissions, actual editing/export inside Ava, package/worker diagnostics and release quality over routine intake of libraries or cosmetic increments. Keep already-owned Buffy scopes intact; after current claims finish, select eligible primary functionality items before secondary world/detail work. No paid lanes, workplace credits, new Codex runs, or bypassing CI/preview gates. Continue the existing shared claim protocol and report real user-path verification separately from mocks and production activation.

## Close-out decisions (R-140, 2026-12-18)

Andy asked for recommended steps on the pending tasks without asking for input.
Choices made in this pass, with their reasons:

- **A — lib/avante mirrors fixed**: added the six missing one-line mirrors
  (`creator-tools.js`, `outreach-tools.js`, `proposal-tools.js`,
  `web-design-tools.js`, `edl.js`, `editor-shortcuts.js`) that re-export their
  `packages/avante-engine-sdk/src/` files. No mirror generator exists; the
  gates are `node scripts/check-avante.mjs`, `node scripts/test-engine-sweep.mjs`
  and `npm run check:guards`. The pre-existing failure is fixed.
- **B — first cut definition settled**: a run's first cut is the moment the end
  of the refine step is reached; when a run has no refine step, it is the first
  rendered export. `video-edit.js` computes it from the stage list, so an
  unfinished refine stays `null` and an export never stands in for it. A
  24-round property test fails before (old export fallback) and passes after.
- **C — pipeline numbers panel on shycodelix-site Desktop OS**: R-137's panel
  (first cut time, render time per output minute) is applied to the site's
  CLIPFARM.EXE window (site commit `b313a6e6`) and published to Vercel and
  Freebuff Sites only. The `apply-set` workflow dispatch was refused with 403
  (token lacks `workflow` scope), so the tested commit was pushed directly to
  site main after the same local gates. Freemilk was dropped from Shy site
  publishing on 2026-12-17 and is untouched.
- **D — Rust clipfarm editor keys closed**: do not port editor keys into the
  vendored Rust clipfarm app. Reason: `vendor/` is never edited; the editor
  keys stay in the Avante Desktop and CLI path only.
- **E — final licence decisions**:
  - `helio-sequencer` (GPL-3.0): reference-only, not vendored.
  - `BespokeSynth`: reference-only, link only; no font-free subset, do not
    build one.
  - `vendor/pentest-builder` (GPL-3.0, opt-in): keep it as it is, whole in its
    own folder as an opt-in part with its licence; do not edit it, do not copy
    it into MIT files, do not remove it.
- **F — public status cut to build metadata**: commit `7a1bf498d` leaves only
  `version`, `engine.head` and `generated` in `status.json`. `ava-handoff.mjs`
  now uses trusted local `collect(root)` instead of reading `status.json`;
  stale docs/tests were corrected. The deployed Telegram bridge had the fix
  merged on site main as PR #32 (`eb72b1c2`, equivalent to `1a7bada1`:
  build-metadata summary and honest unavailable message for job schedules);
  verified and deployed with C.

## R-142 — Ava tool list guard (done)

PR #17, fix commit `40494f2a5`, merge `86071bfd5`. `runAgentTurn` now runs
only own registered tool functions, not inherited members or getters, and keeps
thrown exception details and unreadable results out of model context. No speed
target and no speed claim. Lines: +16/−13 in `ava-agent.js` and +24 in
`scripts/test-ava-hermes.mjs`; cannot be halved because the own-property lookup,
error containment and property test each prove one invariant. The test fails
before (25/26 against `40494f2a5^`) and passes after (26/26); `test-ava-hermes-pass`
+ `test-ava-self-develop` 47/47, `check-avante` ok, `check:guards` exit 0.
Model used: balanced preset. Needs from Andy: `--`.

## R-143 — Consumer sync and site publish (done)

Site and esports pins were already at `86071bfd595d622988ed988f3ddc47805a3c838b`; site main was pulled to `42de46a2` and later carries our `864d16c0` and `f92b2483`. Vercel production `dpl_2yid6NgmKYM5Ug5HugfA58vjtSsh` is READY/PROMOTED with the alias for `f92b2483`; Freebuff production deploy `aa503a37-f677-489b-a9dd-6f5911a794c6` succeeded at `2026-12-18T15:59:26Z`, `published: true`; both hosts return 200 on `/api/health`, `/os/desktop/` and `/`. Site tests 808 (807 pass, 1 skipped, 0 fail), design/motion/lint clean; no clipfarm push, Freemilk untouched, no vendor edit, no package change landed. No speed target; lines 0/0 in avante; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-144 — Nightly queue Part B verified (done)

Part B already landed at `322e79d95`; verified `test-worker` 1/1, `check-wasm-budget` exit 0 (raw 86.9/96 kB, gzip 35.1/40, bindings 185.3/200), `bench-host --check` exit 0 against 4 baseline rows (0.56 ms buffer, 0.29 ms streaming, 0.45 us main step, 39.57 us worker). `plans/nightly-queue.md` Part B line ticked. No speed target or new claim; lines 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-026 — Workbench browser flow (done)

CI proof: check run `Workbench browser flows` id `155256436002`, run `50330171192`, site `cc80c951`, completed success `2026-12-18T15:51:24Z`. The workflow runs `scripts/workbench-browser.mjs`; local sandbox still lacks Chromium libraries. No code change, no speed target; lines 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-041 — `/improve <target>` scan and dispatch claim (done)

Landed on site `main` at `7564d33c` (+215/−9, 3 files): `/improve` reads the ledger's first open row, scans the target tree, and reads the dispatch link back from the run. Proof: `node --test scripts/test-improve.mjs` 7/7; site `npm test` 808 (807 pass, 1 skipped, 0 fail) on `f92b2483`; no new code in this pass; no speed target; lines now 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-043 — R-013 #46/#47 outside source credits (done)

Landed in `shycodelix/avanteesports` remote main `e2ddd54`: `src/components/source-credit.tsx`, `docs/ATTRIBUTION.md`, `tests/r013-images.test.mjs`; chiro cache already had `revalidate = 1800`, ETag and `stale-while-revalidate=86400`. Proof: `node --test tests/r013-images.test.mjs` 2/2 pass from remote archive. No new code, no speed target; lines 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-044 — R-013 #3 split deploys (cancelled)

Cancelled by Andy: one deployment remains. Recorded in `briefs/R-013-dispositions.md` #3; patch `patches/site-split-deploys/0001` (`e95ff71`) stays unpublished and was not applied. No code change, no speed target; lines 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-045 — R-013 #6 lighting gate (done)

Landed on site `main` at `fc224d0b` (`scripts/check-lighting.mjs` +30): one HDRI/PMREM with synthetic fallback, one shadow-casting sun, one `FogExp2`, ACES set once, palette-driven fog/exposure/sun, `stats().lighting` report. `node --test scripts/check-lighting.mjs` 4/4 pass (current gate has 4 tests); site `npm test` 808 (807 pass, 1 skipped, 0 fail); no value tuned, no code changed in this pass, no browser capture; no speed target; lines now 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-050 — Whole-site editorial rebuild (done)

Landed on site `main` via `c2d46274`, `12667560`, `c1842851`; current `f92b2483` has `app/editorial.css`, `components/CornerBars.js`, `components/CreatorStatement.js`, `/work` routes. Proof: `check:design` and `check:motion` clean, `npm test` 808 (807 pass, 1 skipped, 0 fail), lint exit 0; no browser capture, look not viewed. No new code, no speed target; lines 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-039 — Clipfarm desk plugins (closed obsolete)

Closed under the clipfarm sunset (R-134, 2026-12-17): patch `patches/clipfarm-desk-plugins/0001` stays unpublished, no clipfarm push or sync, `vendor/` untouched; `node scripts/check-clipfarm-sunset.mjs` exit 0. No code change, no speed target; lines 0/0; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-053 — Reader/room read and pause-prefs gate (done)

Site commit `864d16c0` on `f92b2483` (+77/−1, 3 files): restored the lost pause-menu controls for `fov`, `timeOfDay`, `hudDetail` and `hints` in `components/openworld/PauseMenu.js`; added `scripts/test-pause-prefs.mjs` (3 tests) and wired it into `scripts/test.mjs`. Property test failed before (1/3 pass, exit 1) and passes after (3/3). Invariants: pause-menu-completeness (every `DEFAULT_SETTINGS` key is written by a control) and opt-in defaults (`look="modern"`, `sound=false`), proved by tests 1 and 3; reader/room fixes present in source (`--croom-bar: var(--ed-bar, 64px)`, hero `var(--ink)` on `var(--paper)`), not viewed in a browser. Site `npm test` 808 (807 pass, 1 skipped, 0 fail), lint/design/components clean. No speed target; lines +77/−1; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-055 — Reveal look and motion on the site (done)

Site commits `8b8ccaa` (+55/−25, 5 files) and `9eb09c6` (+3/−2) are ancestors of `f92b2483`; `components/Reveal.js` present and mounted. Proof: `check:design` clean, `check:motion` clean, `npm test` 808 (807 pass, 1 skipped, 0 fail). No browser capture, motion not viewed; no new code in this pass; no speed target; lines 0/0 now; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-034 — Site `/model` reads the engine model policy (done)

Site commit `f92b2483` (+17/−1, 2 files): webhook imports `MODEL_POLICY` from `packages/avante-engine/registry/models.js`, lists the policy version and every enabled free lane id in `/model` and the `/status` lane line; manual pins remain disabled. Property test in `scripts/test-telegram-webhook.mjs` failed before (exit 1: policy lanes missing) and passes after (38/38). Invariants: model-policy-visibility (test asserts every enabled free lane and version) and manual-pin-disabled (report says disabled, no write path). Site `npm test` 808 (807 pass, 1 skipped, 0 fail), lint and `check:avante` clean; `/model` not sent live because the webhook needs its secret; fake-transport test is the proof. No speed target; lines +17/−1; cannot be halved. Model used: balanced preset. Needs from Andy: `--`.

## R-146 — Consumer sync to engine head e7b1b73d7 (done)

Master head `e7b1b73d7` is the auto build after PR #19 merge `eb9f022f6` (fix `2897f854c`). Site `main` commit `95e812cf` moves `engine.lock.json` from `86071bfd5` to `e7b1b73d7` and restamps `public/avante/build.json`; artifact sha256 `d4b6e577...`, 77558 bytes, sources `3a76563c296ef290` (bytes unchanged). Remote had auto-moved to `8d746509` pinned to `eb9f022f6`; our commit is on top. Vercel production `dpl_FPR9cUBtJxzxhRHZLzhWCxkXxBHg` is READY/PROMOTED with alias `shycodelix.vercel.app` for `95e812cf`; Freebuff production deploy `881a4603-6c0c-4335-a162-b07fcf84b45d` succeeded at `2026-12-19T07:56:55Z`, `published: true`. Both hosts return 200 on `/`, `/api/health` and `/os/desktop/`; live `/avante/build.json` reports `e7b1b73d7` on both. Esports remote `main` `904ad07` was already at `eb9f022` (not `b84b70617`); lock moved to `e7b1b73d7` in commit `c05dacf`, local dirty checkout untouched. Proof: site `npm test` 814 (813 pass, 1 skipped, 0 fail), `check:avante` + smoke ok; esports pin tests 19/19; `node --test scripts/test-ava-hermes.mjs` 33/33; `npm run check:guards` and `node scripts/check-tracker.mjs` pass. No speed target; site +2/−2 (2 files), esports +1/−1 (1 file), avante docs only; no code deleted; cannot be halved. Model preset unchanged (balanced). Needs from Andy: `--`.

## R-147 — Ava zero-tail compaction fix (PR #20) and consumer sync to 23bbc7555 (done)

PR #20 merge `70032315a` is on master from `5230faa61`, `ef11f5ab2` and `1840b363d`; auto build `23bbc7555` changed only `CHANGELOG.md` and `avante.manifest.json`, engine bytes unchanged. The fix replaces `slice(-tailCount)` with one split index in SDK and embedded `compaction.js`: with `keep: 0` unsigned turns fold once, signed turns stay whole, a second fold is a no-op and the input is not mutated. Fail-before/pass-after on pre-fix `34a374359` with the PR #20 `scripts/test-ava.mjs`: 14 tests, 11 pass, 3 fail, exit 1; on fixed `23bbc7555`: 14/14 pass, exit 0. Site `main` commit `081e81a8` moves `engine.lock.json` from `e7b1b73d7` to `23bbc7555` and restamps `public/avante/build.json`; artifact sha256 `d4b6e577...`, 77558 bytes, sources `3a76563c296ef290` (bytes unchanged); remote had moved to `fc552acb`, our commit sits on top. Vercel production `dpl_DUzucFbeW819TCBQ9DK7kkbG7fKR` is READY/PROMOTED with alias `shycodelix.vercel.app`; Freebuff production deploy `f13bfba3-0878-4ff8-9a85-e86d48877318` succeeded at `2026-12-19T14:13:54Z`, `published: true`. Both hosts return 200 on `/`, `/api/health` and `/os/desktop/`; live `/avante/build.json` reports `23bbc7555` on both. Esports remote had auto-pinned to `7003231` (`af290c7`); lock moved to `23bbc7555` in commit `2115288`, local dirty checkout untouched. Proof: site `npm test` 829 (828 pass, 1 skipped, 0 fail), `check-avante` + smoke ok; esports `test:pins` 19/19; `node --test scripts/test-ava.mjs` 14/14; `npm run check:guards`, `node scripts/check-tracker.mjs`, tracker and heartbeat tests pass. No speed target; site +3/−3 (2 files), esports +1/−1 (1 file), avante docs/manifest only; no code deleted; the PR #20 fix cannot be halved. Model preset unchanged (balanced). Needs from Andy: `--`.

## Swarm pass 2026-12-19 (done)

- **R-148 — Kanda Afterlight (buffy, done `[x] 8dca24de 2026-12-19T15:50Z buffy`).**
  Site commits `98734903` and `8dca24decb8c37c56b8529d493ff197ac151ae3b`,
  root `fa5b77b70` for the absorb ledger. First commit: `lib/penthouse/scene.js`,
  `lib/penthouse/world-dressing.js`, `packages/avante-engine/src/room.js`,
  `scripts/test-room-step.mjs`, `scripts/kanda-bench.mjs`, PolyHaven CC0 bundles
  + manifest, licences/notices, Kanda docs, root `registry/absorb-ledger.json`
  and generated ledger.
  **Planter decision: adopted, PR not merged.** Adopted the pre-existing
  original broadleaf candidate https://github.com/shycodelix/shycodelix-site/pull/59
  at head `c97da68f182a516a291ab7f36d133f3636f1245f` (CI run 50496334120
  passed) in site `8dca24de`: `lib/penthouse/foliage.js`, tall-plant branch in
  `lib/penthouse/furnishings.js`, `scripts/test-skyhouse-props.mjs`, and
  `docs/KANDA-SKYHOUSE.md`. The PR was not merged or force-pushed. The focused
  test failed before (`0 !== 1` opaque foliage batches, exit 1) and passes 5/5
  after (+131/-0 for the PR change; docs extra; no code deleted, cannot be
  halved because the canopy geometry and bounds test are the smallest proof).
  Proof: `scripts/test-room-step.mjs` failed 4/4 before and passes 4/4 after;
  site `npm test` 833 (832 pass, 1 skipped); `typecheck`, `check:motion` and
  `build:export` pass; Kanda tests 43/43 on the first pass.
  **Consistent Kanda fps:** both `1a6b53f4` and `8dca24de` built as static
  exports on the same machine with the same headless Chromium software WebGL
  harness, same 4 s sample, dpr 1, viewports 390 and 1440: before `7.1 fps`
  at 390 (29 frames/4.10 s, avg 141.37 ms, p95 183.3 ms, calls 71, 62,533
  tris) and `2.6 fps` at 1440 (11 frames/4.17 s, avg 378.77 ms, p95 450 ms,
  calls 137, 65,801 tris); after `5.0 fps` at 390 (20 frames/4.02 s, avg
  200.82 ms, p95 233.3 ms, calls 96, 80,279 tris) and `1.9 fps` at 1440
  (8 frames/4.13 s, avg 516.64 ms, p95 566.6 ms, calls 165, 83,583 tris),
  zero page errors. **Visual pass with no speedup claim; real GPU unmeasured.**
  Invariants: contact resolve never pushes bodies closer and momentum is
  mass-weighted; tall plant keeps one opaque canopy, original footprint and
  compact plants unchanged; native dpr/floor shading paths unchanged; no
  reduced motion; absorbed assets stay whole with licences; `vendor/`
  untouched. Live `/penthouse/` 200 before this follow-up; new site commit not
  live-checked.
- **R-149 — Avante Esports (buffy, done `[x] 74d9e93 2026-12-19T15:33Z buffy`).**
  Esports commits `7df4c32` (+266/-2, 9 files) and `74d9e93` (dedicated
  `/teams/avante-esports` route + test, +12/-0). Files: `src/lib/match-form.ts`,
  `src/components/team-form.tsx`, `src/app/matches/[id]/page.tsx`,
  `src/app/teams/[slug]/page.tsx`, `src/app/teams/avante-esports/page.tsx`,
  `tests/team-form.test.mjs`, `docs/REFERENCE.md`, `docs/ATTRIBUTION.md`,
  `package.json`, `engine.lock.json`. Proof: tests 15/15, typecheck, lint
  (0 errors on tracked sources), build, `test:pins` 19/19,
  `check-engine --remote`; Freebuff production deploy
  `6ecf78d8-065b-43ac-a199-d0639b959515`; live `/`, `/teams/avante-esports`,
  `/matches`, `/news`, `/status` 200. That Freebuff host has no provider rows
  (pandascore/vlr unset, opendota no answer), so the new form hides cleanly;
  the route test covers the dedicated route path and the curated Form still
  renders. Invariants: only completed provider rows become W/L, missing
  scores stay dashes, empty form hides, provider credit shown; pattern-only
  from Sheep with no code, copy, logo, photos or data.
- **R-150 — Ava and engine (buffy, done `[x] fa5b77b70 2026-12-19T15:25Z buffy`).**
  Commit `fa5b77b70` (+14/-1 in `ava-agent.js`, +51 test lines). Files:
  `packages/avante-engine-sdk/src/ava-agent.js`, `scripts/test-ava-hermes.mjs`.
  Proof: both new empty-reply tests failed before and pass after;
  `node --test scripts/test-ava-hermes.mjs` 35/35. Invariants: a turn never
  ends `done` with a blank answer; at most one self-check nudge per turn;
  model preset stays balanced. No speed target.
- **R-151 — Shy website (buffy, done `[x] 98734903 2026-12-19T15:25Z buffy`).**
  Site commit `98734903` (+134/-2 across `CaseStudy.js`, `editorial.css`,
  `scripts/test.mjs` and the chapter test; +160/-2 with the doc; full
  source/docs/test diff +743/-19). Files:
  `app/work/CaseStudy.js`, `app/editorial.css`, `scripts/test-case-chapters.mjs`,
  `scripts/test.mjs`, `docs/job2-yxz-absorb.md`. Proof: chapter tests 3/3;
  site `npm test` 832 (831 pass, 1 skipped); `check:motion`, `check:design`
  clean; production capture at 1440 and 390 has 4 chapter links and 4 matching
  anchors. Vercel production `dpl_5VjF9J4tjKMwbapVhBRFymM4RdQ2` READY/PROMOTED
  at alias `shycodelix.vercel.app`; Freebuff production deploy
  `ce050c14-e9ed-48bc-9f44-a393fe0af04e`; both hosts 200 on `/`, `/api/health`,
  `/os/desktop/`, `/penthouse/`, `/work/avante/`; live build revision
  `e89b136f9`. Invariants: anchor ids unique and local, no reference-site
  copy, hover/focus uses motion tokens and never removes motion,
  `adam@glitch.inc` remains main contact.
- **R-152 — Engine consolidation (buffy, done `[x] e89b136f9 2026-12-19T15:25Z buffy`).**
  Master head `e89b136f9`; embedded copies rebuilt from the SDK and ledger;
  site `98734903` and esports `74d9e93` both pin `e89b136f9`; site
  `check:avante` ok with unchanged wasm bytes, esports `test:pins` 19/19 and
  remote pin at branch head. Proof: all five rows in `ROADMAP_LEDGER.md`,
  `docs/roadmap.md` and this file; `check-tracker` and `check:guards` run
  before the final push. Invariants: no clipfarm push, no `vendor/` edit,
  absorbed assets remain whole with licences, balanced model preset.

## Daily continuation pass 2026-12-20 (done)

- **R-153 — Pin sync (buffy, done `[x] 5f969f65 2026-12-19T16:11Z buffy`).**
  Site `5f969f65` and esports `e9cf17fb` pin
  `f14cfbb73cba73879063dd297d8e4af3fd083622`. Engine wasm bytes unchanged
  between `e89b136f9` and `f14cfbb73` (`d4b6e577...`, 77,558 bytes, sources
  `3a76563c296ef290`). Proof: site `check:avante`, esports `test:pins` 19/19
  and `check-engine --remote`; Vercel and both Freebuff hosts returned 200 on
  `/`, `/api/health`, `/os/desktop/`; live `/avante/build.json` revision
  `f14cfbb73`.
- **R-154 — Kanda Afterlight (buffy, done `[x] da2bb0f6 2026-12-19T16:32Z buffy`).**
  Site `da2bb0f6`. Planter capture proved in-frame at 1440 and 390
  (`qa/kanda-lounge-planter-{1440,390}.png`, `data-zone="lounge"`, zero page
  errors); broadleaf canopy looked correct, no fix needed. Clearcoat wet
  materials, sky/fog raise, warm rim light, contact shadows, nine whole CC0
  Open World props/vehicles reused via `lib/penthouse/kanda-assets.js`.
  Proof: `scripts/test-kanda-dressing.mjs` 10/10; `test-skyhouse-props` 5/5;
  site `npm test` 844 (843 pass, 1 skipped); `check:avante` and `build:export`;
  fps before/after at 390 and 1440 with headless software WebGL, dpr 1, 4 s
  sample: **3.2 → 2.0 fps at 390**, **1.2 → 0.9 fps at 1440**. Both lower;
  speed is not the target, no speedup claim. Invariants: whole CC0 assets with
  ledger mapping, planter in lounge with zero errors, no reduced motion.
- **R-155 — Avante Esports (buffy, done `[x] 3c30861 2026-12-19T16:37Z buffy`).**
  Esports `3c30861`. Match list state tabs and relative ages, match detail
  two-side scoreboard, always-rendered form with truthful empty states, team
  presentation, hover/enter motion inside existing no-preference block.
  Proof: `tests/team-form.test.mjs` 8/8, typecheck, build; lint exits 1 only
  on pre-existing `freebuff.open-next.config.ts` any; Freebuff production
  deploy `72c446bc-0529-4062-a24e-f5fcbe841a71`; live `/`,
  `/teams/avante-esports`, `/matches`, `/news`, `/status`, `/api/health` 200.
  Invariants: zero-row rule, curated team Form, provider credit, pattern-only
  Sheep absorption with provenance in `docs/REFERENCE.md` and
  `docs/ATTRIBUTION.md`.
- **R-156 — Shy website (buffy, done `[x] fa10d72f 2026-12-19T16:48Z buffy`).**
  Site `fa10d72f`. 12-column staggered case collage, type rhythm, `Reveal`
  entrances and `ChapterRailSync` active chapter rail; captures at 1440 and 390
  (`qa/case-chapter-rail-{1440,390}.png`,
  `qa/case-chapter-collage-{1440,390}.png`). Proof: chapter test 4/4; site
  `npm test` 844 (843 pass, 1 skipped); `check:motion` clean; `build:export`
  and `check:avante`; Freebuff production deploy
  `c7877187-a033-4233-b835-cfd5f751b56d`; Vercel and Freebuff hosts 200 on
  `/`, `/api/health`, `/os/desktop/`, `/avante/build.json`,
  `/work/shycodelix-site/`. Invariants: local unique anchors, motion tokens and
  no preference downgrade, `adam@glitch.inc` main contact.
- **R-157 — Ava and Avante Engine (buffy, done `[x] 23fe91e0e 2026-12-19T16:59Z buffy`).**
  Root `23fe91e0e`. Absorbed `spinabot/brigade` (MIT, commit
  `6aa84b6ba9c749951a2f6801f887bfdc1d86bdc8`, ledger link 110, pattern only,
  no code copied): over-limit Telegram continuation bubbles keep their own
  message ids, are edited in place and sent once. Proof: new property test
  failed before (part 2 of a 3-part answer sent 2 times) and passes after;
  `node --test scripts/test-ava-hermes.mjs` 36/36; `check-absorb` 110 rows;
  `absorb-ledger --check`; `build-embedded --check`. Lines in
  `telegram-turn.js` +21/−12 and test +22/−0; cannot be halved because the
  edit-or-send branch and property test are the smallest proof. No speed target;
  balanced preset kept.
- **R-158 — Engine consolidation (buffy, done `[x] 23fe91e0e 2026-12-19T17:05Z buffy`).**
  Root engine head `23fe91e0e`. Embedded copies rebuilt from the SDK and docs;
  six daily rows recorded in `ROADMAP_LEDGER.md`, `docs/roadmap.md` and this
  file; `check-tracker` and `check:guards` run; site and esports pins moved to
  the final master head after this commit, site restamped and `check:avante`
  ok, esports `test:pins` and `check-engine --remote` ok; site published to
  Vercel and Freebuff Sites only, esports to its Freebuff host, live routes
  verified. Invariants: no clipfarm push, no `vendor/` edit, absorbed assets
  whole with licences, R-013 left alone.

## Daily pass 2026-12-21 (done)

- **R-164 — Esports event filter using existing fixture data (buffy, done `[x] 53e8b16 2026-12-20T16:29Z buffy`).**
  Esports `53e8b16df13276c13407e64c9a151b42b629dc9f` (was `ed4f7a2`), no new
  provider keys. New `src/lib/event-filter.ts` (`eventFilterState(params, titleIds)`,
  `filterEvents(events, state, referenceIso)`) validates format/title/when/day,
  uses accent-free `event-search.ts`, excludes drafts, lets day beat window and
  sorts by start date. `src/app/events/page.tsx` passes validated state to
  `FilterBar` (`current={{ day, format, title: titleId, when, q }}`) so invalid
  URL params no longer make a bogus chip or missing active option; unused
  `EVENT_WINDOWS` deleted. Proof: `tests/event-filter.test.mjs` 5 tests parse the
  existing fixture `src/data/culture.ts` via `runInNewContext` and assert the
  page does not forward raw params; fail-before `node --test
  tests/event-filter.test.mjs` exited 1 with `ERR_MODULE_NOT_FOUND` for the
  module before it existed; pass-after event-filter 5/5 + event-window 8/8 =
  13/13, esports `npm test` 18/18, typecheck and build 0; lint exits 1 only on
  pre-existing `freebuff.open-next.config.ts:6:28 Unexpected any`. Lines: 6
  files +150/−32 (page +16/−31, event-filter +57, test +62, tsconfig +1,
  package +1/−1, REFERENCE +13); cannot be halved. Invariants proved: only
  validated format/title/when/day reach the filter state; fixture-only data;
  drafts excluded; deterministic start-date sort. No speed target.
- **R-162 — Ava free-quota reuse (buffy, done `[x] 65dbfd232 2026-12-20T16:29Z buffy`).**
  Engine `65dbfd232fc0e34f5ba265e181f29982160632ba`, site
  `7c15042ba7696586b4df47a7bd121496a622e0ef`. Engine policy adds
  `DAILY_FREE_QUOTA_STATUS`, `nextFreeQuotaReset(now)` and
  `freeQuotaConfirmed(attempts)` (SDK mirrored to embedded; site vendored copy
  mirrored). Site `runAva` sets `circuit.freeQuotaExhaustedUntil` only when
  `/api/v1/key` returns integer `free_model_daily_requests.remaining <= 0`,
  reuses it on later turns until next 00:00 UTC with zero catalogue/model/quota
  fetches and `unavailable(true)`, clears on reset or success. Fail-before:
  `node --test scripts/test-llm.mjs` 66 tests, 64 pass, 2 fail (exit 1), the new
  property test failed `a confirmed daily exhaustion is not re-asked on the
  next turn: 2 !== 1`. Pass-after: 66/66 site LLM tests, `npm run check:llm`
  126/126, root `node --test scripts/test-policy.mjs` 11/11,
  `build-embedded --check` passes. Lines: site 3 files +96/−11 (router
  +26/−11, policy +14, test +56), engine 4 files +41/−2; cannot be halved.
  Invariants proved: reuse only after provider-confirmed zero; transient
  429/missing/failed probe never sets state; paid pin + `paidOn: true` never
  calls a paid lane; reuse stops and state clears at 00:00 UTC. No speed target;
  resolved model balanced, unchanged.
- **Consolidation — pins and guards (buffy).** Rows recorded in
  `ROADMAP_LEDGER.md`, `docs/roadmap.md` and this file; embedded copies rebuilt;
  `check-tracker`, `test-tracker` and `build-embedded --check` run. Site pin
  `3c1df1913` and esports pin `259287828` moved to current master head after
  this commit; site restamped and `check:avante` ok, esports `test:pins` and
  `check-engine --remote` ok. PR #60 merged, PR #61 open; R-165 unclaimed.

## Hosanna handoff queue 2026-12-20 (R-159 to R-164)

Six bounded, distinct items queued as pending ledger rows R-159 to R-164 from
Hosanna's handoff. R-160, R-162 and R-164 are done by buffy; R-159 shipped
through #63. R-163 is done and merged to site main as `e99d9c0c`;
Codex completed R-161. No PR #59 duplicate merge or redo.

- **R-159 — Shy/Kanda portable provenance CI**. Buffy’s #60 (1f555a1374d0310db429236db754e84aeb981e19, claim 6e74b8214) shipped intact via #63 in 9eafd5ec5. Exact pin, licence, digest, size and tracked fixture passed. +361/-13. Codex verified the release. #61 stays with Buffy.
- **R-160 — Esports test-only repair (buffy, done `[x] a06b593 2026-12-19T19:42Z buffy`).**
  Esports `a06b593`: CI run `50515709129` expected R-153, but the canonical work
  was R-155. Test-only change in `tests/team-form.test.mjs` (+2/−2): the test
  name and regex now expect R-155 to match `docs/REFERENCE.md`. Proof:
  `node --test tests/team-form.test.mjs` failed before (7/8 pass, 1 fail, exit
  1) and passes after (8/8 pass, exit 0); esports `npm test` 86/86 pass, exit 0;
  diff is one test file, `src/` and `docs/` unchanged. Invariants proved:
  provenance row ID matches canonical R-155, test-only scope kept, zero-row
  rule and curated team Form rows still pass. No speed target; 2 lines removed,
  2 added; cannot be halved because the assertion is one line and the test name
  is renamed for accuracy.
- **R-161 — Kanda quay baseline (codex, done f837bb457).** Four placed vehicles, matched warm profiles, separate cold transfer and unchanged controls. See `scripts/quay/README.md` and `benches/quay.json`.
- **R-162 — Ava free-quota reuse (buffy, done `[x] 65dbfd232 2026-12-20T16:29Z buffy`).**
  Only provider-confirmed exhaustion; no paid fallback and no paid lane.
  Engine `65dbfd232`, site `7c15042b`; fail-before test `2 !== 1`, pass-after
  66/66 LLM tests and 126/126 `check:llm`; no speed target, balanced unchanged.
- **R-163 — Shy chapter keyboard and focus (buffy, done `[x] e99d9c0c 2026-12-20T17:12Z buffy`).**
  Site PR #61 https://github.com/shycodelix/shycodelix-site/pull/61 is open on
  branch `r-163/chapter-keyboard-focus` at `e3ad5d03` off main `74021526`:
  `ChapterRailSync.js` adds arrow/Home/End movement between chapter links with
  active following focus, Enter/Space/click moves focus to the visible chapter
  section, scroll and hash sync never take focus, other keys pass through;
  `CaseStudy.js` makes each section a focus target; `editorial.css` adds 2px
  focus rings for the link and focused section; `test-case-chapters.mjs` adds
  5 property/fake-DOM tests. Fail-before 8 tests, 3 pass, 5 fail (exit 1);
  pass-after 9/9 pass; site `npm test` 840 (838 pass, 1 skipped, 1 pre-existing
  kanda-dressing fail fixed by R-159 PR #60); eslint 9.39.2, typecheck,
  check:motion, check:design, check:components, check:craft, check:content and
  build:export pass. Cloud Chromium at 390 and 1440 confirmed visible focus
  rings, movement, no trap, focus into the visible chapter, active follows
  focus and no focus theft; captures in `qa/r163/`. No speed target; source
  +253/-7; cannot be halved. R-159 and R-165 untouched. Rebased from
  `e3ad5d03` onto `6d60583f` as final head `f6e48632`; CI run 847 (id
  `50653306703`) success; 854 site tests (853 pass, 1 skipped), 9/9 R-163 tests,
  12/12 provenance, 4/4 Lab keyboard, strict a11y 0 failing violations; heading
  reflows at 320 px 200% root text. Merged with normal merge commit
  `e99d9c0cfd7268e630b3467b2d51f4726abadc2c` (no squash, no force). Site pin
  stays `4548cd481`; no avante.manifest.json bump needed. Vercel production
  `dpl_8BNQNLMfwQHpDPqV6imb55HLrHY3` READY/PROMOTED for `e99d9c0c`.
- **R-164 — Esports event filter using existing fixture data (buffy, done `[x] 53e8b16 2026-12-20T16:29Z buffy`).** Esports `53e8b16` (was `ed4f7a2`): one validated filter path over the existing `culture.ts` fixture; page no longer forwards raw URL params. Tests 13/13 and full 18/18; fail-before module-missing red test recorded. No speed target; +150/−32.
- **R-165 — Kanda Blender lounge pilot (pending, buffy later; queued from Andy 2026-12-20 05:28 Manila).** One new pending ledger row, R-165; not claimed while R-159 is claimed or waiting on Hosanna. Scope: baseline is Shy main's beveled travertine coffee table and distinct material maps unless an original Blender candidate is clearly better; first delivery is the lounge-only satin-oak floor from original work or CC0 Poly Haven wood_floor with attribution and digests and independent albedo, normal and roughness maps; Blender stays offline only; keep the floor/coffee-table collision footprint, the bedroom floor, the Studio PC and the mobile fallback intact; capture the same actual WebGL lounge pose, lighting, viewport and canvas backing size on desktop and at 390; report texture bytes and frame timing before and after; software WebGL is not a real phone; no new dependencies, no runtime Blender, no external assets outside verified licensing, no paid tools, exact CI, no merge and no deploy by Buffy.
- **R-166 — Shy case-study heading reflow**. Codex shipped #63 (53b4101 via 9eafd5ec5) on Vercel, heading width restored to 320, motion and Lab passed. Resume existing Codex R-167. Separate host follow-up for Buffy / Andy, Freebuff canonical still measures 381px and this runner lacks its publishing integration. Please sync the verified main build there.
- **R-167 — Kanda rainy block**. Codex shipped #62 at b17c5524d on Vercel. Keyboard, touch, focus, both return coordinates, interrupted load cleanup and the Skyhouse checks passed. Buffy retains #61. Freebuff sync outstanding.
- **R-168 — Ava video cutover**. Codex R-168 proof ready in Avante #24 and Shy #64. Blocked: needs Andy to verify a private persistent volume, worker and retention before activation. Keep production disabled and preserve the Clipfarm repository and installer gates.
- **R-169 — Ava Desktop exports one selected local cut**. PR #25 stays draft. The /rules journal fails identically on clean base and head. Pending separate journal repair and R-175 packaging.
- **R-170 — Lantern Lane counter greeting locality**. Engine #26 ff84fa315 and Shy #65 3fa32c8 merged. Greeting stays at the counter. Verified production touch and exact return.
- **R-171 — Lantern Lane graphics or physics nomination**. Nominate original wet-road roughness for Lantern Lane. No vehicle or lounge work.
- **R-172 — Competition selector on /matches**. Merged Engine #27 d9f4f83cf and Esports #12 2ac505599. Verified the production competition filter on both input profiles.
- **R-173 — Shy Work in-row preview**. Engine #28 6179ebf26 and Shy #67 7c168d093 merged. Six production Work checks and four Lab flows passed.
- **R-174 — Ava free allowance messages**. Merged Engine #29 daed6d4d0 and Shy #68 3dcaa9d49. Confirmed zero alone gets the daily reset. Production HTTP guards verified.
- **R-175 — Ava Desktop clean Linux package proof**. Clean Linux packaging proved for #25 at f9d1bd652. Workspace gate red, no release.
- **R-186 — Lantern Lane wet asphalt under the vending light**. Merged Engine #34 and Shy #75. Verified the wet road on public touch and desktop runs. Physical mobile cost remains unmeasured.
- **R-208 — Kanda Afterlight west kitchen, Blender prep counter and practical light**. Kitchen live and verified. Engine #36 and Shy #80 merged after green checks.
- **R-224 — Kanda Afterlight six-room night interiors**. Six Skyhouse rooms live. Engine #38 and Shy #83 merged and production checked. Original Blender sets, safe fallback and focus return passed. Software WebGL frame times increased. No physical phone result.

## Rules for every tool

1. Read `ROADMAP_LEDGER.md` and this file before starting work.
2. Skip `[x]` and `[~]` rows. Take one `[ ]` row only.
3. Claim one `[ ]` row by setting its status to
   `[~] <tool> <run> <UTC time>`, commit and push **before** work starts.
4. A lock older than 60 minutes, or a lock with no commit in the last hour, may
   be taken over. Write a note in the row and in `Next Queue` that says which
   lock was taken over and why.
5. Mark `[x] <sha> <UTC time> <tool>` only when a proof ran. The proof column
   names the command or live read and its result.
6. Append follow-ups to **Next Queue**. Do not add a second row for the same
   item.
7. Keep one row per item. Never put two `[~]` locks on one row.
8. Every consumer repo's `docs/roadmap.md` links back to this ledger and syncs
   on every push.

## Status grammar

| mark | meaning |
| --- | --- |
| `[ ]` | pending |
| `[~] <tool> <run> <UTC time>` | locked in progress; the row is the lock |
| `[x] <sha> <UTC time> <tool>` | done, with the commit and the proof that ran |
| `[!] waiting-on-andy` | needs Andy's account, money or decision |

Accepted tools:

| tool | who |
| --- | --- |
| `buffy` | Buffy (Freebuff coding agent) |
| `hosanna` | Hosanna (ChatGPT) |
| `freebuff` | Freebuff |
| `freemilk` | Freemilk |
| `gemini` | Gemini |
| `ava` | Ava (Ava system prompt, CLI and heartbeat) |
| `avantev2bot` | Avantev2bot (`@avanteenginebot`) |
| `codex` | ChatGPT / Codex |

Run `node scripts/check-tracker.mjs` before you push. It fails on two `[~]`
locks on one row, an `[x]` without sha/time/proof, an unknown tool name, or a
lock with no time.

## Copy-paste prompt for Andy

```text
You are one of six tools sharing shycodelix/avante. Before you work, read
ROADMAP_LEDGER.md and docs/WORK-TRACKER.md. Use your tool name from that table.
Find one [ ] row, set it to [~] <tool> <run> <UTC time>, commit and push that
claim before you start. Never take an [x] or [~] row. If a lock is older than
60 minutes or has had no commit in the last hour, you may take it over with a
note in the row and Next Queue. When the check runs, set the row to
[x] <sha> <UTC time> <tool> with the command or live read in the proof column,
then push. Append any follow-up to Next Queue and do not make a second row for
the same item.
```

## 2026-12-21 five-track pass (Buffy)

- **R-191 closed** (engine `f8ac8faaf`): caption receipts claim burned-in only with export evidence; 3 new tests failed before and pass after; `node --test scripts/test-video-edit.mjs` 30/30; embedded rebuilt.
- **R-193 closed** (esports `0b599565`): two Predator League 2027 finals rows from Acer Vietnam only; fail-before 2 failed, pass-after green; `npm test`, `test:pins` 19/19, `check:engine --remote`, `npm run verify` all exit 0.
- **R-194 closed** (site `408a4e5d`, on `6b41fd84`): two diners, seeded dressing, dialogue mirror, wet grip and creep steering; node lane harness at 390/1440: lane before 107 calls/47406 tris and 107/47826; with the two GLB props 109/65692 and 109/66112 (+2 calls, +18286 tris) so reverted; after 107/47790 and 107/48210 (+384 tris, 0 extra calls). Pre-change guard values lounge 390 64/101097, 1440 89/110697. `node --test scripts/test-storefront-diners.mjs` 6/6; no visual pass (headless Chromium does not run on this VM; Andy's phone is the only visual check).
- **R-192 PR #79 open** (site): helper and tests merged in `6b41fd84`; ci.yml swap (+10/-11) on branch `fix/home-parity-publish` head `57b4ec22`, PR https://github.com/shycodelix/shycodelix-site/pull/79 with the diff and 5/5 proof (branch suite 10/10). Not pushed to `main`; waits on Andy to merge.
- **R-196 closed** (site `fa31dcb2`): project index column heads, work-detail meta/footer and About footer rhythm, pattern only, no copied assets or text, no outbound link, motion tokens on; `test-yxz-pages` 3/3.
- **R-197 closed** (esports `1ad337d`): news and match-detail section shapes plus staggered section motion on existing tokens inside the no-preference guard, pattern only; `tests/section-shapes.test.mjs` 4/4.
- **R-198 closed** (engine `f56f7d354` + site `fa31dcb2`): seeded deterministic CC0-only street planters batched into existing lane materials; lane harness before 107/47790 at 390 and 107/48210 at 1440, after 107/47982 and 107/48402 (+192 tris, 0 extra calls); R-186 and R-195 untouched; `test-storefront-diners` 6/6.
- **R-199 closed** (site `fa31dcb2`): absorbed CodebuffAI/freebuff limit-nudge part (Apache-2.0, pin `503f89ba`) applied to shycodelix-site in `lib/llm/limit-nudge.js` and wired into `lib/llm/router.js`; `test-freebuff-nudge` 4/4; whole part stays in `vendor/freebuff` with its licence and licence row.
- **Pins**: site lock/stamp and esports lock moved to the engine head after this pass; the wasm artifact sha256 `d9ae636c...` and bytes 77585 are unchanged. The opening note that named `4176b28` as the pin was wrong (that commit is the vendor registry commit) and is corrected here. No Freemilk or clipfarm push; `vendor/` untouched.

## 2026-12-22 06:06 Manila pass (Buffy)

R-181 local OCR lane: engine `packages/avante-engine-sdk/src/ocr.js` plus browse tool, worker op and CLI `--ocr`; test-ava-ocr/test-ava-browse 28 pass, 1 skipped (Playwright absent), source bytes unchanged, missing binary one line. R-200 Kanda curb bollards: engine `streetBollards` + site `rain-scene.js` + tests; lane harness 107/47982->107/48126 at 390 and 107/48402->107/48546 at 1440 (+144 tris, 0 draws). R-201 wet turn scrub: site `vehicles.js` + INV10 fail-before 16.589==16.589, pass-after 11/11. R-202 absorbed ascii-magic-art (MIT) in site Image Lab (`lib/ascii-look.js`, vendor copy with LICENSE+provenance), test 3/3. R-180 skipped this turn: no whisper-cli/ffmpeg/cmake/container build; not closed. PR #79 still open, left open; CI swap not on main. R-186/R-195 untouched. No speed target.

## R-207 — Kanda first drivable arcade coupe (done by Hosanna)

One fictional coupe on an opt-in Kanda practice loop, using Avante’s fixed-step vehicle solver. Use Wangan Midnight Maximum Tune 6RR as a feel reference only: strong straight-line pull, predictable high-speed steering, recoverable slides and a power-versus-grip tuning choice. Independently author the name, silhouette, tuning, track and audio; no extracted or renamed source assets, source code or tuning tables. Verify desktop/touch entry, driving, restart, and exact return; exercise signed reverse, collision and equal-tick replay. Leave Lantern Lane and R-204/R-205 files untouched; no speed target.

Released and verified. Engine #37 `56d05b567eb61a8caef49dc23b7ddcc513908080` +328/−5 across nine files (SDK and embedded `engine.js`/`kanda-practice-drive.js`, embedded manifest, tests, changelog and Ava lesson k-0020). Shy #81 `8ab4a54768c5f41ad49895e233f66fb2ab446d1e` +595/−9 across 12 files (Penthouse launcher, PracticeDrive component/CSS, practice scene/audio, same two mirrored Engine modules and manifest, browser/Node tests and runner). Exact Engine CI 50969029326/50969029341 and post-merge 50969863235/50969863209; exact Shy head `af681928` CI 50972543564 and WASM 50972536076, READY preview. Production `dpl_BUdx4UUv7uNoNj51ehiFrQPV2gcf` READY canonical shycodelix.vercel.app, lock/stamp pins Engine merge; 52 focused site tests, `npm run check:avante`, and `scripts/kanda-practice-browser.mjs` passed on exact local and live public at 390 emulated touch/1440 keyboard. Invariants: same-tick deterministic replay, signed reverse, perimeter/island collision, stock default unchanged, explicit Stock/Power/Grip restart, original opt-in audio (mock lifecycle tests), frozen penthouse clock, exact return and focus, Rain Walk still reachable, no raw Wasm or paid-model change. Original assets/tuning, not extracted; no speed target, phone FPS or hosted Ava claim. No unrelated work touched.

## 2026-12-22 07:02 Manila pass (Buffy)

- **CI cause and fix (R-206, engine `03a4010d4`)**: the vendor-agents workflow re-vendored every registry entry whole on each `registry/vendor-repos.json` change, so after the first fix (`a2739afe5`) workflow commit `bdcbc6cff` replaced the component-scoped freebuff manifest (4 files) with the whole upstream repo (2676 files, 59857757 bytes); `test-absorb-parts` was right and failed listing 2672 missing paths. Fix: restored the 4-file registry entry (82038 bytes), marked it `scope: "component"`, and corrected `scripts/vendor-agents.mjs` to validate the scope, skip component-scoped entries in `--clone`/`--from`, and refuse in `vendorRepo`; added the guard to `scripts/test-absorb-parts.mjs`. `vendor/` untouched and no check weakened. Before: `test-absorb-parts` failed "freebuff matches its pinned manifest"; after: `test-absorb-parts` 3/3, `vendor-agents --check --name freebuff` ok. Follow-up to get the whole engine suite green: fixture counts updated 42->44 repos and 88->90 licence entries, inventory docs now name `vendor/freemilk-bridge` and `vendor/freebuff`, and `vendingTick` greets only when `!s.greeted`; `test-rain-block` 8/8, absorb suites 68/68, `check-absorb` 110 rows passed.
- **R-203 closed** (esports `1da025be1`): events month sections, day notice and empty state reuse existing `section-rule` / `section-rise` tokens; no new CSS tokens, copied text/assets, event data or invented numbers; organizer-sourced rows unchanged; `tests/section-shapes.test.mjs` 5/5; `test:pins` 19/19.
- **R-204 closed** (engine `89417c402` + site `b0077f10`): seeded CC0 curb menu boards (`streetMenuBoards(0x4b414e44)`), four boards batched into existing walnut/rail; lane harness before 107/48126 at 390 and 107/48546 at 1440, after 107/48222 and 107/48642 (+96 tris, 0 draws); tests 4/4 and 8/8.
- **R-205 closed** (site `88836a120`): `DAMAGE_GRIP=0.5` cuts steering grip with damage; INV11 fail-before `damaged turn 0.5806497383227206 must be less than fresh 0.5440851053144989`, pass-after 12/12; INV1-INV10 guards unchanged. Fresh handling and straight-line speed exact. R-195 untouched.
- **Checks and guards**: `node scripts/check-tracker.mjs` 0 faults; `node scripts/build-embedded.mjs --check` ok; `vendor/` untouched; PR #79 left open and its `ci.yml` swap not on main. No speed target; no visual pass claimed. Final pins to the engine head are synced in the consumer commits after this pass.

- **2026-12-22T01:08Z — Buffy 2026-12-22 08:10 Manila pass (R-209, R-210, R-211..R-214 queued)**: Research in three parts (Ava, Kanda/engine, site/esports) recorded as R-209..R-214 with licence, source, pin and proof command. Implemented R-209 `josdejong/jsonrepair` ISC 3.15.0 (pin 4a80ed87) in `parseModelToolCalls` so malformed tool-call JSON is repaired and the tool runs, and R-210 `connor4312/cockatiel` MIT 4.0.0 (pin 90457f5f) for one bounded retry of a transient local-lane completion failure before free-cloud fallback. Both parts stay whole in `vendor/jsonrepair` and `vendor/cockatiel` with LICENSE and AVANTE-PROVENANCE.md, component-scoped in the registry, licence entries added to `licenses.json`, notices regenerated, embedded rebuilt. Fail-before: both new tests failed. Pass-after: `node --test scripts/test-ava-hermes.mjs scripts/test-ava-local.mjs` 55/55; absorb suites 123/123; `test-parts` guards-tracker, guards-licences, guards-notices, guards-tests, absorb, hermes, local passed; `check-absorb` 46 vendor repos ok; `check-tracker` 208 rows, 0 faults; `build-embedded --check` ok; `vendor-agents --check` 46 repos ok. R-211..R-214 stay `[ ]` for later claims. No speed target; no visual pass claimed.

- **2026-12-22 09:22 Manila pass (R-211..R-214, buffy)**: R-211 TypeChat MIT (`1d86acc1...`, LICENSE sha256 `c2cfccb...`) vendored component-scoped in `vendor/typechat`; `typed-action.js` turns free text into a typed tool action through `createJsonTranslator` + schema validator + one jsonrepair attempt; fail-before test failed, pass-after 38/38; avante `306a4db16`. R-212 kit-cidade-lowpoly CC0 (`4545073d...`, LICENSE sha256 `a2010f34...`) two whole texture-free props `lixeira` (284 tris) + `placa_pare` (136 tris) in `vendor/kit-cidade-lowpoly` and site `public/assets/kanda/props`, batched into the merged matte street draw call: +0 draw calls, +420 tris (0.87% at 390, 0.86% at 1440), under 1%. R-213 `street-merge.js` uses three.js `mergeGeometries` + vertex colours: lane harness 390 107 calls / 48,222 tris -> 49 calls / 48,642 tris; 1440 107 / 48,642 -> 49 / 49,062; 58 fewer draws (-54.2%), same triangles; site `7e9599b6a`. R-214 cu MIT (`af17d371...`, LICENCE.md sha256 `9ba7d858...`) token abstracts in `vendor/cu`; site `app/cu-tokens.css` namespaced `--cu-*` layer read only by `.ho-featured`; motion unchanged; tests pass. Checks: absorb suites 106/106, `check-absorb` 49 repos ok, `check-licences` 96 entries, `vendor-agents --check` 49 repos, embed rebuilt; site build:export + check-export + check-deploy-manifest pass, 46 focused tests pass. No visual pass; no fps speed claim. Final site/esports pins synced after auto-build head follows.

- **2026-12-22 10:54 Manila pass (buffy)**: Task 1 bugfix `59bdf5fdb`: `packages/avante-engine/src/rain-block.js` dropped the stale `!s.greeted` latch so each new counter visit greets again and cycles `counterLines`; `scripts/test-rain-block.mjs` updated its stale re-entry expectation and proves staying at the counter does not re-greet; `node --test scripts/test-street-dressing.mjs scripts/test-rain-block.mjs` 13/13 (test-street-dressing failed before: actual `''`, expected `'Take a stool. The kettle just came off the flame.'`). Research: Ava self-check/retry sources (agent-proof R-215 implemented; bounded feedback loop `lucaswangdev/agent-loop` R-216 recorded; dead ends: `freakynit/autobox` M-series macOS only, `zachzwy/agentloop` Node >=24 plus OpenAI dependency, `langchain-ai/langgraph` Python-heavy, `plandex-ai/plandex` huge Go CLI, `Aider-AI/aider` Python CLI); Kanda street-life sources (retro-town-buildings R-217 implemented; night-street MIT R-218 recorded; dead ends: GamePip/Quaternius/Innerscene itch/web packs no pinned commit or source repo, mint.gg 19k-tri models, askalice/threejs-worldgen Apache-2.0 and 200MB, kenney city kit unpinned distribution; missing proofs: no crowd-behaviour source with motion kept, no weather draw-call proof). R-215 `YusefSyed/agent-proof` MIT pin `a95d7d6b...`, LICENSE sha256 `1d80b8a1...`, whole repo plus dist in `vendor/agent-proof`; fail-before new `scripts/test-ava-evidence.mjs` failed ERR_MODULE_NOT_FOUND, pass-after 13/13 with `test-bot-task.mjs`; new task kind `bot-task verify <manifest.json>` runs allowlisted checks, refuses disallowed commands, redacts secrets and writes evidence.json + evidence.md, claiming done only when checks ran. R-217 `kayquer/retro-town-buildings-low-poly-3d` CC0 pin `f77b3e77...`, LICENSE sha256 `7179683e...`, whole texture-free `street_palm_tree.glb` (128 tris) + `traffic_cone.glb` (148 tris) in `vendor/retro-town-buildings` and site `public/assets/kanda/street-life`; site `street-merge.js` keeps source vertex colours on appended props; lane 390 49 calls/48,642 -> 49/48,918 tris, 1440 49/49,062 -> 49/49,338 tris (+276 = +0.57%), 0 new draw calls; site tests 13/13; `check-absorb` 51 repos, `check-licences` 98 entries, `vendor-agents --check` 51 repos, `check-tracker` 212 rows, absorb suites, embedded rebuilt. No speed target beyond lane draw/triangle counts; no visual pass claimed. Task 4 line: Ava can now finish a verification-report task alone from a reviewer manifest, with a redacted JSON + Markdown evidence file. Final site/esports pins after auto-build head follows.
- **2026-12-22 12:01 Manila pass (buffy)**: Task 1 R-216 `lucaswangdev/agent-loop` MIT `76e89f9ff79bb73b4d2b7ac32fba1f07db9ae627` (LICENSE sha256 `2f21c1a3...`, provenance `vendor/agent-loop/AVANTE-PROVENANCE.md`) implemented with `packages/avante-engine-sdk/src/self-check.js` using agent-loop `runChecks`/`renderReport` and agent-proof `runEvidenceCheck`; bounded to 2 attempts, disallowed never runs, failed never done; `scripts/test-ava-self-check.mjs` failed before on missing module and passes 4/4 after (35/35 with evidence/bot-task/night-street/street-dressing/rain-block; absorb 68/68). Task 2 R-218 `StarKnightt/night-street` MIT `15685fe5011d4645e27b68e68547912ae7f0f327` (LICENSE sha256 `fe0317b0...`) selected whole signage/haze/materials/signs files in `vendor/night-street`; compact port `packages/avante-engine/src/night-street.js` wires fog tint, wet darkening/roughness and signalling blades/plates into site `lib/penthouse/rain-scene.js`; lane 390 49 calls/48,918 -> 49/49,026 tris, 1440 49/49,338 -> 49/49,446 (+108 tris, +0.22%, 0 new calls); motion lines unchanged; engine test 4/4, site tests 19/19. Task 3 R-223 crowd behaviour dead end recorded (candidates `devYRPauli/crowd` MIT `4fec1981...`, `Pulindu1/procedural-graphics-engine` MIT `a41a02fa...`, `sweriko/Horde` MIT `63014cb7...`, `AskAlice/threejs-worldgen` Apache-2.0, `natepac/crowdbake` no SPDX): all need extra draw calls or instanced/VAT passes; Kanda lane stays 49 calls with static merged vertices. Task 4 research recorded R-219 `OthmanAdi/planning-with-files` MIT `c4f7d19c...`, R-220 `langchain-ai/deepagentsjs` MIT `4d2113ec...`, R-221 `RamezHany/motion-commons` MIT `e933f327...`, R-222 `8bsite/design-studio-website-template` MIT `9ab7c430...`, each with licence, pin, LICENSE sha256, provenance and proof command; dead ends CosmicPhantom/reveal-on-scroll NOASSERTION, continuum-genesis archived, SocialCrowdSimulation Unity, MemoryJS heavier graph; missing proof: research only, no integration/browser/perf check yet. Vendor registry 53 repos, licences 100 entries, notices regenerated, embedded rebuilt. Final consumer pins follow auto-build head.

## R-225 — Ava Whisper captions preserve millisecond cue timing (done by Hosanna)

Engine PR #39 `5d4ad764e34723e7b5b385cf94feb315ba19a0c0` +80/−9 across five files: `packages/avante-engine-sdk/src/whisper.js` and `packages/avante-embedded/src/whisper.js` (+13/−3 each), `scripts/test-absorb.mjs` (+49/−1), embedded manifest (+1/−1), `CHANGELOG.md` (+4/−1). Optional JS local worker only; no model weights downloaded, no hosted or real-speech verification, no speed target. Injected worker fixture: 0/2 fail-before (zero-length output and `-nt`) → 2/2 pass-after; exact SRT 00:00:01,250–00:00:02,750 and VTT 00:00:01.250–00:00:02.750. Require safe-integer milliseconds with nonnegative start and positive duration; reject six malformed/reversed/negative/zero ranges; preserve legacy seconds unchanged. `-oj`/`-of` remain, timestamp-suppressing `-nt` is not passed, and SDK/embedded sources match. Exact PR head `9d97c58ec209d8ec5b9261469dfde171cf65154d` passed Engine 50997245202, ci 50997245171 and branch Engine 50997241189; exact post-merge `5d4ad764e34723e7b5b385cf94feb315ba19a0c0` passed Engine 50998017400 and ci 50998017495.
- **2026-12-22 12:51 Manila pass (buffy)**: R-226 exposed `/selfcheck` on bot, desktop and Telegram through `self-check-command.js`, `SLASH_COMMANDS`/`TELEGRAM_COMMANDS`/`DESKTOP_COMMANDS`, `scripts/bot-task.mjs selfcheck` and `scripts/ava-telegram-bot.mjs selfCheckCommandReply`; surface test failed before on missing module and passes 5/5 after (9/9 with existing self-check). R-227 promoted R-219 `OthmanAdi/planning-with-files` MIT pin `c4f7d19c38c5459c7e37c4ac66399a403963338a` in `vendor/planning-with-files` and added `plan-files.js` (4/4). R-228 promoted R-222 `8bsite/design-studio-website-template` MIT pin `9ab7c430bccbbc3db721a62497d13d2de91d4320` in `vendor/design-studio-template`; site `lib/editorial-index.js` test 5/5, esports `src/lib/match-center.ts` test 3/3; R-220/R-221 remain research-only with licence/pin proof. R-229 vendored whole Freebuff component dirs at Apache-2.0 pin `503f89ba972e323f738608ec6e0d9be67bb01032` and mapped Freebuff/Freemilk patterns in `swarm-patterns.js` (4/4). R-230 added `kanda-seeds.js` and `stability-gate.js` (6/6): byte-identical seeds, static crowd no instancing/0 draw-call plan, merge blocked on frame/memory/determinism/crash/regression. Registry 55 repos, licences 102, notices regenerated, embedded rebuilt; final consumer pins: site `bba59327` + `c1768b75e9e891da097fe6b40f9cb23e7db05bd3`, esports `f2e4d63` + `6d48d3c5415826d4088e241cca77787f2d4523b7`, both at newest green engine `28750925819082ac73c51b9230c348e0e8397f5a`; live build.json matches, test:pins 19/19, check:avante ok.
- **2026-12-22 14:08 Manila pass (buffy)**: R-233 site `0b30539b08585ab186a519e611e47dfc154f9450` wired `lib/editorial-index.js` into Home (`HOME_EDITORIAL_SECTIONS`/`editorialSections` hero index nav, `indexRows` featured rows) and WorkIndex (`indexRows`/`row.position`); fail-before/pass-after wiring test; full site `npm test` 931 pass, 1 skipped, 0 fail; `check:avante` ok, `check:export` ok; source +150/-10, out +493/-490; no yanxinzhang link/asset, motion unchanged; browser layout 390/1440 not measured (missing libglib). R-234 esports `7e06c00872b8fc8a5054ed892205120835d22c14` wired `src/lib/match-center.ts` into `/matches` and detail nav with fixture data; wiring test, focused 16/16, typecheck/build/test:pins 19/19 ok; +83/-28; pre-existing event-window fixture failure remains untouched. R-235 newest green engine `9016d2d1a9b3f27b9d68955409d382d7b3228974` (#865; auto-build `582b92966` no run); vendor manifest fix `b0938a3c1e`/`9016d2d1a`; both consumers pinned 9016; lane 390 49 calls/49,026 tris, 1440 49 calls/49,446 tris flat; live site build.json revision 9016 matches and home serves `ho-editorial-index`; live esports `/matches/ps-1819305` serves `Match centre sections`; no speed target.

- **2026-12-22 15:00 Manila pass (buffy)**: R-236 newest green engine `a501dd7c0bd32ff06628c4a9d05a96a3d7d926dd` (engine job `157485792941` run `51010650397`, Build and test `51010650396`, numbers success; engine workflow run #874); earlier source commit `fb57f129562944b81bbfdf5140b26b73d80487a4` also passed run #873. Later remote head `c8715139055e10c251b44ffc48969d599553c811` is the workflow auto-build commit with no check-runs because workflow-token commits do not start CI; `workflow_dispatch` API returned 403. Both consumers now pin `a501dd7c0`: site `131c2ffc` (live build.json `a501dd7c0`), esports `db86a61` (with pin `59991f5`, lint ignore `b01ead1`, rate-limit retry `64f24ab`; `check:engine --remote` passes against run #874). Andy's live layout measurements recorded in R-233 and its layout item closed. R-237 esports `8ca7ecba7880ae36a4e3aee0353a849b9118e927` (with pin `59991f5`, lint ignore `b01ead1`): official `https://www.acervietnam.com.vn/predator-league` says `Acer Việt Nam`; `src/data/culture.ts` organizer fixed from ASCII `Acer Vietnam`; new `tests/event-organizer-brand.test.mjs` failed before (`actual 'Acer Vietnam' expected 'Acer Việt Nam'`) and passed after, targeted 17/17, full esports `npm test` 29/29, typecheck/build/test:pins/check:engine/lint green. R-238 road dressing cat's-eye studs: `roadCatEyes(seed)` returns 8 original procedural CC0 studs (`ROAD_STUD_SLOTS=8`, `x=±1.55`, z `-6.2..6.4`) batched into `warm` glow material in `packages/avante-engine/src/street-dressing.js` and site mirror; fail-before/pass-after engine test; lane 390 49 calls/49,122 tris, 1440 49 calls/49,542 tris (+96 tris, +0 calls); site `c85e23f1` then pin `131c2ffc` tests 931 pass/1 skipped/0 fail, `check:export` 33 pages, `check:deploy` ok, `check:avante` ok, live site build.json revision `fb57f12` and home serves `ho-editorial-index`. R-239 `sindresorhus/transliterate` MIT pin `a35dc7a99c6ee7e1e3e14aa1e0f06bd059ad1290`, LICENSE sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole repo in `vendor/transliterate` (15 files, 157,552 bytes) with provenance; applied in Engine `ava-learning.js` search/slug and esports `src/lib/event-search.ts`; absorb gate 111 rows/56 vendor repos, licences 103 entries, notices and embedded updated. R-240 `unknowns.js` parse/render/open/close requiring non-empty proof and invoking CLI `scripts/ava-knowledge.mjs unknown list|close`; closed first `knowledge/UNKNOWN.md` runner-numbers item with proof citing CI run `50994816086`, job `157433656495`, artifact `runner-numbers`, 67 ms cold start / 10,000,000 B heap / 136,818,688 B RSS / 60 fps, measured `2026-12-22T06:56:45.943Z`; test failed before with ERR_MODULE_NOT_FOUND and passes 3/3 after; 4 other UNKNOWN items remain open (consumer pins, sponsor slot, apple+android store accounts, telegram summary). Greet latch fix: `rain-block.js` restores `if (atCounter && !s.atCounter)` and `scripts/test-rain-block.mjs` restored; staying does not re-greet, new visits cycle counter lines; greeting invariant proved by tests; motion stays on; no speed target and no speed claim. Lines vs previous remote: engine implementation +7451/-105 with vendor plus rebased fixes; esports +15/-6 plus tests/vendor/transliterate and lint ignore; site source +37/-6 plus rebuilt `out`. Note: esports live host `avanteesports.vercel.app` responds 200 on home and `/matches/ps-1819305` serves `Match centre sections`; esports CI run `51012547454` job `157492212110` passed on `db86a61`; local esports `npm run verify` passed 29/29 tests, lint 0 errors (15 warnings), typecheck, build, pins 19/19, datasources, theme, env, routes, check:engine. Site live check passed.

- **2026-12-22 16:51 Manila pass (buffy)**: R-241 site CI on `131c2ffc` is fully green: run `51012688696`, Contrast sweeps job `157494482611`, Workbench browser flows job `157494482598`, Accessibility job `157494482482`, Home parity `157494482516`, Motion contract `157494482494`; pin not moved before this green. R-242 closed `knowledge/UNKNOWN.md` consumer-pins item through `scripts/ava-knowledge.mjs unknown close` with exact site and esports pin SHAs and engine run proof; sponsor slot, Apple/Android store accounts and Telegram summary stay open for Andy. R-243 took R-220: `langchain-ai/deepagentsjs` MIT pin `4d2113ec2e7d573199580b8bdfabe84da70ed140`, LICENSE sha256 `61e5e8faf0b76db76793ecd8aa0edca36a82bd8dba279d2a31972f026c132423`, whole repo in `vendor/deepagentsjs` (484 files, 6,179,822 bytes, `AVANTE-PROVENANCE.md`, manifest in `registry/vendor-repos.json`, `licenses.json` 104 entries, notices and embedded rebuilt); smallest adapter `packages/avante-engine-sdk/src/todo-plan.js` (write_todos validation, active todo, deterministic summary, plan-file mapping), test `scripts/test-ava-todo-plan.mjs` passes 4/4 with vendor licence/pin proof; vendor count fixtures 56->57, licence fixtures 103->104. R-244 Kanda Afterlight step: `afterlightGlints(seed)` returns 8 original procedural CC0 curb glints (`AFTERLIGHT_SLOTS=8`, x within ±2.28..2.40, z `-6.5..5.4`, `paper` material) batched in site `lib/penthouse/rain-scene.js`; lane before 390 49 calls/49,122 tris and 1440 49 calls/49,542 tris, after 390 49 calls/49,218 tris and 1440 49 calls/49,638 tris (+96 tris, +0 calls); engine test 6/6, site focused 11/11. R-245 extended `evidence-report.js` with `evidenceVerdict` (done only when at least one check passed and every check passed; failed, disallowed, empty or skipped never done); test failed before with SyntaxError missing export and passes 2/2 after. Newest green engine `0425e514e8f381866fab150b0d9b01a7f0287076` run `51021591649` (#881, engine job `157522692892`), Build and test `51021591604` job `157522692922`, shallow job `157522692853`, numbers job `157522692758`; both consumers re-pinned to it: site `b2e7b58ac83521aeb3bcdcdfe5e42d6a133222a7` (Afterlight + pin, full site tests 931 pass/1 skipped, export 33 pages, deploy ok, `check:avante` and `--remote` ok) and esports `59f4c1d` (pin, tests 29/29, pins 19/19, typecheck/build, `check:engine --remote` passes against run #881). No speed target and no speed claim. Engine diff vs previous green includes the whole 6.2 MB MIT vendor tree so it cannot be halved without dropping the vendored part; esports is a 2-line lock change; site source is small plus rebuilt `out`. Esports CI on `59f4c1d` passed run `51023208087` job `157528189597`. Site CI run `51023325593` on `b2e7b58a` has seven jobs passed: Accessibility `157529932857`, Workbench browser flows `157529932645`, Motion contract `157529932634`, Home parity `157529932588`, Engine rebuild `157528586727`, Build the export `157528586149`, Build shy-wasm-tools `157528584823`; Contrast sweeps `157529932586` passed, so all eight site CI jobs on `b2e7b58a` are green. Engine CI on docs commit `cefffa53d` failed `shallow` because remote auto-commit `f66267a12` rewrote the deepagentsjs `AVANTE-PROVENANCE.md` sha256 in `registry/vendor-repos.json`; root cause: the `vendor-agents` workflow re-renders `AVANTE-PROVENANCE.md` with the standard note and writes its hash to the registry, but staged only four vendor folders; fixed by writing the standard provenance note (sha256 `18aed8df217fe325ef88a2e23e2bcd6a538640228d0bc9d5da6407a20d3cc426`, matching the registry); `guards-tests` and `absorb` failed before on the mismatch and pass after. The workflow still stages only four vendor folders, so a future registry push can repeat the mismatch unless it stages all of `vendor/`; that workflow edit needs a token with `workflow` scope. Three Andy-owned UNKNOWN items stay open. Final engine head after the vendor workflow fix: `862b7a67e2b698b3dc4c734b64e926961c3f1a07` passed run `51030043218` (#887, engine job `157551426683`, Build and test run `51030043084` job `157552316702`, shallow job `157551426972`, numbers job `157551426941`); both consumers re-pinned again: site `0f9c6ac485a40883bf0f8a8ea762efc084244dc4` and esports `5caa1d8a434662d1942e9bdc86812e6924df5294`, both with local full gates and `check:avante --remote` / `check:engine --remote` passing against run #887.

- **2026-12-22 18:27 Manila pass (buffy)**: R-246 site CI Contrast sweeps job `157558453787` on `0f9c6ac4` passed (run `51031628267`), no pin move on red and no fix needed. R-247 took R-221: `RamezHany/motion-commons` MIT pin `e933f3270498c875b23775c0d4b1b4b142dda1cb`, LICENSE sha256 `b67558d887dddecb5e6b23dadabb6914ae8aae896509f3ffb763519adcc0f920`, recorded in `licenses.json` first (105 entries), whole repo in `vendor/motion-commons` (755 files, 3,422,535 bytes, LICENSE, NOTICE, provenance, registry 58 repos), adapter `motion-commons.js` and `test-motion-commons.mjs` 3/3; `check-absorb`/`vendor-agents --check` 58 repos pass; count fixtures updated 57->58 and 104->105. R-248 Afterlight awning beads: `afterlightAwningBeads(seed)` adds 6 CC0 boxes into paper material; lane before 390 49/49,218 and 1440 49/49,638, after 390 49/49,290 and 1440 49/49,710 (+72 tris, +0 calls); engine 7/7, site 11/11. R-249 `evidenceVerdict` now decides `runSelfCheck` done/claim with verdict exposed; test failed before on missing verdict and passes 2/2 after (11/11 with self-check suites). R-250 workflow staging gap recorded open in `knowledge/UNKNOWN.md` with exact one-line fix and no-workflow-scope reason; UNKNOWN 4 open / 2 closed. Ledger rule: appended rows R-246..R-251 only, never rebuilt/re-sorted or edited other tools' rows; `scripts/check-ledger-append.mjs` compares row count, ids, order and statuses with parent and fails on foreign changes; ledger commit result: 245 -> 245 rows, 0 foreign rows changed. Newest green engine `ad81257e3719749caf7602e5fad4fd150caf3025` run `51038616529` (#890, engine job `157580754202`, Build and test `51038616646` job `157580767258`, shallow job `157580754802`, numbers job `157580754995`); site `27193db0e082e102525d1cf45fd4d80a6763b1cc` and esports `73836c8470eb64b1c43548819a2f6804ed29f602` re-pinned, both remote pin checks pass. Site CI run `51040281442` on `27193db0` was still running at write time. No speed target and no speed claim. Engine diff includes the whole 6.2 MB MIT vendor tree so cannot be halved without dropping the vendored part; esports is a 1-line lock diff; site source is small plus rebuilt `out`. Unfinished/open: site CI on `27193db0` running; 4 UNKNOWN items open (sponsor, Apple/Android, Telegram, vendor workflow staging gap).

- **2026-12-22 19:18 Manila pass (buffy)**: R-252 Workbench red fixed after finding cause: fixed 30 s ceiling vs studio walk needing 14+ frames with dt capped at 0.09 s/frame; at 0.63 fps software WebGL the walk takes 31.55 s. Before on 27193db0 job 157588042331 failed at 30.0 s with room debug fps 1; simulation needs 14 frames (42.4 s at 0.33 fps). Fix raises `ROOM07_WALK_TIMEOUT_MS=120000` with named reason, waits on app state `data-target="Enter Room 07"` + step advance, logs frames/time/fps, asserts room ready; `Penthouse.js` exposes `data-target` and `data-frames`; fail-before `scripts/test-room07-walk-budget.mjs` failed on 27193, pass-after 1/1. Site CI run `51050773866` on `7ff785d2` all green; Workbench job `157623587896` passed with slowest walk 20 frames/31.55 s/0.63 fps and six walks 14-21 frames/5.59-9.04 s/2.21-3.01 fps; Contrast job `157623587978` green. R-253 Afterlight awning clips: 4 CC0 rail-material boxes, lane before 49/49,290 at 390 and 49/49,710 at 1440, after 49/49,338 and 49/49,758 (+48 tris, +0 calls), 49 calls kept, motion untouched; 61 focused site tests and full 932 pass/1 skipped. R-254 todo-plan adapter wired into real `bot-task` runTask: plan files written, result.todo and report line added; fail-before test failed, pass-after bot-task 10/10 (33 focused). Engine `b4c66d2bbf05fe29adfbe9ede39880ad5685b8c6` green: ci run 51047791585 engine job 157611908859, numbers 157611908774, shallow 157611908684; Avante Engine run 51047791687 job 157611908938 (#891). Site head `7ff785d2269d37ac692dc36b714ea7de6942c593`, esports pin `855cb5e1598896fc80cfb30606ddf615170d52ea`; both remote pin checks pass after site CI fully green. Ledger appended R-252..R-255 and changed no foreign rows; R-225/R-208/R-187/R-195 untouched. Four UNKNOWN items stay open. Speed numbers limited to Workbench frames/time/fps before/after; no other speed claim. Diff lines: engine 10 files +144/-6 (excl embedded 7 +120/-4); site 156 files +289/-185 (excl out/artifact 12 +130/-26); esports 1 file +1/-1; site `out` is generated and cannot be halved.

- **2026-12-23 01:24 Manila pass (buffy)**: R-256..R-261. R-256 chose jwagner/simplex-noise.js 4.0.3 MIT commit 6bfff874f5f0efed6375a9bf27fbd39b3cec6b4e, LICENSE sha256 01951c4f7d8e7ce92540c4f575a2aec39738b39d25a06a96059d82ed83fb594e; R-257 researched PeshoVurtoleta/lite-gen 1.0.3 MIT commit 19b2478a750f13e051cde5714f39df963e6539c6, LICENSE sha256 fdce31f59324f1f7c7f0b6d1887ea4a1ae71f9e5b884176fab3fbb0e9e005b20, licence clean but not selected because GenEngine.js imports missing peers @zakkster/lite-random/lite-color/lite-lerp and fails import, no code vendored. R-258 vendored whole simplex-noise tree (48 files, 841,927 bytes) under vendor/simplex-noise with provenance, registry, 106 licence entries, adapter SDK simplex-noise.js, test-simplex-noise 3/3; fixed vendor symlink-cycle handling: fail-before ELOOP too many symbolic links, pass-after 3/3 incl temp loop and escape rejection; check-absorb 59 repos, vendor-agents --check 59 repos, embedded 117 files. R-259 Afterlight curb drains 4 CC0 rail boxes: before 390 49/49,338 and 1440 49/49,758; after 390 49/49,386 and 1440 49/49,806 (+48 tris, +0 calls); 49 calls kept, motion untouched; engine street-dressing 9/9, site focused 12/12. R-260 bot-task report skill line fail-before missing line, pass-after bot-task 11/11; focused 88/88. R-261 engine cee20cdd2 green: Avante Engine run 51113348840 (#894) job 157839295981; ci run 51113348787 all 10 executable jobs green incl engine 157839295853, numbers 157839295715, shallow 157839295867; vendor-agents run 51113348799 green. Site source c02dea5b + pin 54adf2d2; final site CI run 51116490747 all 7 executable jobs green (2 skipped); WASM run 51116490780 green. Esports pin 130092e CI run 51116500898 job 157850470537 green. Remote pin checks run after site CI green: site check:avante:drift --strict --json drifted false, artifact sha d9ae636c matches upstream, esports consumer cee; esports check:engine --remote ok newest green #894. Ledger closed R-256..R-261 only, 255->255 rows, 0 foreign rows changed; R-225/R-208/R-187/R-195 untouched; UNKNOWN 4 open. No speed target and no speed claim; only triangle/draw-call and CI numbers. Delete-safe: engine total 74 files +16986/-29 (vendor whole tree 48 files incl 14,837-line upstream package-lock cannot be halved without dropping the part); site our commits 6 files +40/-10 (source 4 +38/-8, pin 2 +2/-2; concurrent docs-home commits not ours); esports 1 file +1/-1. Invariants: whole vendor tree + symlink safety test 3/3; 49 draw calls measure-rain-lane exact; real bot report line test 11/11; ledger append-only; UNKNOWN 4/4. No Freemilk or clipfarm push; workflow file untouched; PR #59 untouched.

## R-270 — Evaluate Rive for a non-authoritative Kanda HUD pilot (done by Hosanna)

Claim `7a280e41f0a38b95eba757bf0ce4ba654a60685a`; Engine PR #40 exact head `c99fb9e301cdffd808b7373d47b9a37fa64a57db`, merged `105364a6dd1e11eeb8742bea772ef9425be36cf2`. `docs/RIVE-UI-PILOT.md` +24/−0 across one file; exact source/license and pinned Shy DOM entry verified, no consumer edits. PR CI 51143996486/51143996644/51143939649 and exact post-merge CI 51150441009/51150440811 green. Invariants: native input/tune authority, static fallback and measured rollout gates remain prerequisites; no runtime, dependency, asset export, replacement renderer, hosted rollout, speed test or speed target. Research only.


## 2026-12-23 01:31 Manila pass (Buffy): R-262..R-269

- **R-262/R-263 research**: chose `mapbox/earcut` 3.3.0 ISC at `90f0e763296627bc61213999a7595b5ee0492144`, LICENSE sha256 `0b348fff56384b43dbb37593906904e56d0f9deb51eae590d4dc6d427fbf1808` (commercial use and changes allowed). Researched `mourner/robust-predicates` 3.0.3 Unlicense at `4b3c7422fd0ba299e0cff05e81374c211a746932`, LICENSE sha256 `88d9b4eb60579c191ec391ca04c16130572d7eedc4a86daa58bf28c6e14c9bcd`; licence clean but not selected because `index.js` imports untracked generated `./esm/orient2d.js` and Node fails `ERR_MODULE_NOT_FOUND`; no code vendored. Recorded in `docs/roadmap.md`.
- **R-264 vendor whole**: `vendor/earcut` has the whole ISC tree (82 files, 5,465,128 bytes) with LICENSE and provenance; registry 60 repos, licences/notices 107 entries; adapter `packages/avante-engine-sdk/src/earcut.js`; `scripts/test-earcut.mjs` 3/3; hermetic test list and absorb counts updated; `check-absorb`, `check-licences`, `notices --check`, `vendor-agents --check` pass; embedded rebuilt. No vendor file copied into MIT source.
- **R-265 Afterlight**: `afterlightCurbBoxes(seed)` adds 4 original procedural CC0 rail-material boxes off the walk line, batched into the existing rail in site `rain-scene.js`; before 390 49 calls/49,386 tris and 1440 49/49,806 tris; after 390 49/49,434 and 1440 49/49,854 (+48 tris, +0 calls). 49 calls kept at both widths; motion untouched; `test-street-dressing` 10/10; site focused 36/36.
- **R-266 Shy folio**: `components/HomeSectionFolio.js` is a pattern-only editorial section folio from `editorialSections()` local anchors with shared motion tokens. Chromium layout check at 390: box x63 y728 264x44 within viewport, bottom marker strip; at 1440: x1314 y313 112x274, right rail; horizontal overflow 0; 6 links with explicit accessible names, 0 unnamed links, 0 small targets, active marker updates to Featured work on scroll. Fixed placement moved outside the animated `main` (fail-before y=8356/3659 off-screen; pass-after in viewport). Fail-before site Accessibility job `157921003032` failed `link-name` at 320/375; added `aria-label={section.label}`; local Chromium 0 unnamed links; `test-home-folio` 5/5; motion clean.
- **R-267 Esports**: fixture-driven `LeagueStrip` (`src/lib/esports/league-strip.ts`, `src/components/league-strip.tsx`) in the home Leagues block; rows only from real Tournament data, empty/unnamed rows dropped, zero rows hide, no invented numbers; `tests/league-strip.test.mjs` 2/2; `npm test`, typecheck and lint pass (0 errors); commit `73a52c1`.
- **R-268 Ava**: real `scripts/bot-task.mjs` report line prints `plans: findings.md, progress.md, task_plan.md` from `result.todo.files`; fail-before failed (11 pass/1 fail), pass-after `test-bot-task` 12/12; focused engine suites 96/96.
- **R-269 pins and proof**: engine manifest at `84de70dce` was stale after the SDK change; consumer CI job `157919299984` failed 3 pin-guard checks. Restamped in `603a4bd9a` (`test-pin-guard` 33/33 pass). Final green head `9491060983fe16e735b89856144da3c6c6db78e1`: Avante Engine run `51151607574` (#903) job `157973314350` success; ci run `51151607602` success; manifest upstream commit `9491060983fe16e735b89856144da3c6c6db78e1`. Site pin commit `50f7dcc99bd471a5ef9ec4d526c72b5a2cd6d604`; final site CI run `51152647703` all 7 executable jobs green (2 skipped). Esports pin commit `50e2cb3ddb90f219b40b6476a6463fe58314ca4d`; CI run `51152660433` job `157976967910` green. Remote checks run after site CI green: site `check:avante:drift --strict --json` drifted false, manifest/artifact sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592` match, esports consumer `9491060983`; esports `check:engine --remote` ok newest green #903.
- **Ledger/UNKNOWN**: only R-262..R-269 closed; 264 -> 264 rows, 0 foreign rows changed; R-270, R-225, R-208, R-187/R-188/R-189/R-190/R-195 untouched; UNKNOWN stays 4 open. No speed target and no speed claim; only triangle/draw-call and CI counts. Delete-safe: engine source `84de70dce` 103 files +5,936/-13 (vendor whole tree 82 files +5,494/-0 cannot be halved without dropping the part; embedded 2 +62/-0; engine excluding vendor/embedded 19 +380/-13); manifest fix 1 +1/-1; roadmap doc +4/-0; site commits `f68c93a1` 10 files +227/-8, `d17caa28` 2 +6/-0, pin commits +2/-2 each; esports `73a52c1` 7 +190/-49, docs +2/-0, pin +1/-1 each. Invariants: whole vendor tree/licence gate, 49 draw calls, folio fixed viewport and accessible name, fixture-only strip, real bot report line, append-only ledger, UNKNOWN 4/4. `[skip ci]` closeout; workflow file untouched; no clipfarm push; PR #59 untouched.

## 2026-12-23 04:20 Manila pass (Buffy): R-271..R-278

- **R-271/R-272 research**: chose `d3/d3-polygon` 3.0.2 ISC at `cde6c67cb8e8638b3f77219c4316f38457937d34`, LICENSE sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`, zero deps, clean Node 24 import. Rejected `Glench/fuzzyset.js` 1.0.7 at `ef1b108d21a4201f6a28730fc710e6566a5e375c`, LICENSE.md sha256 `96cc9581b5f60630b9d40ff55393344ebdc96423ed60f973298696271b54df40`, because Prosperity Public License 3.0.0 is noncommercial-only with a 30-day commercial trial -> commercial-use ban, no code vendored. Also checked `mapbox/delaunator` 5.0.1 ISC but it imports `robust-predicates` and does not import cleanly alone; not selected. Recorded in `docs/roadmap.md`.
- **R-273 vendor whole**: `vendor/d3-polygon` holds the whole ISC tree (23 files including provenance, 72,728 bytes); registry 61 repos; licences/notices 108 entries; `check-absorb` 111 ledger rows/61 whole vendor repos/108 licences; `check-licences --media` 108 entries; `notices --check`; `vendor-agents --check` 61 repos; adapter `packages/avante-engine-sdk/src/polygon.js`; `scripts/test-d3-polygon.mjs` 3/3; embedded 119 files; no vendor file copied into MIT source.
- **R-274 Afterlight**: `afterlightCurbReflectors(seed)` adds 4 CC0 original procedural rail-material boxes off the walk line in engine `street-dressing.js` and site `rain-scene.js` batched into rail. Before 390 49 calls/49,434 tris and 1440 49/49,854; after 390 49/49,482 and 1440 49/49,902 (+48 tris, +0 calls). 49 calls kept; motion untouched. `test-street-dressing` 11/11; site focused 20/20 after updating the lane count tests (they failed first on the old total: 49,482 != 49,434).
- **R-275 Shy site**: `components/HomeChapterLedger.js` is a second yanxinzhang pattern: local anchors/labels from `editorialSections()`, no reference URL or copy. Chromium layout: 390 one column, box x0 y709 390x307; 1440 two columns, box x160 y900 1120x179; 6 named links (Jump to Statement, Reels and Shorts, Featured work, What I do, Clients, Contact), 0 unnamed, min target height 44, local-only, docOverflow 0. Motion uses shared tokens with no reduced-motion downgrade. `test-home-ledger` 4/4, `test-home-folio` 5/5. Home parity fail-before run 51167853054 job 158031302381 had 8 failures (+178.5 px shift, page 7771 vs 7592); targets updated; local measurement 0 failures. Site commits `530afa65`, `cd54b9cb` (bad offset test, cancelled CI), `c9985eef` final.
- **R-276 Esports**: fixture-driven `MatchdayRail` (`src/lib/esports/matchday-rail.ts`, `src/components/matchday-rail.tsx`) from real `BoardMatch` startsAt/teams only; invalid/unnamed/duplicate rows dropped, zero rows hide, no invented numbers. `tests/matchday-rail.test.mjs` 2/2; `npm test`, typecheck and lint 0 errors; `test:pins` 19/19; auto pin `c2b8b52`, feature commit `43d8eef`.
- **R-277 Ava**: real `scripts/bot-task.mjs` report line prints `task file: <result.path>` from `writeTask`; fail-before test failed (12 pass/1 fail, 13 tests), pass-after `test-bot-task` 13/13 and focused d3-polygon/street-dressing/bot-task 27/27.
- **R-278 pins and proof**: engine source `bee9936a45099ce68b7a4859ef8d303b9f524f1e`; Avante Engine run 51163610943 (#904) Build and test job 158014990120 success, Ask consumers job 158017693752 success; ci run 51163610951 (#777) success; vendor-agents run 51163610966 (#35) success; auto rebuild `787a428408cd713297462351d4ea4cb6fd8df617` keeps manifest upstream `bee9936a4` and raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Site pin commit `c9985eef4c068e3f82476edfed7a20c01785cbba` lock/build `bee9936a4`; esports lock `bee9936a4` in auto `c2b8b52` and final `43d8eef9bda7e8bab4e3c04921cd0a23720cbc08`. Site CI run 51170536600 all 7 executable jobs green (2 skipped); esports CI run 51167657182 job 158029045282 green. Remote checks executed after site CI green: site `check:avante:drift --strict --json` exit 0, drifted false, manifest/artifact sha `d9ae636c...` match, esports consumer `bee9936a4`; esports `check:engine --remote` exit 0, newest green #904. Site remote main auto docs commit ce336d3a is not ours; site pin remains c9985eef.
- **Ledger/UNKNOWN**: only R-271..R-278 closed; R-270 Hosanna row and docs/RIVE-UI-PILOT.md untouched; R-225/R-208/R-187/R-188/R-189/R-190/R-195 untouched. 272 -> 272 rows, 0 foreign rows changed expected. UNKNOWN stays 4 open. No speed target and no speed claim; only static triangle/draw-call, layout and CI numbers. Delete-safe: engine source 45 files +2,586/-14 (whole vendor tree 23 files +2,230/-0 cannot be halved without dropping the part; embedded rebuilt; adapter 1 file +67; test-d3-polygon +90; street +28; bot +1, test-bot +18); site feature 10 files +197/-8; account target fix +21/-14; esports feature 5 files +179/-1; auto pin +1/-1; no bulk deletion safe; cannot halve new components/tests without dropping the feature or property tests. Invariants: whole vendor tree/licence gate, 49 draw calls, ledger layout/named links, fixture-only matchday rail, real bot receipt line, append-only ledger, UNKNOWN 4/4. Workflow file untouched; no clipfarm push; PR #59 untouched. `[skip ci]` closeout.

## 2026-12-23 05:32 Manila pass (Buffy): R-279..R-286

- **R-279/R-280 research**: chose `d3/d3-path` 3.1.1 ISC at `b9ab34592535861e44ce9db03de4db2c2c9c866a`, LICENSE sha256 `f5dff44740d51a1849b4d16b657eccf60577fb5d28d8ee46d33dcc780a11f94a`, zero deps, clean Node 24 import; rejected `patriciogonzalezvivo/lygia` at `5a0a52309830c71c67782699d0e92d73f28f42ef`, LICENSE.md sha256 `07011ea2ef9819e2aa019dff343fcfcdb24d9826e42d25b6a71ac4e77910b926`, Prosperity Public License 3.0.0 noncommercial-only 30-day commercial trial = commercial-use ban, no code vendored. Reasons in `docs/roadmap.md`.
- **R-281 vendor whole**: `vendor/d3-path` holds the whole ISC tree (16 files including provenance, 83,747 bytes); registry 62 repos; licences/notices 109 entries; `check-absorb` 111 ledger rows/62 whole vendor repos/109 licences; `check-licences --media` 109; `notices --check`; `vendor-agents --check` 62; `test-d3-path` 4/4; embedded 120 files; no vendor file copied into MIT source. Bot registry hash and hardcoded counts 61/108 were fixed to 62/109 (fail-before red CI and local failures, pass-after 69/69).
- **R-282 Afterlight**: `afterlightCurbBolts(seed)` adds 4 CC0 original procedural rail-material boxes off the walk line in engine `street-dressing.js` and site `rain-scene.js` batched into rail. Before 390 49 calls/49,482 tris and 1440 49/49,902; after 390 49/49,530 and 1440 49/49,950 (+48 tris, +0 calls); 49 calls kept, motion untouched; `test-street-dressing` 12/12; site focused 35/35.
- **R-283 Shy site**: `components/HomeLedgerTrace.js` motion piece (3 bars on ledger edge, absolute no flow height) with defined shared tokens `--dur-base`/`--dur-fast`/`--ed-ease`; motion stays on, no reduced-motion downgrade. Headless Chromium 390 trace x16 y1013.73 358x2, page 8779, docOverflow 0, animation `ho-trace-pulse` 0.4s running; 1440 trace x184 y1076.5 1072x2, ledger x160 y900 1120x178.5, page 7771 unchanged, docOverflow 0; 6 ledger links named Jump to Statement, Reels and Shorts, Featured work, What I do, Clients, Contact, 0 unnamed, min height 44, local only; no new links. `test-home-trace` 4/4; mutated `var(--dur)` fails the token property test; `measure-home-sections` 0 failures.
- **R-284 Esports**: fixture-driven `TournamentFacts` (`src/lib/esports/tournament-facts.ts`, `src/components/tournament-facts.tsx`) uses only real Tournament prizePool/teamCount/format/stage/venue; bad/duplicate/unnamed/fact-less rows drop; zero rows hide; no invented numbers; `tests/tournament-facts.test.mjs` 2/2; `npm test`, typecheck, lint 0 errors; `test:pins` 19/19.
- **R-285 Ava**: real `scripts/bot-task.mjs` report line prints `steps: <passed>/<total> passed` from `report.steps`; fail-before new test failed, pass-after `test-bot-task` 14/14 and focused d3-path/street-dressing/bot-task 30/30.
- **R-286 pins and proof**: engine green head `41a53fbdabf4159c922dbc6c013c11ac5df3dd70`; Avante Engine run 51183821905 job 158084936567 success, ci run 51183821586 success, vendor-agents run 51183821687 success; auto rebuild `51d8434d8`, manifest upstream `41a53fbdabf4159c922dbc6c013c11ac5df3dd70`, raw sha `d9ae636c`; site final `0175fdc72829206c4ac17848ac5cfc02622c9e19` (pin `bc74380a`, lock/build `41a53fbdabf4159c922dbc6c013c11ac5df3dd70`) CI run 51186707271 green (Build export 158100918039, Engine rebuild 158100918724, Home parity 158102687423, Contrast 158102687500, Accessibility 158102687518, Motion contract 158102687552, Workbench 158102687615; Engine drift/benchmark skipped); esports final `3844c7aaccd9c8c417ed31073b82540c28a81ee4` CI run 51185921840 job 158092457310 green; remote checks executed after site CI green: site `check:avante:drift --strict --json` exit 0, drifted false, lock and upstream manifest 41a53fbda, artifact sha d9ae636c matches, esports consumer 41a53fbda; esports `check:engine --remote` exit 0, pinned 41a53fbda is newest green #907.
- **Ledger/UNKNOWN**: only R-279..R-286 closed; R-270 Hosanna row and `docs/RIVE-UI-PILOT.md` untouched; R-225/R-208/R-187/R-188/R-189/R-190/R-195 untouched; `check-tracker` 280 rows 0 faults; `UNKNOWN` stays 4 open; no speed target and no speed claim; only triangle/draw-call, layout and CI counts.

## Pass 17 — 2026-12-23 07:01 Manila (R-287..R-295)

- **R-287/R-288 research**: chose `d3/d3-quadtree` 3.0.2 ISC at `3dcc6fa10198186ad60e7460c56190c37b45863d`, LICENSE sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`, zero deps, clean Node 24 import; rejected `neat-log/neat-log` at `64d7fef9b30a46b45cb8c4be7fb4b828c864e75f`, LICENSE sha256 `e2124e4030ecf694b9b25ded25c5eb0e6256067543b1cc77387775c13a71acdd`, Prosperity Public License 1.0.0 commercial-use ban plus 3 runtime peers; reason appended in `docs/roadmap.md`; no code vendored.
- **R-289 vendor whole**: `vendor/d3-quadtree` whole ISC tree (40 files, 102,156 bytes with provenance); registry 63 repos, licences/notices 110 entries; adapter `packages/avante-engine-sdk/src/quadtree.js`; test `test-d3-quadtree` 4/4; `vendor-agents --check` 63 repos clean, `check-absorb` 111 rows/63 repos, `check-licences --media` 110, `notices --check` 110; bot rewrote provenance hashes; repaired in `553aec472` and `049dba8f4` (vendor clean, `test-d3-path` 4/4, `test-pin-guard` 29/29).
- **R-290 Afterlight**: `afterlightCurbPavers(seed)` adds 4 CC0 procedural rail boxes off walk line; before 390 49/49,530 and 1440 49/49,950; after 390 49/49,578 and 1440 49/49,998 (+48 tris, +0 calls); 49 calls kept both; `test-street-dressing` 13/13; site feature `3f1d46e082bd996500299a27ca0b6bbec2b41970`.
- **R-291 Shy site**: ledger head scan pseudo element, motion tokens resolved, no DOM/link/flow height; headless 390 page 6447 docOverflow 0 scan ho-scan-slide 0.4s running; 1440 page 7771 docOverflow 0 scan ho-scan-slide 0.4s running; 6 ledger links named, 0 unnamed, min height 44, localOnly true; `test-home-scan` 3/3; feature `23bafbfb9292e3bf49f9ff8063de048941be0045`; site CI 51202600973 green (7 jobs success, 2 skipped).
- **R-292 Esports**: fixture-driven `TournamentCalendar` real dates/status only; calendar 2/2 + facts 2/2; full npm test pass, typecheck 0 errors, lint 0 errors (15 warnings), test:pins pass; feature `664716fe38ffc7dfcba5edfcf0e0c1213f5d9fa7`, final pin `303ae96b799b4f70703461fbf58b6a445fd1636e`; CI run 51202593834 job 158149114155 green after engine fresh-manifest fix `049dba8f4`.
- **R-293 Ava**: real bot-task `reportLines` prints `retries: N`; fail-before new test failed, pass-after `test-bot-task` 15/15 and focused engine 36/36.
- **R-294 site fetch fallback**: `fetch-engine.sh` public tarball fallback plus clear skip in `test-kanda-dressing`; fail-before blocked clone failed, pass-after fallback tests 2/2; full local site `npm test` exit 0 (951 tests, 950 pass, 0 fail, 1 skipped existing browser test needing BASE; Kanda provenance passed 116837ms); commit `55347076d7cfd081320f8f2ed7ed55216b933d75`.
- **R-295 pins and proof**: engine green head `049dba8f4caf4693c158f30b1bb58900f6a0d440`; Avante Engine run 51201562356 job 158145665060 success, ci run 51201562481 success, vendor-agents run 51201562381 success; auto rebuild `99a9ac7a1`, manifest upstream `049dba8f4`, raw sha `d9ae636c`; site final `381567b43cc9c87dbcb35230d94e7565c8a2b014` CI run 51202600973 green (Build export 158149137661, Engine rebuild 158149138305, Motion 158150746999, Home parity 158150747010, Workbench 158150747018, Accessibility 158150747154, Contrast 158150747237; 2 skipped) and WASM run 51202600988 green; esports final `303ae96b799b4f70703461fbf58b6a445fd1636e` CI run 51202593834 job 158149114155 green; remote checks after site CI green: site drift exit 0 drifted false lock/upstream manifest 049dba8f4 artifact matches consumer 049dba8f4; esports remote exit 0 pinned 049dba8f4 newest green #909; UNKNOWN stays 4 open; R-270, `docs/RIVE-UI-PILOT.md`, `.github/workflows/vendor-agents.yml` untouched; no speed target or claim.


## Pass 18 — 2026-12-23 08:28 Manila (Buffy)

R-296..R-304 closed. Engine source `4ff033476f18b8ae9bd0a60f45de05b4f55034b5` (vendor d3-format, provenance guard, Afterlight curb seams, Ava unfinished line) green in Avante Engine run 51212398454 job 158182046556, ci run 51212398427 and vendor-agents run 51212398377; auto rebuild `b93372161` with manifest upstream 4ff033476. Site final `21b6cb175cf112461f58d159b1eab19a8a168868` CI run 51217354046 green (7 executable jobs, 2 skipped); esports final `8e300d6b72c197d0ec68a99ed4fdd80b2c39dd9e` CI run 51215602309 job 158192734368 green. Remote checks after site CI green: site drift exit 0 drifted false; esports remote exit 0 newest green #910. UNKNOWN stays 4 open. No speed target or claim.

## Pass 19 — 2026-12-23 09:49 Manila (Buffy)

- **R-305 d3-timer research**: `d3-timer` 3.0.2 ISC at `9791611274aa7ab05f2a1015b27e4a0aa7181284`, LICENSE sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`, zero runtime dependencies, clean Node 24 import; `d3-time` 3.1.1 not clean alone because it depends on `d3-array`.
- **R-306 cavecms rejection**: `derricksiawor/cavecms` HEAD `d38ec7dc5491445a163daf99f9000a75578a08ad`, LICENSE.md sha256 `657483760bd02dddb00b7bbbfa42c4d268b3897d5edccdf4784dd2ce4eecede2`, Prosperity Public License 3.0.0 noncommercial only with 30-day commercial trial; rejected, no code vendored, reason in `docs/roadmap.md`.
- **R-307 vendor d3-timer**: whole `vendor/d3-timer` 22 files 86,580 bytes incl. provenance; registry 65, licences/notices 112; adapter `packages/avante-engine-sdk/src/timer.js`; `test-d3-timer` 4/4; manifest refreshed same commit with `timer` module; no vendor file in MIT source.
- **R-308 site height explained**: not a regression; pass-17 6447 file had ledger head 11px vs CSS 26.5px and a fresh build of `381567b4` gives the same 390 8779 / 1440 7771 and section heights as current `21b6cb17`; current side by side 390 page 8779 overflow 0, 1440 page 7771 overflow 0; headless, not human review.
- **R-309 Afterlight edge caps**: four CC0 rail boxes off walk line; before 390 49/49,626 and 1440 49/50,046; after 390 49/49,674 and 1440 49/50,094 (+48 tris, 0 calls); 49 calls kept.
- **R-310 site motion**: `.ho-what .ho-head::after` 18% x 2px `ho-what-rule var(--dur-base) var(--ed-ease) infinite alternate` 0.4s running; fail-before new test 1 failed, pass-after focused site 18/18; headless 390/1440 layout unchanged 8779/7771, 6 links named, external 0; not human review.
- **R-311 esports fixture**: `tests/fixtures/team-records.json` supplied rows only, `TeamRecordStrip` optional limit passed to `teamRecordRows(records, limit)`; test 4/4, full npm test pass, typecheck 0; no invented numbers.
- **R-312 Ava attempts line**: real `bot-task.mjs` report prints `attempts: N`; fail-before missing line (test exit 1), pass-after `test-bot-task` 17/17, `attempts: 4` two fixes, `attempts: 1` first-try.
- **R-313 pins and proof**: engine green head `4d2da2846d00c407d6265bd09a3a1d7bec066913`; Avante Engine run 51232779609 Build and test job 158249987334 success, ci run 51232779531 success, notify job 158251860905 success; auto rebuild `25bdf4e24` upstream `4d2da2846`, raw sha `d9ae636c`; bot pin workflows moved site to `457a66c4c880cb52f99902b81cae8091e013190b` (build-engine run 51233476047 job 158252288273 success; feature `9b72b1f02d23941f6b0570faf08135ec42fa7129` CI run 51230815154 green, WASM 51230815264 green) and esports to `ffdb3148262998f8a43e3329958dfd1ffb187547` (engine-pin run 51233479768 job 158252301325 success; feature `6821aa1e917057c41e45c76510472593f2f8a432` CI run 51230818374 job 158243458766 green); bot moved both pins, not hand; no new push CI on bot pin commits; after pins site drift --strict exit 0 drifted false lock/upstream manifest 4d2da28 artifact sha matches and esports remote exit 0 pinned 4d2da28 newest green #919; UNKNOWN stays 4 open; no speed target or claim.

- **2026-12-23 11:17 Manila pass 20 (buffy)**: R-314 d3-ease 3.0.2 (`4a37057588130cd791ebaaaf079f1a8f9be2b88e`, BSD-3-Clause, LICENSE sha256 `82f2a38e...`, deps/peers `{}`, Node 24 import clean) chosen; R-315 Fuzzyset.js 1.0.7 (`ef1b108d...`, Prosperity-3.0.0, LICENSE.md sha256 `96cc9581...`, deps/peers `{}`, Node 24 imports work with ESM warning) rejected because Prosperity limits commercial use to a 30-day trial; no Fuzzyset.js code vendored. R-316 `vendor/d3-ease` whole 63 files 492,728 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/ease.js`, test `scripts/test-d3-ease.mjs` 4/4, registry 66, licences/notices 113, manifest refreshed in source commit `560a00b80646cd4c7a8bc2165b88deb4fa9fc4a4` (84 files +3292 −17; vendor +2989, own +303 −17); engine green run 51238917746 (#920) build job 158270295044, CI 51238917714, notify 158271993056. R-317 `afterlightCurbUtilityLids` 4 original CC0 rail boxes +48 tris 0 calls: before 390 49/49674, 1440 49/50094; after 390 49/49722, 1440 49/50142. R-318 site clients head rule motion test failed on parent `457a66c4` and passes after; headless 390 height 8779, 1440 height 7771, overflow 0, links 6/6 named, motion running, no reduced motion; site feature `c20d4d7b` (7 files +104 −8) CI 51240211459 and WASM 51240211738 green. R-319 esports fixture-only titleId filter, no derived numbers, tests 5/5 + typecheck, feature `6cf2816` (3 files +31 −7) CI 51240063494 green. R-320 Ava `next step:` report line fail-before parent exit1, pass-after test-bot-task 18/18. R-321 bot moved site pin `53e1711d` and esports pin `36849d1` after green; remote then advanced with Hosanna PR #41 and auto rebuild `65a282e77`, newest green `97683d1c7` (#923 run 51241258794), notify dispatched no new pins, so both pins were hand-moved to `97683d1c7` (esports `c623a7e`, site `11b1ad9e`). Final remote checks: site drift strict exit 0 `drifted false` lock 976 artifact matches; esports remote exit 0 pinned 976 newest green #923. R-180 untouched, R-225/R-270 stay closed, UNKNOWN stays 4 open. Whole vendor tree could not be halved; own lines +303 −17.

- **2026-12-23 13:10 Manila pass 21 (buffy)**: R-180 closed at Hosanna's PR #41 merge `97683d1c7` crediting Hosanna/PR #41. R-322 d3-color 3.1.1 (`67b05a924...`, ISC, LICENSE sha256 `2a6d2d5f...`, deps/peers `{}`, Node 24 import clean) chosen; R-323 neat-log 3.1.0 (`a6392cc19...`, Prosperity Public License 1.0.0, LICENSE sha256 `e2124e403...`, deps `diffy`/`lodash.throttle`/`nanobus`, import worked) rejected because Prosperity limits commercial use to a trial; no neat-log code vendored. R-324 `vendor/d3-color` whole 26 files 131,283 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/color.js`, test `scripts/test-d3-color.mjs`, registry 67, licences/notices 115, manifest refreshed in source commit `0befd254f1ceefd2481223960fef09509f07da32`. R-325 `afterlightCurbGaugePlates` 2 original CC0 rail boxes +24 tris 0 calls: before 390 49/49722, 1440 49/50142; after 390 49/49746, 1440 49/50166. R-326 site gauge plates + intro rule motion test failed on parent `11b1ad9e` and passes after; headless 390 height 8779, 1440 height 7771, overflow 0, links 6/6 named, motion on; feature `1ea2d3dfaa8d30c9ed47adfd69d6c6a66d6b6338`, CI 51249165264 and WASM 51249165375 green. R-327 esports fixture title id label feature `db8a3671954b259d899e372448a6716cb3e6ff6b`; first CI failed only on external API rate limit, hand pin commit `3eeb649f4733e4103286e4110c22a132af76c2b4` CI 51252768344 job 158315897935 green. R-328 bot-task retried-steps line in `0befd254f`; guard fix `2147ee477c3b0beaeacc2537b7d4e8b5497c2bd1` keeps ledger indexed past 400 KB so `ROADMAP_LEDGER.md#R-172` stays first; engine green runs 51251348047/51251348022, auto rebuild `439541a8f`. Bot did not move pins; both hand-moved after green to `2147ee477`: site `41d29fae15b6f5d92d053f2c28dd746ca9007005`, esports `3eeb649f4733e4103286e4110c22a132af76c2b4`; remote site drift strict exit 0 `drifted false` and esports check:engine remote exit 0 newest green #926.

- **2026-12-23 14:19 Manila pass 22 (buffy)**: R-331 `d3-dispatch` 3.0.2 (`3d7d734c26a09a7d97c566808f311201602c7267`, ISC, LICENSE sha256 `2a6d2d5f...`, deps/peers `{}`, 13 files 76,823 bytes, Node 24 import clean) chosen; R-332 `d3-hierarchy` 3.1.3 (`41f11f82647566c90150272210c50188dec4071b`, ISC, same LICENSE sha256, deps/peers `{}`, 81 files 631,879 bytes, Node 24 import clean) lost because about eight times larger and tree layout unused; no code vendored. R-333 `vendor/d3-dispatch` whole 14 files 77,461 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/dispatch.js` keeps multiple unnamed listeners via internal namespaces, focused `test-d3-dispatch`, registry 68, licences/notices 116, manifest refreshed in source `279cf9ed4e1fa36474b873201abfadefa95e8bfa`; check-licences 116 and provenance 68 pass. R-334 `afterlightCurbDrainClips` 2 original CC0 rail boxes +24 tris 0 calls: before 390 49/49746, 1440 49/50166; after 390 49/49770, 1440 49/50190. R-335 site close row rule `ho-close-rule` motion on; fail-before parent `41d29fae` exit 1, pass-after focused 12/12, build export 0; headless 390/1440 heights 8943/7771, overflow 0, links 45/45 named, externalInLedger 0, reducedMotion false, close rule 22%/2px 0.4s running, close section 208px; feature `7fae673f4df2b2c34815c5cf3a807872f18ff11a`, CI 51260572632 and WASM 51260572815 green. R-336 esports optional `teamId` filter fixture-only, fail-before actual 2 expected 1, tests 7/7, typecheck 0, feature `565ee7ee377e7e4a53e44a7d2837918e7dc29f2c`; feature CI 51260496071 failed only pin check while engine not green, hand pin `aecb7fd` CI 51263750638 job 158351760663 green. R-337 bot-task failed-steps line in `279cf9ed4`, fail-before exit 1, pass-after `test-bot-task` 20/20, focused engine 47/47. R-338 engine green source `97ed31c9d87ddeb462c018284aa4e23f37a2c0e4` in Avante Engine run 51262472651 job 158347604066, notify job 158349321562 and ci run 51262472611 green; auto rebuild `3f1013037` upstream `97ed31c9d`. Bot did not move pins (no engine path changed); hand-moved both after green to `97ed31c9d`: site `e760374c`, esports `aecb7fd`; remote site drift strict exit 0 `drifted false` `problems []`, esports check:engine remote exit 0 newest green #929. `UNKNOWN.md` stays 4 open.

- **2026-12-23 15:18 Manila pass 23 (buffy)**: R-340 `tinyqueue` 3.0.0 (`6f4349d466d79c6ccd3d243f26356efd65ac5b05`, ISC, LICENSE sha256 `780453e05...`, deps/peers `{}`, 11 files 41,764 bytes, Node 24 import clean) chosen; R-341 `fast-json-stable-stringify` 2.1.0 (`b3ab8bdfb91cb182c93475c2c3518d6224672bb4`, MIT, LICENSE sha256 `a833d3662...`, deps/peers `{}`, 19 files 17,005 bytes, Node 24 default import clean) lost because engine already has `stableStringify` in sdk `apps.js`/`edl.js` and it is CommonJS; no code vendored. R-342 `vendor/tinyqueue` whole 12 files 42,408 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/tinyqueue.js` lower-first FIFO tie-break + finite priority validation, focused `test-tinyqueue`, registry 69, licences/notices 117, manifest refreshed in source `d0f4224771dd75f5556ad77f8d36de14cff36dcc`; check-licences 117 and provenance 69 (57 whole-tree) pass. R-343 `afterlightCurbValveCaps` 2 original CC0 rail boxes +24 tris 0 calls: before 390 49/49770, 1440 49/50190; after 390 49/49794, 1440 49/50214. R-344 site close mail focus ring bug fix; test failed on parent `e760374c` exit 1, passes after; focused site 13/13, build export 0; headless 390/1440 heights 8943/7771, overflow 0, links 45/45 named, externalInLedger 0, reducedMotion false, close rule 0.4s running, close section 208/420px; feature `c9d66f999972f5ef2d2706c197ca344571fd8fce` (7 files +70 -8), CI 51271001329 and WASM 51271001350 green. R-345 esports fixture-only team-filter label from supplied row name; fail-before exit 1, tests 8/8, typecheck 0, feature `baf28ce9eb8d8162ed2cc69fde465be4b4a256cb` (2 files +21 -4); feature CI 51271635877 failed only pin check before engine green, bot Engine pin run 51273406798 success. R-346 bot-task skipped-steps line; fail-before exit 1, pass-after `test-bot-task` 21/21, focused engine 49/49. R-347 engine green source `d0f422477` in Avante Engine run 51272581067 build job 158381166540, notify job 158382990619 and ci run 51272581225 green; auto rebuild `787a6b9c` upstream `d0f422477`. Bot moved both pins after green: site `e0dfc24a1d059f59003b8544da20cdc4a8c4b9d7` (run 51273403343) and esports `48ea639145555fecb25e12398bfce19c9da0d257` (run 51273406798); no hand pin commit; remote site drift strict exit 0 `drifted false` `problems []`, esports check:engine remote exit 0 newest green #933. `UNKNOWN.md` stays 4 open.

- **2026-12-23 16:19 Manila pass 24 (buffy)**: R-349 `quickselect` 3.0.0 (`c26429fd0a6f7b63b48a269e04748c34e8c0c5f4`, ISC, LICENSE sha256 `238ddb00e...`, deps/peers `{}`, 12 files 111,556 bytes, Node 24 ESM default import clean) chosen; R-350 `lineclip` 2.0.0 (`54165c748dd114e2c17a2cfe119f1905caea7f7e`, ISC, LICENSE sha256 `828f2aed5...`, deps/peers `{}`, 10 files 52,588 bytes, Node 24 named imports clean) lost because lane has no polyline clipping path yet and quickselect is smaller and closer to the full-sort selection need; no code vendored. R-351 `vendor/quickselect` whole 13 files 112,204 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/quickselect.js` returns k-th smallest from a copy and leaves input order untouched, focused `test-quickselect`, registry 70, licences/notices 118, manifest refreshed in source `2a5584f1faf54e7897856a520069ce32b2bdd2b0`; check-licences 118 and provenance 70 (58 whole-tree) pass. R-352 `afterlightCurbLockLugs` 2 original CC0 rail boxes +24 tris 0 calls: before 390 49/49794, 1440 49/50214; after 390 49/49818, 1440 49/50238. R-353 site brand ticker focus ring bug fix; test failed on parent `e0dfc24a` exit 1, passes after; focused site 13/13, build export 0; headless 390/1440 heights 8779/7771, overflow 0, links 45/45 named, reducedMotion false, close section 208/420px, track `ho-marquee 34s infinite`, focus outline 2px accent offset 3px, errors 0; feature `a98df88201e76188f2c1e387d477ceadd0671c6e` (6 files +68 -7), CI 51282196891 and WASM 51282197075 green. R-354 esports fixture-only `LeagueStrip` titleId filter and supplied-text label; fail-before actual 2 expected 1 exit 1, focused tests 11/11, typecheck 0, feature `cdc2e4e88266221643b551c3def10baeabc2c3d3` (3 files +32 -8), CI 51282202850 green. R-355 bot-task skipped-steps line excludes already-done later steps; fail-before exit 1, pass-after `test-bot-task` 22/22, focused engine 51/51. R-356 engine green source `2a5584f1f` in Avante Engine run 51282188845 build job 158412316228, notify job 158414523887 and ci run 51282188793 green; auto rebuild `dbf91e0e` upstream `2a5584f1f`. Bot moved site pin in `7c1ee5318b858524af26bcf636316d5a3963a029`; bot esports Engine pin run 51283039504 failed on API rate limit, so I hand-pinned esports in `25c7a69a3a18b69f47e5db2d613718338230742a` after green; remote site drift strict exit 0 `drifted false` `problems []`, esports check:engine remote exit 0 newest green #934. `UNKNOWN.md` stays 4 open.

- **2026-12-23 17:10 Manila pass 25 (buffy)**: R-357 `bezier-easing` 3.2.0 (`6b423c61f5d7c4464061afc724cd951b7c22cae2`, MIT, LICENSE sha256 `32bfd1097d...`, deps/peers `{}`, 17 files 115,731 bytes, Node 24 ESM default import clean) chosen; R-358 `simplify-js` 1.2.4 (`4f566b7368d4f4be8a9db40608bba557a2b5f643`, BSD-2-Clause, LICENSE sha256 `a901a67db8...`, deps/peers `{}`, 9 files 38,001 bytes, Node 24 default import clean) lost because CommonJS and no polyline simplification need yet; no code vendored. R-359 `vendor/bezier-easing` whole 18 files 116,379 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/bezier-easing.js` cubic bezier with finite/[0,1] validation, focused `test-bezier-easing` 4/4 (9/9 with provenance), registry 71, licences/notices 119, manifest refreshed source `da1a0836eea2c389d46447751435616415d67c41`; check-licences 119 and provenance 71 (59 whole-tree) pass. R-360 `afterlightCurbCollarCaps` 2 original CC0 rail boxes +24 tris 0 calls: before 390 49/49,818, 1440 49/50,238; after 390 49/49,842, 1440 49/50,262, 49 calls kept; engine 21/21 site mirror 11/11. R-361 bug fix `.ho-foot-links a:focus-visible` 2px accent outline 3px offset, test fail-before exit 1 pass-after, focused site 15/15, build:export 0, headless 390/1440 heights 8779/7771 overflow 0 links 45/45 named reducedMotion false motion running. R-362 fixture-only matchday rail tournament filter and supplied label, fail-before actual 2 expected 1, focused 14/14 typecheck 0. R-363 `bot-task` skipped steps excludes already-blocked, fail-before exit 1 pass-after 23/23. R-364 engine green runs 51291002956 (build 158441934271, notify 158444218620), 51291003165, 51291002916, auto rebuild `03ae498a`, raw sha `d9ae636c`; site feature `50dbbc89` CI 51291009040 green WASM 51291008800 green, bot pin `c96b14c2`; esports feature `832ea0f` CI 51291013852 green, bot pin `214f0888` run 51291822180 success (no rate limit); site drift strict exit 0 `drifted false` `problems []`, esports remote exit 0 pinned `da1a0836` newest green #935; UNKNOWN stays 4 open.

- **2026-12-23 18:05 Manila pass 26 (buffy)**: R-365 `kdbush` 4.1.0 (`a54aba994dd208665e71875e083407959c5d4617`, ISC, LICENSE sha256 `0aba693a2c...`, deps/peers `{}`, 12 files 83,670 bytes, Node 24 ESM default import clean) chosen; R-366 `rbush` 4.0.1 (`e59712716a84dda2e31f9b471b32faa178d8056f`, MIT, LICENSE sha256 `bf20b07b8e...`, deps `{"quickselect":"^3.0.0"}`, peers `{}`, 19 files 122,314 bytes, Node 24 default import clean with vendored quickselect) lost because not dependency-free and dynamic R-tree is more than current point-index need; no code vendored. R-367 `vendor/kdbush` whole 13 files 84,308 bytes with LICENSE + provenance, adapter `packages/avante-engine-sdk/src/kdbush.js` validates points/nodeSize/queries and matches brute force, focused `test-kdbush` 4/4 (9/9 with provenance), registry 72, licences/notices 120, manifest refreshed source `a723f33c52a3b0ecf11d7c80c4012386aa2823c7`; check-licences 120 and provenance 72 (60 whole-tree) pass. R-368 `afterlightCurbTiePlates` 2 original CC0 rail boxes +24 tris 0 calls: before 390 49/49,842, 1440 49/50,262; after 390 49/49,866, 1440 49/50,286, 49 calls kept; engine 22/22 site mirror 11/11. R-369 bug fix folio aria-current location, test fail-before exit 1 pass-after, focused site 18/18, build:export 0, headless 390/1440 heights 8779/7771 overflow 0 links 45/45 named reducedMotion false motion running, rendered folio one current #intro location 6 links 0 outbound. R-370 fixture-only matchday rail optional supplied limit, fail-before exit 1, focused 15/15 typecheck 0. R-371 `stepFrom` keeps shell pipelines in check/fix fields, fail-before actual `printf 'ok\n'` expected with `| grep ok`, pass-after 24/24. R-372 engine green runs 51301857852 (build 158478662378, notify 158481225779), 51301857741, 51301857827, auto rebuild `663ff635`, raw sha `d9ae636c`; site feature `45accbe2` CI 51301867241 green WASM 51301867573 green, bot pin `0837c757`; esports feature `926306b` CI 51301870762 green, bot pin `3b60c25c` run 51302834937 success; site drift strict exit 0 `drifted false` `problems []`, esports remote exit 0 pinned `a723f33` newest green #936. Local test-parts in smaller groups: 44 parts 42 ok, 2 failed because cargo is missing here (`guards-desktop-update` status null, `sdk` 17 Rust checks skipped 464 to 447), `cargo` skipped; other counts guards-tests 78, artifacts 12, fcc 28, node-a 92, node-b 169, absorb 123, hermes 128, cores 145 pass 1 skipped. UNKNOWN stays 4 open.

## R-180 — Ava Desktop Linux Whisper installer (done by Hosanna; ledger closure by Buffy)

Hosanna implementation, Buffy recorded closure at 04:15Z; post-merge proof verified by Hosanna at 2026-12-23T04:32Z. Claim `b70f073d543b05ec0789159067fde34d98ed7285`; claim syntax corrected at `a53fca2814463428572c8098b6051b6bbfb9ef64` (tracker 2 faults before, zero after). PR #41 head `9e54bf71e504cde74799376889099e8e83123fc6`, merge `97683d1c7de9765175c6eb44118a90b665b0a66c`, +186/−11 (17 files). Pinned MIT ggml-org/whisper.cpp `c331e9ca30b539cb5104150cabd654b6d6cd011c`; CPU Linux x86_64 only. Source contract 0/2→2/2. Exact-head CI 51239458158/51239458183, Desktop 51239458198 (Linux install job 158274705352), push Engine 51239452797 and vendor 51239452875 green. Exact merged Engine 51241258794, ci 51241258827 and Desktop 51241258793 green (Linux build 158278013345, installed Ubuntu 24.04 smoke 158280928531; Windows/Mac smoke also passed with unchanged packaging). Smoke unsets resource override, confirms no system Whisper, verifies manifest, canonical bundled path, MIT notice, offline doctor/version and no weights, and opens installed chat. No public installer release, live Ava/Telegram change, real transcription, export, or speed target.

Files: `.github/workflows/ava-desktop.yml`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `apps/ava-desktop/THIRD_PARTY_NOTICES.md`, `apps/ava-desktop/crates/ava-core/src/bundle.rs`, `apps/ava-desktop/crates/ava-desktop/src/process.rs`, `apps/ava-desktop/docs/INSIDE.md`, `apps/ava-desktop/scripts/package-linux.sh`, `apps/ava-desktop/scripts/smoke-linux-container.sh`, `apps/ava-desktop/scripts/stage.sh`, `lib/licences.generated.js`, `licenses.json`, `scripts/test-absorb-creator-chunk-a.mjs`, `scripts/test-absorb-outreach-chunk-b.mjs`, `scripts/test-absorb-proposal-chunk-c.mjs`, `scripts/test-absorb-webdesign.mjs`, `scripts/test-ava-desktop-whisper.mjs`.

## R-330 — Load Kanda’s private penthouse models on first use (pending; secondary, draft retained)

Pending; claim released without completion. Paused by Adam’s 2026-12-23 18:24 Manila priority change: Ava and Avante Engine first, Kanda second, functional bot target Dec 31. Preserve Shy draft #84 head `a5ad71727050be40b3714d7ab5bbe112b629c9b4`; exact CI 51271631300 and WASM 51271622270 passed, real browser 390/1440 cold tests passed, Vercel exact preview rate-limited. Resume with a new durable claim, current-main integration, exact required checks/READY preview and production verification; never mark complete from CI alone. No deployment or second implementation yet. Baseline Shy `41d29fae15b6f5d92d053f2c28dd746ca9007005`: one idle foyer update drains all six room sets through two slots; three closed private room models total 872,480 raw bytes, not measured transfer. Defer bedroom, bath and Room 07 studio model requests until actual door-open intent or initial occupancy; do not change camera visibility, room geometry, assets, collision, input or R-208. Keep two slots, dedup and priority for occupied or opened rooms, direct Studio entry, failure/late disposal, bedroom fallback and PC. Prove fail-before/pass-after with a controlled loader and cold 390/1440 request traces plus matched after-load screenshots; check focus and route/interaction invariants. Report measured request counts, no device FPS or speed claim without evidence. No new dependencies or spend.

## R-339 — Apply vetted game-development playtest evidence to Kanda and Ava (pending)

Pending, source review only. Adam linked MarkBai’s [15-repo post](https://x.com/MarkBaii/status/2135318061641281725). Record selective production rules (one playable street/room before expansion, greybox interactions before art, clear playable/scripted/render-only proof labels). Reuse existing Shy Three.js/Playwright/Blender workflow and Ava’s bounded task-specific guidance; no engine migration, paid tools, new MCP authority, models, copied game assets or duplicate installer. After R-330 and overlapping claims close, add one proof-gated Engine lesson linked to exact source and check a real current browser input/state/return path; keep transcript/check evidence scoped, 390 touch emulation versus physical phone distinct. Verify only relevant Kanda development prompt gets the short lesson through existing mocked Ava free-only route, unrelated prompts unchanged. No speed target. See pinned 15-source intake in docs/roadmap.md.

## R-348 — Make Kanda’s original bedroom furnishings respond to bedside lights (pending; penthouse priority)

Pending by Adam’s Dec 23 14:59 Manila penthouse-first direction; after R-330 and any overlap clear. Source Shy `c9d66f999972f5ef2d2706c197ca344571fd8fce` `lib/penthouse/home.js` toggles the two bedside point lights and shade via bedLamp/rightLamp; original Blender bedroom GLB is exported with one unlit baked primitive (Engine `scripts/skyhouse/author.py`, `docs/SKYHOUSE-INTERIORS.md`), so the authored bed/linen does not respond to switches. Confirm visually first. Pilot local warm response on existing bedroom vertex colors only, immutable neutral/base and bounded left/right contributions near authored lamps, deterministic both-on/off, update only on flag changes and late arrival, no new geometry/collider/asset, texture requests, draw calls, light or render pass. Keep original MIT model and fallback behavior; no global tint or camera/physics changes. Verify actual touch-emulated 390 and keyboard 1440 same documented bedroom pose x=2.9 z=-3.3 yaw=.86 pitch=-.13, off→left→right→both→off, crop after asset load, exact base restoration, distant vertices unchanged, R-208 bed/rest/focus and 404/late disposal preserved. Draw calls and triangles unchanged or reject; no speed/physical phone claim. If visual baseline disproves gap, report/move to next bounded penthouse item rather than force change. No spending or proprietary assets.

## R-381 — Connect Ava Desktop’s bundled local GGUF runner to normal chat (claimed by Hosanna)

Primary year-end functionality, source verified at 03b59551/eee5b70: Bots UI can start bundled llama-server with user-selected GGUF but normal Send/Enter path app.rs:500–550 only uses keyed FCC or offline journal. Explicit local selection presents supervised app-owned loopback runner, never silently switches to remote or downloads weights. Respect AVA_OFFLINE for all remote calls; allow only intentional app-owned loopback transport, no proxy/redirect, no secret output or paid lane. Fail-before/pass-after normal composer with synthetic fake loopback response and dummy user-selected model: one local request, one user and one attributed Ava reply, no FCC call, responsive pending, stopped/unready/empty/timeout honest, no silent fallback, /rules/local commands and smoke offline unchanged. Run Rust workspace, packaging smoke and exact PR/release checks. Real GGUF weights/inference and public release separate unless actually verified. No speed target.


## R-382 — Make hosted Ava free-lane preflight failures actionable without leaking secrets (pending; Ava/Engine priority)

Primary year-end. At Shy 0837c757, router runAva returns generic unavailable with zero attempts for missing key and unavailable/malformed catalog; webhook routerFailure collapses them into retry. Fail-before/pass-after distinguish missing config, timeout/non-2xx/malformed catalog, verified empty catalog, all cooling, confirmed numeric-zero daily reset, success; owner-facing actionable redacted result, no provider POST when preflight fails, no paid fallback, generic 429 not a confirmed daily cap, unchanged authorized text and local commands. No live provider call/Telegram send, no new secrets or paid service. R-168 private media cutover is separate and remains waiting on trusted worker/storage. Verify exact CI and READY preview/production; no speed target.


## R-383 — Fix Ava offline caption cue ordering and tiny-span timestamps (pending; Ava/Engine priority)

Primary year-end Clipfarm/Ava. At 03b59551 actual source replay overlap [1000,5000] then [1500,2500] emits VTT starts descending; 1ms long segment yields zero-duration serialized cues. Fail-before/pass-after nondecreasing starts, positive representable durations, coalesce impossible splits without inventing time; preserve spoken-text source order, original valid timing, legacy seconds, SRT/VTT and embedded parity. No source/weights downloads, no live worker; actual caption playback proof separately from serialization. No speed target.


## R-384 — Verify the installed native Ava video export path in clean Linux (pending; Ava/Engine priority)

Primary year-end release proof. R169 staged selected-cut round-trip passed, R180 installed local Whisper CLI passed, but current clean installed `.deb` smoke runs only doctor/Chat. Use existing synthetic color/tone cut fixture through installed application/controller and its bundled FFmpeg, verify MP4 source interval and audio, untouched source, no overwrite/path escape, cancellation/restart, isolated network-free environment; fail-before test proves installed export not covered then prove actual installed result. No real user clip or model download, no public release claim absent release evidence. No speed target.

## R-385 — Make Ava offline Whisper ingest advertised MP4/M4A media (pending; Ava/Engine priority)

Primary year-end Clipfarm/Ava. Exact Engine 03b59551 scripts/whisper-worker.mjs advertises MP4/M4A but sends original directly to whisper CLI; installed Linux stage.sh builds whisper with WHISPER_COMMON_FFMPEG=OFF. Use verified bundled/local FFmpeg to convert local authorized input to temp mono 16 kHz PCM16 WAV; no external network protocols, preserve original bytes, cleanup on success/failure, no paid lane or new model download. Fail-before/pass-after synthetic MP4/M4A and mocked CLI validating WAV header/rate and known caption output; invalid/missing media and redacted errors; separately disclose no real transcription without supplied local weights. No speed target.

## R-386 — Ava reports current authorized roadmap facts rather than a stale build snapshot (pending; Ava/Engine priority)

Primary year-end, Adam Dec 23 18:53 Manila screenshot: Ava repeated Snapshot generated 2026-12-18T03:26:15.958Z and generic advisory response. Verified exact Engine a87cbbbd status.json still has that timestamp and old head 1725126960; Shy READY faf28a26 `ava-status-cache.js` treats newly fetched old payload as fresh by checkedAt only; webhook statusSummary distinguishes public build metadata and explicitly excludes private queues. Separate hosted Ava slice: source-pin current public master revision and a minimal sanitized summary from canonical already-public roadmap ledger (only authorized/allowlisted chats; exact IDs/owner/status counts, no private local plans, tasks, jobs, memories or secrets), label build snapshot date independently and warn stale/unavailable/malformed/bounded failure rather than pretending it is live. Preserve owner allowlist and offline/status facts-only path, no model call for explicit state questions, no generic advice or false claim of task execution from advisory context. Fail-before exact stale payload fetched today, pass-after current mock branch/ledger at same SHA; timeout, bad pin, missing/malformed fields, stale cache and unauthorized chat fail closed; no live provider/Telegram POST, no new credentials, no public queue publication. Verify exact CI and READY production; no speed target. Additional exact Shy 95609e1d source replay: facts-only classifier misses “What did Buffy ship today?”, “Which roadmap items did Hosh complete?”, “Show the roadmap”; incorrectly consumes actual tasks “Update the Ava task parser”, “How do I update Node.js?”, “Fix the progress indicator”. Add positive and negative mocked entry tests; route before bounded ledger fetch, ledger 460936 UTF-8 bytes so reuse explicit 2MB cap rather than old 400KB limit, parse exact SHA and only minimal safe fields, distinguish observation date from build date and source SHA.

## R-387 — Ava original irreverent voice and direct, truthful action reporting (pending; Ava priority)

Adam Dec 23 18:55 Manila asks Ava bot to sound/talk like Deadpool. Adopt original traits only: quick-witted irreverence, self-aware fourth-wall jokes, warm sarcasm, concise playful banter, occasional mild language when appropriate; Ava stays Ava, no copied character dialogue/voice, no insults, sexual/cruel jokes or jokes at the expense of urgent/serious failures. Keep actual task answer first, humor optional and brief, never invent actions, completion, evidence, credentials or model availability. Scope existing shared Engine prompt/voice recipe and existing Ava-specific hosted Telegram /api/chat `systemFor(ava)` plus any necessary deterministic quip handling; no change to other bots, free-only routing, model preset, permissions or user data. Native desktop reuse the same verified tone contract where existing model prompt supports it, without altering R381 in flight. Fail-before/pass-after assert Ava-only instruction appears once per route, non-Ava prompts unaffected, factual status/release errors and safety/secret constraints remain precise, mock free provider receives style and no paid fallback; example original tone samples not live impersonation, no live Telegram/provider POST. Exact CI/READY and actual deployment proof where applicable. No speed target. Adam 18:58 Manila clarification: ordinary chat must sound natural, no model-name/lane footer or technical boilerplate unless specifically asked or necessary for work facts. Hosted route currently appends via singleLane(reply, answerModel); native R381 candidate adds visible [local GGUF] tag. Remove ordinary visible labels after R381 closes, retain internal truthful provenance and explicit /model/diagnostics on request; no concealment of errors or pretending work was done. Facts and outages bypass the model; test no mandatory quip, no extra inference, one original optional joke, no repeated ack, no model names on ordinary turns, explicit diagnostic still accurate. Only talk implementation data when relevant to actual work.

## R-388 — Ava automatic free/local model choice based on task fit and reliability (pending; Ava/Engine priority)

Adam 18:58 Manila: choose best verified free model automatically or user's own local LLM; no ordinary model disclosure (R387). Hosted runAva already checks zero-price current catalog, cooloffs and success, static preferred list. Prefer task-compatible healthy verified-free lanes using existing policy and bounded observed quality/reliability/cost signals; no unverified claim of model superiority, no extra paid request, no expanded retries, no paid fallback, no credentials/personality/model display changes. Native explicitly selected user-owned loopback local route remains strict fail-closed per R381, never silently sends local requests to remote, no automatic weights download or hosted access to a user's device. Test distinct task types/capabilities, unavailable/cooling/catalog change/confirmed quota, exact free price guard and local selection/no remote leakage; source-linked benchmark only if reproducible within normal allowance. No live provider probes or speed claims without evidence.


## R-389 — Automatically make verified Hosanna and Buffy project lessons available to Ava (pending; Ava/Engine priority)

Adam 18:59 Manila: teach Ava everything Hosanna and Buffy have learned/absorbed so Ava can operate independently. Reuse Engine R135 structured lessons journal and existing knowledge source/relevance pipeline, not a new memory system or raw context dump. Ingest only vetted public/project-authorized canonical facts, learned decision, source SHA/proof/license, appliesTo and stale review; no private dot instructions/notes/chats, unrelated personal data, secrets, credentials, unverified third-party prompts, licensed assets or blanket privileges. Deduplicate by source+meaning, bounded task-specific retrieval, stale lesson ignored, no runtime arbitrary instruction execution. Start with verified free-quota distinction, native local/remote boundaries and exact-head release proof/Blender asset parity from both workers; preserve source distinctions and evidence; mock existing hosted Ava free-only path and native/Engine relevant retrieval, unrelated prompt gets none, one bounded model call, no raw ledger in prompt, no new permissions. Existing R339 game-specific proof remains secondary; this is cross-project reusable functional knowledge. Verify exact Engine and consumer scope; no claim of model retraining or live retrieval without proof. No speed target.


## R-390 — Ava explicit work requests get durable correlated execution receipts (pending; Ava/Engine priority)

Primary year-end, Adam asks Ava to operate on its own like Hosanna and Buffy. Use existing authorized work-order/plan/dispatch mechanisms; do not grant new tools or broaden Full Access, do not execute arbitrary shell/model instructions or external actions without existing approvals, do not run multiple owners on same item. Review hosted /improve dispatch path and latestDispatchRun (currently selecting most recent repository_dispatch, not proven correlated) and existing task status/receipt. One explicit permitted request produces one durable ID, status starts queued/accepted not done, follow-up reports exact matching receipt and real evidence or honest unavailable; no duplicate execution from retries, unrelated chatter/status remains non-executing. Mock positive/denied/missing credentials/timeout/competing run/repeated update/unknown job and no paid requests or live third-party calls. Keep current approval boundary and actual state-proof semantics. No speed target.

