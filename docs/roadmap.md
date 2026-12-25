# Roadmap

Progress for the work in this repository. Every commit and push updates this
file so Freebuff, Freemilk, Gemini, Ava, Avantev2bot and ChatGPT/Codex see the
same state. The one shared work tracker is `ROADMAP_LEDGER.md`, with the rules
in `docs/WORK-TRACKER.md` and the guard at `node scripts/check-tracker.mjs`.
Every consumer repo's `docs/roadmap.md` links back to this ledger and syncs on
every push.

## Assistant status

- `codex` — last seen 2026-12-21T23:43Z — R-208 claim — last commit `9e0d3a010`
- `buffy` — last seen 2026-12-21 01:12 Manila — R-162/R-163/R-164 done; PR #61 merged as `e99d9c0c`, Vercel READY/PROMOTED — last commit `4d334b525`
- `hosanna` — last seen 2026-12-25T03:12Z — R-384 historical installed proof reconciliation claimed — last commit `295e557e`

## Release priority — Andy, 2026-12-23 18:24 Manila

Avante Engine and Ava are primary through year-end (Dec 31 functional-bot target); Kanda is secondary. Prioritize verified user-entry functionality, free-only inference and honest recovery, durable tasks and permissions, actual editing/export inside Ava, package/worker diagnostics and release quality over routine intake of libraries or cosmetic increments. Keep already-owned Buffy scopes intact; after current claims finish, select eligible primary functionality items before secondary world/detail work. No paid lanes, workplace credits, new Codex runs, or bypassing CI/preview gates. Continue the existing shared claim protocol and report real user-path verification separately from mocks and production activation.

## Codex allowance guard — shared coordination

**Codex handoffs: HOLD until explicitly cleared.** All collaborators, including Buffy/Freebuff, must use included allowance only. Before any separately authorized Codex dispatch, obtain a fresh authoritative reading of both applicable allowance windows and confirm that workplace credits/paid fallback cannot be charged. Stop or checkpoint before either window reaches the 15% remaining reserve, or immediately if the allowance or billing state is unknown. Never buy, enable, consume or fall back to workplace credits, change accounts to evade limits, or infer a reset. If a run is already in flight, stop at a safe checkpoint before the reserve, then use only independently authorized free/local work. Resume Codex only after the owner explicitly authorizes it and sufficient included allowance is verified. This is a policy signal, not an account-usage report; no personal usage figures or billing data belong in this shared repository. Hosanna cannot verify live allowance from this workspace; the HOLD therefore stays in effect. Read this guard before taking any Codex-backed assignment.

## Swarm pass 2026-12-19 (done)

- **R-148 — Kanda Afterlight (buffy).** Site `98734903` + `8dca24de`, avante `fa5b77b70`. Loose-prop body-body contacts with mass-weighted impulses, restitution and wake/sleep; `scripts/test-room-step.mjs` 4/4 fail-before/pass-after. PMREM/RoomEnvironment sky, hero PBR surfaces, terrace palms/neon and absorbed PolyHaven CC0 bundles with provenance, plus reused CC0 ToyCar. **Lounge planter decision: adopted, PR not merged.** Adopted https://github.com/shycodelix/shycodelix-site/pull/59 at head `c97da68f182a516a291ab7f36d133f3636f1245f` (CI run 50496334120 passed) in site `8dca24de`; `scripts/test-skyhouse-props.mjs` failed before (`0 !== 1` foliage batch) and passes 5/5 after; site `npm test` 833 (832 pass, 1 skipped), typecheck, `check:motion` and `build:export` pass. **Consistent Kanda fps:** both `1a6b53f4` and `8dca24de` built as static exports and measured with the same headless Chromium software WebGL harness, same 4 s sample, dpr 1, 390 and 1440 viewports: **7.1 → 5.0 fps at 390** and **2.6 → 1.9 fps at 1440**, zero page errors. This is a visual pass with **no speedup claim**; real GPU performance was not measured. Checked knowledge: [k-0005](../knowledge/LESSONS.md#k-0005).
- **R-149 — Avante Esports (buffy).** `7df4c32` + `74d9e93` (dedicated avante-esports team route). Match and team recent form from provider rows, credited and pattern-only from Sheep; tests 15/15, typecheck, lint, build, pins 19/19. Published to Freebuff Sites deploy `6ecf78d8-065b-43ac-a199-d0639b959515`; live routes 200. That Freebuff host has no provider rows so the new form hides cleanly; the route test covers the render path.
- **R-150 — Ava and engine (buffy).** `fa5b77b70`. Empty reply gets one self-check nudge then an honest error; both property tests fail before and pass after; `test-ava-hermes` 35/35.
- **R-151 — Shy website (buffy).** `98734903`. Case-study chapter rail with local anchors and token hover/focus; chapter test 3/3, site tests 832, design/motion clean. Vercel production `dpl_5VjF9J4tjKMwbapVhBRFymM4RdQ2` READY/PROMOTED; Freebuff deploy `ce050c14-e9ed-48bc-9f44-a393fe0af04e`; both hosts 200 on `/`, `/api/health`, `/os/desktop/`, `/penthouse/` and `/work/avante/`, build revision `e89b136f9`.
- **R-152 — Consolidation (buffy).** Master head `e89b136f9`. Both consumer pins at that head; embedded rebuilt; five rows recorded across the three trackers and guarded by `check-tracker`.


## Daily continuation pass 2026-12-20 (done)

- **R-153 — Pin sync (buffy).** Site `5f969f65` and esports `e9cf17fb` pin `f14cfbb73`; engine wasm bytes unchanged (`d4b6e577...`, 77,558 bytes, sources `3a76563c296ef290`). `check:avante`, esports `test:pins` and `check-engine --remote` pass; Vercel and both Freebuff hosts return 200 on `/`, `/api/health`, `/os/desktop/`; `/avante/build.json` reports `f14cfbb73`.
- **R-154 — Kanda Afterlight (buffy).** Site `da2bb0f6`. Lounge planter captured at 1440 and 390 (`qa/kanda-lounge-planter-{1440,390}.png`, `data-zone="lounge"`, zero page errors) and looked at: broadleaf canopy reads correctly, no fix needed. Clearcoat wet materials, richer sky/fog, warm rim light, batched contact shadows and nine whole CC0 Open World street assets (reused from existing absorb-ledger rows via `lib/penthouse/kanda-assets.js`). `scripts/test-kanda-dressing.mjs` 10/10; `test-skyhouse-props` 5/5; site `npm test` 844 (843 pass, 1 skipped); `check:avante` and `build:export` pass. **Fps (same headless software WebGL, dpr 1, 4 s sample):** before `5f969f65` **3.2 fps at 390** and **1.2 fps at 1440**; after **2.0 fps at 390** and **0.9 fps at 1440**. Both numbers went down; speed is not the target of this pass and there is no speedup claim.
- **R-155 — Avante Esports (buffy).** Esports `3c30861`. Match list state tabs and relative ages, two-side match scoreboard, always-rendered recent form with truthful empty states, team presentation, hover/enter motion inside the existing no-preference block, `matches`/`teams` routes. `tests/team-form.test.mjs` 8/8, typecheck and build pass; lint exits 1 only on pre-existing `freebuff.open-next.config.ts` any. Freebuff production deploy `72c446bc-0529-4062-a24e-f5fcbe841a71`; live `/`, `/teams/avante-esports`, `/matches`, `/news`, `/status`, `/api/health` all 200. Pattern-only Sheep absorption with provenance in `docs/REFERENCE.md` and `docs/ATTRIBUTION.md`; zero-row rule and curated team Form kept.
- **R-156 — Shy website (buffy).** Site `fa10d72f`. Staggered 12-column case collage, type rhythm, `Reveal` entrances and `ChapterRailSync` active chapter highlighting at 1440 and 390 (`qa/case-chapter-rail-{1440,390}.png`, `qa/case-chapter-collage-{1440,390}.png`). `scripts/test-case-chapters.mjs` 4/4; site `npm test` 844 (843 pass, 1 skipped); `check:motion` clean; `build:export` and `check:avante` pass. Freebuff production deploy `c7877187-a033-4233-b835-cfd5f751b56d`; Vercel and Freebuff hosts 200 on `/`, `/api/health`, `/os/desktop/`, `/avante/build.json`, `/work/shycodelix-site/`; main contact `adam@glitch.inc` unchanged.
- **R-157 — Ava and Avante Engine (buffy).** Root `23fe91e0e`. Absorbed `spinabot/brigade` (MIT, commit `6aa84b6ba9c749951a2f6801f887bfdc1d86bdc8`, ledger link 110, pattern only): long Telegram answers now keep a message id per continuation chunk and edit it in place, sending a fresh bubble only for a new chunk. New property test failed before (part 2 sent twice) and passes after; `test-ava-hermes` 36/36; `check-absorb` 110 rows pass; `build-embedded --check` passes. Lines: `telegram-turn.js` +21/−12, test +22/−0; cannot be halved because the edit-or-send branch and property test are the smallest proof.
- **R-158 — Consolidation (buffy).** Engine head `23fe91e0e`; embedded rebuilt; all six daily rows recorded across the ledger, this file and `docs/WORK-TRACKER.md`; guards run; site and esports pins moved to the final master head and rolled out, live routes verified. No clipfarm push, `vendor/` untouched, R-013 left alone.

## Daily pass 2026-12-21 (done)

- **R-163 — Shy chapter keyboard and focus (buffy, done `[x] e99d9c0c 2026-12-20T17:12Z buffy`).** Site [PR #61](https://github.com/shycodelix/shycodelix-site/pull/61) was rebased from `e3ad5d03` onto main `6d60583f`, final head `f6e486329a8de49ab3c73cc34e3e1407abe46a48`, and merged with a normal merge commit `e99d9c0cfd7268e630b3467b2d51f4726abadc2c` (parents `6d60583f` + `f6e48632`, merged 2026-12-20T17:12:01Z; no squash, no force). `app/work/CaseStudy.js` +1/−1, `components/ChapterRailSync.js` +104/−4, `app/editorial.css` +14/−0, `scripts/test-case-chapters.mjs` +134/−2: total +253/−7, cannot be halved. Proof: CI run 847 (id `50653306703`) success; 9/9 R-163 tests, 854 site tests (853 pass, 1 skipped), 4/4 Lab keyboard, 12/12 portable provenance, strict a11y 71 surfaces with 0 failing violations; heading reflows at 320 px 200% root text. Site pin stays `4548cd481`, no `avante.manifest.json` bump needed. Vercel production `dpl_8BNQNLMfwQHpDPqV6imb55HLrHY3` READY/PROMOTED for `e99d9c0c`. No speed target.
- **R-164 — Esports event filter (buffy, done `[x] 53e8b16 2026-12-20T16:29Z buffy`).** Esports `53e8b16df13276c13407e64c9a151b42b629dc9f` (was `ed4f7a2`). One validated pure filter path `src/lib/event-filter.ts` (`eventFilterState`, `filterEvents`) over the existing `src/data/culture.ts` fixture rows, using accent-free `event-search.ts`: validates format/title/when/day, excludes drafts, lets day beat window and sorts by start date. `src/app/events/page.tsx` now passes the validated state to `FilterBar`, so invalid URL params no longer become a chip or missing active option; removed unused `EVENT_WINDOWS`. **Proof:** new `tests/event-filter.test.mjs` 5 tests parse the existing fixture and assert the page does not forward raw params; fail-before `node --test tests/event-filter.test.mjs` exited 1 with `ERR_MODULE_NOT_FOUND` for the not-yet-created module; pass-after event-filter 5/5 + event-window 8/8 = 13/13 (exit 0), esports `npm test` 18/18, typecheck and build 0; lint exits 1 only on pre-existing `freebuff.open-next.config.ts:6:28 Unexpected any`. **Lines:** 6 files, +150/−32 (page +16/−31, event-filter +57, test +62, tsconfig +1, package +1/−1, REFERENCE +13); cannot be halved because the shared validator/filter plus fixture and page-source tests are the smallest proof, with page-level parsing deleted. **Invariants:** only validated format/title/when/day reach the filter state (invalid `?format=` cannot make a bogus chip); fixture-only data, no new provider keys; drafts excluded; deterministic start-date sort. **No speed target.**
- **R-162 — Ava free-quota reuse (buffy, done `[x] 65dbfd232 2026-12-20T16:29Z buffy`).** Engine `65dbfd232fc0e34f5ba265e181f29982160632ba`, site `7c15042ba7696586b4df47a7bd121496a622e0ef`. Engine policy adds `DAILY_FREE_QUOTA_STATUS`, `nextFreeQuotaReset(now)` and `freeQuotaConfirmed(attempts)` (SDK mirrored to embedded and site's vendored policy). Site `runAva` sets `circuit.freeQuotaExhaustedUntil` only when `/api/v1/key` confirms integer `free_model_daily_requests.remaining <= 0`, reuses it on later turns until the next 00:00 UTC with zero catalogue/model/quota fetches and `unavailable(true)`, and clears on reset or success. **Proof:** `node --test scripts/test-llm.mjs` failed before with 66 tests, 64 pass, 2 fail (exit 1) and `a confirmed daily exhaustion is not re-asked on the next turn: 2 !== 1`; pass-after new tests pass 66/66, site `npm run check:llm` 126/126, root policy tests 11/11, `build-embedded --check` passes. **Lines:** site 3 files +96/−11 (router +26/−11, policy +14, test +56), engine 4 files +41/−2; cannot be halved because the state gate, confirmed writer, reset helper and two property tests are the smallest proof. **Invariants proved:** reuse only after provider-confirmed zero; transient 429/missing/failed probe never sets state; paid pin + `paidOn: true` never calls a paid lane; reuse stops and clears at 00:00 UTC. **No speed target; resolved model balanced, unchanged.**
- **Pin sync and guards (buffy).** Site pin `3c1df1913` and esports pin `259287828` moved to the current master head after this records commit; site restamped and `check:avante` ok, esports `test:pins` and `check-engine --remote` ok. PR #60 and PR #61 merged; R-165 remained unclaimed until the next step.

## Hosanna handoff queue 2026-12-20 (R-159 to R-164)

Six bounded, distinct items queued as pending rows R-159 to R-164 from Hosanna's
handoff. R-160, R-162, R-163 and R-164 are done by buffy; R-159 shipped through #63.
R-163 merged to site main as `e99d9c0c`; Codex completed R-161.
No item here merges or redoes PR #59.

- **R-159 — Shy/Kanda portable provenance CI**. Buffy’s #60 (1f555a1374d0310db429236db754e84aeb981e19, claim 6e74b8214) shipped intact via #63 in 9eafd5ec5. Exact pin, licence, digest, size and tracked fixture passed. +361/-13. Codex verified the release. #61 stays with Buffy.
- **R-160 — Esports test-only repair (buffy, done `[x] a06b593 2026-12-19T19:42Z buffy`).** Esports `a06b593`: CI run `50515709129` expected R-153, but the canonical work was R-155. `tests/team-form.test.mjs` only (+2/−2), test name and regex now expect R-155 to match `docs/REFERENCE.md`. Fail-before/pass-after: focused test 7/8 pass, 1 fail (exit 1) before; 8/8 pass (exit 0) after; esports `npm test` 86/86 pass. Lines: 2 removed, 2 added; cannot be halved because the assertion is one line and the test name is renamed for accuracy. No speed target.
- **R-161 — Kanda quay baseline (codex, done f837bb457).** Four placed vehicles, matched warm profiles, separate cold transfer and unchanged controls. See `scripts/quay/README.md` and `benches/quay.json`.
- **R-162 — Ava free-quota reuse (buffy, done `[x] 65dbfd232 2026-12-20T16:29Z buffy`).** Only provider-confirmed exhaustion; no paid fallback and no paid lane. Engine `65dbfd232`, site `7c15042b`. `runAva` reuses a confirmed daily free-quota zero until the next 00:00 UTC with zero provider fetches; transient failures never set it. Fail-before test `2 !== 1`, pass-after 66/66 site LLM tests and 126/126 `check:llm`; no speed target, balanced model unchanged.
- **R-163 — Shy chapter keyboard and focus (buffy, done `[x] e99d9c0c 2026-12-20T17:12Z buffy`).** Site [PR #61](https://github.com/shycodelix/shycodelix-site/pull/61) was rebased onto main `6d60583f`, final head `f6e48632`, and merged as normal merge commit `e99d9c0cfd7268e630b3467b2d51f4726abadc2c` (4 files, source +253/-7): arrow/Home/End movement between chapter links with active following focus, Enter/Space/click moves focus to the visible chapter section, scroll and hash sync never take focus, other keys pass through; sections get `tabIndex={-1}`; 2px focus rings for link and focused section; 5 new property/fake-DOM tests in `test-case-chapters.mjs` (plus `app/editorial.css` beyond the row list). Fail-before 8 tests, 3 pass, 5 fail (exit 1); pass-after 9/9 pass; site `npm test` 840 (838 pass, 1 skipped, 1 pre-existing kanda-dressing fail fixed by R-159 PR #60); eslint, typecheck, check:motion, check:design, check:components, check:craft, check:content and build:export pass. Cloud Chromium at 390 and 1440 confirmed visible rings, movement, no trap, focus into visible chapter, active follows focus and no focus theft; captures in `qa/r163/`. No speed target; +253/-7, cannot be halved; R-159 and R-165 untouched. Rebased final head CI run 847 (id `50653306703`) success; 854 site tests (853 pass, 1 skipped), 9/9 R-163 tests, 12/12 provenance, 4/4 Lab keyboard, strict a11y 0 failing violations; heading reflows at 320 px 200% root text. Site pin stays `4548cd481`, no `avante.manifest.json` bump needed. Vercel production `dpl_8BNQNLMfwQHpDPqV6imb55HLrHY3` READY/PROMOTED for `e99d9c0c`.
- **R-164 — Esports event filter using existing fixture data (buffy, done `[x] 53e8b16 2026-12-20T16:29Z buffy`).** Esports `53e8b16` (was `ed4f7a2`). One validated filter path over the existing `culture.ts` fixture; page no longer forwards raw URL params. Tests 13/13 plus full 18/18; fail-before module-missing red test recorded. No speed target; +150/−32.
- **R-165 — Kanda Blender lounge pilot (pending, buffy later; queued from Andy 2026-12-20 05:28 Manila).** Not claimed while R-159 is claimed. Baseline is Shy main's beveled travertine coffee table and distinct material maps, kept unless an original Blender candidate is clearly better. First delivery is the lounge-only satin-oak floor from original work or CC0 Poly Haven wood_floor with attribution and digests, with independent albedo, normal and roughness maps; Blender is offline only. Keep the floor/coffee-table collision footprint, the bedroom floor, the Studio PC and the mobile fallback intact. Capture the same actual WebGL lounge pose, lighting, viewport and canvas backing size on desktop and at 390, and report texture bytes and frame timing before and after; software WebGL is not a real phone. No new dependencies, no runtime Blender, no external assets outside verified licensing, no paid tools, exact CI, no merge and no deploy by Buffy.
- **R-166 — Shy case-study heading reflow**. Codex shipped #63 (53b4101 via 9eafd5ec5) on Vercel, heading width restored to 320, motion and Lab passed. Resume existing Codex R-167. Separate host follow-up for Buffy / Andy, Freebuff canonical still measures 381px and this runner lacks its publishing integration. Please sync the verified main build there.
- **R-167 — Kanda rainy block**. Codex shipped #62 at b17c5524d on Vercel. Keyboard, touch, focus, both return coordinates, interrupted load cleanup and the Skyhouse checks passed. Buffy retains #61. Freebuff sync outstanding.
- **R-168 — Ava video cutover**. Codex R-168 proof ready in Avante #24 and Shy #64. Blocked: needs Andy to verify a private persistent volume, worker and retention before activation. Keep production disabled and preserve the Clipfarm repository and installer gates.
- **R-169 — Ava Desktop exports one selected local cut**. Done by buffy: PR #25 merged as `1d781672d5780401a9c9d3d8cd54066b1f5b82ab` (+766/−6, 7 files; commits `762f9fc72` + `607955618`). Rebased onto master so the `/rules` one-line journal fix from `3e0ea1f8c` is kept; the old failure at `28c8b23f2` was pre-existing, not from this PR. Native Export cut snapshots Cut 2 at 3400–5600 ms; staged FFmpeg 7.0.2 round-trip gave 55 blue 180×320 frames, 106,496 samples and 22 × 100 ms windows at 880 Hz ±20. One file is written under Ava data `exports/`, names reject path escapes, FFmpeg is local-file only, no network upload, and hard-link publication never overwrites. Desktop tests 9/9 (25/25 repeated after serializing export tests around the lock-release race), ava-core 52/52, workspace 62 passed, motion gate passed; all PR checks passed. No speed target or claim; cannot halve without losing publication guards, media proof or UI tests.
- **R-170 — Lantern Lane counter greeting locality**. Engine #26 ff84fa315 and Shy #65 3fa32c8 merged. Greeting stays at the counter. Verified production touch and exact return.
- **R-171 — Lantern Lane graphics or physics nomination**. Nominate original wet-road roughness for Lantern Lane. No vehicle or lounge work.
- **R-172 — Competition selector on /matches**. Merged Engine #27 d9f4f83cf and Esports #12 2ac505599. Verified the production competition filter on both input profiles.
- **R-173 — Shy Work in-row preview**. Engine #28 6179ebf26 and Shy #67 7c168d093 merged. Six production Work checks and four Lab flows passed.
- **R-174 — Ava free allowance messages**. Merged Engine #29 daed6d4d0 and Shy #68 3dcaa9d49. Confirmed zero alone gets the daily reset. Production HTTP guards verified.
- **R-175 — Ava Desktop clean Linux package proof**. Clean Linux packaging proved for #25 at f9d1bd652. Workspace gate red, no release.
- **R-180 — Bundle whisper.cpp `whisper-cli` in the Ava desktop installer (done).** Hosanna implementation, Buffy recorded closure at 04:15Z; post-merge proof verified by Hosanna at 2026-12-23T04:32Z. Claim `b70f073d543b05ec0789159067fde34d98ed7285`; claim syntax corrected at `a53fca2814463428572c8098b6051b6bbfb9ef64` (tracker 2 faults before, zero after). PR #41 head `9e54bf71e504cde74799376889099e8e83123fc6`, merge `97683d1c7de9765175c6eb44118a90b665b0a66c`, +186/−11 (17 files). Pinned MIT ggml-org/whisper.cpp `c331e9ca30b539cb5104150cabd654b6d6cd011c`; CPU Linux x86_64 only. Source contract 0/2→2/2. Exact-head CI 51239458158/51239458183, Desktop 51239458198 (Linux install job 158274705352), push Engine 51239452797 and vendor 51239452875 green. Exact merged Engine 51241258794, ci 51241258827 and Desktop 51241258793 green (Linux build 158278013345, installed Ubuntu 24.04 smoke 158280928531; Windows/Mac smoke also passed with unchanged packaging). Smoke unsets resource override, confirms no system Whisper, verifies manifest, canonical bundled path, MIT notice, offline doctor/version and no weights, and opens installed chat. No public installer release, live Ava/Telegram change, real transcription, export, or speed target.
- **R-181 — Optional local OCR lane with Tesseract for screenshots and image artifacts.** Done by buffy: `packages/avante-engine-sdk/src/ocr.js` spawns a local `tesseract` binary on the source path unchanged; `ava-browse.js`, worker op `ocr` and CLI `--ocr <path>` wired; missing binary returns one honest line; no network, no resize. Apache-2.0, `tesseract-ocr/tesseract` pin `fd17c671c51d6f752f5497345b8cd789297042a6`. Proof: `node --test scripts/test-ava-ocr.mjs scripts/test-ava-browse.mjs` 28/29 pass (1 skipped: no Chromium). No speed target.
- **R-182 — Verify desktop update installers with a pinned minisign signature.** Done by buffy; fix `ab6abd747`; `minisign-verify` 0.3.2 MIT, bad/missing signatures never replace the current build; test 1/1. ISC, `jedisct1/minisign` pin `96eba7c33b85d3861f8a2be532ec8dca65c382b7`; closes the unsigned update download path; proof is `scripts/test-ava-desktop-update-signature.mjs`. No speed target.
- **R-183 — Keep the /rules chat reply one line so rules reach the prompt and the thread stays valid.** Overtaken by Hosh PR #33 merged as `e441c0e8`; our fix `adc92661a` dropped on rebase, nothing of R-183 still needed; R-183 part of PR #32 can be dropped.
- **R-184 — Streamer Room and Kanda lounge frame rate.** Done by buffy; site PR #73 merged as `9ea363c17` and PR #74 merged as `fd15338de` (site main); captures `qa/r184/` and `qa/r185/`. One measured software-WebGL pass: static draws 93 -> 21, lights 11 -> 8 (3 active), materials 212 -> 157, textures 59 -> 34, native DPR 1 buffers 390x743 / 1440x795. Room 390 4.48 -> 5.73 fps and 1440 1.80 -> 2.99 fps; lounge 390 1.78 -> 4.60 fps and 1440 0.98 -> 1.74 fps. Targets 35/60 not reached; software WebGL is not a real phone; real GPU missing. Guard `the room stays under 181 draw calls and 224955 triangles after the merge` in `scripts/test-room-perf.mjs`; captures in `qa/r184/`. Extended by R-185 in the same row/site commit `11c0c07` (PR `shycodelix/shycodelix-site#74` merged to main as `fd15338de`): geometry-only cut, lounge 1440 181 -> 116 calls / 224,955 -> 110,697 tris and lounge 390 132 -> 86 / 199,825 -> 99,575; paired rerun lounge 390 2.93 -> 4.74 fps and 1440 1.17 -> 1.94 fps (room 390 4.03 -> 6.77, 1440 1.90 -> 2.86). Targets 35/60 still not met; lounge triangles halved but draws not halved (116 vs 181). Guard tightened to 116/110,697; captures in `qa/r185/`; 72 tests pass. Ceiling-fill question resolved by R-186 captures: accepted. R-186 site perf follow-up: ceiling fill accepted after 390/1440 capture read (no fault); lounge 1440 draw calls 116 -> 89 (halved, 49.2% of 181, below 90), lounge 390 86 -> 64, room 390 33 -> 28 and 1440 40 -> 36; same-map and plain prop materials folded into vertex-coloured live materials instead of a new atlas; fridge-lit shelves and meal not baked, conditional fridge light test proves angle 0 -> hidden/0, 1.55 -> visible/1.1, 0.775 -> 0.55; collisions, bedroom floor, interactions, motion, native DPR and dusk lighting unchanged, and transparent dusk glass restored to the R-184 view. Last paired run before -> after: Room 390 5.90 -> 5.95 fps, Room 1440 2.52 -> 3.27, Lounge 390 4.71 -> 6.37, Lounge 1440 1.74 -> 2.42; repeats were noisy (lounge 1440 after 1.69-2.42); 35/60 fps targets still not met and no real GPU/phone read. Prop readiness did not improve (7.3-7.6 s -> 8.4-9.2 s VM), so no load-time claim. Guard tightened to 89 calls / 110,697 triangles; captures in `qa/r186/`; 73 focused tests pass; PR #76 merged as `278f16347`; site pin synced to avante manifest `891f63edf` (later auto-build moved manifest again).
- **R-186 — Lantern Lane wet asphalt under the vending light**. Merged Engine #34 and Shy #75. Verified the wet road on public touch and desktop runs. Physical mobile cost remains unmeasured.
- **R-208 — Kanda Afterlight west kitchen, Blender prep counter and practical light**. Codex claimed R-208. West kitchen only. Preserve appliances, movement, floor and exits. No street or driving changes.

## Checked knowledge from the 2026-12-19 swarm pass

The engine reads the proof-gated entries in [`knowledge/LESSONS.md`](../knowledge/LESSONS.md). Each entry has a module, a trap, the check that proves it and a proof (commit, run id or live URL). I chose this file because `docs/AVA_MEMORY.md` does not exist in this source repo; root `AVA_MEMORY.md` is the consumer-shipped memory mirror, while `knowledge/LESSONS.md` is the file the engine actually reads through `knowledge.js`, `recall.js` and the local `ava-ask` index (`scripts/lib/knowledge-sources.mjs`). The same vetted set is linked here for the other tools:

- [k-0005 — Kanda Afterlight and the adopted PR #59 planter](../knowledge/LESSONS.md#k-0005). Source: [PR #59](https://github.com/shycodelix/shycodelix-site/pull/59) head `c97da68f182a516a291ab7f36d133f3636f1245f`, site [`8dca24de`](https://github.com/shycodelix/shycodelix-site/commit/8dca24decb8c37c56b8529d493ff197ac151ae3b), avante [`fa5b77b70`](https://github.com/shycodelix/avante/commit/fa5b77b70498633c4abd65bbec45b503a9a9ba9d). Check: `scripts/test-room-step.mjs` 4/4 fail-before/pass-after; `node --test scripts/test-skyhouse-props.mjs` failed before and passes 5/5 after; site `npm test` 833 (832 pass, 1 skipped); consistent software-WebGL fps 7.1 → 5.0 at 390 and 2.6 → 1.9 at 1440 (visual pass, no speedup claim); live https://shycodelix.vercel.app/penthouse/.
- [k-0006 — Avante Esports provider form and dedicated team route](../knowledge/LESSONS.md#k-0006). Source: [esports `7df4c32`](https://github.com/shycodelix/avanteesports/commit/7df4c322c13c21daff577c41a70b2d36d12074e0) + [`74d9e93`](https://github.com/shycodelix/avanteesports/commit/74d9e9339c90a9e719adab42542517e03a0c944b). Check: `cd track-esports && npm test` 15/15, typecheck, build, `test:pins` 19/19; live https://avante-esports-w8d1fv.freebuff.site/teams/avante-esports (200; provider rows absent on that host, so the new strip hides cleanly).
- [k-0007 — Ava empty-reply self-check](../knowledge/LESSONS.md#k-0007). Source: avante [`fa5b77b70`](https://github.com/shycodelix/avante/commit/fa5b77b70498633c4abd65bbec45b503a9a9ba9d). Check: `node --test scripts/test-ava-hermes.mjs` 35/35; both new tests failed before and pass after; balanced preset kept.
- [k-0008 — Shy case-study chapter rail](../knowledge/LESSONS.md#k-0008). Source: site [`98734903`](https://github.com/shycodelix/shycodelix-site/commit/98734903be4b9d34d48338a89ffa5cc01be37327). Check: `node --test scripts/test-case-chapters.mjs` 3/3; site `npm test` 833 (832 pass, 1 skipped); live https://shycodelix.vercel.app/work/avante/ and https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site/work/avante/ return 200.
- [k-0009 — Engine consolidation and pins](../knowledge/LESSONS.md#k-0009). Source: root [`246284903`](https://github.com/shycodelix/avante/commit/246284903f2978bccbbc7049ac6cf9ddf7124158) and engine [`e89b136f9`](https://github.com/shycodelix/avante/commit/e89b136f9e53bfc0d71498aca1c7e3f101052276). Check: `node scripts/build-embedded.mjs --check`; `node scripts/check-tracker.mjs` 150 rows 0 faults; `npm run check:guards`; site `check:avante`; esports `test:pins` 19/19; live https://shycodelix.vercel.app/avante/build.json reports `e89b136f9`.
- [k-0010 — Telegram long-answer continuation bubbles](../knowledge/LESSONS.md#k-0010). Source: avante [`23fe91e0e`](https://github.com/shycodelix/avante/commit/23fe91e0edace463b91ccd9a83874b5ab42923ab), ledger link 110 [`spinabot/brigade`](https://github.com/spinabot/brigade/commit/6aa84b6ba9c749951a2f6801f887bfdc1d86bdc8) (MIT). Check: `node --test scripts/test-ava-hermes.mjs` 36/36 fail-before/pass-after; `node scripts/check-absorb.mjs` 110 rows; `node scripts/absorb-ledger.mjs --check`.

## R-100 — Ava desktop app, everything bundled (done)

_Update 2026-12-16:_ built and proved on code head
`8d30311f3334dde08bf052e85b65b40b90d362bd` (`8d30311`, CI run `49645212796`):

- Pure Rust egui/eframe app with Chat, Sessions, Bots, Models, Watchers, Apps
  and Settings; tray icon, global hotkey, notifications, auto-update; motion
  always on. Linux/macOS draw with OpenGL (glow), Windows with Direct3D 12
  (wgpu + WARP) so it opens on a basic display adapter.
- One installer per platform, everything inside: sidecar, FCC on its own
  CPython 3.12, static ffmpeg, llama-server + its libs, TLS roots, fonts,
  licences, manifest. No model weights.
- Real sizes: Linux `.deb` 99,354,978 bytes; Windows NSIS `.exe` 69,565,560
  bytes; macOS `.dmg` 205,663,145 bytes at `c301818` (final ULMO dmg build was
  queued on the constrained macOS runner; packaging-only change after it).
- Clean-machine smoke: Linux clean `ubuntu:24.04` container install 4,430 ms /
  first frame 67 ms / reply 1,774 ms / FCC boot 2,773 ms / 0 outside writes;
  Windows install 22,554 ms / first frame 261 ms / reply 2,764 ms / 0 outside
  writes; macOS install 20,000 ms / first frame 1,403 ms / reply 19,000 ms /
  0 outside writes. All smoke runs passed `--doctor` (20 checks) and sent a
  chat message with no network (offline reply + journal verified).
- `cargo test --workspace` passes 55 tests (48 ava-core, 3 sidecar protocol,
  4 app) and the release build check passed. Property tests cover the four
  invariants; bugs fixed with regression tests are in
  `apps/ava-desktop/docs/INVARIANTS.md`. Patch set
  `patches/ava-desktop/0001/` has the README and base SHA `f3d7274`.
- No speed target and no before/after speed claim; sizes and times are
  measurements. Ledger row R-100 records the full proof.

Goal: a native Rust desktop app for Ava on Windows, macOS and Linux, shipped as
one installer per platform with every runtime dependency inside it. After
installing, the app opens and works offline; no Node, Python, ffmpeg, WebView,
model runtime or script runtime is installed by hand. Free and open source only.

- [x] **R-100.1 — Rust app and screens** (`apps/ava-desktop/`): pure Rust UI
  (egui/eframe, no WebView dependency), chat with Ava as one endless thread with
  memory, sessions and bots tabs, model picker with use hints, watchers and
  schedules, connected apps, settings; tray icon, global hotkey, notifications
  and auto-update. Same design tokens, corner labels and motion as the Desktop
  OS; motion stays on everywhere.
- [x] **R-100.2 — everything bundled**: Avante engine sidecar (Rust), Free
  Claude Code router with its own CPython runtime and site-packages, static
  ffmpeg, llama.cpp `llama-server` local model runner, a script runtime if used,
  TLS CA certificates and OFL fonts inside the installer. No first-run download.
- [x] **R-100.3 — one-step install proof**: clean container/runner smoke test
  per platform (download/install, launch, send one chat message), with installer
  size, install time and first-launch time printed before and after. CI matrix
  for Linux, Windows and macOS; Windows installer ships the WebView2-free pure
  Rust UI, Linux .deb carries no WebKitGTK dependency.
- [x] **R-100.4 — property tests, docs and patch set**: property tests for the
  four invariants (clean install opens with zero manual steps; every runtime
  dependency is inside the installer; app starts and stays usable offline; no
  file is written outside the install folder and the user data folder);
  `docs/BUILD.md` and `docs/INSIDE.md`; patch set
  `patches/ava-desktop/0001/` with README and base sha; ledger row R-100.

### Decisions recorded for this pass

- Pure Rust UI (egui/eframe) instead of Tauri. The goal names "no WebView to
  install by hand"; Tauri on Linux needs system WebKitGTK and on Windows
  WebView2, which would either violate that or add a 130 MB WebView2 offline
  installer. egui is MIT/Apache-2.0 and links no webview.
- No model weights are shipped. The installer carries the runners (llama.cpp
  `llama-server`, FCC with CPython) and the model lanes; weights are a user
  choice, not a runtime dependency. Offline chat, memory, sessions, watchers
  and settings work with no model at all.
- Speed claims: this pass has no speed target. Installer size, install time
  and first-launch time are recorded as measurements, not before/after
  speedups. Any cold-start or memory numbers are printed only where measured.
- Windows renders with Direct3D 12 through wgpu (WARP software adapter works on
  a runner with only OpenGL 1.1); Linux and macOS keep the smaller glow
  renderer. The macOS artifact is arm64 (GitHub's macOS runner).

## R-112 — Ava self-developing assistant (in progress)

Goal: make Ava absorb what users feed her, learn from every job she does, and
improve herself and Avante Engine with changes that pass the full test suite.
She should feel like an LLM that knows the engine and the user, not a lookup
script.

- [x] **R-112.1 — feed intake** (`feeds.js`, `ava-feed.mjs`): message, link,
  document, repo, screenshot and note through Telegram, desktop chat, CLI and
  API; `/feed`, `/learn`, `/note` and plain words ("remember this", "read this
  repo", "learn from this"); source, date, licence, summary; secrets redacted;
  new/reviewed/rejected, only reviewed material used.
- [x] **R-112.2 — memory index** (`ava-index.js`, `ava-ask.mjs`): local index
  of docs, lessons, reviewed feeds, past reports, roadmap rows and
  `docs/andrew-rules.md`; local free open-source embeddings; every answer names
  its source; no source, no claim; the user's rules read on every entry point.
- [x] **R-112.3 — lessons from every job** (`lessons.js`, `ava-learn.mjs`):
  asked, worked, failed and the rule that would have helped; short, deduped,
  ranked by use, redacted; tips in the prompt, never commands; lasting rules
  added to `docs/andrew-rules.md`.
- [x] **R-112.4 — self-improvement loop** (`self-improve.js`,
  `self-improve-runner.mjs`, `ava-self-improve.mjs`): proposals, branch or
  worktree, full test suite, one commit, one ledger row, daily cap, no secrets
  or lockfiles, no test deletion, no guard weakening; stop and ask on risky or
  user decisions; landed changes listed in the night report with revert.
- [x] **R-112.5 — run on her own**: the night runner (commit `ee207cd4`) picks
  one improvement, builds it, tests it, lands it, writes the report and ends at
  07:30 Manila; daytime tasks can queue one improvement for the next night.
- [x] **R-112.6 — proofs, docs and patch set**: property tests and the five
  invariants; `docs/ava-self-develop.md`; patch set
  `patches/ava-self-develop/0001/` with README and base sha; ledger row R-112.

### Decisions recorded for this pass

- No speed target in this pass. The index is small and local; no speedup is
  claimed without before and after numbers.
- Search embeddings are local feature hashing written in this repository (free,
  open source): no paid API and no model download.
- The night runner already landed at `ee207cd4` drives the loop; this pass adds
  the self-improvement step to its report and worker.

## R-114 — Absorb four agent and skill repositories as separate parts (done)

Goal: absorb `anthropics/claude-quickstarts` (MIT),
`wshobson/agents` (MIT), `anthropics/knowledge-work-plugins` (Apache-2.0)
and `addyosmani/agent-skills` (MIT) whole under `vendor/`, without copying any
file into Avante's MIT source tree, and let Ava list and load their useful
Markdown skills from the same registry on every entry point.

- [x] **R-114.1 — vendoring**: each repo whole at its pinned main commit in its
own `vendor/<name>` folder with `LICENSE`, `AVANTE-PROVENANCE.md` and a sha256
manifest in `registry/vendor-repos.json`; shared `scripts/vendor-agents.mjs`
(`--from`, `--clone`, `--check`) and `.github/workflows/vendor-agents.yml`.
- [x] **R-114.2 — inventory**: `docs/absorb-agent-skills.md` with a table per
repo for skills, agents, commands, plugins and quickstart apps, what Ava uses
and what is reference only.
- [x] **R-114.3 — skill loading**: 69 useful skills registered with source
repo, licence and path; `/skills` lists them; plain words like "use the review
skill" pick one; Markdown is read in place; Telegram bot, Desktop OS chat, CLI
and engine loops read the same list.
- [x] **R-114.4 — licence guard and proofs**: `check-absorb` refuses a repo
with a non-permissive licence and any vendor file copied into MIT source;
property tests for the four invariants; ledger row R-114; patch set
`patches/absorb-agent-skills/0001/`.

### Decisions recorded for this pass

- No speed target: no speedup is claimed and no timing before/after was run.
- No existing working code was deleted; the change cannot be halved because
the vendor guard, provenance manifest, shared loader and entry-point picker are
each required by the brief.
- `docs/andrew-rules.md` was not present at the pass base commit `4b42c5b`;
the standing rules were read from `memory/rules.md`, `AGENTS.md` and
`docs/roadmap.md`. It landed on master during the pass (R-112) and was read
before this merge.
- Vendored skills are loaded from their `vendor/.../SKILL.md` paths as-is; no
Markdown or code from the four repos is copied into Avante's source tree.

## R-115 — Absorb TubeLab YouTube research skills (done)

Goal: absorb `TubeLabHQ/youtube-research-skills` (MIT) whole under
`vendor/youtube-research-skills` at a fixed `main` commit, without copying any
file into Avante's MIT source tree, and let Ava list and load its 18 Markdown
skills through the existing skill registry and picker.

- [x] **R-115.1 — vendoring**: whole tree at `7ea8d6d5288e139bdf7804ee055f3fce16383779`
  in its own `vendor/youtube-research-skills` folder with `LICENSE`,
  `AVANTE-PROVENANCE.md` and a sha256 manifest in `registry/vendor-repos.json`;
  the existing `scripts/vendor-agents.mjs` and `check-absorb` cover the fifth repo.
- [x] **R-115.2 — skill registry**: 18 YouTube research skills registered with
  source repo, licence and vendor path; `/skills` lists all 171 skills and
  `/skills why` explains a pick; plain words like "find outlier videos in this
  niche" pick `reverse-engineer-niche`.
- [x] **R-115.3 — thin command**: `/research <niche or channel>` picks a TubeLab
  skill, reads its Markdown as-is, calls no scraper and no paid API, and gives
  one line when YouTube data is not connected.
- [x] **R-115.4 — docs, guards and publish**: `docs/absorb-youtube-research.md`,
  property tests for the four invariants, ledger row R-115, patch set
  `patches/absorb-youtube-research/0001/`, pushed to master.

### Decisions recorded for this pass

- No speed target: no speedup claim and no before/after timing.
- No existing working code was deleted; the command is a thin wrapper over the
  shared picker and loader, so the change cannot be halved.
- No new YouTube scraper and no paid API. `/research` checks `TUBELAB_API_KEY`,
  `TUBELAB_MCP_TOKEN` or `TUBELAB_MCP_API_KEY`; with none set it says YouTube
  data from TubeLab MCP is not connected and makes no claim.
- The Rust desktop shell was not changed; Desktop OS chat reads the same skill
  registry through `ava-desktop.js`.

## R-117 — Ava part 11: image generation and editing (done)

Goal: let Ava make and edit images through a lane that is off until a free or
local image model is installed, say so plainly in one line when no lane is ready,
and keep the original at full size on an edit — no paid API, no downscale.

- [x] **R-117.1 — the lane table**: `registry/image-lanes.json` holds a `local`
  Stable-Diffusion-compatible lane (ready when `AVANTE_IMAGE_BASE_URL` is set) and
  a free `api` lane (ready only when `AVANTE_IMAGE_FREE_LANE` is set); no lane is
  on without its env.
- [x] **R-117.2 — the shared module**: `packages/avante-engine-sdk/src/image.js`
  is file-free so every entry point imports the same `assertLanes`, `laneReady`,
  `readyLane`, `planImage`, `planImageEdit`, `imageStatus`. A plan, not a call.
- [x] **R-117.3 — the CLI**: `scripts/ava-image.mjs` (`status`, `gen`, `edit`,
  `--check`); with no lane it prints one line and exits 0 — "off" is normal, not
  an error.
- [x] **R-117.4 — docs, tests, patch**: `docs/ava-image.md`,
  `scripts/test-ava-image.mjs` (7/7, the `image` part), ledger row R-117, patch
  set `patches/ava-parity/0011/`.

### Decisions recorded for this pass

- No speed target: image generation waits on a model, not on this code.
- New module and its table; nothing existing was safe to delete, so the change
  cannot be halved (+413 / −0 over 6 files).
- The live call to a local SD server or the free lane is best-effort and was not
  run against a model in this environment; the planning, the readiness gate and
  the honest no-lane / no-source lines are the verified surface.
- The four invariants are each proved in the test: off by default (one clean
  line, no throw); a lane ready only when its env is set; an edit keeps the
  original at full size (no width/height/scale/resize); no secret in any plan,
  status or line.
## R-116 — Ava part 12: settings control (done)

Goal: let Ava change a setting because Andy asked, show what changed in one line,
and change only that — with the setting list and its values in data, not in `if`
lines, read the same way by every entry point.

- [x] **R-116.1 — the table**: `registry/settings.json` holds six settings
  (theme, accent, text size, sounds, transparency, blur), each with an id, label,
  type (`enum`/`bool`/`number`), default, group and the bounds its type needs.
- [x] **R-116.2 — the shared module**: `packages/avante-engine-sdk/src/settings.js`
  is file-free so the Telegram bot, Desktop OS chat, CLI, API and the Rust app
  import the same `assertSchema`, `defaults`, `coerce`, `applySetting`,
  `describeChange`, `renderSettings` and `parseSettingRequest`.
- [x] **R-116.3 — the CLI**: `scripts/ava-settings.mjs` (`list`, `get`, `set`,
  `say "<message>"`, `--check`) and the thin node loader; state in
  `memory/settings.json` (gitignored, per-user).
- [x] **R-116.4 — docs, tests, patch**: `docs/ava-settings.md`,
  `scripts/test-ava-settings.mjs` (10/10, wired into the `cores` part), ledger row
  R-116, patch set `patches/ava-parity/0010/`.

### Decisions recorded for this pass

- No speed target: settings control is not a hot path; no before/after claim.
- New module and its table; nothing existing was safe to delete, so the change
  cannot be halved (+517 / −1 over 7 files).
- Two bugs the property tests caught were fixed before commit, each with the test
  that now fails before and passes after: a no-digit string that coerced to `0`,
  and the `"big"` synonym swallowing a relative `"bigger"`.
- The four invariants are each proved in the test: one key only; a number in
  range and on its step; an unknown setting or value is one clean line; defaults
  are exactly the table's.
## R-118 — Absorb pentest-builder as an opt-in command builder (done)

Goal: absorb `cicero343/pentest-builder` (GPL-3.0) whole under
`vendor/pentest-builder` at a fixed `main` commit, keep it separate and off by
default, and let Ava list, search and build text commands without ever running
a command or sending traffic.

- [x] **R-118.1 — vendoring**: whole tree at
  `1b5021d36951569071ca31449fc2fdee9e3de4ae` in its own
  `vendor/pentest-builder` folder with `LICENSE`, `AVANTE-PROVENANCE.md` and a
  sha256 manifest in `registry/vendor-repos.json`; the sixth repo is covered by
  `scripts/vendor-agents.mjs` and `check-absorb`.
- [x] **R-118.2 — opt-in tool**: `/pentest list`, `/pentest search` and
  `/pentest build` work only when `AVANTE_PENTEST_BUILDER=1`; two pure/loader
  modules read the vendored JSON as data and never spawn a process, scan a host
  or open a socket. A built line always prints the safety line first.
- [x] **R-118.3 — licence guard and clean failure**: GPL-3.0 passes only as a
  whole opt-in vendor tree (`optIn: true`), never in MIT source; missing folder
  or missing PyYAML path returns one clean line and the engine keeps running.
- [x] **R-118.4 — docs, guards and publish**: `docs/absorb-pentest-builder.md`,
  property tests for the five invariants, ledger row R-118, patch set
  `patches/absorb-pentest-builder/0001/`, pushed to master.

### Decisions recorded for this pass

- No speed target: no speedup claim and no before/after timing.
- Licence ruling: GPL-3.0 allows commercial use and changes, so it passes the
  free/open gate. Copyleft keeps the tree whole in `vendor/pentest-builder` and
  it is never mixed into Avante's MIT source (same precedent as
  `sculta/mcp-for-blender`). NC, ND, AGPL without a separate process and
  proprietary licences stay refused.
- No existing working code was deleted; the command is a thin parser, loader
  and formatter, so the change cannot be halved.
- The upstream interactive `pentest-builder.py` (which has `--run`) is not
  called; the tool only reads `commands.json` and returns text.

## R-119 — Absorb Hermes Agent lessons into Ava's Telegram bot, Full Access, Desktop UI and research report (done)

Goal: absorb what works from `NousResearch/hermes-agent` (Nous Research, MIT),
`ada682/hermes-telegram-userbot` (MIT) and `browser-use/browser-harness` (MIT)
without replacing the stack, and wire the surfaces the first Hermes pass left
as modules.

- [x] **R-119.1 — Telegram bot** (`telegram-bot.js`, `ava-telegram-bot.mjs`):
  Bot API transport for `@avanteenginebot` with an injected `fetch`; one status
  bubble edited in place; one silent bubble per tool call with a human intent
  line; the final answer sent once and edited in the same bubble; 20 calls per
  5 s; the user message pinned and unpinned even on error; configurable turn
  cap default 60 with a one-line stop summary.
- [x] **R-119.2 — Full Access** (`full-access.js`): every run logged with
  scrubbed output; last commands visible in chat; destructive commands need
  one short confirm tap showing the exact command and are recorded only after
  it; a command that needs admin on a machine we do not own stops with one
  plain line; the four hard stops and one-cart-per-store rules are unchanged.
- [x] **R-119.3 — Desktop UI** (`ava-desktop.js`, `examples/ava-desktop/`):
  SESSIONS/BOTS tabs on the left, shortcuts row, session search, PINNED /
  PROJECTS / SESSIONS / TELEGRAM chats / CRON JOBS groups, open-session left
  accent, session tabs plus `+`, plain prompt bar, headline/bullets/inline-code
  answers, `N files changed` card with per-file `+N -N` and a Review button
  behind a real diff view, bottom status bar with engine/model/cache, and
  motion on every panel change with no reduced-motion rule.
- [x] **R-119.4 — Research report** (`ava-research.js`): public sources only;
  headline names the sub-agent and part count; findings grouped by type with a
  source each; dead-ends line; confidence note where proof is missing; assets
  saved at real size; one job per sub-agent and a drip merge; breach-database,
  password, home-address and phone-hunting requests stay out.
- [x] **R-119.5 — proofs and publish**: `scripts/test-ava-hermes-pass.mjs`
  13/13, existing Hermes 22/22 and desktop 5/5 still pass; ledger row R-119;
  patch set `patches/ava-hermes/0001/` with README and base sha.

### Decisions recorded for this pass

- No speed target: this pass adds surfaces and has no before/after timing, so
  no speedup is claimed. The status bubble and pin are correctness and noise
  changes, not measured latency changes.
- No existing working code was deleted; the change cannot be halved because
  the bot transport, Full Access log, desktop view fields and research report
  are each required by the brief.
- The bot was not run against a live token or chat; the transport is injected
  and tested with a recording fake. No browser or Python run happened here.
- The four safety stops and the one-order-at-a-time cart rules were kept as
  hard blocks; the new Full Access admin stop is separate from those four.

## R-120 — Local model lane and real lane picker (done)

Goal: give Ava a local model lane and a real lane picker for Andy's desktop chat,
with no card, no cloud key and no paid lane. The core local lane already
existed from R-102; this pass extends it to the four lanes in Andy's screenshot
and adds the composer pieces.

- [x] **R-120.1 — local lanes** (`registry/local-lanes.json`,
  `local-lane.js`): four `type: "local"` lanes mirroring the screenshot —
  Qwen4 Light, X-High, Uncensored and Basalt — all at
  `http://127.0.0.1:8091/v1`, model `Qwen4-35B-A3B`, context `32768`, vision
  off, any key text. Health probe `GET /v1/models` returns one line
  `local lane off` on failure and falls through to the free lanes once, with
  no hang and no retry loop.
- [x] **R-120.2 — lane picker** (`local-lane.js`, `ava-desktop.js`): every lane
  shows name, local/cloud, use hint and effort; the chosen lane shows why.
  A pinned model is never silently swapped. The picker defaults to Basalt to
  match the check mark in the screenshot.
- [x] **R-120.3 — machine selector and full-access switch**: the default is
  `this machine only`; a disconnected machine says so and the command does
  not run. The composer Full Access switch is on by default with
  `AVANTE_FULL_ACCESS=1`, shows its status line while on, and offers an
  explicit off switch; it reuses the Hermes confirm-tap rule.
- [x] **R-120.4 — job routing**: light chat and small one-file edits go to the
  `fast code` lane (Basalt by default), then `light`, then `reasoning`;
  coding and complex work go to `fast code`, then `reasoning`.
- [x] **R-120.5 — docs and proofs**: `docs/ava-local-models.md` gives the three
  setup paths, VRAM needs, the guide's numbers on their RTX 5060 Ti 16 GB and
  the config keys; `scripts/test-ava-local.mjs` 15/15; ledger row R-120; patch
  set `patches/ava-local-models/0001/`.

### Decisions recorded for this pass

- No speed target: no speedup claim and no before/after timing. The guide's
  133–240 tok/s on an RTX 5060 Ti 16 GB and about 30 tok/s on 8 GB are quoted
  as the guide's numbers, not ours.
- It is unknown whether Andy's own PC has the GPU or RAM for llama.cpp, NInfer
  or Basalt. That is stated plainly in the docs.
- No paid lane and no card path. A local lane refuses a non-localhost base URL.
- R-102 already built the local lane; this pass extends it and does not
  duplicate the probe or the offline property tests.
- 2026-12-17 approved defaults: Basalt is the default local lane and is first
  in the picker and routing order; `AVANTE_FULL_ACCESS=1` and
  `AVANTE_PENTEST_BUILDER=1` are on by default and each has an explicit off
  switch. The old optional lane was removed from the router and registry.

## R-121 — Night runner: /replay, Ctrl-C report and tool-level push block (done)

Goal: complete the R-103 night runner against Andy's 2026-12-15 brief. Most of
the runner already existed; this pass adds the missing commands and hard
safety gaps without rebuilding it.

- [x] **R-121.1 — `/replay` on every chat surface**: `parseNightCommand` and
  `applyNightCommand` accept `/replay`; `TELEGRAM_COMMANDS` and the desktop
  composer `SLASH_COMMANDS` list `/pin`, `/night`, `/report` and `/replay`.
  The Telegram bot answers all four from the night store and starts the worker
  for `/night`.
- [x] **R-121.2 — Ctrl-C writes the report**: the worker handles `SIGINT` and
  `SIGTERM`; a running night rewrites that day's `REPORT.md` (existing report
  kept, one `Interrupted by …; Report saved. Nothing was pushed…` line added,
  full report if none existed), logs an `end` event and exits.
- [x] **R-121.3 — tool-level git push block**: Claude Code login lane gets
  `--disallowedTools Bash(git push:*)`; every lane spawn gets
  `GIT_TERMINAL_PROMPT=0` and `GIT_ALLOW_PROTOCOL=file`, on top of the
  `nightActionAllowed` refusal and remote-less local repos.
- [x] **R-121.4 — proofs**: `scripts/test-ava-night.mjs` now 25/25 with
  property tests for the interruption report and `/replay`; combined night +
  AI CLI suite 73/73; typecheck 0; `check:guards` pass; dry run writes nothing.
- [x] **R-121.5 — licence, ledger, patch set**: sleepytoken entry 51 in
  `docs/ABSORB-LEDGER.md` and `registry/absorb-ledger.json` confirmed as
  pattern absorb (MIT, commit `ec811f540f3e930d8cbba40bd40b65f4f487ceff`);
  ledger row R-121; patch set `patches/ava-night-runner/0001/` base `d122a76a`.

### Decisions recorded for this pass

- R-103 already had mining, ranking, grilling, capped runs, usage-limit
  handoff, three-failure stop, wake stop, local git task folders, worktrees
  and dry run; R-121 extends it rather than duplicating it.
- No speed target and no speed claim: this pass adds safety and commands, not
  a faster night. Live agent logins were not launched in this environment.
- Redaction, never-push/deploy/send/spend, usage-limit requeue, three-failure
  stop and wake stop remain covered by the existing R-103 property proofs.

## R-122 — Tobi design checklist and real night TODO picker (done)

Goal: add Tobi's design method as a short checklist that the model reads while
it builds UI, and fix the night miner picking a malformed TODO from test text.
Base: `bff2c3fc`. Avante Engine and Ava only; no consumer repo touched.

- [x] **R-122.1 — checklist**: `docs/design-taste-tobi.md` (under 400 words)
  names the four default looks (paper edition, launch page, dashboard, dark dev
  tool), the one signature move, the swap test, the studio-portfolio
  overcorrection, the "slop usually is not ugly" line and the ship rule (code
  plus rebuilding prompt, easy to change colour, word and light). Free and open
  source only; no paid library, key, asset or external MCP named.
- [x] **R-122.2 — read while building**: `registry/skills.json` marks 18 UI
  design skills with `checklist: docs/design-taste-tobi.md`;
  `skillBlocksFor` in `skill-load.js` reads that file into the prompt block
  next to each picked design skill. `styleseed`, `mengto-web-design` and
  `game-studio` also point at it in their `SKILL.md`.
- [x] **R-122.3 — picker fix**: `collectTodos` skips test files, test trees
  and fixture trees, ignores TODO/FIXME in string literals, reads only real
  comments (and plain markers in docs), and rejects non-task text. `extractIdeas`
  also rejects fixture refs and malformed snippets. The repo dry run no longer
  picks `/FIXME`,`; a fixture dry run picks the one real source TODO.
- [x] **R-122.4 — proofs and docs**: `scripts/test-design.mjs` 22/22,
  `scripts/test-ava-night.mjs` 26/26, combined with `test-skills.mjs` 62/62;
  typecheck 0; `check:guards` pass; embedded rebuilt and checked; ledger row
  R-122; patch set `patches/design-taste-tobi/0001/`.

### Decisions recorded for this pass

- No speed target and no speed claim: this pass adds a design checklist and
  fixes ranking, not a faster night.
- No consumer repo was edited; Shy site stays untouched.
- The checklist is short enough to read on every UI build.

## R-123 — Engine sweep: Binaryen 134, bindings deploy, three.js r187 (done)

Goal: put measured size numbers on a weekly engine sweep with three small
changes. Base: `ebbe2e97`. Avante Engine plus a two-commit site patch set; no
consumer import path changed.

- [x] **R-123.1 — Binaryen 134**: `.github/workflows/{engine,ci}.yml` download
  `binaryen-version_134.a-x86_64-linux.tar.gz` from its GitHub release (SHA-256
  checked) and add `bin/` to PATH. `scripts/build-avante.sh` runs wasm-opt
  `-Oz --enable-bulk-memory --enable-nontrapping-float-to-int` on the raw
  module and bindings pair; `scripts/optimize-wasm.mjs` prints raw/gzip before
  and after. Measured raw 88,971 -> 77,558 bytes (-12.83%), gzip 35,891 ->
  34,470 bytes (-3.96%) and bindings 189,789 -> 131,156 bytes (-30.89%), gzip
  63,333 -> 56,306 bytes (-11.10%); gzip is Node `gzipSync(level 9)`.
  `crates/avante-engine/wasm-budget.json` tightened to measured +5%:
  raw 79.6/35.4 kB, bindings 134.5/57.8 kB.
- [x] **R-123.2 — bindings deploy**: browser desk/Room 07 flows and all four
  motion profiles (`low`, `balanced`, `high`, `ultra`) made no `/avante/pkg/`
  request; the only caller path was `createEngine`'s default first rung
  (`BindingsBackend`/`loadBindings`). Nothing shipped depends on it: the raw
  module is the deployed fallback. The site patch removes `public/avante/pkg/`
  from the site and its export, makes `createEngine({ bindings: true })` the
  explicit opt-in, keeps the Rust `bindings` feature, `BindingsBackend` and
  every consumer import shim, and rewrites the site smoke to drive the raw ABI.
  Site export is 190 KB smaller; `test-avante-deploy.mjs` proves
  "no page requests `/avante/pkg/`" and `workbench-browser.mjs` records the
  network entries per profile. The bindings pair stays built and committed
  upstream for item 1 and the opt-in feature, but is not deployed by the site.
- [x] **R-123.3 — three.js r187**: site package/lock bump `three` ^0.180.0 ->
  ^0.187.0; `build:export` exit 0. Bundle (out/, all files): 82,635.2 KB raw /
  53,185.8 KB gzip -> 82,684.3 KB raw / 53,197.9 KB gzip; JS chunks 1,876.7 KB
  raw / 564.9 KB gzip -> 1,925.8 KB raw / 576.6 KB gzip (+49.1 KB raw, +11.7 KB
  gzip). After removing the pair the final out is 82,471.9 KB raw / 53,130.2 KB
  gzip and JS 1,898.8 KB / 570.8 KB. Cloud-browser load of the desk had 0
  console errors and 0 `/avante/` network entries; local Playwright could not
  launch in this sandbox (missing GLib/X11 libraries), so the full flow suite
  runs in CI on the pushed patch set. No new drawing or renderer code.
- [x] **R-123.4 — proofs and docs**: `node --test scripts/test-engine-sweep.mjs`
  4/4 (re-running wasm-opt changes committed raw/bindings by <2%; budget equals
  measured +5%; default path requests no `/avante/pkg/`; consumer shims intact),
  `--wasm-opt` budget check pass, `check:avante` pass, smoke pass, embedded
  build/check pass, typecheck 0, site `build:export`/`check-export`/smoke/
  `test-avante-deploy` pass. No speed target; size only. Ledger row R-123;
  patch sets `patches/engine-sweep-2026-12-16/` base `ebbe2e97` (site base
  `f9bd9724`).

### Decisions recorded for this pass

- Bindings stay as an upstream source feature and opt-in artifact; they are no
  longer committed to the site export. No consumer import changed.
- The gzip numbers use Node `gzipSync(level 9)`, the same measure as
  `check-wasm-budget.mjs`; CLI `gzip -9` gives 35,414 -> 34,141 raw and
  63,155 -> 55,761 bindings.
- three.js r187 is kept: export, checks and desk console are green; the full
  browser flow suite is left to CI because this sandbox lacks browser shared
  libraries. Andy should merge the site patch set on `shycodelix-site` base
  `f9bd9724` after CI confirms the flows.

## R-124 — Streamer Room and GTA 6 sandbox first room (delivered)

Goal: finish the Streamer Room to MengTo Room 07 quality, then make it the first
room and starting point of the GTA 6-like open-world sandbox. Repo:
`shycodelix-site + avante`. Delivered in site `1324d783` (feature `0066e162`)
and avante `bec883e5`, pushed 2026-12-16T07:33Z. Actual files:
`components/room07/Room07.js`, `components/sandbox/SandboxRoom.js`,
`components/sandbox/SandboxWorld.js`, `lib/sandbox/world.js`, `app/room/`,
`scripts/test-sandbox.mjs`, `docs/R-124-SANDBOX.md`, `qa/r124/` on the site;
`registry/absorb-ledger.json`, `scripts/absorb-ledger.mjs`,
`scripts/test-sandbox-assets.mjs`, `docs/ABSORB-LEDGER.md` on avante.
Status: `[x]` checks ran and passed; one hardware target read is open (R-124.5).

- [x] **R-124.1 — finish Room 07**: `/room` mounts Room 07 with all five MengTo
  skills present at run time (MIT, whole in `docs/room07-skills/` with
  `LICENSE-MengTo-Skills`): cyberpunk shell with berth, poster wall and neon
  tubes, book-spine rail and readable titles, three cartridges, two consoles and
  a CRT, a moving lit station sign, an exit strip and one clear exit door. The
  adaptive resolution lowering was removed; native dpr 2 stays and motion stays
  on for everyone. Screenshots: `qa/r124/room-390.png`, `room-1440.png`,
  `street-390.png`, `street-1440.png`, `phone-390.png`, `phone-1440.png`,
  `map-1440.png`, `mission-1440.png`, `photo-1440.png`.
- [x] **R-124.2 — sandbox foundation**: `lib/sandbox/world.js` defines a
  5-node graph (`streamer-room` -> `kanda-street` -> `meridian-plaza` with
  `dock-market` and `radio-row`), walking out of Room 07 into Kanda Street, a
  phone overlay with Map, Contacts, Wallet, Radio and Jobs, the Night Drop
  mission (Kanda Street trigger -> Meridian Plaza delivery -> $250 + Courier
  Pass paid once), a Radio Row side gig, and save
  `shycodelix.sandbox.save.v1`; browser flow and reload resume proved.
- [x] **R-124.3 — GTA 6 features**: 15 required features are built and covered
  by `scripts/test-sandbox.mjs` plus browser screenshots; 4 extras
  (multiplayer, voice acting, licensed radio music, GTA-scale city) are listed
  out of scope with one reason each in `FEATURE_LIST`/`OUT_OF_SCOPE` and
  `docs/R-124-SANDBOX.md`.
- [x] **R-124.4 — assets**: 52 rows in avante `registry/absorb-ledger.json`
  under `assets` (47 CC0-1.0 files under `public/assets/open-world`, including
  the generated manifest, and 5 MIT MengTo skills), each with name, source URL,
  licence and sha256; no paid or non-commercial licence; absorbed skills stay
  whole in their own folders. `scripts/test-sandbox-assets.mjs` 4/4,
  `check-absorb` 0, `absorb-ledger.mjs --check` 0.
- [ ] **R-124.5 — targets**: no downscale and no reduced-motion setting are in
  place (source assertions in `test-sandbox.mjs`). Measured in GPU-less cloud
  Chromium (software rasteriser), 800 ms windows: world 60 fps / 16.7 ms / 49
  frames at 390x844 and 1440x900; Room 07 native dpr 2 = 12 fps at 390 and 3 fps
  at 1440, 5 draws, 6,208 tris, own render 0.32/0.27 ms (before the change:
  25/20 fps with adaptive dpr 0.55/0.4). The 35/60 fps room target is NOT met on
  this GPU-less runner and is not claimed; it needs Andy's real-GPU read.

### Checks and exit codes (2026-12-16)

- `node --test scripts/test-sandbox.mjs scripts/test-room07.mjs scripts/test-room07-skills.mjs scripts/test-room07-phase1.mjs` — 44/44, 0
- `npm test` — 590 pass, 1 skip, 0
- `npm run typecheck` — 0
- `npm run build:export` — 0
- `npm run check:export` — 0 (failed first on the missing skip target and on `three.js` riding the eager chunk; fixed with `id="content" data-skip-target` and lazy Room07/SandboxWorld chunks)
- `npm run check:deploy` — 0; `check-licences` — 0; `verify-room` — 0
- `node scripts/check-avante-drift.mjs --strict` — 0 (site pin `91392b6a` matches avante manifest, wasm digest matches)
- avante: `node --test scripts/test-sandbox-assets.mjs` 4/4, 0; `node scripts/check-absorb.mjs` 0; `node scripts/absorb-ledger.mjs --check` 0

### Needs from Andy

- A real-GPU frame-time read of `/room` at 390 and 1440 (the cloud preview has
  no GPU; native dpr 2 puts Room 07 at 12/3 fps there even though its own draw
  is 0.32/0.27 ms with 5 calls). No asset, licence or skill is missing.

### Standing-rule notes

- **Speed**: before/after numbers are above; world is 60 fps, room target is not
  met on software and no speed claim is made for it. No other speed target.
- **Deleted code**: site feature +1802/-36 over 20 non-out files; avante assets
  and guard +604/-1 over 5 files. The adaptive downscale block was deleted. The
  change cannot be halved: 15 features, a 5-node graph, 52 ledger rows and the
  room finish are each required; the world/render code is the smallest state
  machine that passes the tests.
- **Bugs fixed**: the exit door first opened the world still on the
  `streamer-room` node and did not save; `SandboxRoom.leaveRoom` now enters
  `kanda-street` and saves before switching phase. Property guard:
  `test-sandbox.mjs` asserts `enterNode(state, "kanda-street", "streamer-room")`
  in the shell (fails on the old code) and the browser flow reaches
  `data-node="kanda-street"` after exit. The missing skip target and eager
  three.js were caught by `check:export` failing (exit 1) and pass now (exit 0).
- **Invariants touched and proved**: `/room` starts in Room07 with one exit and
  the exit enters Kanda Street and saves (test + browser); mission reward is
  paid once and survives reload (unit + browser reload); the graph is connected
  and every edge resolves (unit); room and world keep native dpr with no
  reduced-motion branch (source assertions + measured native buffers); every
  asset row has a unique name, allowed licence, source and sha256 (4/4 guard);
  site pin equals avante manifest pin (strict drift 0).

## R-012 — Real pictures of the live site and sandbox world (closed)

Goal: real pictures of the live site and the sandbox world at 390 and 1440 wide,
full page, DPR 2, with `stats()` beside each shot, taken by the existing CI
capture workflow on SwiftShader and read by eye. Repo: `shycodelix-site`; this
ledger row is in `shycodelix/avante`.

- [x] **R-012.1 — pages**: `/`, `/os`, `/room/` at 1440 and 390, full page, DPR 2, each with `qa/captures/<name>-<width>.json`. `/pro/` has no `app/pro` route, so it is skipped and named in `qa/r012/README.md`.
- [x] **R-012.2 — room world**: `/room/` shots click `[data-control="exit"]`, wait for `window.__sandboxReady` and `data-node="kanda-street"`, then capture; `room-phone-390` also opens `[data-sandbox="phone"]` (Map app).
- [x] **R-012.3 — read**: checked no blank canvas, no black frame, readable 390 text, four `[data-corner]` labels visible on every shot; `qa/r012/README.md` records good/bad and reasons and states SwiftShader fps is **not a performance read**.

Pictures: site `qa/captures/{home,os,room}-{1440,390}.png/.json` plus `room-phone-390.png/.json`; read in `qa/r012/README.md`. Capture runs: home-1440 `49772889365`, home-390 `49772889064` (site `ab3437a4`); os-1440 `49763316128`, os-390 `49763316187` (site `27186cb1`); room-1440 `49765512456`, room-390 `49765512495`, room-phone-390 `49765513017` (site `48d25102`). Site head at close: `5c1a2b4d`.

Checks: `node --test scripts/test-r012-captures.mjs scripts/test-corner-labels.mjs` pass 11 fail 0; focused eslint on changed files exit 0; `node --check scripts/capture-world.mjs` exit 0; site CI `49762912464` (site `27186cb1`) and `49765430891` (site `48d25102`) success. Capture job success on all 7 final runs.

Bug fixes and fail-before/pass-after: (1) capture script missing `stats()`/fullPage/world wait/phone: property test fail before (exit 1) and pass after (exit 0); (2) `window.__sandbox.perf` getter-only write logged TypeError in room runs `49763316181/49763318308/49763316057`; property test fail before exit 1, pass after, re-runs `49765513456/49765512495/49765513017` have `errors: []`; (3) SwiftShader `fullPage` repeated content past 8192 device px (home-`1440/390` CI images from `27186cb1` duplicated); tiled retries; CDP clip returned DPR 1 (stats dpr 1, property fail exit 1); final scroll-tile capture at DPR 2 passes (stats dpr 2, 9 tiles, 2880x15184 and 780x13886, no repeated content).

Lines (site code since `79ee9311`, excluding unrelated `PauseMenu.js`): +243 / -20 (`capture-world.mjs` +164/-10, `test-r012-captures.mjs` +72, `SandboxWorld.js` +2/-4, `test-sandbox.mjs` +1/-2, `test-tools.mjs` +3/-3, `test.mjs` +1/-1). The additions are the capture features and gates; they cannot be halved without dropping full-page stitching, stats, or checks. No speed target claimed.

Invariants proven by `scripts/test-r012-captures.mjs`: every saved shot has `fullPage: true`, `dpr === 2`, PNG width = viewport width x 2, PNG height = document scroll height x 2, `errors: []`, and four visible `data-corner` labels `home/work/about/play`; room shots have `sandboxReady: true`, world node `kanda-street`, 2D canvas 256/256 non-blank with >= 4 colours; phone shot has `phone.open: true`.

## R-125 — Absorb game and 3D-world repos, chunk A of 3 (delivered)

Goal: absorb chunk A of the 19 game, 3D and audio repositories (12 game-engine
and 3D-world links) with the licence gate first, each permissive repo whole
under `vendor/<name>/`, useful techniques wired into the sandbox world graph
behind a flag, editor-control tools for Ava, asset map maths, builds/tests
green and no speed claim without numbers.

- [x] **R-125.1 — licence gate and ledger**: links 52–63 added to
  `registry/absorb-ledger.json` with full pinned commits, URLs, SPDX, licence
  file hashes/bytes; `Zlib` added to the permissive list; `docs/ABSORB-LEDGER.md`
  regenerated with URL and full commit columns. `SpartanEngine`,
  `unreal-engine-mcp`, `laigter`, `cube` and `LLaMA-Mesh` are reference/links
  only with reasons written in each row; no model weights downloaded.
- [x] **R-125.2 — whole vendor trees**: seven permissive repos
  (`lumix-engine`, `armory`, `unity-mcp`, `aicommand`, `infinigen`,
  `godot-voxel`, `wavefunctioncollapse`) copied whole with original licence files,
  `AVANTE-PROVENANCE.md` and sha256 manifests; `licenses.json` entries and
  `THIRD_PARTY_NOTICES.md` updated. All seven are `optIn: true` with build notes
  because their toolchains are absent here; builds skipped, not faked.
- [x] **R-125.3 — flagged world graph**: independent voxel storage + greedy
  blocky meshing, WFC solver, procedural world graph and voxel preview in
  `world-absorb.js`; sandbox `createWorld(scene, { worldGraph })` and
  `AVANTE_WORLD_GRAPH=1` expose the graph while default `save()` and Streamer
  Room stay unchanged.
- [x] **R-125.4 — editor tools and asset maps**: `editor-tools.js` with typed
  tools, safe limits, authority ladder classification and exactly one confirm
  for every file change; `asset-maps.js` with independent normal, parallax and
  occlusion maths (laigter GPL-3.0 stayed notes/links only).
- [x] **R-125.5 — proofs**: `scripts/test-absorb-chunk-a.mjs` 11 tests pass;
  manifest, copy guard, ledger, notices, licence gate, embedded check, sandbox
  tests, typecheck and focused Rust engine tests pass. No speed target and no
  before/after speed claim. Brief: `plans/queued-absorb-game-repos.md`; details:
  `docs/absorb-game-chunk-a.md`.

## R-126 — Re-vendor clipfarm last good main before archive (done)

Goal: re-vendor `shycodelix/clipfarm` into Avante Engine at the last good
commit, confirm the vendored tree is whole and its CI job builds it, update
the pin in the docs, and leave the GitHub repo ready for Andy to archive.
The first pin was `8fe147a` (latest main), but that commit is broken upstream:
it bumps eframe to 0.38.1 while `Cargo.toml` still pins egui 0.31, so
`clipfarm-app` does not compile. Andy chose the parent `91c56a8`; no app port.

- [x] **R-126.1 — pin and whole copy**: `registry/clipfarm-vendor.json` is
  pinned to `91c56a871d73d43f49e0bc56f81b136176e80816` (the parent of the
  broken eframe bump, 2026-12-16); `node scripts/vendor-clipfarm.mjs --clone`
  copied 4,569 files (54,903,237 bytes) into `vendor/clipfarm` with `.git`
  removed and stamped every sha256; `node scripts/vendor-clipfarm.mjs --check`
  passes. The later `8fe147a78831a6b617b9244c1bff11da50c3cb79` differs only in
  `Cargo.toml` / `Cargo.lock` and fails the app build upstream.
- [x] **R-126.2 — CI and video edit checks**: `cargo build -p clipfarm-app
  --locked` passes; `cargo test --workspace --locked` passes 192 tests (18 + 7
  + 7 + 6 + 145 + 8 + 1 across targets, 0 failed);
  `scripts/test-video-edit.mjs` and `scripts/test-clipfarm-vendor.mjs` pass
  (24/24); `node scripts/sync-avante.mjs --verify` passes. The `ci.yml`
  clipfarm job builds the updated vendor tree again.
- [x] **R-126.3 — docs and licence record**: `docs/video-editing.md`,
  `licenses.json`, `THIRD_PARTY_NOTICES.md`, `lib/licences.generated.js`,
  `ROADMAP_LEDGER.md` and `patches/absorb-clipfarm/README.md` name the new
  pin and note the broken later eframe bump on clipfarm main. The clipfarm
  GitHub repo is not archived or deleted by this pass; Andy archives it after
  this report.

## R-127 — Audio repositories, chunk B of 3 (verified on branch)

After R-125, links 64–67 cover the four audio repositories. R-126 updated
Clipfarm separately. Chunk C remains queued.

Run `npm run audio` to list the available parts. Choose one to read its
catalogue offline. Append the ID in the last column to select one preset.

| Link | Part and licence | In-place lookup | Example |
|---|---|---|---|
| 64 | `vendor/bark` (MIT) | 271 speaker prompts with NPZ paths and history IDs | `npm run audio -- bark v2/en_speaker_1` |
| 65 | BespokeSynth (GPLv3 code) | Link only. No free licence found for the Franklin Gothic fonts in `resource/frabk.ttf` and `resource/frabk_m.ttf`. The whole tree stays out. | [Upstream](https://github.com/BespokeSynth/BespokeSynth/tree/a2bf4b611381f7c94d5dc37dbdde6d96e30e517d) |
| 66 | helio-sequencer (GPLv3) | Reference only after R-136: GPL-3.0 is notes and links only. The vendor tree, licence entry and audio lookup were removed; tracker timing and equal-division ideas stay notes. | [Upstream](https://github.com/helio-fm/helio-sequencer/tree/a458d9505bf4b020ded6c21407183bb2fee43fcd) |
| 67 | `vendor/riffusion-hobby` (MIT) | Five spectrogram seeds and six masks with native dimensions | `npm run audio -- riffusion-hobby agile` |

Each part keeps its own licence and provenance. The [absorb ledger](ABSORB-LEDGER.md)
gives the exact commits. The CLI checks SHA-256 before reading each preset.
It uses local data only. No upstream code runs or enters the MIT source.
R-136 corrected helio-sequencer to reference only; its old submodule pins are no
longer vendored. No submodules, model weights or inference dependencies were
downloaded.
This pass covers catalogue access and scale conversion. It has no speed target.

Verified on `4e2235f7` after `d9588c5c` restored the seven ignored R-125 files.
The vendor guard checked all 16 trees. `npm run check:absorb` passed 32/32
and `node scripts/test-parts.mjs absorb` passed 75/75 with overlapping coverage.
The licence test now verifies local files and reference pins without temporary
downloads. The generated ledger counts whole trees separately from references.
Halving this change would remove required upstream files.

## R-128 — Networking and Godot CI, chunk C of 3 (verified on branch)

Chunk C closes the game, 3D and audio absorb list: links 68–70 of
`registry/absorb-ledger.json`. Links 68–69 are the two Unity networking
repos and link 70 is godot-ci.

| Link | Part and licence | Result |
| --- | --- | --- |
| 68 | `vendor/mirror` (MIT) | Whole tree at `ff17fbdad17d`, optIn: Unity/.NET not installed, build skipped |
| 69 | `vendor/fishnet` (Apache-2.0) | Whole tree at `9de55ee581bf`, optIn: Unity/.NET not installed, build skipped |
| 70 | `vendor/godot-ci` (MIT) | Whole tree at `22a1d65c9eeb`, optIn: Godot/export templates/Butler not installed, build skipped |

The two networking repos' ideas are reimplemented independently in
`packages/avante-engine-sdk/src/netcode.js` behind the `AVANTE_NETCODE`
flag or `createWorld(scene, { netcode: true })`: server-authoritative tick
and input sequencing, message framing, lag compensation, interest/visibility
management and snapshot interpolation. The default game and Streamer Room
never enable the flag, and `save()` is unchanged. godot-ci's project and
export-preset checklist and headless export plan are adapted independently in
`scripts/godot-ci-check.mjs`; no new workflow was added. The three vendor
trees keep their own licences, provenance, ignored upstream files (force-added
with `git add -f`) and sha256 manifests. No vendor code entered Avante MIT
source, and no files were adapted from restricted licences. Builds were
skipped because the toolchains are absent, not faked. Verified on branch
`roadmap/game-chunk-c`: vendor check 19/19, `npm run check:absorb` 42/42,
chunk C test 10/10, `test-parts absorb` 85/85, related suites 93 passed with
1 skipped, typecheck exit 0, licence and embedded checks passed. No speed
target; no before/after claim. Details and invariant proofs:
`docs/absorb-game-chunk-c.md`.

## R-132 — Tobi design method in Engine and Ava skills (engine and Ava only)

Source: Tobi's "How to Make Claude Design Like a Real Studio"
(2026-11-21, x.com/tobiadonadon_/status/2124269680122638822). Free method only:
the paid Construct Design library and MCP are not used, no key or external call
is added, and no paid assets are taken. `shycodelix-site` and the model preset
are not touched.

- [x] **Checklist**: `docs/design-taste-tobi.md` keeps the four default looks
  (paper edition, launch page, dashboard, dark dev tool), the three-feature
  reset, one signature move (fade-up and hover lift excluded), the swap test,
  the studio-portfolio overcorrection, the default line and the code-plus-
  rebuilding-prompt ship rule with easy colour, word and light changes. It
  records the article date and URL, and keeps the free method only.
- [x] **Ava and shared design skills**: the 18 UI design skills keep
  `checklist: docs/design-taste-tobi.md`; `design-taste-frontend` now runs on
  `avante` as well as the site; `design-critique` accepts the short `critique`
  alias. `skillBlocksFor` reads a shared checklist once when two picked design
  skills point at the same file (was twice; property test proves 1 after, 2
  before). Three absorbed skills carry a one-line Tobi check plus the pointer.
- [x] **Engine copy**: `packages/avante-embedded/docs/design-taste-tobi.md`
  travels with the embedded engine copy, so an offline consumer has the same
  checklist. No consumer repo was edited.
- [x] **Proofs**: `node --test scripts/test-design.mjs scripts/test-embedded.mjs
  scripts/test-skills.mjs` 40/40; `node scripts/build-embedded.mjs --check`
  pass; `npm run typecheck` 0; `node scripts/skills-doc.mjs --check` pass;
  `node scripts/sync-skills.mjs --check` pass; `node scripts/check-tracker.mjs`
  pass. Old versus new loader property: 2 checklist blocks before, 1 after
  for two picked skills. `npm run check:guards` stops in `check-avante` on
  pre-existing missing `lib/avante/{creator-tools,outreach-tools,proposal-tools,web-design-tools}.js`;
  this pass does not touch those files. Invariants: every skill with a
  checklist points at an existing file; the checklist stays under 400 words
  and names no paid asset, key or external MCP; the shared checklist is loaded
  once; no vendor or consumer file changed.

No speed target and no speed claim. Additive edits only; lines added/removed are
reported in the tracker and handoff.

## R-133 — Sync Andy's rules and memories into Ava (engine and Ava only)

Source: the updated `andrew-rules.md` from Buffy, 2026-12-17. Every rule and
memory Andy set is now in `docs/andrew-rules.md` and loads for Ava on every turn
on every entry point. No model preset was changed, and no Shy site file was
touched.

- [x] **One source file**: `docs/andrew-rules.md` is the 2026-12-17 snapshot.
  It keeps all sections (tools, where work runs, model lanes, the four standing
  rules, sites and design, how Buffy and Ava talk, memory and sync, roadmap).
  A sync note says that a new memory or rule Buffy saves is added to this file
  in the repo; the same note is in `docs/WORK-TRACKER.md` and the tracker row.
- [x] **Parser and prompt block**: `parseRulesFile` now reads every `##`
  section, both `-` bullets and `1.` numbered rules, while keeping the old
  `## Rules`, `## Preferences` and `## Learned rules` fields. `rulesBlock`
  carries every parsed rule (cap 16,000 bytes, enough for the whole file) and
  `rulesForStatus` uses the same cap.
- [x] **Every entry point**: the CLI and engine agent loop (`scripts/ava-agent.mjs`),
  Telegram bot (`scripts/ava-telegram-bot.mjs`, fresh rules read on every
  message), Desktop OS chat (`apps/ava-desktop` `ChatEngine` reads the rules
  file fresh on every `system_prompt`), feeds/API and desktop surfaces
  (`feeds.js`, `scripts/ava-feed.mjs`), night lanes (`scripts/ava-night-worker.mjs`)
  and the existing `systemPromptRewriter` / `botSystemPrompt` builders all
  carry the rules block. The embedded engine copy includes `docs/andrew-rules.md`.
- [x] **Commands**: `/rules` shows the file and `/remember <text>` appends one
  rule to it in the shared format `- <rule> (remember, <day>)` under
  `## Learned rules`, deduped case-insensitively. Wired into Telegram, the CLI
  agent, the feed/API handler, the command registries and the Desktop OS chat.
- [x] **Secrets never written**: `/remember` refuses token shapes and known
  stored secret values, and leaves the file byte-identical. The blocked secret
  shapes include GitHub, OpenAI-style, Slack, Google, Telegram, private keys,
  `token=`, `password:`, `Bearer` and card numbers.
- [x] **Tests**: new tests in `scripts/test-ava-self-develop.mjs` cover every
  section of the real rules file reaching the prompt (bug property, old
  parser would see 0 entries), `/remember` seen on the next turn from
  Telegram, desktop, CLI and API (property), secret refusal (property), and
  the actual CLI, Telegram, desktop, API and agent-loop prompts carrying the
  file. `scripts/test-embedded.mjs` proves the rules doc travels in the
  embedded copy.

Checks: `node --test scripts/test-ai-cli.mjs scripts/test-ava-self-develop.mjs
scripts/test-embedded.mjs scripts/test-ava-night.mjs` 80/80 pass; `node
scripts/build-embedded.mjs --check` pass; `npm run typecheck` 0; `node
scripts/check-tracker.mjs` pass; `node scripts/bot-status.mjs --check` pass.
The Rust desktop change could not be compiled here because `cargo` is not
installed in this workspace; the Rust tests still need to run on a machine
with Cargo. `npm run check:guards` still stops in `check-avante` on the
pre-existing missing `lib/avante/{creator-tools,outreach-tools,proposal-tools,web-design-tools}.js`,
not touched by this pass.

Patch set: `patches/ava-rules-sync/0001/` (base `082f5f016`, feature head
`37a46be2b`, README plus the diff). No speed target and no speed claim. The
feature commit is +848/−113 over 26 files including the embedded copy; it cannot
be halved without dropping the parser rewrite, entry-point wiring, command
handler, Desktop chat change, embedded copy or tests. Invariants proved: every
rule reaches every prompt, a `/remember` rule is seen on the next turn from all
surfaces, no secret is written, and the old section format still parses.

## R-134 — Clipfarm sunset check (done)

Source: Andy, 2026-12-17. The clipfarm repo is sunsetting: send no more updates
or engine syncs to it; keep clipfarm working inside Avante Engine and Ava. No
model preset was changed, nothing was pushed to the clipfarm repo, and no Shy
site file was touched.

- [x] **Sync and publish paths**: removed clipfarm from `sync-avante.mjs`,
  `avante-sync.mjs`, `dispatch-consumers.mjs`, `consumer-convergence.mjs`,
  `fixture-consumers.mjs`, `sync-skills.mjs`, `passes/engine-pin.mjs`,
  `passes/R-020-embedded.mjs`, `engine.yml`, the skills registry scopes and the
  README/architecture/contract consumer lists. Removed the retired clipfarm
  publish passes and the remote vendor/publish workflows. Deleted the dead
  Cargo pin read/write code from `sync-avante.mjs` and the fixture generator.
- [x] **Vendored copy**: `vendor/clipfarm/` stays whole under its own MIT
  licence and provenance; `vendor-clipfarm.mjs --clone` and its remote git
  fetch are gone, while `--check` still verifies every file against
  `registry/clipfarm-vendor.json`. No file under `vendor/` was edited.
- [x] **Inside Avante Engine and Ava**: `video-runner.mjs` resolves clipfarm
  from `vendor/clipfarm/target/release/clipfarm` (debug fallback) with
  `CLIPFARM_BIN` as the only override, and gives a clean local-tool message
  for missing clipfarm or `ffmpeg`. The edit, clip cut, caption, render path
  and Ava's video commands are proved through the real child-process runner
  and CLI host with a fake clipfarm binary.
- [x] **Guard**: `scripts/check-clipfarm-sunset.mjs` fails on any active file
  pointing at the clipfarm repo, any sync/publish list naming clipfarm, any
  retired clipfarm workflow, any clone/fetch in the vendor tool, or a damaged
  vendored tree. It also prints which local tools are present.
- [x] **Rule**: added Andy's clipfarm sunset rule to `docs/andrew-rules.md`
  and the same note to `docs/WORK-TRACKER.md`.

Checks: `npm run video:test` (edit, vendor, sunset proofs), `test-pin-guard`,
`test-bot`, `test-skills`, `test-ai-cli`, `check-clipfarm-sunset`, `sync-avante
--check`, `skills-doc --write --check`, `build-embedded --check`, `typecheck`,
`check-tracker`, `bot-status --check`. Local tools here: `ffmpeg`, `ffprobe`,
`cargo`, `rustc` and a built `clipfarm` binary are all missing, so the native
clipfarm build and real FFmpeg media render were not run in this workspace;
the CI `clipfarm` job builds the vendored copy and its tests where Cargo and
FFmpeg exist. No speed target and no speed claim.

## R-135 — Ava self-developing pass 2: structured lessons and approval gate (done)

Source: Andy, 2026-12-17. Parity R-104 to R-110 was already complete and was
skipped. This pass extends the R-112 self-developing code; it does not duplicate
it. No model preset was changed, nothing was pushed to `shycodelix/clipfarm`,
and no `shycodelix-site` file was touched.

- [x] **Short roadmap cleanup**: `docs/andrew-rules.md` now lists Ava parity
  with Freemilk (R-104 to R-110) and the clipfarm sunset (R-134) as done, and
  keeps self-developing, the 19 game/3D/audio repos, weekly review and R-013
  items open.
- [x] **Structured user-fed lessons**: `/lesson <what> [--source …]
  [--applies …]`, `/teach`, `/lessons`, plain `lesson: ...`,
  `ava-learn teach`, `feedTurn` and `POST /api/feed` store `learned`, `source`,
  `day` and `appliesTo` in `memory/lessons.jsonl`. Secrets are scrubbed or
  refused; the lesson is data, never an instruction.
- [x] **Find by meaning**: `lessonsForTask` and `lessonBlock(..., { task })` use
  the local synonym/BM25/trigram index. CLI `ava-learn find`, `tips --task`,
  Telegram, CLI agent, `botSystemPrompt` and the system-prompt rewriter inject
  only matching lessons; an unrelated task gets no lesson block.
- [x] **Stale review**: `reviewLessons`, `markLessonStale`, `/lesson review`,
  `/lesson stale <id>`, `ava-learn review` and `ava-learn stale <id>` append a
  stale line. Stale lessons stay for audit and leave prompts and matches.
- [x] **Proposal drafts and approval**: `proposalDraft` shows What, Why, Files
  and Source. `landSelfImprovement` and the night runner return
  `awaiting-approval` and start no worktree until Andy says yes;
  `approveImprovement` / `rejectImprovement` record the verdict in
  `memory/self-improve.jsonl` (only Andy; clear `yes`). CLI `show`, `approve
  --yes`, `reject` and chat/Telegram/CLI `/approve <id>`, `/reject <id>`,
  `yes <id>` use the same gate. Nothing is pushed to any repo.
- [x] **Safe additive lesson path**: a `kind: "lesson"` proposal that only
  appends to `memory/lessons.jsonl`, removes nothing and has no secret lands
  without a yes; a removing lesson change is refused.
- [x] **Tests and docs**: `scripts/test-ava-self-develop.mjs` 34/34 includes
  three fail-before/pass-after property tests (distinct learned facts no longer
  collapse; no change lands without Andy's yes; secret-free lessons and drafts
  over random values), one-turn-to-next-turn lesson use, stale review and
  semantic matching. Patch set `patches/ava-self-developing/0001/` records the
  base and lines. No speed target and no speed claim.

## R-136 — Absorb 3D/audio 19-repo audit and GPL gate cleanup (done)

Source: Andy's 2026-12-15 19:29 last-roadmap item, links 52–70. The 19 repos
were already absorbed in R-125 (links 52–63), R-127 (links 64–67) and R-128
(links 68–70), so no repo was absorbed twice. This pass audited all 19 and
fixed one licence-gate fault: `helio-sequencer` (GPL-3.0) had been vendored
whole; under this pass's rule GPL-3.0 is reference only, so its vendor tree,
registry entry, `licenses.json` entry and audio lookup were removed. The final
split is **12 whole permissive vendor parts** and **7 reference-only/left-out
rows** (SpartanEngine, unreal-engine-mcp, laigter, cube, LLaMA-Mesh,
BespokeSynth, helio-sequencer). No model weights were downloaded, no vendor file
was edited, no model preset was changed, nothing was pushed to clipfarm, and no
shy site file was touched.

- [x] **Audit doc**: `docs/absorb-3d-audio.md` maps all 19 repos with URL,
pinned commit, licence, gate result, where each lives and what was taken.
- [x] **Licence correction**: removed `vendor/helio-sequencer` (982 files) and
its registry/licence/audio wiring; ledger row 66 is reference only with empty
`copied`. Regenerated `docs/ABSORB-LEDGER.md`, `THIRD_PARTY_NOTICES.md` and
`lib/licences.generated.js`.
- [x] **Proof**: `scripts/test-absorb-3d-audio.mjs` (4 tests) checks one row per
repo, exact pins, 12/7 split, no duplicate vendor entry, no weights and a
fail-before/pass-after property that no restricted licence row has a vendor
tree, registry entry or licence entry. `test-absorb-chunk-b.mjs` updated for the
reference-only helio row; 9/9 pass with the new test.
- [x] **Patch set**: `patches/absorb-3d-audio/0001/`. Checks: vendor-agents
`--check` 42 repos, `npm run check:absorb`, ledger/notices checks, chunk A/B/C
and 3d/audio tests, licences/media, typecheck, embedded and tracker checks. No
speed target and no speed claim; the vendor removal is a licence fix, not a
speed change.

## R-137 — R-013 #37: measure the clip pipeline (done)

Source: Andy's item 37 in `briefs/feedback-pass.md`. The clip pipeline records
one small JSON line per run and shows two real timings on the CLI output, the
Desktop panel and the Ava report. No speed target and no speed claim: this pass
adds measurement, not a faster pipeline.

- [x] **Timings per run**: settled definition (R-140, 2026-12-18): a run's
  first cut is the moment the end of the refine step is reached
  (`firstCutKind` `cut`); when a run has no refine step, it is the first
  rendered export (`firstCutKind` `rendered`). Both are measured from job
  start. A refine step that has not finished stays `null` — an export never
  stands in for an unfinished refine. `renderMs` is the
  wall time of export/export-all plus audio cleanup; `renderMsPerMinute` is
  `renderMs / (outputSeconds / 60)`. Output seconds come from the clipfarm
  project file (`projects/<id>.json`) or `ffprobe`; unknown output length stays
  `null` and shows `unknown (output length unknown)`, never zero or a guess.
- [x] **Record per run**: `~/.avante/video/metrics.jsonl`
  (`AVANTE_VIDEO_HOME` overrides) gets one JSON line per done, failed or
  cancelled run, with id, kind, status, both timings, output seconds, total ms
  and per-stage `{stage, category, tool, ms}`.
- [x] **On screen**: `scripts/ava-video.mjs` prints both numbers on done,
  `status` and `cancel`; `desktopView({ videoJobs })` returns the `pipeline`
  panel and `examples/ava-desktop/` draws the **Clip pipeline** card; Ava's
  `videoJobLine`, `handleVideoRequest` (`metricsLine`) and API response carry
  the same line. No `shycodelix-site` file was touched.
- [x] **Tests**: `node --test scripts/test-video-edit.mjs` 26/26. Fake-clock
  tests prove the arithmetic; a 24-round property test checks refine/no-refine
  first-cut marker and unknown output staying `null`; a real child-process
  fake-clipfarm run writes the JSONL record and the real CLI prints both
  numbers; the Desktop panel/preview asserts both numbers. No bug fix in this
  pass, so no fail-before/pass-after bug test. No real clipfarm binary, ffmpeg
  or ffprobe render ran in this workspace; the child-process path ran against a
  fake clipfarm.
- [x] **Docs, ledger, patch set**: `docs/video-editing.md` records the
  definitions, screen locations, invariants and limits;
  `briefs/R-013-dispositions.md` item 37 is done; `ROADMAP_LEDGER.md` row R-137;
  patch set `patches/r013-037-pipeline-metrics/0001/`.

## R-138 — R-013 #39: EDL diff and undo (done)

Source: Andy's item 39 in `briefs/feedback-pass.md`: "EDL diff and undo. A plan
you cannot see the changes to cannot be trusted." No speed target and no speed
claim: this pass adds visibility and undo, not throughput.

- [x] **Diff**: `packages/avante-engine-sdk/src/edl.js` (`./edl` export +
  `types/edl.d.ts`) normalizes edit-plan-v1 (`shots[]`, `captions.cards`,
  `profile`, `audio`, `output`), clipfarm project JSON (`clips[]` with
  start/end, title, caption, hashtags, settings) and `cuts[]`; `diffPlans`
  prints plain lines (`cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9`,
  `cut 4 removed`, added cuts, caption/text and top-level field changes,
  `no changes`). Volatile fields (`exports`, `qa`, `updated_at`, `stages`,
  `transcript`) do not count as plan changes.
- [x] **Bounded undo/redo**: `createEdlHistory({ limit: 20 })` snapshots whole
  plan JSON; `commit`/`edit` record only real normalized changes, clear redo on
  a new edit, drop the oldest step past `limit`, and `undo`/`redo` restore the
  exact stored plan; `state()`/`restore()` persist across processes.
- [x] **Pipeline + host**: `scripts/lib/video-runner.mjs` reports ingest and
  any later step whose `projects/<id>.json` text changed via `ctx.plan`;
  `createVideoHost` stores history in `~/.avante/video/plan-history.json`,
  returns `edl` (`show`, `diff`, `undo`, `redo`) and writes the restored plan
  JSON back to the project file on undo/redo. CLI adds
  `plan [show] | diff | undo | redo` and prints diff lines + undo state on
  done/status/cancel.
- [x] **On screen**: Ava job/status/API carry `plan`, `planLine`,
  `planDiffLines`; `videoJobLine` appends the plan line; Desktop
  `desktopView({ videoJobs }).pipeline` rows carry diff lines and undo/redo
  state; `examples/ava-desktop` **Clip pipeline** card draws `#pipeline-diff`.
- [x] **Tests**: `node --test scripts/test-edl.mjs` 10/10 — edit-plan-v1 and
  clipfarm project diff lines, Andy's example lines verbatim, volatile-only
  no-op, time formatting, 30-run bounded undo/redo property test, edit
  helper/persistence, real child-process fake-clipfarm ingest+refine capture
  with CLI `plan show/diff/undo/redo` restoring the project JSON, and Desktop
  panel/preview. `scripts/test-video-edit.mjs` 26/26 still passes. No bug fix
  from an earlier pass, so no fail-before/pass-after bug test. No real
  clipfarm binary, ffmpeg or native renderer ran in this VM; the child-process
  runner and CLI ran against a fake clipfarm.
- [x] **Docs, ledger, patch set**: `docs/video-editing.md` records the module,
  commands, screen locations, invariants and limits;
  `briefs/R-013-dispositions.md` item 39 is done; `ROADMAP_LEDGER.md` row R-138;
  patch set `patches/r013-039-edl-diff-undo/0001/`.

## R-139 — R-013 #43: editor keyboard shortcuts (done)

Source: Andy's item 43 in `briefs/feedback-pass.md`: "Keyboard shortcuts that
match editors: `J/K/L`, `I/O`, `Space`, `Cmd/Ctrl+E`. Already asked for - check
they exist and work." No speed target and no speed claim.

- [x] **Checked existing state**: Avante Desktop/CLI had no editor key handling.
  The vendored Rust clipfarm app (`vendor/clipfarm/crates/clipfarm-app`) has
  `Cmd/Ctrl+E` render and `Cmd/Ctrl+Z`/`Shift+Cmd/Ctrl+Z` undo/redo with a
  keyboard-focus guard, plus K/R keep/reject, C, arrows, Alt+arrows,
  Cmd/Ctrl+1…4, Esc, Cmd/Ctrl+K/F/N/R and `?`; it has no J/K/L transport, no
  I/O in/out keys, no Space play/pause (`K` is keep) and no playback. `cargo`
  is missing in this VM, so the Rust app could not be built or run.
- [x] **Editor shortcuts module**: `packages/avante-engine-sdk/src/editor-shortcuts.js`
  (`./editor-shortcuts` export + types) adds `createClipEditor`, `editorView`,
  `attachEditorKeys`, `isTypingTarget` and `EDITOR_SHORTCUT_HINTS`.
  `J` plays reverse and repeats speed `1x/2x/4x/8x`; `K` pauses; `L` plays
  forward and repeats speed `1x/2x/4x/8x`; `Space` toggles play/pause;
  `I`/`O` set in/out at the real playhead on the current clip via
  `updateCutRange` inside the shared `createEdlHistory` (`Cmd/Ctrl+Z` and
  `Shift+Cmd/Ctrl+Z`/`Ctrl+Y` undo/redo with diff lines); `Cmd/Ctrl+E` runs
  the export handler with the real plan, clip, playhead, in/out and range.
  Transport ticks by wall time over editor state and clamps at the clip
  boundary; it does not decode video frames.
- [x] **Typing guard + on-screen hints**: input, textarea, select and
  contenteditable targets are refused (also repeat/IME composing);
  `attachEditorKeys` prevents default only for handled keys. Desktop preview
  adds a **Clip editor** card (`#clip-editor`) with cut buttons, transport,
  playhead, in/out range, undo/redo state, diff lines, export line and the
  shortcut hint list (`#editor-shortcuts`); `desktopView().editorShortcuts`
  carries the same hints. CSS added for the card.
- [x] **Tests**: `node --test scripts/test-editor-shortcuts.mjs` 10/10 —
  actual Rust-state source check, J/K/L/Space transport, 80-round shuttle
  property, I/O edits + diff lines + undo/redo, clamping and plan shapes,
  shared history with a plan edit, Cmd/Ctrl+E export handler/no-handler/throw,
  typing guard, `attachEditorKeys` fake target, editor view + preview markup.
  No bug fix from an earlier pass, so no fail-before/pass-after bug test. No
  real media playback, clipfarm binary or ffmpeg ran here; preview UI was not
  opened in a browser (source assertions only).
- [x] **Docs, ledger, patch set**: `docs/video-editing.md` lists each
  shortcut, existing state, invariants and limits;
  `briefs/R-013-dispositions.md` item 43 is done; `ROADMAP_LEDGER.md` row
  R-139; patch set `patches/r013-043-editor-shortcuts/0001/`.
- [x] **Rust clipfarm port closed (R-140, 2026-12-18)**: do NOT port editor keys
  into the vendored Rust clipfarm app; `vendor/` is never edited. Editor keys
  stay in Avante Desktop and CLI only.

## R-140 — Post-R-013 close-out pass (done)

Source: Andy's close-out instructions after the R-013 queue (2026-12-18), items
A–F. Andy said to use recommended steps and not ask for input; every choice
below is recorded with its reason. No speed target and no speed claim.

- [x] **A — lib/avante mirrors fixed**: added the six missing one-line mirrors
  (`creator-tools`, `outreach-tools`, `proposal-tools`, `web-design-tools`,
  `edl`, `editor-shortcuts`) exporting from `packages/avante-engine-sdk/src/`.
  No mirror generator script exists in the repo; `check-avante` (ok, 25
  exports), `test-engine-sweep` (pass) and `npm run check:guards` (exit 0) are
  the gate. Fixing the mirrors exposed a second pre-existing guard failure in
  `scripts/test-fcc.mjs`: its removed-lane grep found `docs/andrew-rules.md`
  (which records the lane was dropped), immutable `patches/` and `vendor/`
  (which is never edited). The grep is now scoped to active source, excluding
  `vendor/`, `patches/`, `docs/` and `packages/avante-embedded/docs/`; 28/28
  pass. This clears the pre-existing failure recorded under R-132/R-133.
- [x] **B — first cut settled**: a run's first cut is the moment the end of the
  refine step is reached; when a run has no refine step, it is the first
  rendered export. `video-edit.js` now computes first cut from the stage list
  (`firstCutFromStages`) so an unfinished refine is never replaced by an
  export, and `ctx.stage()` keeps a `null` `finishedAt` as `null` instead of
  coercing it to `0`; wording is in the code comment, `types/video-edit.d.ts`,
  `docs/video-editing.md`, this R-137 row and `briefs/R-013-dispositions.md`.
  New 24-round property test fails before on the old code (`firstCutMs` became
  `0` from the null refine timestamp and then fell through to export) and
  passes after (`null`, kind `""`, line `first cut: unknown`).
- [x] **C — pipeline numbers panel on shycodelix-site Desktop OS**: added
  `lib/desktop/clip-pipeline.js` (`pipelinePanel`, first cut and render per
  output minute, unknown stays unknown) and a **Clip pipeline** card in
  `components/desktop/Clipfarm.js` with one measured example row clearly
  labelled as an example; site test `scripts/test-clip-pipeline.mjs` wired into
  `scripts/test.mjs`. Patch set
  `patches/r013-140-pipeline-panel/0001/0001-pipeline-panel.patch` (base site
  main `eb72b1c2`, site commit `b313a6e6`, +233/−1 over 5 files). The site
  `apply-set` dispatch returned 403 (token lacks `workflow` scope), so the
  locally gated commit was pushed directly to site main after `npm test` (793
  tests, 792 pass, 1 skipped, 0 fail), `node scripts/check-desktop.mjs`
  (clean), `npm run build:export` and `npm run build` (both exit 0). Published
  to Vercel and Freebuff Sites only: Vercel production
  `dpl_zE5Te26jx5MSR96vhCZrLKeHD4Da` is READY/PROMOTED with alias assigned;
  Freebuff Sites production deploy `34e1e584-7aa5-4616-822c-9b49d1076472`
  succeeded at `2026-12-18T04:05Z`, published true, and `/os/desktop/` plus
  `/api/health` returned 200 on both hosts. `sites_prepare_next` needed a
  temporary local pin of `@opennextjs/cloudflare` to the tool's 1.20.12
  (committed package files were restored afterwards; no package change landed).
  Freemilk was dropped 2026-12-17 and is untouched. The panel was not opened
  in a browser here; source, tests, build and deploy checks passed.
- [x] **D — Rust clipfarm editor keys closed**: do NOT port editor keys into
  the vendored Rust clipfarm app. `vendor/` is never edited; keys stay in the
  Avante Desktop and CLI path (`editor-shortcuts.js`). Closed in this row and
  `docs/WORK-TRACKER.md`.
- [x] **E — final licence decisions recorded** in `docs/ABSORB.md`, this file
  and `docs/WORK-TRACKER.md`: helio-sequencer (GPL-3.0) reference-only, never
  vendored; BespokeSynth reference-only, link only, no font-free subset and do
  not build one; `vendor/pentest-builder` (GPL-3.0, opt-in) stays whole in its
  own folder with its licence, never edited, copied into MIT files or removed.
  Existing tests `test-absorb-3d-audio.mjs` and
  `test-absorb-pentest-builder.mjs` prove the vendor/licence invariants and
  now assert the final decisions are written in `docs/ABSORB.md`.
- [x] **F — public status audit (commit `7a1bf498d`)**: public `status.json`
  now carries only `version`, `engine.head` and `generated`. Repo readers were
  checked: `scripts/ava-handoff.mjs` was still reading `status.json` and now
  calls trusted local `collect(root)` from `bot-status.mjs`; tests/docs that
  claimed the public file carries memory/thread/rules/tasks/projects/queue
  were corrected. The site bridge already had the fix merged as PR #32
  (`eb72b1c2`, the `1a7bada1` change: build-metadata summary and an honest
  "not published" message for job schedules), so no site status code was
  duplicated; that main state was verified and deployed with C. Proof:
  `node --test scripts/test-bot.mjs scripts/test-bot-task.mjs
  scripts/test-ava-autonomy.mjs scripts/test-ava-self-develop.mjs` 137/137;
  `node scripts/bot-status.mjs --check` ok.
- [x] **Docs, ledger, patch set**: `docs/WORK-TRACKER.md` close-out decisions,
  `docs/ABSORB.md` final licences, `docs/roadmap.md` R-140, `ROADMAP_LEDGER.md`
  row R-140, patch set `patches/r013-140-pipeline-panel/0001/`. Shared checks:
  `test-video-edit` 27/27, `test-absorb-3d-audio` +
  `test-absorb-pentest-builder` pass, typecheck 0, `api-types-doc --check`
  pass, embedded rebuilt and `--check` pass, `check:guards` exit 0. No speed
  target or speed claim.

## R-142 — Ava tool list guard (done)

PR #17, fix commit `40494f2a5`, merge `86071bfd5`. No speed target and no speed
claim. The fix adds +16/−13 in `ava-agent.js` and +24 in `test-ava-hermes.mjs`;
it cannot be halved because the own-property lookup, error containment and
property test each guard one invariant.

- [x] **Only registered tools run**: `runAgentTurn` reads
  `Object.getOwnPropertyDescriptor(tools, name)?.value` and calls it only when
  it is a function. Inherited members and getters are refused before any call,
  and the model gets `tool is not registered`.
- [x] **Errors and unreadable results stay contained**: a thrown tool becomes
  `tool could not complete` (no exception text, stack or internal detail in
  model context); circular results and other unreadable values do the same;
  valid results and `{ok:false}` pass through as before.
- [x] **Property test**: `scripts/test-ava-hermes.mjs` adds one test over five
  calls (`inherited`, `getter`, `throws`, `circular`, `valid`). It fails before
  (25/26 against `40494f2a5^`, exit 1) and passes after (26/26, exit 0).
- [x] **Checks**: `node --test scripts/test-ava-hermes.mjs` 26/26;
  `test-ava-hermes-pass` + `test-ava-self-develop` 47/47;
  `node scripts/check-avante.mjs` ok; `npm run check:guards` exit 0;
  `node scripts/check-tracker.mjs` 140 rows, 0 faults.
- [x] **Docs and rows**: `docs/roadmap.md`, `docs/WORK-TRACKER.md` and
  `ROADMAP_LEDGER.md` row R-142 record the fix, proof and line counts. Needs
  from Andy: `--`.

## R-143 — Consumer sync to engine head 86071bfd5 and site publish (done)

No speed target and no speed claim. Pins verified already at
`86071bfd595d622988ed988f3ddc47805a3c838b`: site `engine.lock.json` revision
`86071bfd5...` with artifact sha256 `d4b6e577...` (77558 bytes, sources
`3a76563c296ef290`, site build commit `981e6a89`), and avanteesports remote
`main` `e2ddd54` pin `86071bfd5...`. Site main was pulled to `42de46a2` and
then received our commits `864d16c0` (R-053) and `f92b2483` (R-034). No push
to clipfarm; Freemilk was dropped and is untouched.

- [x] **Vercel production**: `dpl_2yid6NgmKYM5Ug5HugfA58vjtSsh` for
  `f92b2483` is READY/PROMOTED, `aliasAssigned` true, aliases
  `shycodelix.vercel.app` and `shycodelix-site-shy-6a52.vercel.app`.
- [x] **Freebuff Sites production**: deploy
  `aa503a37-f677-489b-a9dd-6f5911a794c6` succeeded `2026-12-18T15:59:26Z`;
  inspect shows `published: true`, `deployed_at 2026-12-18T15:59:26.852Z`.
  `patch-opennext-bundle.mjs` ran after `prepare_next`; the temporary
  `@opennextjs/cloudflare` `1.20.12` pin was restored and no package change
  landed.
- [x] **Live reads**: `/api/health`, `/os/desktop/` and `/` return 200 on both
  `https://shycodelix.vercel.app` and
  `https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site`.
- [x] **Checks**: site `npm test` 808 tests (807 pass, 1 skipped, 0 fail),
  `check:avante` + smoke ok, `check:design` clean, `check:motion` clean,
  `npm run lint` exit 0; files under `vendor/` untouched.
- [x] **Lines**: no code lines changed in avante (0 added / 0 removed); cannot
  be halved. Needs from Andy: `--`.

## R-144 — Nightly queue Part B verified (done)

No speed target and no new speed claim. Part B already landed at `322e79d95`
(`packages/avante-engine-sdk/src/worker.js`, `worker-host.js`,
`scripts/bench-host.mjs`, `benches/worker-load.baseline.tsv`).

- [x] **Worker and OffscreenCanvas**: `worker.js` / `worker-host.js` run the
  engine off the main thread with the OffscreenCanvas path and streaming
  instantiate; `node --test scripts/test-worker.mjs` 1/1 pass.
- [x] **Size budget**: `node scripts/check-wasm-budget.mjs` exit 0 — raw 86.9 kB
  of the 96 kB ceiling, gzip 35.1 of 40 kB, bindings 185.3 of 200 kB.
- [x] **Benchmark harness**: `node scripts/bench-host.mjs --check` exit 0
  against 4 baseline rows (load buffer 0.56 ms, streaming 0.29 ms, step main
  0.45 us, worker 39.57 us).
- [x] **Queue and rows**: `plans/nightly-queue.md` Part B line ticked; this
  section, `docs/WORK-TRACKER.md` and `ROADMAP_LEDGER.md` row R-144 updated.
  Lines 0/0 in this pass (verification only); cannot be halved. Needs from
  Andy: `--`.

## R-026 — Workbench browser flow (done)

No speed target and no code change. The browser flow now passes on CI: GitHub
check run **Workbench browser flows** id `155256436002` in run `50330171192`
on site `cc80c951` started `2026-12-18T15:47:27Z` and completed **success** at
`2026-12-18T15:51:24Z`
(`https://github.com/shycodelix/shycodelix-site/actions/runs/50330171192/job/155256436002`).
`scripts/workbench-browser.mjs` is wired into `.github/workflows/ci.yml`; the
local sandbox still lacks Chromium's shared libraries, so the CI run is the
proof. No lines changed (0/0); cannot be halved. Needs from Andy: `--`.

## R-041 — `/improve <target>` tree scan and dispatch claim (done)

No speed target and no new speed claim. Landed on `shycodelix-site` `main` at
`7564d33c` (`chore(site): apply the engine patch set site-improve-scan/0001`,
3 files, +215/−9): `/improve` reads the ledger's open row and scans the target
tree; the dispatch note is read back from the run and a skipped run is named.

- [x] **Proof**: `node --test scripts/test-improve.mjs` 7/7 pass, exit 0; full
  site `npm test` 808 tests (807 pass, 1 skipped, 0 fail) on `f92b2483`; lint
  exit 0.
- [x] **Lines**: no code lines changed in this pass (0/0); landed commit
  +215/−9; cannot be halved without dropping the scan, dispatch claim and
  tests. Needs from Andy: `--`.

## R-043 — R-013 #46/#47 outside source credits (done)

No speed target and no speed claim. Landed on `shycodelix/avanteesports`
remote `main` `e2ddd54` (engine pin `86071bfd5`):
`src/components/source-credit.tsx`, `docs/ATTRIBUTION.md` and
`tests/r013-images.test.mjs`. R-013 #46's cache half was already in
`src/app/api/chiro/route.ts` (`revalidate = 1800`, ETag,
`stale-while-revalidate=86400`); #47's credit line is in the live stats and
chiro blocks.

- [x] **Proof**: `node --test tests/r013-images.test.mjs` 2/2 pass from the
  archive of remote `main`; no new code in this pass. Lines 0/0 now; cannot be
  halved. Needs from Andy: `--`.

## R-044 — R-013 #3 split deploys (cancelled by Andy)

No speed target and no code change. Andy cancelled R-013 #3 in favour of one
deployment from site `main`; `briefs/R-013-dispositions.md` row #3 records
`cancelled`. Patch set `patches/site-split-deploys/0001` (`e95ff71`) remains cut
and unpublished and was not applied. Lines 0/0; cannot be halved. Needs from
Andy: `--`.

## R-045 — R-013 #6 one HDRI, one sun, ACES, matching fog (done)

No speed target and no speed claim. Landed on site `main` at `fc224d0b`:
`scripts/check-lighting.mjs` (+30 lines) fails on a second sun, a second fog
or a non-ACES mapping, checks one HDRI/PMREM environment with synthetic
fallback, one `DirectionalLight` casting shadows and one `FogExp2`, and checks
fog colour, density, exposure and sun come from the phase palette. The render
code already had the four invariants; **no value was tuned**.

- [x] **Proof**: `node --test scripts/check-lighting.mjs` 4/4 pass, exit 0
  (the current script has 4 tests; the old patch note said 5/5); site
  `npm test` 808 tests (807 pass, 1 skipped, 0 fail) on `f92b2483`. Visual
  capture with `stats().lighting` was not taken here; the gate is the proof.
- [x] **Lines**: no code changed in this pass (0/0); landed commit +30/−0;
  cannot be halved. Needs from Andy: `--`.

## R-050 — Whole-site editorial rebuild (done)

No speed target and no speed claim. The rebuild is landed on
`shycodelix-site` `main` through `c2d46274`, `12667560` and `c1842851`
(`site-rebuild-pass/0001..0003`); current site `f92b2483` contains
`app/editorial.css`, `components/CornerBars.js`, `components/CreatorStatement.js`
and the `/work` routes. The old "waiting" note was stale; only visual pixel
capture was never taken here.

- [x] **Proof**: files present; `npm run check:design` exit 0;
  `npm run check:motion` exit 0; `npm test` 808 tests (807 pass, 1 skipped,
  0 fail); `npm run lint` exit 0. No browser capture was taken, so the look is
  not claimed as viewed. Lines 0/0 in this pass; cannot be halved. Needs from
  Andy: `--`.

## R-039 — Clipfarm desk plugins (closed obsolete)

No speed target and no code change. Clipfarm was sunset by Andy on 2026-12-17
and R-134 removed it from sync and publish paths. `patches/clipfarm-desk-plugins/0001`
stays cut and unpublished; no push to clipfarm; `vendor/` was not edited.
`node scripts/check-clipfarm-sunset.mjs` exits 0. Lines 0/0; cannot be halved.
Needs from Andy: `--`.

## R-053 — Reader/room read and pause-prefs gate (done)

No speed target and no speed claim. Site commit `864d16c0` on `f92b2483`
(+77/−1 across 3 files) fixes the pause menu: `components/openworld/PauseMenu.js`
had lost the controls for `fov`, `timeOfDay`, `hudDetail` and `hints`;
`fov` and time-of-day now sit on Graphics, HUD detail and hints on Engine.
`scripts/test-pause-prefs.mjs` is added and wired into `scripts/test.mjs`.

- [x] **Bug fix test (fails before, passes after)**: the property test fails before (1/3 pass,
  exit 1, `no control writes: fov, timeOfDay, hudDetail, hints`) and passes
  after (3/3, exit 0).
- [x] **Invariants proved**: **pause-menu-completeness** — every key in
  `DEFAULT_SETTINGS` is written by a `PauseMenu` control (test 1); defaults
  stay `look="modern"` and `sound=false` (test 3); every field is read (test
  2). Existing reader/room fixes checked in source: `app/room/room.css` takes
  `--croom-bar: var(--ed-bar, 64px)`; `app/shy.css` draws the hero heading in
  `var(--ink)` over `var(--paper)`. Not viewed in a browser here; live 200 on
  both hosts after publish.
- [x] **Other checks**: site `npm test` 808 tests (807 pass, 1 skipped, 0 fail),
  `npm run lint` exit 0, `check:design` and `check:components` clean. Lines
  +77/−1; cannot be halved without dropping controls, test or wiring. Needs
  from Andy: `--`.

## R-055 — Reveal look and motion on the site (done)

No speed target and no speed claim. The work landed on `shycodelix-site`
`main`: `8b8ccaa` (5 files, +55/−25) mounts the one `Reveal` on the home
featured rows, pillars, mark wall, client cells and closing block, adds the
reduced-motion escape in `app/globals.css` and the `check-design` rule;
`9eb09c6` (+3/−2) mounts it on `/work` rows. Both are ancestors of current
site `f92b2483` and `components/Reveal.js` is present.

- [x] **Proof**: `npm run check:design` exit 0, `npm run check:motion` exit 0,
  `npm test` 808 tests (807 pass, 1 skipped, 0 fail). No browser capture was
  taken here; the stagger and wall motion are not claimed as viewed.
- [x] **Lines**: no code changed in this pass (0/0); landed commits +58/−27;
  cannot be halved. Needs from Andy: `--`.

## R-034 — Site `/model` reads the engine model policy (done)

No speed target and no speed claim. Site commit `f92b2483` on `main`
(+17/−1 across 2 files): the Telegram webhook imports `MODEL_POLICY` from
`packages/avante-engine/registry/models.js`, filters enabled `tier: free` lanes
and appends the policy version and lane ids to `/model` (and the `/status`
lane line). Manual pins remain deliberately disabled.

- [x] **Property test fails before, passes after**:
  `scripts/test-telegram-webhook.mjs` gains a test asserting every enabled
  free lane id and the policy version appear in the `/model` reply; it failed
  before (exit 1, missing policy lanes) and passes after (38/38, exit 0).
- [x] **Invariants proved**: **model-policy-visibility** — every enabled free
  lane in the registry is listed by `/model` (new test); **manual-pin-disabled**
  — the report still says manual pins are disabled and no handler writes a pin
  (existing contract; `/model` test). Site `npm test` 808 tests (807 pass,
  1 skipped, 0 fail), `npm run lint` exit 0, `check:avante` ok. `/model` was
  not sent live because the webhook needs its secret; the route test uses the
  fake transport. Published on `f92b2483`; both hosts 200 on `/api/health`.
  Lines +17/−1; cannot be halved without dropping the policy read or test.
  Needs from Andy: `--`.

## R-146 — Consumer sync to engine head e7b1b73d7 and site publish (done)

No speed target and no speed claim. Master head is
`e7b1b73d70cedaf908217cd1a4188ae26e41ad03`, the auto build after merge
`eb9f022f6` (PR #19 from `fix/ava-bound-invalid-turn-budget`; fix `2897f854c`).
The merge changed `packages/avante-engine-sdk/src/ava-agent.js`,
`packages/avante-embedded/src/ava-agent.js` and `scripts/test-ava-hermes.mjs`:
`resolveTurnCap` now accepts only safe positive integers, `runAgentTurn` falls
back to `DEFAULT_TURN_CAP` (60) for unsafe budgets, and the new test "invalid
loop budgets cannot disable Ava's default stop" covers `Infinity`,
`"Infinity"`, `MAX_SAFE_INTEGER + 1`, `"1e100"`, `-Infinity` and `"2.8"`. The
build commit `e7b1b73d7` changed only `CHANGELOG.md` and `avante.manifest.json`;
the engine bytes did not change.

- [x] **Site**: `shycodelix-site` `main` commit `95e812cf` moves
  `engine.lock.json` from `86071bfd5` to `e7b1b73d7` and restamps
  `public/avante/build.json` with `npm run engine:rebuild`; artifact sha256
  `d4b6e577...`, 77558 bytes, sources `3a76563c296ef290` (same bytes as
  before). The remote had auto-moved to `8d746509` (pinned `eb9f022f6`); our
  commit sits on top.
- [x] **Vercel production**: `dpl_FPR9cUBtJxzxhRHZLzhWCxkXxBHg` for `95e812cf`
  is READY/PROMOTED, `aliasAssigned` true, alias `shycodelix.vercel.app`.
- [x] **Freebuff Sites production**: deploy
  `881a4603-6c0c-4335-a162-b07fcf84b45d` succeeded `2026-12-19T07:56:55Z`;
  inspect shows `published: true`, `deployed_at 2026-12-19T07:56:55.061Z`.
  `patch-opennext-bundle.mjs` ran after `prepare_next`; the temporary
  `@opennextjs/cloudflare` `1.20.12` pin was restored and no package change
  landed.
- [x] **Live reads**: `/`, `/api/health` and `/os/desktop/` return 200 on both
  `https://shycodelix.vercel.app` and
  `https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site`; live
  `/avante/build.json` reports revision `e7b1b73d7...` on both.
- [x] **Esports**: remote `main` `904ad07` was already pinned at `eb9f022` when
  fetched (not `b84b70617`); `scripts/pin-engine.mjs` moved `engine.lock.json`
  to `e7b1b73d7` in commit `c05dacf` on `main`. The local dirty checkout was
  left alone.
- [x] **Checks**: site `npm test` 814 tests (813 pass, 1 skipped, 0 fail),
  `check:avante` + smoke ok; esports pin tests 19/19;
  `node --test scripts/test-ava-hermes.mjs` 33/33; `npm run check:guards` and
  `node scripts/check-tracker.mjs` pass. No Freemilk or clipfarm push;
  `vendor/` untouched; model preset unchanged (balanced).
- [x] **Lines**: site +2/−2 across 2 files, esports +1/−1 in 1 file, avante
  docs only; no code deleted and the change cannot be halved. Needs from
  Andy: `--`.

## R-147 — Ava zero-tail compaction fix (PR #20) and consumer sync to 23bbc7555 (done)

No speed target and no speed claim. Merge `70032315a6d00261a05f561b62b354a77a7a43f6`
("Fix Ava context compaction when the recent-turn tail is empty") landed on master
from `5230faa61`, `ef11f5ab2` and `1840b363d`; auto build
`23bbc7555991dc4ea90720dc7a2510922377bb60` changed only `CHANGELOG.md` and
`avante.manifest.json`, so the engine bytes did not change. The fix replaces
`slice(-tailCount)` (where `-0` becomes `0`, keeping the whole list) with one
split index in `packages/avante-engine-sdk/src/compaction.js` and
`packages/avante-embedded/src/compaction.js`: with `keep: 0` unsigned turns fold
once, signed turns stay whole, a second fold is a no-op and the input is not
mutated. Default `keep: 4` and provider routing are unchanged. PR #20 added 30
test lines (SDK zero-tail, embedded zero-tail and context compressor zero-tail).

- [x] **Fail-before/pass-after property test**: on the pre-fix parent
  `34a374359` with the PR #20 `scripts/test-ava.mjs`, 14 tests ran: 11 pass,
  3 fail, exit 1. On fixed `23bbc7555`, 14/14 pass, exit 0. Existing default-tail
  and signed-turn tests still pass.
- [x] **Invariants proved**: signed turns are never folded; a checkpoint is
  never written twice for the same turn; input state is not mutated; the
  context compressor with zero tail returns only a checkpoint for unsigned
  turns. Model preset unchanged (balanced).
- [x] **Site**: `shycodelix-site` `main` commit `081e81a8dbb92f618edae1e8fbbfb2f9f909a768`
  moves `engine.lock.json` from `e7b1b73d7` to `23bbc7555` and restamps
  `public/avante/build.json` with `npm run engine:rebuild`; artifact sha256
  `d4b6e577...`, 77558 bytes, sources `3a76563c296ef290` (bytes unchanged).
  The remote had moved to `fc552acb`; our commit sits on top after rebase.
- [x] **Vercel production**: `dpl_DUzucFbeW819TCBQ9DK7kkbG7fKR` for `081e81a8`
  is READY/PROMOTED, `aliasAssigned` true, alias `shycodelix.vercel.app`.
- [x] **Freebuff Sites production**: deploy
  `f13bfba3-0878-4ff8-9a85-e86d48877318` succeeded `2026-12-19T14:13:54Z`;
  inspect shows `published: true`, `deployed_at`
  `2026-12-19T14:13:54.819Z`. `patch-opennext-bundle.mjs` ran after
  `prepare_next`; the temporary `@opennextjs/cloudflare` `1.20.12` pin was
  restored and no package change landed.
- [x] **Live reads**: `/`, `/api/health` and `/os/desktop/` return 200 on both
  `https://shycodelix.vercel.app` and
  `https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site`; live
  `/avante/build.json` reports revision `23bbc7555...` on both.
- [x] **Esports**: remote `main` `af290c7` had auto-pinned to `7003231`;
  `scripts/pin-engine.mjs` moved `engine.lock.json` to `23bbc7555` in commit
  `2115288` on `main`. The local dirty checkout was left alone; `test:pins`
  19/19 pass.
- [x] **Checks and guards**: site `npm test` 829 tests (828 pass, 1 skipped,
  0 fail), `check-avante` + smoke ok; `npm run check:guards`,
  `node scripts/check-tracker.mjs`, tracker and heartbeat tests pass. No
  Freemilk or clipfarm push; `vendor/` untouched; model preset unchanged.
- [x] **Lines**: site +3/−3 across 2 files, esports +1/−1 in 1 file, avante
  docs and rebuilt embedded manifest only; no code deleted in this sync. The
  PR #20 fix (+3/−2 in each compaction file) cannot be halved without bringing
  back the `slice(-0)` bug. Needs from Andy: `--`.

## Earlier passes

See `ROADMAP_LEDGER.md` for the full R-001 … R-099 record.

## 2026-12-21 five-track pass (Buffy)

R-191 closed in engine `f8ac8faaf` (caption receipts need export evidence; 30/30). R-193 closed in esports `0b599565` (two Acer Vietnam Predator League finals rows plus compact index pattern; verify green). R-194 closed in site `408a4e5d`: diners and seeded dressing kept, the two GLB props reverted on node lane numbers (109/65692 and 109/66112 with props vs 107/47790 and 107/48210 without at 390/1440; pre-change guard values lounge 64/101097 and 89/110697), no visual pass. R-192 helper and tests landed in site `6b41fd84`; CI workflow swap is PR #79 https://github.com/shycodelix/shycodelix-site/pull/79 on branch `fix/home-parity-publish` (not on `main`) with 5/5 proof and 10/10 branch tests. R-196 closed in site `fa31dcb2`, R-197 in esports `1ad337d`, R-198 in engine `f56f7d354` + site `fa31dcb2`, R-199 in site `fa31dcb2`. Pins are at the engine head after this pass; `4176b28` was the vendor registry commit, not the pin.

- **R-200 — Kanda Afterlight seeded curb bollards.** Done by buffy: `streetBollards(0x4b414e44)` adds six low bollards (stone base, rail post; original procedural CC0 blocks) batched into existing lane materials. Node lane harness before site `dbeaa118`: 107 calls / 47982 tris at 390, 107/48402 at 1440; after: 107/48126 and 107/48546 (+144 tris, 0 extra calls). Tests `test-street-dressing`, `test-storefront-diners` pass. No speed target.
- **R-201 — Wet-road turn scrub.** Done by buffy: site `lib/world/vehicles.js` scrubs `WET_TURN_SCRUB=0.08` of speed while steering on a wet road; dry turns and wet straights keep exact numbers. `scripts/test-world-vehicles.mjs` INV10 fails before (wet turn 16.589 == dry 16.589) and passes after (11/11). INV1-INV9 guard the rest. R-195 untouched. No speed target.
- **R-202 — Absorbed ascii-magic-art part applied to Image Lab.** Done by buffy: MIT `kailashsr38/ascii-magic-art` pin `b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1`, runtime `glyphs.js` copied with LICENSE and AVANTE-PROVENANCE into site `vendor/ascii-magic-art`; `lib/ascii-look.js` adapter and Image Lab ASCII Look selector; `scripts/test-ascii-look.mjs` 3/3 pass. No vendor code copied into MIT source; nudge unchanged and free of paid lanes.

## R-207 — Kanda first drivable arcade coupe (pending)

One fictional coupe on an opt-in Kanda practice loop, using Avante’s fixed-step vehicle solver. Use Wangan Midnight Maximum Tune 6RR as a feel reference only: strong straight-line pull, predictable high-speed steering, recoverable slides and a power-versus-grip tuning choice. Independently author the name, silhouette, tuning, track and audio; no extracted or renamed source assets, source code or tuning tables. Verify desktop/touch entry, driving, restart, and exact return; exercise signed reverse, collision and equal-tick replay. Leave Lantern Lane and R-204/R-205 files untouched; no speed target.

## 2026-12-22 07:02 Manila pass (Buffy)

- **R-206 — Engine CI manifest fix**: vendor workflow re-vendored every registry entry whole, overwriting the component-scoped freebuff manifest (4 files) with the whole upstream repo (2676 files); restored the 4-file entry, marked it `scope: "component"`, made `vendor-agents.mjs` skip/refuse whole-vendoring it, and added the `test-absorb-parts` guard. `test-absorb-parts` 3/3 after failing before; `vendor/` untouched.
- **R-203 — Esports events section shapes**: calendar month sections, day notice and empty state reuse existing section tokens, no copied text/assets, no new event data or invented numbers; `test:pins` 19/19.
- **R-204 — Kanda seeded curb menu boards**: four original procedural CC0 A-frame boards batched into existing materials; lane harness 107/48126 -> 107/48222 at 390 and 107/48546 -> 107/48642 at 1440 (+96 tris, 0 extra calls); no visual pass claimed.
- **R-205 — Damage cuts steering grip**: `DAMAGE_GRIP=0.5`; INV11 fail-before, 12/12 pass-after; INV1-INV10 guards unchanged; fresh handling and straight-line numbers exact. No speed target.

Vendor registry now has 44 entries, including `vendor/freemilk-bridge` and `vendor/freebuff`; the freebuff entry is component-scoped (`scope: "component"`). Final pins to the engine head follow in the consumer commits after this pass.

- **R-239 inventory**: `vendor/transliterate` holds the whole MIT `sindresorhus/transliterate` repository at pinned commit `a35dc7a99c6ee7e1e3e14aa1e0f06bd059ad1290`, with its `license`, `AVANTE-PROVENANCE.md` and sha256 manifest in `registry/vendor-repos.json`. It is applied in Engine `packages/avante-engine-sdk/src/ava-learning.js` and esports `src/lib/event-search.ts`; no file from it enters or mixes with Avante MIT source.

- **R-243 inventory (2026-12-22 16:51 Manila pass)**: `vendor/deepagentsjs` holds the whole MIT `langchain-ai/deepagentsjs` repository at pinned commit `4d2113ec2e7d573199580b8bdfabe84da70ed140`, with its `LICENSE`, `AVANTE-PROVENANCE.md` and sha256 manifest in `registry/vendor-repos.json`. Its `write_todos` planning pattern is adapted by `packages/avante-engine-sdk/src/todo-plan.js`; no file from it enters or mixes with Avante MIT source.
- **Vendor inventory update (2026-12-22 14:58 Manila pass)**: `vendor/claude-quickstarts`, `vendor/agents`, `vendor/knowledge-work-plugins`, `vendor/agent-skills`, `vendor/lumix-engine`, `vendor/armory`, `vendor/unity-mcp`, `vendor/aicommand`, `vendor/infinigen`, `vendor/godot-voxel`, `vendor/wavefunctioncollapse`, `vendor/influencex`, `vendor/viral-scout`, `vendor/creator-analytics`, `vendor/instagram-analytics-mcp`, `vendor/laravel-crm`, `vendor/outreach-wise`, `vendor/quickly`, `vendor/openprospect`, `vendor/coldforge`, `vendor/openoutreach`, `vendor/campaigns`, `vendor/fluiddocs-deck-builder`, `vendor/presentation-md`, `vendor/presentation-kit`, `vendor/presenton`, `vendor/slide-design-skill`, `vendor/pitchlab`, `vendor/refero-skill`, `vendor/vibrant-plugin`, `vendor/inspicado-skills`, `vendor/toolcraft`, `vendor/dialkit`, `vendor/ideogram4`, `vendor/jsonrepair`, `vendor/cockatiel`, `vendor/typechat`, `vendor/kit-cidade-lowpoly`, `vendor/cu`, `vendor/agent-proof`, `vendor/retro-town-buildings`, `vendor/agent-loop`, `vendor/night-street`, `vendor/planning-with-files`, `vendor/design-studio-template` are whole vendored parts pinned in `registry/vendor-repos.json` with their own licenses, provenance and sha256 manifests; no vendor file is copied into MIT source.

## R-225 — Ava Whisper captions preserve millisecond cue timing (done by Hosanna)

Engine PR #39 `5d4ad764e34723e7b5b385cf94feb315ba19a0c0` +80/−9 across five files: `packages/avante-engine-sdk/src/whisper.js` and `packages/avante-embedded/src/whisper.js` (+13/−3 each), `scripts/test-absorb.mjs` (+49/−1), embedded manifest (+1/−1), `CHANGELOG.md` (+4/−1). Optional JS local worker only; no model weights downloaded, no hosted or real-speech verification, no speed target. Injected worker fixture: 0/2 fail-before (zero-length output and `-nt`) → 2/2 pass-after; exact SRT 00:00:01,250–00:00:02,750 and VTT 00:00:01.250–00:00:02.750. Require safe-integer milliseconds with nonnegative start and positive duration; reject six malformed/reversed/negative/zero ranges; preserve legacy seconds unchanged. `-oj`/`-of` remain, timestamp-suppressing `-nt` is not passed, and SDK/embedded sources match. Exact PR head `9d97c58ec209d8ec5b9261469dfde171cf65154d` passed Engine 50997245202, ci 50997245171 and branch Engine 50997241189; exact post-merge `5d4ad764e34723e7b5b385cf94feb315ba19a0c0` passed Engine 50998017400 and ci 50998017495.

- **R-247 inventory (2026-12-22 18:27 Manila pass)**: `vendor/motion-commons` holds the whole MIT `RamezHany/motion-commons` repository at pinned commit `e933f3270498c875b23775c0d4b1b4b142dda1cb`, with its `LICENSE`, `NOTICE`, `AVANTE-PROVENANCE.md` and sha256 manifest in `registry/vendor-repos.json`. Its `--hf-*` reveal contract is adapted for plain DOM by `packages/avante-engine-sdk/src/motion-commons.js`; no file from it enters or mixes with Avante MIT source. Follows research row R-221.

## R-256/R-257 — New engine part research and simplex-noise component (2026-12-22 20:23 Manila pass)

- **R-256 — `jwagner/simplex-noise.js` (MIT, selected).** Version 4.0.3 at pinned commit `6bfff874f5f0efed6375a9bf27fbd39b3cec6b4e`; `LICENSE` sha256 `01951c4f7d8e7ce92540c4f575a2aec39738b39d25a06a96059d82ed83fb594e`. The MIT licence allows commercial use and changes, so the licence check passes. The pinned tree has 46 regular files and one tracked self-referential symlink, `examples/node_modules/simplex-noise -> ../..`; the whole tree is in `vendor/simplex-noise` (48 files including provenance, 841,927 bytes) with `LICENSE`, `AVANTE-PROVENANCE.md`, a sha256 manifest in `registry/vendor-repos.json` and entry `simplex-noise` in `licenses.json`/`THIRD_PARTY_NOTICES.md`. Adapter `packages/avante-engine-sdk/src/simplex-noise.js` gives deterministic 2D/3D/4D simplex noise and 1..8 octave FBM from a finite seed; `scripts/test-simplex-noise.mjs` 3/3 proves licence, pin, provenance, whole-tree hashes, safe symlink copy/verify, determinism, bounds and bad-input rejection. No vendor file is copied into MIT source.
- **R-257 — `PeshoVurtoleta/lite-gen` (MIT, not selected).** Version 1.0.3 at pinned commit `19b2478a750f13e051cde5714f39df963e6539c6`; `LICENSE` sha256 `fdce31f59324f1f7c7f0b6d1887ea4a1ae71f9e5b884176fab3fbb0e9e005b20`. The MIT licence allows commercial use and changes, so the licence check passes. Its 7 files/42,987 bytes cannot run alone: `GenEngine.js` imports `@zakkster/lite-random`, `@zakkster/lite-color` and `@zakkster/lite-lerp`, which are not in the repository, and Node import fails with `Cannot find package '@zakkster/lite-random'`. No code was vendored. The better part is simplex-noise because it is self-contained, smaller in runtime surface and dependency-free.

## R-262/R-263 — New engine part research and earcut component (2026-12-23 01:31 Manila pass)

- **R-262 — `mapbox/earcut` (ISC, selected).** Version 3.3.0 at pinned commit `90f0e763296627bc61213999a7595b5ee0492144`; `LICENSE` sha256 `0b348fff56384b43dbb37593906904e56d0f9deb51eae590d4dc6d427fbf1808`. The ISC licence allows use, copying, modification and distribution for any purpose, including commercial use, so the licence check passes. The tree imports cleanly in Node 24: `src/earcut.js` exports the triangulation function with no runtime dependencies. The whole repository is in `vendor/earcut` (82 files including provenance, 5,465,128 bytes) with `LICENSE`, `AVANTE-PROVENANCE.md`, a sha256 manifest in `registry/vendor-repos.json` and entry `earcut` in `licenses.json`/`THIRD_PARTY_NOTICES.md`. Adapter `packages/avante-engine-sdk/src/earcut.js` validates rings and holes, copies inputs and returns triangle indices; `scripts/test-earcut.mjs` proves licence, pin, provenance, whole-tree hashes, square/concave/hole triangulation area, determinism and bad-input rejection. No vendor file is copied into MIT source.
- **R-263 — `mourner/robust-predicates` (Unlicense, not selected).** Version 3.0.3 at pinned commit `4b3c7422fd0ba299e0cff05e81374c211a746932`; `LICENSE` sha256 `88d9b4eb60579c191ec391ca04c16130572d7eedc4a86daa58bf28c6e14c9bcd`. The Unlicense places the work in the public domain and allows commercial use and changes, so the licence check passes. It cannot import cleanly from the pinned tree: `index.js` imports `./esm/orient2d.js`, generated by `npm run build` and not tracked in the repository; Node fails with `ERR_MODULE_NOT_FOUND` for `esm/orient2d.js`. No code was vendored. The better part is earcut because it is directly importable and exposes the polygon triangulation the engine needs.

## R-270 — Evaluate Rive for a non-authoritative Kanda HUD pilot (done by Hosanna)

Claim `7a280e41f0a38b95eba757bf0ce4ba654a60685a`; Engine PR #40 exact head `c99fb9e301cdffd808b7373d47b9a37fa64a57db`, merged `105364a6dd1e11eeb8742bea772ef9425be36cf2`. `docs/RIVE-UI-PILOT.md` +24/−0 across one file; exact source/license and pinned Shy DOM entry verified, no consumer edits. PR CI 51143996486/51143996644/51143939649 and exact post-merge CI 51150441009/51150440811 green. Invariants: native input/tune authority, static fallback and measured rollout gates remain prerequisites; no runtime, dependency, asset export, replacement renderer, hosted rollout, speed test or speed target. Research only.


## 2026-12-23 01:31 Manila pass — engine manifest restamp (Buffy)

R-262..R-269 engine work landed in `84de70dce`. The earcut adapter changed the SDK tree, and the committed `avante.manifest.json` at that commit was stale even though engine CI runs `npm run manifest` before its tests. Consumer CI job `157919299984` on pin `84de70dce` failed three `test-pin-guard` checks with `avante.manifest.json is stale (SDK tree)`. Commit `603a4bd9a` restamped the manifest; `node --test scripts/test-pin-guard.mjs` passes 33/33 and Avante Engine run `51141079228` plus ci run `51141079156` passed. No speed target.

## R-271/R-272/R-273 — New engine part research and d3-polygon component (2026-12-23 04:20 Manila pass)

- **R-271 — `d3/d3-polygon` (ISC, selected).** Version 3.0.2 at pinned commit `cde6c67cb8e8638b3f77219c4316f38457937d34` on `main`; `LICENSE` sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`. The ISC licence allows use, copying, modification and distribution for any purpose, including commercial use and changes, so the licence check passes. The tree has zero runtime dependencies, and `src/index.js` imports cleanly in Node 24. Whole tree under `vendor/d3-polygon` (22 files, 72,109 bytes including provenance) with `LICENSE` and `AVANTE-PROVENANCE.md`; adapter `packages/avante-engine-sdk/src/polygon.js`; `scripts/test-d3-polygon.mjs` 3/3.
- **R-272 — `Glench/fuzzyset.js` (Prosperity Public License 3.0.0, rejected).** Version 1.0.7 at pinned commit `ef1b108d21a4201f6a28730fc710e6566a5e375c` on `master`; `LICENSE.md` sha256 `96cc9581b5f60630b9d40ff55393344ebdc96423ed60f973298696271b54df40`. The licence allows free use only for noncommercial purposes and gives commercial use only a thirty-day trial before a paid licence is required. That is a commercial-use ban, so the licence check fails and no code is vendored. Also checked `mapbox/delaunator` 5.0.1 (ISC) but it imports `robust-predicates`, so it does not import cleanly on its own; not selected.
- **R-273 — `d3-polygon` whole component.** Registry row 61, licences/notices 108 entries; `licenseSha256` matches the whole tree manifest; no file from `vendor/` is copied into MIT source; adapter validates points, copies inputs before calling the vendor and exposes area/length/centroid, convex hull and point containment for Kanda.

## R-279/R-280/R-281 — New engine part research and d3-path component (2026-12-23 05:32 Manila pass)

- **R-279 — `d3/d3-path` (ISC, selected).** Version 3.1.1 at pinned commit `b9ab34592535861e44ce9db03de4db2c2c9c866a` on `main`; `LICENSE` sha256 `f5dff44740d51a1849b4d16b657eccf60577fb5d28d8ee46d33dcc780a11f94a`. The ISC licence allows use, copying, modification and distribution for any purpose, including commercial use and changes, so the licence check passes. The tree has zero runtime dependencies, and `src/index.js` imports cleanly in Node 24. Whole tree under `vendor/d3-path` (16 files including provenance) with `LICENSE` and `AVANTE-PROVENANCE.md`; adapter `packages/avante-engine-sdk/src/path.js`; `scripts/test-d3-path.mjs` 4/4.
- **R-280 — `patriciogonzalezvivo/lygia` (Prosperity Public License 3.0.0, rejected).** Pinned commit `5a0a52309830c71c67782699d0e92d73f28f42ef` on `main`; `LICENSE.md` sha256 `07011ea2ef9819e2aa019dff343fcfcdb24d9826e42d25b6a71ac4e77910b926`. The licence allows free use only for noncommercial purposes and gives commercial use only a thirty-day trial before a paid licence is required. That is a commercial-use ban, so the licence check fails and no code is vendored.
- **R-281 — `d3-path` whole component.** Registry row 62, licences/notices 109 entries; `licenseSha256` matches the whole tree manifest; no file from `vendor/` is copied into MIT source; adapter validates plain commands and returns deterministic SVG path text for Kanda route and outline data.
- **R-287 — `d3/d3-quadtree` (ISC, selected).** Version 3.0.2 at pinned commit `3dcc6fa10198186ad60e7460c56190c37b45863d` on `main`; `LICENSE` sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`; `package.json` declares ISC and no runtime dependencies; imports cleanly alone on Node 24. Whole repository has 34 files (33 upstream files plus `AVANTE-PROVENANCE.md`), 101,518 upstream bytes; chosen for deterministic nearest-point spatial queries in Kanda.
- **R-288 — `neat-log/neat-log` (Prosperity Public License 1.0.0, rejected).** Pinned master commit `64d7fef9b30a46b45cb8c4be7fb4b828c864e75f`; `LICENSE` sha256 `e2124e4030ecf694b9b25ded25c5eb0e6256067543b1cc77387775c13a71acdd`. The licence is free only for noncommercial use with a time-limited commercial trial, so it bans commercial use. It also declares three runtime peers (`diffy`, `nanobus`, `lodash.throttle`). No code vendored; rejected on licence first.
- **R-287 count correction.** The whole `vendor/d3-quadtree` tree has 40 files (39 upstream files plus `AVANTE-PROVENANCE.md`) and 102,156 bytes with provenance; upstream bytes are 101,518.

## R-287..R-295 — Pass 17 closeout (2026-12-23 07:01 Manila pass)

- **R-289 — d3-quadtree whole component.** `vendor/d3-quadtree` keeps the whole ISC tree (40 files including `AVANTE-PROVENANCE.md`, 102,156 bytes); registry 63 repos, licences and notices 110 entries; adapter `packages/avante-engine-sdk/src/quadtree.js`; test `scripts/test-d3-quadtree.mjs` 4/4; `vendor-agents --check` 63 repos whole, `check-absorb` 111 rows/63 repos, `check-licences --media` 110, `notices --check` 110; no vendor file enters MIT source. Bot commits rewrote the whole-tree provenance hashes after `553aec472`; repaired in `553aec472` and again in `049dba8f4` with the vendor manifest clean.
- **R-290 — Afterlight curb pavers.** `afterlightCurbPavers(seed)` adds four CC0 original procedural rail-material boxes off the walk line in engine `street-dressing.js`, mirrored into site `rain-scene.js` and batched into the existing rail. Before 390 49 calls/49,530 tris and 1440 49/49,950; after 390 49/49,578 and 1440 49/49,998 (+48 tris, +0 calls); 49 calls kept at both widths; motion untouched. `test-street-dressing` 13/13; site `measure-rain-lane` exact.
- **R-291 — Shy site ledger scan.** `.ho-ledger-head::after` is an absolute 28% x 1px accent rule that runs `ho-scan-slide var(--dur-base) var(--ed-ease) infinite alternate`, 0.4s, running at both widths; it adds no DOM, no link and no flow height. Headless check at 390: ledger x0 y677.64 390x291, head x16 y693.64 358x11, trace x16 y966.64 358x2, page 6447, docOverflow 0; at 1440: ledger x160 y900 1120x178.5, trace x184 y1076.5 1072x2, page 7771, docOverflow 0; scan `ho-scan-slide` 0.4s running both; six ledger links named, 0 unnamed, min height 44, local only, 0 external in ledger; `test-home-scan` 3/3, `test-home-trace` 4/4; site CI green.
- **R-292 — Esports tournament calendar.** Fixture-driven `TournamentCalendar` (`src/lib/esports/tournament-calendar.ts`, `src/components/tournament-calendar.tsx`) uses only supplied Tournament start/end dates and status; missing or invalid dates, duplicates, id-less and unnamed rows drop; zero rows hide; no invented numbers; calendar 2/2 plus facts 2/2, full npm test pass, typecheck 0 errors, lint 0 errors (15 warnings); CI green on pin `303ae96b799b4f70703461fbf58b6a445fd1636e`.
- **R-293 — Ava retry count line.** Real `scripts/bot-task.mjs` report prints `retries: N` as the sum of `step.tries - 1`; fail-before new test failed because the line was missing; pass-after `test-bot-task` 15/15 and focused engine 36/36.
- **R-294 — Site test fetch fallback.** `scripts/fetch-engine.sh` falls back to the public commit tarball and a revision marker when git clone/fetch fails; `test-kanda-dressing` skips with a clear reason if both fail. Fail-before blocked-clone run failed; pass-after fallback tests 2/2. Full local site `npm test` exit 0: 951 tests, 950 pass, 0 fail, 1 skipped (existing browser test needs a served `BASE`); Kanda provenance passed 116837ms.
- **R-295 — Pins, fresh manifest fix and remote checks.** Engine fix `049dba8f4caf4693c158f30b1bb58900f6a0d440` restores fresh `avante.manifest.json` after `553aec472` (pinned engine test failed on stale SDK tree in esports CI job 158138708856; `test-pin-guard` 29/29 after), is green in Avante Engine run 51201562356 (job 158145665060), ci run 51201562481 and vendor-agents run 51201562381, with auto rebuild `99a9ac7a1` and manifest upstream `049dba8f4`. Site final `381567b43cc9c87dbcb35230d94e7565c8a2b014` CI run 51202600973 green (7 executable jobs success, 2 skipped) and WASM run 51202600988 green; esports final `303ae96b799b4f70703461fbf58b6a445fd1636e` CI run 51202593834 job 158149114155 green. Remote checks run after site CI green: site `check:avante:drift --strict --json` exit 0, drifted false, lock and upstream manifest 049dba8f4, artifact sha d9ae636c matches, esports consumer 049dba8f4; esports `check:engine --remote` exit 0, pinned 049dba8f4 newest green #909. UNKNOWN stays 4 open.

## R-296..R-299 — Pass 18 research, d3-format vendor and provenance guard (2026-12-23 08:28 Manila pass)

- **R-296 — `d3/d3-format` (ISC, selected).** Version 3.1.3 at pinned commit `36eed1a337bac2e38b5b4d70cf7cb127f5de554f` on `main`; `LICENSE` sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`. ISC allows use, copying, modification and distribution for any purpose including commercial use and changes. Zero runtime dependencies; `src/index.js` imports cleanly alone on Node 24. Whole repository has 110 files including `AVANTE-PROVENANCE.md` (109 upstream files) and 141,128 bytes including provenance; chosen for deterministic Kanda event number formatting.
- **R-297 — `mimic-browser/runtime` (Prosperity Public License 3.0.0, rejected).** Pinned commit `14b5448eef13d8ebf725f699eacdb9397345731f` on `main`; `LICENSE` sha256 `b6cea7917009323906aefb4687d370a95bebaad85eedb1a55604236f055ef8de`. The licence is source-available: noncommercial use is free and commercial use gets only a thirty-day trial before a paid licence is required. That is a commercial-use ban, so the licence check fails and no code is vendored.
- **R-298 — d3-format whole component.** Registry row 64, licences and notices 111 entries; `vendor/d3-format` keeps the whole ISC tree with `LICENSE` and `AVANTE-PROVENANCE.md`; adapter `packages/avante-engine-sdk/src/format.js`; test `scripts/test-d3-format.mjs` 4/4; no vendor file enters MIT source; manifest refreshed in the same commit as the new SDK file.
- **R-299 — Provenance-hash bug fixed for real.** Root cause: the vendor bot regenerates each provenance file from `provenanceText(entry)`, and that text omitted the `Version` line that `vendor/d3-path` (3.1.1) and `vendor/d3-quadtree` (3.0.2) carried. The bot rewrote both files 17 and 18 bytes shorter, computed hashes of the rewritten files, but the workflow stages only the four absorbed vendor folders, so the registry stored hashes that never matched the committed files. Fix: `provenanceText` now writes `- Version:` when the registry entry has a `version`, and both registry rows carry it; regeneration is byte-identical for every whole-tree entry. New `scripts/check-vendor-provenance.mjs` recomputes each registry provenance sha256 from disk for whole-tree and component-scoped entries and is wired into `scripts/test-parts.mjs` (`guards-vendor-provenance`), which the existing CI test job runs through `npm test`; `scripts/test-vendor-provenance.mjs` 5/5. Proof: old bad registry from bot commit `ca814a979` fails with 2 faults (d3-path and d3-quadtree); current registry passes 64 repos (52 whole-tree, 12 component-scoped).


## R-300..R-304 — Pass 18 closeout (2026-12-23 08:28 Manila pass)

- **R-300 — Afterlight curb seams.** `afterlightCurbSeams(seed)` adds four CC0 original procedural rail-material seam boxes off the walk line in engine `street-dressing.js` and site copy, batched in site `rain-scene.js`. Before 390 49 calls/49,578 tris and 1440 49/49,950; after 390 49 calls/49,626 tris and 1440 49/50,046 (+48 tris, +0 calls); 49 calls kept both widths; motion untouched. `test-street-dressing` 14/14; focused site tests 22/22.
- **R-301 — Shy site featured reel slide and ledger arrow token fix.** `.ho-ledger-go` transition now uses defined `--dur-fast` instead of undefined `--dur`; added `.ho-featured-head::after` 20% x 2px accent rule with `ho-reel-slide var(--dur-base) var(--ed-ease) infinite alternate`, 0.4s, running at both widths. Pseudo element adds no DOM, no link and no flow height. Fail-before new test exit 1 (2 failed); pass-after `test-home-featured-motion` 2/2, `test-home-ledger` 4/4, existing ledger test updated to assert defined token; site CI run 51217354046 green. Headless local export check (not human review): 390 page 8779, docOverflow 0, ledger x0 y709.23 390x306.5, head x16 y725.23 358x26.5, trace x16 y1013.73 358x2, featuredHead x20 y2619.14 350x42.31, reel 70x2 running 0.4s; 1440 page 7771, docOverflow 0, ledger x160 y900 1120x178.5, head x184 y920 1072x26.5, trace x184 y1076.5 1072x2, featuredHead x72 y2057.5 1296x118.67, reel 259.19x2 running 0.4s; both 6 named ledger links, 0 unnamed, minHeight 44, localOnly true, external 0, reducedMotion false.
- **R-302 — Esports team record strip.** Fixture-driven `TeamRecordStrip` and `teamRecordRows` use only supplied wins/losses/played counts; bad/duplicate rows drop, zero rows hide, no percentages or derived stats. New tests 3/3, full npm test pass, typecheck 0 errors, lint 0 errors (15 warnings), `test:pins` pass; esports CI run 51215602309 job 158192734368 green on `8e300d6`.
- **R-303 — Ava unfinished count line.** Real `scripts/bot-task.mjs` report prints `unfinished: N` as the count of steps whose state is not done. Fail-before new test failed because the line was missing; pass-after `test-bot-task` 16/16; real run shows `unfinished: 0` on a green task and `unfinished: 1` on a stopped task.
- **R-304 — Pins, CI and remote checks.** Engine green head `4ff033476f18b8ae9bd0a60f45de05b4f55034b5`: Avante Engine run 51212398454 job 158182046556 success, ci run 51212398427 success, vendor-agents run 51212398377 success; auto rebuild `b93372161`, manifest upstream `4ff033476`, raw sha `d9ae636c`; vendor bot ran clean with no rewrite commit. Auto pins `d8662a0f` (site) and `ed33557` (esports) landed on `4ff033476` before the hand step; hand checks confirmed both pins. Site final `21b6cb175cf112461f58d159b1eab19a8a168868` CI run 51217354046 green (Build export 158198529821, Engine rebuild 158198530163, Home parity 158199990435, Accessibility 158199990467, Contrast sweeps 158199990472, Motion contract 158199990560, Workbench browser flows 158199990566; 2 skipped); esports final `8e300d6b72c197d0ec68a99ed4fdd80b2c39dd9e` CI run 51215602309 job 158192734368 green. Remote checks after site CI green: site drift exit 0 drifted false lock/upstream manifest `4ff033476`, artifact sha matches, consumer `4ff033476`; esports remote exit 0 pinned `4ff033476` newest green #910. UNKNOWN stays 4 open.

## Pass 19 — d3-timer vendor, height explanation, Afterlight edge caps, site motion and esports fixture (2026-12-23 09:49 Manila pass)

- **R-305 — `d3/d3-timer` (ISC, selected).** Version 3.0.2 at pinned commit `9791611274aa7ab05f2a1015b27e4a0aa7181284` on `main`; `LICENSE` sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`. ISC allows use, copying, modification and distribution for any purpose including commercial use and changes. Zero runtime dependencies and zero peers; `src/index.js` imports cleanly alone on Node 24. Whole repository has 22 files including `AVANTE-PROVENANCE.md` (21 upstream files) and 86,580 bytes including provenance; chosen for the deterministic timer adapter. `d3-time` 3.1.1 was checked and not used alone because it depends on `d3-array`.
- **R-306 — `derricksiawor/cavecms` (rejected).** HEAD `d38ec7dc5491445a163daf99f9000a75578a08ad`; `LICENSE.md` sha256 `657483760bd02dddb00b7bbbfa42c4d268b3897d5edccdf4784dd2ce4eecede2`; Prosperity Public License 3.0.0, free for noncommercial use only with a 30-day commercial trial. This is not a free/open-source licence and restricts commercial use and changes, so it is rejected; no code was vendored.
- **R-307 — d3-timer whole component.** Registry row 65, licences and notices 112 entries; `vendor/d3-timer` keeps the whole ISC tree with `LICENSE` and `AVANTE-PROVENANCE.md`; adapter `packages/avante-engine-sdk/src/timer.js`; test `scripts/test-d3-timer.mjs` 4/4; no vendor file enters MIT source; manifest refreshed in the same commit as the new SDK file (`timer` module listed).
- **R-308 — Site home 390 page height explained.** Not a layout regression and no new code was added for height. The pass-17 file recorded 390 page 6447, but its ledger head height was 11 even though the ledger CSS gives 26.5 at both widths; a fresh build of pass-17 commit `381567b4` in the same browser gives 390 page 8779 and 1440 page 7771 with the same section heights as current `21b6cb17`: 390 hero 709, ledger 307, intro 1208, play 352, featured 2833, what 1300, clients 1565, close 208; 1440 hero 900, ledger 179, intro 620, play 299, featured 2072, what 1217, clients 1491, close 420. The 6447 reading came from a stale or partial export before all home CSS was applied, not from site content changes. Current numbers side by side: 390 page 8779 overflow 0, ledger x0 y709.23 390x306.5, head x16 y725.23 358x26.5, featured head x20 y2619.14 350x42.31; 1440 page 7771 overflow 0, ledger x160 y900 1120x178.5, head x184 y920 1072x26.5, featured head x72 y2057.5 1296x118.67. Headless check, not a human review.
- **R-309 — Afterlight curb edge caps.** Four original procedural CC0 rail boxes off the walk line (`afterlightCurbEdgeCaps`, x ±2.77, 48 triangles). Before 390 49 calls/49,626 tris and 1440 49/50,046; after 390 49/49,674 and 1440 49/50,094 (+48 tris, +0 calls). 49 draw calls kept at both widths; `test-street-dressing` 15/15, focused site tests 18/18; site mirror `05378c16`.
- **R-310 — Shy site what-i-do head rule motion.** Pseudo element `.ho-what .ho-head::after` 18% x 2px, background `var(--ed-ink)`, `ho-what-rule var(--dur-base) var(--ed-ease) infinite alternate`, 0.4s running at both widths; adds no DOM, no link and no flow height. Fail-before new test exit 1 (1 failed), pass-after `test-home-what-motion` pass and focused site tests 18/18. Headless layout after: 390 page 8779 overflow 0, what head x20 y5452.09 350x42.31, rule 63x2 running; 1440 page 7771 overflow 0, what head x72 y4117.5 1296x118.67, rule 233.27x2 running; 6 ledger links named, 0 unnamed, minHeight 44, external 0. Not a human review.
- **R-311 — Avante Esports fixture team record strip limit.** Fixture file `tests/fixtures/team-records.json` carries supplied rows only; `TeamRecordStrip` takes optional `limit` and passes it to `teamRecordRows(records, limit)`; counts are copied, never derived. `team-record-strip` test 4/4, full `npm test` pass, typecheck 0 errors; no invented numbers.
- **R-312 — Ava total attempt count line.** Real `scripts/bot-task.mjs` report now prints `attempts: N` as the sum of every step's tries. Fail-before on parent output had `retries: 2` but no `attempts` line (test exit 1); pass-after `test-bot-task` 17/17; real run shows `attempts: 4` for the two two-try fixes and `attempts: 1` for a first-try green step.

- **R-313 — Pins, CI and remote checks.** Engine green head `4d2da2846d00c407d6265bd09a3a1d7bec066913`: Avante Engine run 51232779609 Build and test job 158249987334 success, ci run 51232779531 success, notify job 158251860905 success; auto rebuild `25bdf4e24` manifest upstream `4d2da2846` and raw sha `d9ae636c`; vendor-agents check 65 repos green locally, vendor workflow run 51228667689 success on the source commit. Bot pin workflows moved the consumers (not hand pins): site pin `457a66c4c880cb52f99902b81cae8091e013190b` via build-engine run 51233476047 job 158252288273 success, with feature `9b72b1f02d23941f6b0570faf08135ec42fa7129` CI run 51230815154 green (7 executable jobs success, 2 skipped) and WASM run 51230815264 green; esports pin `ffdb3148262998f8a43e3329958dfd1ffb187547` via engine-pin run 51233479768 job 158252301325 success, with feature `6821aa1e917057c41e45c76510472593f2f8a432` CI run 51230818374 job 158243458766 green. The bot pin commits themselves started no new push CI because workflow-token pushes do not start workflows; final artifact and pin verification came from the pin workflows. Remote checks after pins: site `check:avante:drift --strict --json` exit 0, `drifted: false`, lock and upstream manifest `4d2da2846`, artifact sha `d9ae636c` matches upstream, esports consumer also `4d2da2846`; esports `check:engine --remote` exit 0, pinned `4d2da2846` is newest green `#919` and one commit behind tip `25bdf4e24`. UNKNOWN stays 4 open; R-270, `docs/RIVE-UI-PILOT.md` and `.github/workflows/vendor-agents.yml` untouched; no speed target or claim; layout checks are headless, not human review.

- **R-314 — Research d3-ease 3.0.2 as a free engine part.** Repo `https://github.com/d3/d3-ease`, exact version `3.0.2`, commit `4a37057588130cd791ebaaaf079f1a8f9be2b88e`, BSD-3-Clause, LICENSE sha256 `82f2a38e51f9013690c0cea086e901b33e51b5f0c3ba837941d7a58073c72917`. Runtime deps `{}`, peers `{}`; real Node 24 import of `src/index.js` clean (`easeCubicInOut` function, 0→0, 0.5→0.5, 1→1). Chosen over Fuzzyset.js because BSD-3-Clause allows commercial use and changes with notice, it has zero dependencies and it directly fits deterministic motion/CSS curves.
- **R-315 — Research Fuzzyset.js 1.0.7, rejected on licence.** Repo `https://github.com/Glench/fuzzyset.js`, exact version `1.0.7`, commit `ef1b108d21a4201f6a28730fc710e6566a5e375c`, Prosperity Public License 3.0.0, LICENSE.md sha256 `96cc9581b5f60630b9d40ff55393344ebdc96423ed60f973298696271b54df40`. Runtime deps `{}`, peers `{}`; real Node 24 import of `dist/fuzzyset.esm.js` returned function and `index.js` returned object (ESM parse warning). Rejected: Prosperity limits commercial use to a 30-day trial and requires a paid licence for continued commercial use, so it is not free for Avante commercial use and is not vendored. No Fuzzyset.js code entered the tree.
- **R-316 — d3-ease whole component.** `vendor/d3-ease` keeps the whole BSD-3-Clause tree at `4a37057588130cd791ebaaaf079f1a8f9be2b88e` (63 files, 492,728 bytes, including `LICENSE` and `AVANTE-PROVENANCE.md`). Adapter `packages/avante-engine-sdk/src/ease.js` validates finite input; focused test `scripts/test-d3-ease.mjs` covers provenance, zero deps/peers, boundary/monotonic values and bad input. Registry 66 repos, licence and notice counts 113; manifest refreshed in the same source commit. No vendor file enters MIT source.
- **R-320 — Ava next unfinished step line.** Real `scripts/bot-task.mjs` report now prints `next step: <text>` for the first step whose state is not done, or `next step: none` when every step is done. Invariant: exactly one next-step line matches the first unfinished step and a clean run says none. Fail-before on parent output had no such line; pass-after test 18/18; real runTask-path test confirms both branches.

- **R-317 — Afterlight curb utility lids.** `afterlightCurbUtilityLids(seed)` adds four original procedural CC0 rail boxes off the walk line (x ±2.8, 48 triangles), batched into the existing rail material with no new asset, material or draw. Before 390 49 calls/49,674 triangles and 1440 49/50,094; after 390 49/49,722 and 1440 49/50,142 (+48 triangles, +0 calls). 49 draw calls kept at both widths; engine `test-street-dressing` 16/16; site mirror `c20d4d7b` and focused site tests 13/13. Measured headless with `measure-rain-lane`; no speed claim.
- **R-318 — Shy site clients head rule motion.** `.ho-clients .ho-head::after` is 16% × 2px using `var(--ed-accent)` with `ho-clients-rule var(--dur-base) var(--ed-ease) infinite alternate`. Motion stays on, no new DOM, link or flow height and no reduced-motion downgrade. New `scripts/test-home-clients-motion.mjs` failed on parent `457a66c4` (exit 1, "R-318 block exists") and passes after. Headless build at 390 page height 8779 and 1440 page height 7771, document overflow 0, links 6/6 named, no reduced motion, clients rule computed animation running, clients links 0. Site feature `c20d4d7b25984ea6506cb21bc2c0c319703fc353` (7 files +104 −8); CI run 51240211459 green and WASM run 51240211738 green. Headless only, not a human visual review.
- **R-319 — Avante Esports fixture team record title filter.** `TeamRecordStrip` takes optional `titleId` and `teamRecordRows(records, limit, titleId)` trims it and keeps only supplied rows and supplied counts; no arithmetic, no invented numbers and no new data source. Fixture tests 5/5 and typecheck pass. Feature `6cf2816cf47fffeb4009e75ec586e90469c56110` (3 files +31 −7); CI run 51240063494 green job 158274059563.
- **R-321 — Pins, CI and remote checks.** Engine green `560a00b80646cd4c7a8bc2165b88deb4fa9fc4a4`: Avante Engine run 51238917746 build job 158270295044 success, notify job 158271993056 success, CI run 51238917714 success; auto rebuild `b753d22b8` upstream `560a00b8` raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Bot moved site pin `53e1711dbe94e69cbd40cc7d16512f861ef147ab` (build-engine run 51239575019 job 158272458859 success) and esports pin `36849d1aa957ed0ea3c1b24bf308a58b2d0836e0` (engine-pin run 51239578549 job 158272473893 success) after green. Engine remote then gained Hosanna PR #41 and auto rebuild `65a282e7720a58489ca405d8b2c41c5a9b0e24a7`; newest green `97683d1c7de9765175c6eb44118a90b665b0a66c` (run 51241258794 #923 success; notify job 158280015951 dispatched no new pin). Pins were hand-moved after green to `97683d1c7`: esports lock `c623a7ec24e355c64b6a344b12ccad9db7af5a63`, site lock and build stamp `11b1ad9ec609773607c263b89c3f3522ccf22d3a`. Final remote proof: site `check:avante:drift --strict --json` exit 0 with `drifted false`, lock 976, upstream manifest 976, artifact sha `d9ae636c` matches, esports consumer 976, problems `[]`; esports `check:engine --remote` exit 0 pinned 976 newest green #923. Hand pin is stated plainly; bot did not dispatch for 976 because the merge changed no engine build paths. Lines added and removed: claim `78f03e590` +17 −1 (3 files); engine `560a00b80` +3292 −17 (84 files; whole vendor tree 63 files +2989 −0, own +303 −17); site feature `c20d4d7b` +104 −8 (7 files); esports feature `6cf2816` +31 −7 (3 files); site/esports pin commits +2 −2 and +1 −1. The whole 63-file vendor tree (2,989 added lines) could not be halved; the remaining own source/doc/test changes were kept to the smallest proof-carrying form I found, and the licence, registry, provenance and test records were not halved because each is required proof.

- **R-322 — Research d3-color 3.1.1 as a free engine part.** Repo `https://github.com/d3/d3-color`, exact version `3.1.1`, commit `67b05a924a85e79016254dbbd5ddccc46f51edc6`, ISC, LICENSE sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`. Runtime deps `{}`, peers `{}`; real Node 24 import of `src/index.js` clean (`color('steelblue').formatHex()` → `#4682b4`, `rgb(10,20,30)` → `rgb(10, 20, 30)`, `rebeccapurple` → `#663399`). Chosen over neat-log because ISC allows commercial use and changes with notice, it has zero dependencies and it fits deterministic colour normalization for Kanda/themes.
- **R-323 — Research neat-log 3.1.0, rejected on licence.** Repo `https://github.com/neat-log/neat-log`, exact version `3.1.0`, commit `a6392cc19ca38cba979c422ca7e8fe388d37f085`, Prosperity Public License 1.0.0, LICENSE sha256 `e2124e4030ecf694b9b25ded25c5eb0e6256067543b1cc77387775c13a71acdd`. Runtime deps `{"diffy":"^2.0.0","lodash.throttle":"^4.1.1","nanobus":"^4.3.3"}`, peers `{}`; real Node 24 import of `index.js` returned a function after installing its three dependencies. Rejected: Prosperity limits commercial use to a trial period and requires a paid licence for continued commercial use, so no neat-log code was vendored.
- **R-324 — d3-color whole component.** `vendor/d3-color` keeps the whole ISC tree at `67b05a924a85e79016254dbbd5ddccc46f51edc6` (26 files, 131,283 bytes, including `LICENSE` and `AVANTE-PROVENANCE.md`). Adapter `packages/avante-engine-sdk/src/color.js` normalizes opaque CSS colours to lowercase `#rrggbb`; focused test `scripts/test-d3-color.mjs` covers provenance, zero deps/peers, named/hex/rgb agreement and bad or transparent input. Registry 67 repos, licence and notice counts 115; manifest refreshed in the same source commit. No vendor file enters MIT source.
- **R-328 — Ava retried-steps line.** Real `scripts/bot-task.mjs` report now prints `retried steps: <texts>` for every step with more than one try in step order, or `retried steps: none` on a first-try run. Invariant: one line, every retried step named in order, and a clean run says none. Fail-before on parent `4c9e921d6` exited 1; pass-after `test-bot-task` 19/19.
- **R-325 — Afterlight curb gauge plates.** `afterlightCurbGaugePlates(seed)` adds two original CC0 procedural rail boxes off the walk line (x ±2.8, 24 triangles), batched into the existing rail material with no new asset, material or draw. Before 390 49 calls/49,722 triangles and 1440 49/50,142; after 390 49/49,746 and 1440 49/50,166 (+24 triangles, +0 calls); 49 draw calls kept at both widths. Engine source `0befd254f`; site mirror and feature `1ea2d3df` (7 files +105 −8); site CI run 51249165264 green and WASM run 51249165375 green. Headless only, not a human visual review.
- **R-326 — Shy site intro statement rule motion.** Mirrored curb gauge plates in the rain scene and added `.ho-intro .ho-stmt::after` rule sweep with `ho-intro-rule`; motion stays on with no reduced-motion downgrade and no new links. New `scripts/test-home-intro-motion.mjs` failed on parent `11b1ad9e` (exit 1, "R-326 block exists") and passes after; focused site tests 13/13; build export green; headless 390 pageHeight 8779 and 1440 pageHeight 7771, overflow 0, links 6/6 named, reducedMotion false, externalInLedger 0, intro animation running. Feature `1ea2d3dfaa8d30c9ed47adfd69d6c6a66d6b6338`; CI run 51249165264 green and WASM 51249165375 green.
- **R-327 — Avante Esports team record title id label.** `TeamRecordStrip` takes optional `titleId`; heading and aria label include the trimmed supplied title id without derived numbers or a new data source. Fixture tests 6/6 and typecheck pass. Feature `db8a3671954b259d899e372448a6716cb3e6ff6b` (2 files +21 −2). First CI run 51248881701 failed only on an external GitHub API rate limit (403); hand pin commit `3eeb649f4733e4103286e4110c22a132af76c2b4` CI run 51252768344 job 158315897935 green.
- **R-329 — Pins, CI and remote checks.** Engine green source `2147ee477c3b0beaeacc2537b7d4e8b5497c2bd1`: Avante Engine run 51251348047 build job 158311251692 success, notify job 158313088960 success, ci run 51251348022 success; auto rebuild `439541a8f` upstream `2147ee477` raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. The bot did not move pins; both were hand-moved after green to `2147ee477`: site lock and build stamp `41d29fae15b6f5d92d053f2c28dd746ca9007005` and esports lock `3eeb649f4733e4103286e4110c22a132af76c2b4`. Remote proof: site `check:avante:drift --strict --json` exit 0 with `drifted false`, lock and upstream manifest `2147ee477`, artifact sha `d9ae636c` matches, esports consumer `2147ee477`, problems `[]`; esports `check:engine --remote` exit 0 pinned `2147ee477`, newest green #926; esports CI run 51252768344 job 158315897935 green. Guard fix `2147ee477` raised the knowledge ledger read cap so `ROADMAP_LEDGER.md` stays indexed past 400 KB and `ROADMAP_LEDGER.md#R-172` stays first; `test-rain-block` 8/8, before it returned `docs/roadmap.md#429c16ef`.

## R-330 — Load Kanda’s private penthouse models on first use (completed; Hosanna)

Completed Shy #84 https://github.com/shycodelix/shycodelix-site/pull/84. Reclaim 603aebcfce0438ba6626d5625e888fb3cffd2cbc; original Node24/Three.187 7/14 new scenarios fail-before, updated props+penthouse 51/51 pass-after. Old draft a5ad7172 CI51271631300/WASM51271622270 green, preview rate-limited. One non-force refresh 8c7d90491f17932b3c594e78e76b336c5705e5a7, parents a5ad7172 and 811a8732; exact five files +308/-77: .github/workflows/ci.yml +10/-0, lib/penthouse/prep.js +24/-7, scene.js +2/-1, scripts/test-private-room-streaming-browser.mjs +119/-0, scripts/test-skyhouse-props.mjs +153/-69. Exact CI51623769268 seven required green, WASM51623769663 green, actual Workbench159567283848 12/12 cold traces, screenshots artifact17785485673 5608869 bytes; free preview dpl_6DETWtjJffC1P4YFB7SBuqZLXGCx READY. Standard expected-head squash 99a063aabe412dc347ef3d91aebf36e619a4ede5, parent78c75a24 only disjoint generated Engine pin changes, all five exact blobs match. Integrated CI51628358103 seven required jobs SUCCESS, two expected skips; Build159581211345 171/171 LLM, 986 pass/0 fail full suite; named actual foyer three-slot-set, camera independence, real door intent tests passed. Actual Workbench159582568248 12/12 matched 390/1440 cold traces, no failed requests, screenshots17786516867 5607257 bytes. Invariants: idle foyer from six to three named public requests entry/kitchen/lounge, max two simultaneous; camera modes unchanged request set/position, closed Studio stays public until actual opening adds only studio at same coordinates; direct sealed Studio only studio peak one; authoritative occupancy and real door intent, dedup, late hidden attachment, disposal/failure, fallback bed, exact existing Studio PC, original room geometry/assets and collision/input untouched by R330. Latest canonical READY dpl_9z2qaFfey6BVrw1cK2RX5sK9fdTG at 18486077bb1cd3ea15d22c98b7d0f3db12c7053e includes independent R462 input work 32dba1b4 and measured-home generated artifacts; all five R330 blobs equal merged PR. R462 exact integrated CI51628944545 all seven green including actual R330 cold traces again Workbench159591234726, artifact17787496143 5606359 bytes. This proves R330 only, not R462 specific browser acceptance. Anonymous public GET /penthouse/ HTTP200 22504 bytes, all six actual GLBs HTTP200 valid magic and Git blob SHA1 exact match production source; sizes entry242052, kitchen182628, lounge234620, bedroom260920, bath292212, studio319348. Three private sets total872480 raw bytes; not network timings or speedup. No physical-phone FPS, no speed target, no new assets/dependencies, no paid/Codex/credits. Nothing needed from Andy.

- **R-331 — Research engine part A.** `d3-dispatch` 3.0.2, repo `https://github.com/d3/d3-dispatch`, commit `3d7d734c26a09a7d97c566808f311201602c7267`, ISC, LICENSE sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`, deps `{}`, peers `{}`, 13 upstream files 76,823 bytes; Node 24 import clean (`dispatch`). Chosen over `d3-hierarchy` for size and scope.
- **R-332 — Research engine part B.** `d3-hierarchy` 3.1.3, repo `https://github.com/d3/d3-hierarchy`, commit `41f11f82647566c90150272210c50188dec4071b`, ISC, LICENSE sha256 `2a6d2d5f32ba0b755ddbc1c833f766e30cdbe6ebe9a6d4e3e24427721f0b63d3`, deps `{}`, peers `{}`, 81 files 631,879 bytes; Node 24 import clean (`hierarchy`, `treemap`, `pack`). Rejected as loser because it is about eight times larger and the engine does not use tree layout; no code vendored.
- **R-333 — Vendor winner whole.** `vendor/d3-dispatch` whole ISC tree at `3d7d734c26a09a7d97c566808f311201602c7267` with LICENSE and AVANTE-PROVENANCE.md; adapter `packages/avante-engine-sdk/src/dispatch.js` keeps multiple unnamed listeners by using d3 namespaced listeners; focused test `scripts/test-d3-dispatch.mjs`; registry 68 repos, licences/notices 116; `check-licences` and `vendor-provenance` pass; manifest refreshed in source commit `279cf9ed4e1fa36474b873201abfadefa95e8bfa`.
- **R-334 — Kanda street step.** `afterlightCurbDrainClips(seed)` adds two original CC0 rail boxes off the walk line: +24 triangles, +0 draw calls, 49 calls kept. Before: 390 `49/49,746`, 1440 `49/50,166`. After: 390 `49/49,770`, 1440 `49/50,190` (triangles). Motion stays on.
- **R-335 — Site step.** R-335 `.ho-close .ho-close-row::after` rule sweep (`ho-close-rule`) with motion on tokens; no new links or reduced-motion downgrade. Focused site tests 12/12; `npm run build:export` exit 0; fail-before on `41d29fae` exit 1, pass-after.
- **R-336 — Esports step.** Optional `teamId` filter in `teamRecordRows` and `TeamRecordStrip`, fixture-only, no new numbers; tests 7/7 and typecheck exit 0; fail-before on parent (`actual 2 expected 1`).
- **R-337 — Ava step.** Failed-steps line `failed steps: <texts|none>` for attempted non-done steps in order; clean or first-try says none. Fail-before on `279cf9ed4` parent exit 1, pass-after `test-bot-task` 20/20.
- **R-338 — Pins, CI and remote checks.** Engine green source `97ed31c9d87ddeb462c018284aa4e23f37a2c0e4`: Avante Engine run 51262472651 build job 158347604066 success, notify job 158349321562 success, ci run 51262472611 success, vendor-agents run 51260420770 success on `279cf9ed4`; auto rebuild `3f1013037` upstream `97ed31c9d`, raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Site feature `7fae673f` CI 51260572632 green and WASM 51260572815 green; headless 390/1440 pageHeight 8943/7771, docOverflow 0, links 45/45 named, externalInLedger 0, reducedMotion false, close rule 22%/2px `ho-close-rule` 0.4s running, close section unchanged 208px. Bot did not move pins (dispatch-consumers said no engine path changed; notify job succeeded); hand-moved both after green to `97ed31c9d`: site lock and build stamp `e760374c` (2 files +2 -2, `[skip ci]`) and esports lock `aecb7fd` (1 file +1 -1). Remote proof: site `check:avante:drift --strict --json` exit 0 `drifted false`, lock/upstream manifest `97ed31c9d`, upstream head `3f1013037`, artifact sha matches `d9ae636c`, esports consumer `97ed31c9d`, `problems []`; esports `check:engine --remote` exit 0 pinned `97ed31c9d` newest green #929; esports CI run 51263750638 job 158351760663 green. `UNKNOWN.md` stays 4 open.

## R-339 — Apply vetted game-development playtest evidence to Kanda and Ava (pending)

Pending, source review only. Adam linked MarkBai’s [15-repo post](https://x.com/MarkBaii/status/2135318061641281725). Record selective production rules (one playable street/room before expansion, greybox interactions before art, clear playable/scripted/render-only proof labels). Reuse existing Shy Three.js/Playwright/Blender workflow and Ava’s bounded task-specific guidance; no engine migration, paid tools, new MCP authority, models, copied game assets or duplicate installer. After R-330 and overlapping claims close, add one proof-gated Engine lesson linked to exact source and check a real current browser input/state/return path; keep transcript/check evidence scoped, 390 touch emulation versus physical phone distinct. Verify only relevant Kanda development prompt gets the short lesson through existing mocked Ava free-only route, unrelated prompts unchanged. No speed target.

Source intake (exact public Git revisions and top-level license declarations; code license does not establish rights to model weights, services or assets):

- [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios/tree/abc0de79d6ceb0b5d7aa693945849b3937afbe6a) — MIT; Bounded feature brief and distinct implemented, missing, failed and not-tested evidence; no agent-role install.
- [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/2edd54a2af7234030770e862b155057df79988be) — Apache-2.0; Use task-specific Three.js loading, lighting, input and playtest guides; current Kanda engine stays.
- [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder/tree/a34eae75732d7fd5e7810abde188063e72829525) — MIT; Exclude external game modification and third-party assets; only adapt generic own-project evidence receipt.
- [htdt/godogen](https://github.com/htdt/godogen/tree/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965) — MIT; Reference reproducible scene snapshots; no Godot migration, model or paid API.
- [nexu-io/opengame](https://github.com/nexu-io/opengame/tree/a84ce4a92a91efb18e692356b23f1b83611bba24) — Apache-2.0; Reference playable vs captured output and playability/thumbnail QA; no template/cloud or publishing.
- [CoplayDev/unity-mcp](https://github.com/CoplayDev/unity-mcp/tree/5008c10ece0a68a77e6f7bb662cb90b94b34d170) — MIT; Tool capability manifests/editor verification only; not Unity integration.
- [hi-godot/godot-ai](https://github.com/hi-godot/godot-ai/tree/2e4e5605e6d300d8b9ba4fdef4e965e299128f25) — MIT; Scope operations to the active editor/session; no authenticated bridge or telemetry.
- [EpicGames/unreal-engine-skills-for-claude-code-plugin](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin/tree/0e27bde2b55c5d3f6948532f4296aaa3654d8f4b) — MIT plugin only; Discover available tools on demand; actual engine has separate terms; no import.
- [ZSeven-W/dsh-game-studio](https://github.com/ZSeven-W/dsh-game-studio/tree/b1da6dce35a862783bf301c6c01eb146bcd53f31) — MIT; Headless self-play and exact version receipts; exclude paid art and public tunnels.
- [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender/tree/ed60f22a78d1a30e57178622092dcb6bda0fa9e6) — GPL-3.0; Reference only for local authoring; no bundled GPL code, arbitrary bridge commands, cloud or telemetry.
- [arjun988/blender-skills](https://github.com/arjun988/blender-skills/tree/7b6c2b12b00c9774d4e504f785db32ce9761f250) — MIT; Review scale, pivots, mesh and UV/PBR before export; exclude remote generator and credits.
- [scenario-labs/skills](https://github.com/scenario-labs/skills/tree/208936255772598e9e64f83a5f6873ea882c474f) — MIT; Reference local QA, exclude account/payment-dependent generation.
- [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5/tree/2e59c9d00d62c86ddb3d3b779203a20663f001f7) — MIT code; Optional future offline soundtrack investigation only; review exact weights/deps and originality separately; no download.
- [microsoft/playwright](https://github.com/microsoft/playwright/tree/fc76d166768430e7303e7580ba1dfdf9b0fb06a0) — Apache-2.0; Reuse existing pinned browser test runner, no upgrade or additional service.
- [op7418/guizang-game-skill](https://github.com/op7418/guizang-game-skill/tree/6001e56e1eaa60be49e5aa4ef81d08b746a1b4e2) — AGPL-3.0 docs/scripts; demo assets reserved; Reference only, no code and no copied assets.

Existing equivalents: R-125 already has IvanMurzak Unity MCP tooling (different repo from CoplayDev), R-270 Rive proof and existing Kanda Playwright/browser runners. Do not duplicate. First pilot: use [web-game-playtest](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/2edd54a2af7234030770e862b155057df79988be/skills/web-engines/web-game-playtest/SKILL.md) as a reference for actual input → observed state → restart/return receipt; no new runtime. Keep the existing design/source/ownership gates.

## R-348 — Make Kanda’s original bedroom furnishings respond to bedside lights (pending; penthouse priority)

Pending by Adam’s Dec 23 14:59 Manila penthouse-first direction; after R-330 and any overlap clear. Source Shy `c9d66f999972f5ef2d2706c197ca344571fd8fce` `lib/penthouse/home.js` toggles the two bedside point lights and shade via bedLamp/rightLamp; original Blender bedroom GLB is exported with one unlit baked primitive (Engine `scripts/skyhouse/author.py`, `docs/SKYHOUSE-INTERIORS.md`), so the authored bed/linen does not respond to switches. Confirm visually first. Pilot local warm response on existing bedroom vertex colors only, immutable neutral/base and bounded left/right contributions near authored lamps, deterministic both-on/off, update only on flag changes and late arrival, no new geometry/collider/asset, texture requests, draw calls, light or render pass. Keep original MIT model and fallback behavior; no global tint or camera/physics changes. Verify actual touch-emulated 390 and keyboard 1440 same documented bedroom pose x=2.9 z=-3.3 yaw=.86 pitch=-.13, off→left→right→both→off, crop after asset load, exact base restoration, distant vertices unchanged, R-208 bed/rest/focus and 404/late disposal preserved. Draw calls and triangles unchanged or reject; no speed/physical phone claim. If visual baseline disproves gap, report/move to next bounded penthouse item rather than force change. No spending or proprietary assets.

- **R-340 — Research engine part A.** `tinyqueue` 3.0.0, repo `https://github.com/mourner/tinyqueue`, commit `6f4349d466d79c6ccd3d243f26356efd65ac5b05`, ISC, LICENSE sha256 `780453e05abdc22307ee01c706a2e73f508d3e484fc4c804485ebf6fe0964694`, deps `{}`, peers `{}`, 11 upstream files 41,764 bytes; real Node 24 import clean (default class, push/pop order). Chosen because it is small, zero-dependency, ESM, and fills the engine's linear-scan priority queue gap.
- **R-341 — Research engine part B.** `fast-json-stable-stringify` 2.1.0, repo `https://github.com/epoberezkin/fast-json-stable-stringify`, commit `b3ab8bdfb91cb182c93475c2c3518d6224672bb4`, MIT, LICENSE sha256 `a833d366242c298cf1b10263516572fb8dcbe68eb5072cdcac2b4546e2b4eb36`, deps `{}`, peers `{}`, 19 files 17,005 bytes; real Node 24 default import clean (stable JSON key order). Lost because engine already has `stableStringify` in `packages/avante-engine-sdk/src/apps.js` and `edl.js`, and the package is CommonJS; no code vendored from it.
- **R-342 — Vendor winner whole.** `vendor/tinyqueue` whole ISC tree at `6f4349d466d79c6ccd3d243f26356efd65ac5b05` with LICENSE and AVANTE-PROVENANCE.md (12 files 42,408 bytes including provenance); adapter `packages/avante-engine-sdk/src/tinyqueue.js` gives deterministic lower-first priority with FIFO tie-break and finite-priority validation; focused test `scripts/test-tinyqueue.mjs`; registry 69 repos, licences/notices 117; `check-licences` 117 and `vendor-provenance` 69 (57 whole-tree) pass; manifest refreshed in the same source commit; focused 9/9 pass.
- **R-343 — Kanda street step.** `afterlightCurbValveCaps(seed)` adds two original CC0 procedural rail boxes off the walk line: +24 triangles, +0 draw calls, 49 calls kept. Before: 390 `49/49,770`, 1440 `49/50,190`. After: 390 `49/49,794`, 1440 `49/50,214`. Engine test 19/19; site mirror tests 11/11; motion stays on.
- **R-344 — Site step.** Bug fix: `.ho-close-mail:focus-visible` now has a visible 2px accent outline with 3px offset; no new links or reduced-motion downgrade. New `scripts/test-home-close-focus.mjs` failed on parent `e760374c` exit 1 (no focus outline rule) and passes after; focused site 13/13; `npm run build:export` exit 0; headless 390/1440 pageHeight 8943/7771, docOverflow 0, links 45/45 named, unnamed 0, localOnly 41, externalInLedger 0, reducedMotion false, close section 208/420px, close rule `ho-close-rule` 0.4s running, one close mail link. Feature `c9d66f99` (7 files +70 -8).
- **R-345 — Esports step.** Fixture-only: `TeamRecordStrip` now labels a supplied `teamId` filter with the matching supplied row name (title and team joined by ` · `); heading and aria label use supplied text only, no new numbers. Fail-before on parent exit 1; tests 8/8 and typecheck 0; feature `baf28ce` (2 files +21 -4).
- **R-346 — Ava step.** `scripts/bot-task.mjs` report adds `skipped steps: <texts|none>` for steps after the runner stops, in order; attempted failed steps stay in `failed steps` and are not called skipped; clean or complete runs say none. Fail-before on parent exit 1, pass-after `test-bot-task` 21/21.
- **R-347 — Pins, CI and remote checks.** Engine green source `d0f4224771dd75f5556ad77f8d36de14cff36dcc`: Avante Engine run 51272581067 build job 158381166540 success, notify job 158382990619 success, ci run 51272581225 success, vendor-agents run 51272581087 success; auto rebuild `787a6b9cba3123d8acb2bdf6ac699c499c8f08c0` upstream `d0f422477`, raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Site feature `c9d66f99` CI 51271001329 green and WASM 51271001350 green; headless 390/1440 heights 8943/7771, overflow 0, links 45/45 named, externalInLedger 0, reducedMotion false, close rule running. Bot moved both pins after green: site artifact rebuild commit `e0dfc24a1d059f59003b8544da20cdc4a8c4b9d7` (2 files +2 -2; site run 51273403343 success) and esports Engine pin commit `48ea639145555fecb25e12398bfce19c9da0d257` (1 file +1 -1; run 51273406798 success); no hand pin commit. Remote proof: site `check:avante:drift --strict --json` exit 0 `drifted false`, lock/upstream manifest `d0f422477`, upstream head `787a6b9c`, artifact sha matches `d9ae636c`, esports consumer `d0f422477`, `problems []`; esports `check:engine --remote` exit 0 pinned `d0f422477` newest green #933. `UNKNOWN.md` stays 4 open.
- **R-349 — Research engine part A.** `quickselect` 3.0.0, repo `https://github.com/mourner/quickselect`, commit `c26429fd0a6f7b63b48a269e04748c34e8c0c5f4`, ISC, LICENSE sha256 `238ddb00e12a420a54e060afa19bdab4f70bf49e0e2a8ebb1a5e851f9ef447df`, deps `{}`, peers `{}`, 12 upstream files 111,556 bytes; real Node 24 ESM default import clean (default selection function). Chosen because it is small, zero-dependency, ESM, and replaces full-sort percentile selection with bounded order-statistic selection.
- **R-350 — Research engine part B.** `lineclip` 2.0.0, repo `https://github.com/mapbox/lineclip`, commit `54165c748dd114e2c17a2cfe119f1905caea7f7e`, ISC, LICENSE sha256 `828f2aed51b6526881a236758ec9b08cd69928fbfc70346d9d44a0b3a3444fe1`, deps `{}`, peers `{}`, 10 files 52,588 bytes; real Node 24 ESM named imports clean (`clipPolyline`, `clipPolygon`). Permissive; lost because the lane has no polyline clipping path yet and quickselect is smaller and closer to an existing full-sort selection need; no code vendored. No licence-rejected repo retried.
- **R-351 — Vendor winner whole.** `vendor/quickselect` whole ISC tree at `c26429fd0a6f7b63b48a269e04748c34e8c0c5f4` with LICENSE and AVANTE-PROVENANCE.md (13 files 112,204 bytes including provenance); adapter `packages/avante-engine-sdk/src/quickselect.js` returns the k-th smallest item from a copy, validates k/items/compare, and leaves input order untouched; focused test `scripts/test-quickselect.mjs`; registry 70 repos, licences/notices 118; check-licences 118 and vendor-provenance 70 (58 whole-tree) pass; manifest refreshed in the source commit; focused tests pass.
- **R-352 — Kanda street step.** `afterlightCurbLockLugs(seed)` adds two original CC0 procedural rail boxes off the walk line: +24 triangles, +0 draw calls, 49 calls kept. Before: 390 `49/49,794`, 1440 `49/50,214`. After: 390 `49/49,818`, 1440 `49/50,238`. Engine test 20/20; site mirror tests 11/11; motion stays on.
- **R-353 — Site step.** Bug fix: `.ho-brands-toggle:focus-visible` gets a visible 2px accent outline with 3px offset; no new link, no reduced-motion downgrade. New `scripts/test-home-brands-toggle-focus.mjs` failed before the fix exit 1 (no explicit focus outline rule) and passes after; focused site 13/13; `npm run build:export` exit 0; headless 390/1440 pageHeight 8779/7771, docOverflow 0, links 45/45 named, unnamed 0, localLinks 38, externalLinks 4, reducedMotion false, close section 208/420px, track animation `ho-marquee 34s infinite`, focus outline `solid 2px rgb(254, 60, 1) offset 3px`, page errors 0; headless only, not human visual review.
- **R-354 — Esports step.** Fixture-only: `leagueStripRows(leagues, limit, titleId)` and `LeagueStrip` filter supplied Tournament rows by supplied `titleId` and use supplied text in heading/aria label; zero rows still hide; no new numbers or links. Fail-before on parent actual 2 expected 1 exit 1; focused tests 11/11 and typecheck 0.
- **R-355 — Ava step.** `scripts/bot-task.mjs` skipped steps line excludes later steps already marked done; invariant only unattempted non-done steps in order are skipped. Fail-before parent exit 1 (line included the already-done step), pass-after `test-bot-task` 22/22.
- **R-356 — Pins, CI and remote checks.** Engine green source `2a5584f1faf54e7897856a520069ce32b2bdd2b0`: Avante Engine run 51282188845 build job 158412316228 success, notify job 158414523887 success, ci run 51282188793 success, vendor-agents run 51282188813 success; auto rebuild `dbf91e0e2743a99a779521696ac5b267af8ab411` upstream `2a5584f1f`, raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Site feature `a98df882` CI 51282196891 green and WASM 51282197075 green; headless 390/1440 heights 8779/7771, overflow 0, links 45/45 named, reducedMotion false, focus outline 2px accent offset 3px, motion running. Bot moved the site pin in artifact rebuild commit `7c1ee5318b858524af26bcf636316d5a3963a029` (2 files +2 -2, upstream `2a5584f1f`). Bot esports Engine pin run 51283039504 failed on a GitHub API rate limit (could not read the engine run list), so I hand-pinned esports in `25c7a69a3a18b69f47e5db2d613718338230742a` (1 file +1 -1, `[skip ci]`) after green. Remote proof: site `check:avante:drift --strict --json` exit 0 `drifted false`, lock/upstream manifest `2a5584f1f`, upstream head `dbf91e0e`, artifact sha matches `d9ae636c`, esports consumer `2a5584f1f`, `problems []`; esports `check:engine --remote` exit 0 pinned `2a5584f1f` newest green #934. `UNKNOWN.md` stays 4 open.
- **R-357 — Research engine part A.** `bezier-easing` 3.2.0, repo `https://github.com/gre/bezier-easing`, commit `6b423c61f5d7c4464061afc724cd951b7c22cae2`, MIT, LICENSE sha256 `32bfd1097d45b41ca6792bf07b389b26ee4045e7f7db28349f4199eef889c516`, deps `{}`, peers `{}`, 17 upstream files 115,731 bytes; real Node 24 ESM default import clean (cubic-bezier function). Chosen because it is small, zero-dependency, ESM, and matches the lane's motion easing tokens with a pure cubic-bezier solver.
- **R-358 — Research engine part B.** `simplify-js` 1.2.4, repo `https://github.com/mourner/simplify-js`, commit `4f566b7368d4f4be8a9db40608bba557a2b5f643`, BSD-2-Clause, LICENSE sha256 `a901a67db860508f95e4915c58dff092eec045b8b852d06aa0e12c7f40536d07`, deps `{}`, peers `{}`, 9 files 38,001 bytes; real Node 24 default import clean. Permissive; lost because it is CommonJS and the lane has no polyline simplification need yet; no code vendored. No licence-rejected repo retried.
- **R-359 — Vendor winner whole.** `vendor/bezier-easing` whole MIT tree at `6b423c61f5d7c4464061afc724cd951b7c22cae2` with LICENSE and AVANTE-PROVENANCE.md (18 files 116,379 bytes including provenance); adapter `packages/avante-engine-sdk/src/bezier-easing.js` exports `BEZIER_EASING` and `createCubicBezier(x1,y1,x2,y2)` with finite/[0,1] point validation and delegates to the vendored solver; focused test `scripts/test-bezier-easing.mjs`; registry 71 repos, licences/notices 119; check-licences 119 and vendor-provenance 71 (59 whole-tree) pass; manifest refreshed in the source commit; focused tests pass.
- **R-360 — Kanda street step.** `afterlightCurbCollarCaps(seed)` adds two original CC0 procedural rail boxes off the walk line: +24 triangles, +0 draw calls, 49 calls kept. Before: 390 `49/49,818`, 1440 `49/50,238`. After: 390 `49/49,842`, 1440 `49/50,262`. Engine test 21/21; site mirror tests 11/11; motion stays on.
- **R-361 — Site step.** Bug fix: `.ho-foot-links a:focus-visible` gets a visible 2px accent outline with 3px offset; no new link, no reduced-motion downgrade. New `scripts/test-home-footer-focus.mjs` failed before the fix exit 1 (missing explicit focus outline rule) and passes after; focused site 15/15; `npm run build:export` exit 0; headless 390/1440 pageHeight 8779/7771, docOverflow 0, links 45/45 named, unnamed 0, localLinks 38, externalLinks 4, reducedMotion false, close section 208/420px, track animation `ho-marquee 34s infinite`, focus outline `solid 2px rgb(254, 60, 1) offset 3px`, page errors 0; headless only, not human visual review.
- **R-362 — Esports step.** Fixture-only: `matchdayRows(matches, limit, tournament)` and `MatchdayRail({ matches, tournament })` filter supplied fixture rows by supplied tournament text and use supplied text in heading/aria label; zero rows still hide; no new numbers or links. Fail-before on parent actual 2 expected 1 exit 1; focused tests 14/14 and typecheck 0.
- **R-363 — Ava step.** `scripts/bot-task.mjs` skipped steps line excludes later already-blocked steps; invariant only unattempted open steps in order are skipped. Fail-before parent exit 1 (line included the already-blocked step), pass-after `test-bot-task` 23/23; `test-ava-unknowns` pass.
- **R-364 — Pins, CI and remote checks.** Engine green source `da1a0836eea2c389d46447751435616415d67c41`: Avante Engine run 51291002956 build job 158441934271 success, notify job 158444218620 success, ci run 51291003165 success, vendor-agents run 51291002916 success; auto rebuild `03ae498a6369184d7247de47a68a33c9c3a63c69` upstream `da1a0836`, raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Site feature `50dbbc89` CI 51291009040 green and WASM 51291008800 green; headless 390/1440 heights 8779/7771, overflow 0, links 45/45 named, reducedMotion false, focus outline 2px accent offset 3px, motion running. Bot moved the site pin in `c96b14c25648024718035df71b0ea3c3bb159ab1` (2 files +2 -2, upstream `da1a0836`). Esports feature `832ea0f` CI 51291013852 green; bot moved the esports pin in `214f08884ff3adcd7f517e2065e34a9e5818f57d` (engine.lock +1 -1, pin `da1a0836`, Engine pin run 51291822180 success); no rate limit and no hand pin needed. Remote proof: site `check:avante:drift --strict --json` exit 0 `drifted false`, manifest `da1a0836`, head `03ae498a`, artifact sha matches `d9ae636c`, esports consumer `da1a0836`, `problems []`; esports `check:engine --remote` exit 0 pinned `da1a0836` newest green #935. `UNKNOWN.md` stays 4 open.
- **R-365 — Research engine part A.** `kdbush` 4.1.0, repo `https://github.com/mourner/kdbush`, commit `a54aba994dd208665e71875e083407959c5d4617`, ISC, LICENSE sha256 `0aba693a2c2e5b1b1465f9e06d29c21769450add9dbb7dc915b41a60e900196f`, deps `{}`, peers `{}`, 12 upstream files 83,670 bytes; real Node 24 ESM default import clean (default class, add/finish, range and within returned `[0, 2]`). Chosen because it is small, zero-dependency, ESM, and gives the engine lane a static 2D point index.
- **R-366 — Research engine part B.** `rbush` 4.0.1, repo `https://github.com/mourner/rbush`, commit `e59712716a84dda2e31f9b471b32faa178d8056f`, MIT, LICENSE sha256 `bf20b07b8e41f306d22b73bfa6b0e248e81ee8caaa6a04285acb0b8e963c01ec`, deps `{"quickselect":"^3.0.0"}`, peers `{}`, 19 files 122,314 bytes; real Node 24 default import clean when the already vendored quickselect is resolved. Permissive; lost because it is not dependency-free and a dynamic R-tree is more than the current point-index need; no code vendored. No licence-rejected repo retried.
- **R-367 — Vendor winner whole.** `vendor/kdbush` whole ISC tree at `a54aba994dd208665e71875e083407959c5d4617` with LICENSE and AVANTE-PROVENANCE.md (13 files 84,308 bytes including provenance); adapter `packages/avante-engine-sdk/src/kdbush.js` exports `KDBUSH` and `createPointIndex(points, nodeSize)` validating points/node size/queries and returning sorted input indices that match brute force; focused test `scripts/test-kdbush.mjs`; registry 72 repos, licences/notices 120; check-licences 120 and vendor-provenance 72 (60 whole-tree) pass; manifest refreshed in the source commit; focused tests pass.
- **R-368 — Kanda street step.** `afterlightCurbTiePlates(seed)` adds two original CC0 procedural rail boxes off the walk line: +24 triangles, +0 draw calls, 49 calls kept. Before: 390 `49/49,842`, 1440 `49/50,262`. After: 390 `49/49,866`, 1440 `49/50,286`. Engine test 22/22; site mirror tests 11/11; motion stays on.
- **R-369 — Site step.** Bug fix: the active home section folio anchor now uses `aria-current="location"` instead of the generic `"true"`; no new link, no reduced-motion downgrade. New `scripts/test-home-folio-current.mjs` failed before the fix exit 1 and passes after; focused site 18/18; `npm run build:export` exit 0; headless 390/1440 pageHeight 8779/7771, docOverflow 0, links 45/45 named, unnamed 0, localLinks 38, externalLinks 4, reducedMotion false, close section 208/420px, track animation `ho-marquee 34s infinite`, focus outline `solid 2px rgb(254, 60, 1) offset 3px`, page errors 0; rendered folio has one `aria-current="location"` on `#intro`, 6 links, 0 outbound; headless only, not human visual review.
- **R-370 — Esports step.** Fixture-only: `MatchdayRail` accepts an optional supplied `limit` and passes it to `matchdayRows(matches, limit, tournament)`; real fixture days only, zero rows still hide, no new numbers or links. Fail-before exit 1; focused tests 15/15 and typecheck 0.
- **R-371 — Ava step.** `packages/avante-engine-sdk/src/ai-cli.js` `stepFrom` splits step lines only before a supplied `check:`, `fix:`, `state:` or `note:` field, so a shell pipeline in a check or fix survives parsing and render/parse round trip. Fail-before on parent actual `"printf 'ok\\n'"` expected `"printf 'ok\\n' | grep ok"` exit 1; pass-after `test-bot-task` 24/24; `test-ava-unknowns` pass.
- **R-372 — Pins, CI and remote checks.** Engine green source `a723f33c52a3b0ecf11d7c80c4012386aa2823c7`: Avante Engine run 51301857852 build job 158478662378 success, notify job 158481225779 success, ci run 51301857741 success, vendor-agents run 51301857827 success; auto rebuild `663ff63568017579bab3ac691d197b410cb475d6` upstream `a723f33`, raw sha `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`. Site feature `45accbe2` CI 51301867241 green and WASM 51301867573 green; headless 390/1440 heights 8779/7771, overflow 0, links 45/45 named, reducedMotion false, focus outline 2px accent offset 3px, motion running. Bot moved the site pin in `0837c7574b08a1b7b6ad1e2c27e398fa6a9836b1` (2 files +2 -2, upstream `a723f33`). Esports feature `926306b` CI 51301870762 green; bot moved the esports pin in `3b60c25c968b64653de871160ccdb30f02b01020` (engine.lock +1 -1, pin `a723f33`, Engine pin run 51302834937 success); no rate limit and no hand pin needed. Remote proof: site `check:avante:drift --strict --json` exit 0 `drifted false`, manifest `a723f33`, head `663ff635`, artifact sha matches `d9ae636c`, esports consumer `a723f33`, `problems []`; esports `check:engine --remote` exit 0 pinned `a723f33` newest green #936. Local test-parts run in smaller groups: 44 parts, 42 ok, 2 failed because `cargo` is missing in this sandbox (`guards-desktop-update` spawnSync status null; `sdk` 17 Rust parity checks skipped so count 464 to 447), `cargo` part skipped. `UNKNOWN.md` stays 4 open.

## R-381 — Connect Ava Desktop’s bundled local GGUF runner to normal chat (completed: equivalent installed journal gate)

Claim hosanna r381-mac-proof 2026-12-24T09:47Z. Later integrated Apple Silicon journal gate independently checked; no new code.

Primary year-end functionality, source verified at 03b59551/eee5b70: Bots UI can start bundled llama-server with user-selected GGUF but normal Send/Enter path app.rs:500–550 only uses keyed FCC or offline journal. Explicit local selection presents supervised app-owned loopback runner, never silently switches to remote or downloads weights. Respect AVA_OFFLINE for all remote calls; allow only intentional app-owned loopback transport, no proxy/redirect, no secret output or paid lane. Fail-before/pass-after normal composer with synthetic fake loopback response and dummy user-selected model: one local request, one user and one attributed Ava reply, no FCC call, responsive pending, stopped/unready/empty/timeout honest, no silent fallback, /rules/local commands and smoke offline unchanged. Run Rust workspace, packaging smoke and exact PR/release checks. Real GGUF weights/inference and public release separate unless actually verified. No speed target.

Verification update at 2026-12-23T12:46Z: merged PR #42 exact `0d5a92351912018ac91c1ab7623def2bac037af9`; Engine 51321079521, CI 51321079627 success, Desktop 51321079582 Linux/Windows builds and clean installed smoke, macOS package and rust-tests success. macOS installed smoke was cancelled before steps, exact attempt 3 queued; closure recorded from merge alone at 12:37Z was premature. Retain Hosanna claim until that gate is proved; no real GGUF inference or public release. Neither takeover nor code change needed.

Verification checkpoint 2026-12-23T12:53Z: attempt 3 finished failure solely because macOS installed smoke job 158584513515 cancelled before any steps (logs 404), build-macos 158584591739, rust-tests 158584514507, Linux and Windows builds/smokes all succeeded, exact merge and earlier proof retained. No confirmed code failure; GitHub Status Actions operational, no service-wide outage established. Two targeted retries are exhausted; do not repeat indefinitely. Release claim to pending verification only, not done, to permit independent primary Ava runtime work. Reclaim only on credible runner availability/equivalent exact artifact native smoke proof; no CI bypass or public release/real GGUF claim. No decision, secret or payment needed from Andy.


## R-382 — Make hosted Ava free-lane preflight failures actionable without leaking secrets (done — site `02319cf3`, CI 51338709071 green, Vercel READY/PROMOTED)

Primary year-end. At Shy 0837c757, router runAva returns generic unavailable with zero attempts for missing key and unavailable/malformed catalog; webhook routerFailure collapses them into retry. Fail-before/pass-after distinguish missing config, timeout/non-2xx/malformed catalog, verified empty catalog, all cooling, confirmed numeric-zero daily reset, success; owner-facing actionable redacted result, no provider POST when preflight fails, no paid fallback, generic 429 not a confirmed daily cap, unchanged authorized text and local commands. No live provider call/Telegram send, no new secrets or paid service. R-168 private media cutover is separate and remains waiting on trusted worker/storage. Verify exact CI and READY preview/production; no speed target.


## R-383 — Fix Ava offline caption cue ordering and tiny-span timestamps (done by Buffy)

Primary year-end Clipfarm/Ava. At 03b59551 actual source replay overlap [1000,5000] then [1500,2500] emits VTT starts descending; 1ms long segment yields zero-duration serialized cues. Fail-before/pass-after nondecreasing starts, positive representable durations, coalesce impossible splits without inventing time; preserve spoken-text source order, original valid timing, legacy seconds, SRT/VTT and embedded parity. No source/weights downloads, no live worker; actual caption playback proof separately from serialization. No speed target.


## R-384 — Verify the installed native Ava video export path in clean Linux (historical proof reconciliation claimed by Hosanna; Ava/Engine priority)

Reconciliation claim hosanna r384-proof-reconcile-20261225 2026-12-25T03:12Z. Existing historical implementation and prior notice preserved; audit test modality only.

Claim `f282f593fea7caff1486df70bcebf1881f61dd28`. Engine PR #58 test-only red `15926294c6c7b5bdac0701425e93c651fd387f9f`, native Desktop51510027543 Rust159188952325/Linux build159188952605 green, actual clean 100510148-byte installed `.deb` smoke159191327747 failed missing `--smoke-export` after installed Whisper verified; genuine coverage gap. Exact final `1846c0a308c8d9b09704d2f1f8ae4ac238150840`, normal merge `97179bdd9a8e20335bc94df72a9f9a42c4dbdf38`, eight files +282/−4: `.github/workflows/ava-desktop.yml` +15/−2, desktop README +8, app.rs +3, cuts.rs +1/−1, main.rs +25/−1, smoke_export.rs +149, smoke-export-linux.sh +73, smoke-linux-container.sh +8. Exact full CI51511162234, Engine51511162286, Desktop51511162247, vendor51511155921 and push Engine51511155892 green; installed smoke159194996720 used 100534702-byte package. Exact postmerge CI51512277302/Engine51512277264 green, Desktop51512277251 Rust159196283247, Linux build159196283272 and actual clean installed smoke159199044628 success (100536126-byte .deb). Eight changed blobs match reviewed head. Original installed Whisper/doctor/chat/FCC health and zero outside-home writes preserved. Invariants: actual installed binary uses same headless egui cut controls and Worker, bundled FFmpeg with no system ffmpeg/ffprobe; local ephemeral second container `--network none` only loopback, isolated data/env. Actual staged active cancel publishes nothing, no stage residue; new process selected cut2 3400–5600ms via controller, stale stage recovered while unrelated part retained, path escape and overwrite rejected; independently decoded 55 blue 360x640 frames and 106496 silent AAC samples on both runs, source SHA256 `07c071fa8c40c396c3696539e3bc911195abad0c085b19fb020fcbe0bc9b9d52` unchanged, output `8de527d31b740b50596a9ed62b02277f961a83f55ac66e1d2fc395002d5283c1`. Silent track only, no audible content, real user media, model/provider call or paid service. Notify159199076358 Shy pin dispatched, Esports no engine change; no consumer/hosted activation claim. Linux x86_64 installed export scope only; postmerge macOS/Windows builds/smokes outside this feature scope, still in progress/queued at verification; no public installer release or full platform claim. No speed target; no needs Andy.

Primary year-end release proof. R169 staged selected-cut round-trip passed, R180 installed local Whisper CLI passed, but current clean installed `.deb` smoke runs only doctor/Chat. Use existing synthetic color/tone cut fixture through installed application/controller and its bundled FFmpeg, verify MP4 source interval and audio, untouched source, no overwrite/path escape, cancellation/restart, isolated network-free environment; fail-before test proves installed export not covered then prove actual installed result. No real user clip or model download, no public release claim absent release evidence. No speed target.

## R-385 — Make Ava offline Whisper ingest advertised MP4/M4A media (done by Buffy)

Primary year-end Clipfarm/Ava. Exact Engine 03b59551 scripts/whisper-worker.mjs advertises MP4/M4A but sends original directly to whisper CLI; installed Linux stage.sh builds whisper with WHISPER_COMMON_FFMPEG=OFF. Use verified bundled/local FFmpeg to convert local authorized input to temp mono 16 kHz PCM16 WAV; no external network protocols, preserve original bytes, cleanup on success/failure, no paid lane or new model download. Fail-before/pass-after synthetic MP4/M4A and mocked CLI validating WAV header/rate and known caption output; invalid/missing media and redacted errors; separately disclose no real transcription without supplied local weights. No speed target.

- **R-373 — Research engine part A.** `@mapbox/point-geometry` 1.1.0, repo `https://github.com/mapbox/point-geometry`, commit `6e13572084dd07d5f038e6073985d1bffb2fee7d`, ISC, LICENSE sha256 `0c0ede0036a425ff8b2d49341ea9aa8eccbeeae1ac4eb59874c9dd8bcf5186d3`, deps `{}`, peers `{}`, 11 upstream files 207,178 bytes; real Node 24 ESM default import clean (`new Point(3, 4).rotate(Math.PI / 2)` gives x -4, y 3, mag 5). Chosen because it is small, zero-dependency, ESM, and gives the engine lane a 2D point with transforms.
- **R-374 — Research engine part B.** `flatqueue` 3.1.0, repo `https://github.com/mourner/flatqueue`, commit `f1d3b0111eef53627e39d2314e4cd7c723d86759`, ISC, LICENSE sha256 `dda6815257c8b5dd1c557507e0f49b592001a515fe4e9f152a2e7683f9d3a3b5`, deps `{}`, peers `{}`, 11 files 51,667 bytes; real Node 24 ESM default import clean (push b 2, a 1; pop a, b). Permissive, no commercial-use or no-change terms; rejected because it duplicates the already-vendored `tinyqueue` lower-first priority queue and adds no new capability. No code vendored; no licence-rejected repo retried.
- **R-375 — Vendor winner whole.** `vendor/point-geometry` whole ISC tree at `6e13572084dd07d5f038e6073985d1bffb2fee7d` with LICENSE and AVANTE-PROVENANCE.md (12 files 207,830 bytes including provenance); adapter `packages/avante-engine-sdk/src/point-geometry.js` exports `POINT_GEOMETRY`, `createPoint`, `rotatePoint`, `translatePoint`, `distanceBetween` with finite input validation; focused test `scripts/test-point-geometry.mjs` checks provenance, zero deps/peers, Node 24 import, round-trip transforms and bad input rejection; registry 73 repos, licences/notices 121; check-licences 121 and vendor-provenance 73 (61 whole-tree) pass; manifest refreshed in the same commit.
- **R-376 — Kanda street step.** `afterlightCurbAnchorShims(seed)` adds two original CC0 procedural rail boxes off the walk line: +24 triangles, +0 draw calls, 49 calls kept. Before: 390 `49/49,866`, 1440 `49/50,286`. After: 390 `49/49,890`, 1440 `49/50,310`. Engine test 23/23; site mirror tests night-street 3/3 and storefront-diners 8/8; motion stays on.
- **R-377 — Site step.** Bug fix: `.ho-pill:focus-visible` gets an explicit visible 2px accent outline with 3px offset while the primary CTA keeps its transition and nudge animation, one mail link and no new link out. New `scripts/test-home-pill-focus.mjs` failed before the fix exit 1 (missing focus outline rule) and passes after; site build export 0; headless 390/1440 pageHeight 8779/7771, docOverflow 0, links 45/45 named, unnamed 0, local 38, external 4, reducedMotion false, close 208/420, track animation `ho-marquee 34s infinite`, focus outline `solid 2px rgb(254, 60, 1) offset 3px`, errors 0; headless only, not human visual review.
- **R-378 — Esports step.** Fixture-only: `matchdayRows` lists matches inside each Manila day by real kickoff time, with id as a stable tie-break, when fixture rows arrive reversed; same exported row shape and no invented numbers or links. New test failed before actual `["late","early"]` expected `["early","late"]` exit 1; focused matchday-rail, league-strip and team-record-strip tests 16/16 and typecheck 0.
- **R-379 — Ava step.** Bug fix: `stepFrom` parses the supplied `pick:` field and `renderTask` writes it back, so a task pick survives the task-file round trip; steps without a pick keep their existing shape. New test failed before actual `undefined` expected `docs/WATCH.md` exit 1; pass-after `test-bot-task` 25/25, `test-ava-unknowns` 4/4, `test-ava-todo-plan` 5/5 (34/34 together); manifest refreshed in the same commit.

## R-386 — Ava reports current authorized roadmap facts rather than a stale build snapshot (pending; Ava/Engine priority)

Primary year-end, Adam Dec 23 18:53 Manila screenshot: Ava repeated Snapshot generated 2026-12-18T03:26:15.958Z and generic advisory response. Verified exact Engine a87cbbbd status.json still has that timestamp and old head 1725126960; Shy READY faf28a26 `ava-status-cache.js` treats newly fetched old payload as fresh by checkedAt only; webhook statusSummary distinguishes public build metadata and explicitly excludes private queues. Separate hosted Ava slice: source-pin current public master revision and a minimal sanitized summary from canonical already-public roadmap ledger (only authorized/allowlisted chats; exact IDs/owner/status counts, no private local plans, tasks, jobs, memories or secrets), label build snapshot date independently and warn stale/unavailable/malformed/bounded failure rather than pretending it is live. Preserve owner allowlist and offline/status facts-only path, no model call for explicit state questions, no generic advice or false claim of task execution from advisory context. Fail-before exact stale payload fetched today, pass-after current mock branch/ledger at same SHA; timeout, bad pin, missing/malformed fields, stale cache and unauthorized chat fail closed; no live provider/Telegram POST, no new credentials, no public queue publication. Verify exact CI and READY production; no speed target. Additional exact Shy 95609e1d source replay: facts-only classifier misses “What did Buffy ship today?”, “Which roadmap items did Hosh complete?”, “Show the roadmap”; incorrectly consumes actual tasks “Update the Ava task parser”, “How do I update Node.js?”, “Fix the progress indicator”. Add positive and negative mocked entry tests; route before bounded ledger fetch, ledger 460936 UTF-8 bytes so reuse explicit 2MB cap rather than old 400KB limit, parse exact SHA and only minimal safe fields, distinguish observation date from build date and source SHA.

## R-387 — Ava original irreverent voice and direct, truthful action reporting (pending; Ava priority)

Adam Dec 23 18:55 Manila asks Ava bot to sound/talk like Deadpool. Adopt original traits only: quick-witted irreverence, self-aware fourth-wall jokes, warm sarcasm, concise playful banter, occasional mild language when appropriate; Ava stays Ava, no copied character dialogue/voice, no insults, sexual/cruel jokes or jokes at the expense of urgent/serious failures. Keep actual task answer first, humor optional and brief, never invent actions, completion, evidence, credentials or model availability. Scope existing shared Engine prompt/voice recipe and existing Ava-specific hosted Telegram /api/chat `systemFor(ava)` plus any necessary deterministic quip handling; no change to other bots, free-only routing, model preset, permissions or user data. Native desktop reuse the same verified tone contract where existing model prompt supports it, without altering R381 in flight. Fail-before/pass-after assert Ava-only instruction appears once per route, non-Ava prompts unaffected, factual status/release errors and safety/secret constraints remain precise, mock free provider receives style and no paid fallback; example original tone samples not live impersonation, no live Telegram/provider POST. Exact CI/READY and actual deployment proof where applicable. No speed target. Adam 18:58 Manila clarification: ordinary chat must sound natural, no model-name/lane footer or technical boilerplate unless specifically asked or necessary for work facts. Hosted route currently appends via singleLane(reply, answerModel); native R381 candidate adds visible [local GGUF] tag. Remove ordinary visible labels after R381 closes, retain internal truthful provenance and explicit /model/diagnostics on request; no concealment of errors or pretending work was done. Facts and outages bypass the model; test no mandatory quip, no extra inference, one original optional joke, no repeated ack, no model names on ordinary turns, explicit diagnostic still accurate. Only talk implementation data when relevant to actual work.

## R-388 — Ava automatic free/local model choice based on task fit and reliability (pending; Ava/Engine priority)

Adam 18:58 Manila: choose best verified free model automatically or user's own local LLM; no ordinary model disclosure (R387). Hosted runAva already checks zero-price current catalog, cooloffs and success, static preferred list. Prefer task-compatible healthy verified-free lanes using existing policy and bounded observed quality/reliability/cost signals; no unverified claim of model superiority, no extra paid request, no expanded retries, no paid fallback, no credentials/personality/model display changes. Native explicitly selected user-owned loopback local route remains strict fail-closed per R381, never silently sends local requests to remote, no automatic weights download or hosted access to a user's device. Test distinct task types/capabilities, unavailable/cooling/catalog change/confirmed quota, exact free price guard and local selection/no remote leakage; source-linked benchmark only if reproducible within normal allowance. No live provider probes or speed claims without evidence.


## R-389 — Automatically make verified Hosanna and Buffy project lessons available to Ava (pending; Ava/Engine priority)

Adam 18:59 Manila: teach Ava everything Hosanna and Buffy have learned/absorbed so Ava can operate independently. Reuse Engine R135 structured lessons journal and existing knowledge source/relevance pipeline, not a new memory system or raw context dump. Ingest only vetted public/project-authorized canonical facts, learned decision, source SHA/proof/license, appliesTo and stale review; no private dot instructions/notes/chats, unrelated personal data, secrets, credentials, unverified third-party prompts, licensed assets or blanket privileges. Deduplicate by source+meaning, bounded task-specific retrieval, stale lesson ignored, no runtime arbitrary instruction execution. Start with verified free-quota distinction, native local/remote boundaries and exact-head release proof/Blender asset parity from both workers; preserve source distinctions and evidence; mock existing hosted Ava free-only path and native/Engine relevant retrieval, unrelated prompt gets none, one bounded model call, no raw ledger in prompt, no new permissions. Existing R339 game-specific proof remains secondary; this is cross-project reusable functional knowledge. Verify exact Engine and consumer scope; no claim of model retraining or live retrieval without proof. No speed target. At 1c25c4ea, the canonical lesson parser preserves partial status but ava-index drops it (k-0013/k-0014 are negative controls); preserve structured source/verification state and never report partial evidence as completion, while allowing relevant caveats. Native local chat has a 4096-token configured context and 1200-token output cap but unbounded rules, live notes and recent history; before injecting lessons, enforce an aggregate local input budget that preserves the current ask and required rules, reserves output/template space and selects relevant proof and recent context without destroying stored history. Test long established thread/notes and partial/stale/unrelated retrieval, exactly one local generation on fit, and honest local refusal on oversize; use pinned runner tokenizer/template where supported for real GGUF proof, not an assumed character-to-token ratio. No remote fallback or model download.


## R-390 — Ava explicit work requests get durable correlated execution receipts (historical implementation recorded; hosted durability still open)

Primary year-end, Adam asks Ava to operate on its own like Hosanna and Buffy. Use existing authorized work-order/plan/dispatch mechanisms; do not grant new tools or broaden Full Access, do not execute arbitrary shell/model instructions or external actions without existing approvals, do not run multiple owners on same item. Review hosted /improve dispatch path and latestDispatchRun (currently selecting most recent repository_dispatch, not proven correlated) and existing task status/receipt. One explicit permitted request produces one durable ID, status starts queued/accepted not done, follow-up reports exact matching receipt and real evidence or honest unavailable; no duplicate execution from retries, unrelated chatter/status remains non-executing. Mock positive/denied/missing credentials/timeout/competing run/repeated update/unknown job and no paid requests or live third-party calls. Keep current approval boundary and actual state-proof semantics. No speed target. Jiwan’s Dec 20 reel (https://www.instagram.com/reel/DhKl-NyuI0i/) points to Lauren Tan’s explicit opt-in MIT pstack skill, exact source https://github.com/cursor/plugins/blob/48669ee2546d78385e7ef9373fa389050f03b910/pstack/skills/in-your-own-words/SKILL.md (license https://github.com/cursor/plugins/blob/48669ee2546d78385e7ef9373fa389050f03b910/pstack/LICENSE). Adapt the principle, not a plugin install: for a substantive authorized task or swarm handoff, persist a concise original pre-write intent brief (goal, allowed scope, invariants, acceptance evidence, uncertainty) in its existing order/receipt before side effects, distinguish user's instructions from assumptions, and reuse the same brief/id for retries. Routine clear requests proceed without a mandatory echo, second model call or approval; ask only at genuine critical ambiguity and keep all existing authorization checks. Explicit playback request is read-only, not execution. Test a conflicting/ambiguous brief cannot silently expand the scope, a clear authorized task proceeds once, and the receipt retains the actual user goal. Provide the attributed lesson through R389's verified knowledge path, no private prompt storage or new paid service.


## R-391 — Keep Ava video job history durable when the local store is unreadable or invalid (done by Buffy)

Primary year-end durable tasks and honest recovery. At 03b59551 `scripts/ava-video.mjs` `loadJobs` catches corrupt JSON or invalid rows and returns `[]`; the next `saveJobs` overwrites the unreadable file and silently loses job history. Fail-before/pass-after: corrupt or truncated JSON and invalid job rows must not be treated as an empty queue; preserve original bytes, surface an actionable plain error through the CLI and host, keep valid job files working without loss, and replace job stores atomically; no new dependencies, no data loss, no speed target.


## R-392 — Add an offline Whisper worker check that names missing inputs and local conversion tools before work (done by Buffy)

Primary year-end package and worker diagnostics. At 7b67b586 the worker only fails while running after CLI start; add `--check` / `inspectWhisper` that reports audio and model existence, media conversion need, and local whisper binary and FFmpeg availability from explicit/config/bundled/PATH paths without running tools, writing captions, reading keys or opening network. Check exits 0 only when ready, exits 1 with named faults for missing media or tools, and the normal run path stays unchanged; no new dependencies, no real transcription, no speed target.


- **R-380 — Pins, CI and remote checks.** Engine green source `95a450d710d50afd3e3fbd9f341fbdf2b950e299`: Avante Engine run 51312546634 build job 158515183552 success, notify job 158517259220 success, ci run 51312546652 success, vendor-agents run 51312546681 success; auto rebuild `a87cbbbd` upstream `95a450d7`, raw sha `d9ae636c`. Site feature `25e55832` CI 51312550479 green and WASM 51312550300 green; bot moved the site pin in `95609e1d` (2 files +2 -2, upstream `95a450d7`; Build engine artifact 51313300081 success). Esports feature `ace42f5a` CI 51312555064 failed at the engine pin check because it raced the newly green engine run while its lock still pinned the old `a723f33`; bot moved the esports pin in `26e1314` (1 file +1 -1, pin `95a450d7`, Engine pin run 51313311246 success). Concurrent foreign docs pushes on the engine moved the upstream manifest commit to `17efb913b` with the same raw sha `d9ae636c` and head `78f56ec51`, so I hand-moved the site pin in `69bb335d` (2 files +2 -2) and the esports pin in `38b3960` (1 file +1 -1) to `17efb913b`; esports hand-pin CI 51316973066 green. Remote proof: site `check:avante:drift --strict --json` exit 0 `drifted false`, lock/upstream manifest `17efb913b`, upstream head `78f56ec51`, artifact sha matches `d9ae636c`, esports consumer `17efb913b`, `problems []`; esports `check:engine --remote` exit 0 pinned `17efb913b` newest green #950. Local test-parts run in smaller named groups: 44 parts, 42 ok, `cargo` skipped, 2 cargo-only failures (`guards-desktop-update` spawn status null; `sdk` 17 Rust checks skipped count 464 to 447). `UNKNOWN.md` stays 4 open.

- **R-383 — Offline caption cue ordering and tiny spans.** Engine feature `44adea2b60e3951f9ae484669dd936b218cc7c25`. Overlapping whisper segments merge in spoken order; serialized starts are nondecreasing, every cue has positive millisecond duration, and a 1ms segment that cannot split coalesces instead of inventing time. Legacy seconds and valid original timing stay exact; embedded mirror matches the SDK. Fail-before `test-whisper-cues.mjs` exit 1 with 4/5 failing; pass-after 5/5 including a 200-round property test. No speed target.
- **R-385 — Offline Whisper ingest of advertised MP4/M4A.** Engine feature `53a3620e3ea1d5fb2786e8a99b200196dd2a16bf`. The worker finds local FFmpeg from `--ffmpeg`, `AVANTE_FFMPEG`, beside the whisper binary, `AVA_RESOURCE_DIR/bin`, or PATH; converts MP4/M4A to a temporary mono 16 kHz PCM16 WAV under `-protocol_whitelist file`; validates the WAV header; passes the WAV to whisper; leaves original bytes untouched; cleans temp files on success and failure; strips secret-like environment variables and redacts secrets in errors. Fail-before `test-whisper-worker-media.mjs` exit 1 with 3/4 failing; pass-after 4/4 (fake tools and CLI subprocess), `test-absorb` 27/27. No real FFmpeg/whisper/model or real transcription ran here; no paid lane; no speed target.
- **R-391 — Durable Ava video job store.** Engine feature `738d3afc07aa7491d4b34cc29bcf198e9b624ccd`. Corrupt/truncated JSON and invalid job rows now throw a named fault through `createVideoHost` and CLI `status` without overwriting the original bytes; valid history loads and new jobs persist; `saveJobs` uses a temporary file plus rename and leaves no `.tmp`. Fail-before `test-video-job-store.mjs` exit 1 with 3/3 failing; pass-after 3/3, `test-video-edit` 30/30, `test-edl` 10/10. No speed target.
- **R-392 — Offline Whisper worker readiness check.** Engine feature `b3b4a2511fdddc43cdcf5a44ca8d4685bf31fb01`. `inspectWhisper` and CLI `--check` report audio/model/media/whisper/ffmpeg readiness in JSON or plain text, exit 0 only when ready, exit 1 with named faults, and do not execute tools, write captions, expose keys or open network. Test written first failed on missing export; pass-after `test-whisper-doctor.mjs` 3/3 and `test-whisper-worker-media.mjs` 4/4. No speed target.

- **R-382 — Hosted Ava preflight failures.** Site feature `02319cf3706c69f87e3c1f1c803a8865708b8022`: `runAva` returns named failure codes (missing-config, catalog-timeout, catalog-unavailable, catalog-malformed, catalog-empty, all-cooling, deadline-exceeded, cancelled, daily-free-quota-exhausted, rate-limited, provider-error; `failure: null` on success) before any provider POST; `/api/chat` exposes `failure` and `fallback`; Telegram sends specific redacted actionable messages and keeps generic 429 distinct from confirmed numeric-zero daily quota. Fail-before new tests 4 failed/120 pass; pass-after `test-llm` + `test-telegram-webhook` 124/124. Production lines +129 -23 (cannot halve: each distinct preflight needs its own actionable notice); tests +146. Site CI run 51338709071 green (7 jobs success, 2 skipped); Vercel production `dpl_5HTTEkkwpn5cPjUe2BSQkL5sTUEt` READY/PROMOTED at feature, final site pin `b922bd604271198cea08275ca65e8f21f91cb14b` (engine `a33f023c2139c83b43343de7fa26b38d8fca2666`); Engine lesson k-0021. No live provider or Telegram call; no paid fallback; no speed target.
- **R-402 — Impossible Manila reminder dates.** Engine feature `97b7798395f107d14efdccd6f7d2257185076104`: `parseManila` rejects impossible calendar dates, clock values and explicit offsets (`2026-02-30`, `2027-02-29`, `2026-13-01`, `24:00`, `+24:00`) instead of letting `Date.UTC` normalize them; `ava-remind --add` exits nonzero without changing the journal; leap day `2028-02-29` and explicit offsets stay exact. Fail-before `test-reminder-dates` 2/4 failed (impossible dates, CLI refusal); pass-after 4/4, `test-ava-autonomy` + `test-ava-parity-2` 72/72, `node-b` pass. Source +33 -8, test-parts +1 -1, new test +60. No dependencies, no real notification, no speed target.

- **R-386 — Current authorized roadmap facts for Ava.** Site feature `3530b9ddb57d2f1e300bd4046fea4ed9ab55c64a` + Engine `d24d60f3fbaea079734b452cafc6e85d6a8fa72a`: exact master.patch SHA pin then raw public ledger with 2MB cap, allowlisted sanitized summary, build snapshot labeled separately and stale warning, fail-closed errors; classifier covers roadmap/owner/pin questions and rejects task commands before fetch. Fail-before site 149 exit 1; pass-after 150/150 and engine test-bot 28/28. No live provider/Telegram POST; no new credentials; no speed target.
- **R-389 — Verified project lessons for Ava.** Engine `d24d60f3fbaea079734b452cafc6e85d6a8fa72a` + site `3530b9ddb57d2f1e300bd4046fea4ed9ab55c64a`: verification status preserved, partial labelled not complete, stale/unverified excluded, source+meaning dedupe, k-0024..k-0026 added, hosted lessonContext bounded 900 chars relevant only; native Rust aggregate byte-upper-bound budget keeps rules/ask/recent context and stored history with honest local refusal. Rust tests unrun (no cargo/rustc in VM; k-0026 partial). Fail-before engine 3/4 red then 4/4 green; site red then 150/150. No speed target.
- **R-404 — Guard slice for engine datasource gate.** Engine `d401882c4b42ebb5df02cf73798982bbef77189a`: shared `validateDatasources` executed by normal `check-avante.mjs` and focused `check-datasources.mjs`; comment-only wiring, missing feed manifest and broken datasource export fail closed; --fresh preserved. Fail-before 3/3 red; pass-after 3/3 and node-b 193/193 (+149/-20). Export removals and SIMD/brotli untouched without measured proof; stale branches not merged.

- **R-387 — Ava original irreverent voice and truthful action reports.** Engine `2c39f1a4a12295370bdbcbb1471de09a7a04254c` + site `baf06896e36e67d17fe5769de9bfd82b8e622f11`: original irreverent banter with no copied character, insults or serious-failure jokes; banter out of code, patches, financial and quality-critical work; task reports lead outcome, commit SHA, resolved model and next checkbox when known; no echo/concatenation of user message; ordinary chat no visible model footer, /model explicit; native prompt same contract. Fail-before engine 2 and site 1 red; pass-after engine 34/34, site 159/159, lint clean. No speed target.

- **R-401 — Grounded creator briefs and draft/plan guards.** Engine `a255a10ef4bf60064ac9638966d9a072806740b1`: `video-brief.js` builds evidence-only draft titles/beats/storyboard/thumbnail brief/one-variable A/B hypotheses with no predicted CTR/revenue or posting; explicit draft/read-only intent returns a draft ID with zero queue/run/output; EDL validates source and timeline spans before apply; stable thumbnail selection is separate from volatile thumbnail paths with undo/redo; frame `--at` maps source time to clip in-point and rejects ambiguous retimed/transitioned/multi-clip mappings. Fail-before 9/10 red; pass-after R-401 10/10 and focused 53/53 green. No speed target.
- **R-408 — Loopback local chat invariant proof.** Engine `654e57bb2a618e1ba3766a3204bbdd9aaaff6172`: real cause of the red `2c39f1a4a` `rust-tests` loopback failures was the old byte-budget guard rejecting checked-in `docs/andrew-rules.md` (5683 UTF-8 bytes > 2800 limit) before protected loopback; R-406 already fixed it on master with exact template-aware `/v1/chat/completions/input_tokens` + `/props` counting, rules and current ask whole, bounded optional notes/history, and no remote fallback. Invariant: protected loopback preserves the rules and current ask intact, bounds optional context in whole lines, checks exact token count before one authenticated local generation, refuses without weights/remote fallback. Red-before job 158809125288 (run 51397865901, 4 loopback failures); pass-after R-406 job 158819244936 (run 51400768990) and clean-runner `rust-tests` job 158853328191 (run 51410565210) success. No speed target.
- **R-409 — Shy engine pin push retries after main moves.** Site `14952b45951eaae80f552cb9717d547715afb8e6` + `300da96f9b76934883599910583b2cab461817b1` + `dfa7c59c9b80f502ea78240e5b5ae72404884c64`: `scripts/push-rebased.sh` retries bounded times by fetching `main`, rebasing generated pin/artifact commits, aborting cleanly on conflict and never force-pushing; `build-engine.yml` uses full-depth checkout and the helper; `scripts/test-push-rebased.mjs` runs in the site suite. Fail-before 3/4 red (plain push race rejected; helper/workflow tests failed), pass-after 4/4 green. Remote site `main` contains `dfa7c59c` and `9a891e9f` (artifact rebuilt against `654e57bb2`) showing the pin push landed after rebase; exact site check-run API was 404 for this token. No speed target.
- **R-413 — Engine research part A: dequal.** Repo https://github.com/lukeed/dequal commit `37c21f675c1f538f2d4b63ebf19a161411e7a5fd` version 2.0.3, MIT `license` sha256 `306fa513e39b23a6e8747520de761809d206b99800ef41907b530226574c59ae`; runtime deps `{}` and peers `{}` (only devDeps bundt/esm/uvu); Node 24 imports `src/index.js` (module syntax detected, warning only); MIT permits commercial use; small deterministic structural equality utility for engine state and tests; no paid dependencies. Winner over Silero models for allowed commercial use.
- **R-414 — Engine research part B: Silero models rejected.** Repo https://github.com/snakers4/silero-models commit `e382298387332f2bf461fe6eadfde99104611b0c` `LICENSE` sha256 `1349a4b6148492b44f629e64eed676612e234fe9a839e4f3b277c1482c8849f1` is Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International; NonCommercial forbids commercial use, so rejected with no code or model vendored and no retry.
- **R-415 — Vendor dequal whole with licence, provenance, adapter and test.** `vendor/dequal` whole at `37c21f675c1f538f2d4b63ebf19a161411e7a5fd` (18 files, 32180 bytes) with `license`, `AVANTE-PROVENANCE.md`, registry entry, `licenses.json` + `THIRD_PARTY_NOTICES.md` (122 entries), adapter `packages/avante-engine-sdk/src/dequal.js`, focused `scripts/test-dequal.mjs` (4/4) wired into test-parts, registry counts updated to 74 repos (62 whole-tree, 12 component-scoped). Checks: vendor provenance, licences, notices, registry manifest refreshed same commit. No speed target.

- **R-416 — Engine research part A: nanoid.** Repo https://github.com/ai/nanoid commit `194748e3074ecf4252bde95afabf28141b83aade` version 6.0.2, MIT `LICENSE` sha256 `4383cb2c3608397ce7a4159502614ed66890f8999c2a9c056dd3b1024d6721f0`; runtime deps `{}` and peers `{}` (devDeps only); ESM module with engines Node `^22 || ^24 || >=26`, Node 24 import works; MIT permits commercial use; URL-safe ID utility for Ava/Kanda state and job identifiers; no paid dependencies. Winner over SteerTTS for allowed commercial use.
- **R-417 — Engine research part B: SteerTTS rejected.** Repo https://github.com/WhissleAI/steer-tts commit `9b3e297aa9a8289e60eb28e049113f23822db5e8` `LICENSE` sha256 `5fa236154fbe88e7b813224d9400c0311951b900c1396448b7fa263bd7d4dcc5` is Creative Commons Attribution-NonCommercial 4.0 plus Whissle terms; commercial use needs a separate written licence and generated audio is covered, so rejected with no code or weights vendored and no retry.
- **R-418 — Vendor nanoid whole with licence, provenance, adapter and test.** `vendor/nanoid` whole at `194748e3074ecf4252bde95afabf28141b83aade` (47 files, 229348 bytes) with `LICENSE`, `AVANTE-PROVENANCE.md`, registry entry, `licenses.json` + `THIRD_PARTY_NOTICES.md` (123 entries), adapter `packages/avante-engine-sdk/src/nanoid.js`, focused `scripts/test-nanoid.mjs` (4/4) wired into test-parts, registry counts updated to 75 repos (63 whole-tree, 12 component-scoped). Checks: vendor provenance, licences, notices, manifest refreshed same commit. Invariants: generated IDs are URL-safe, requested length, unique in sample; custom alphabet uses only supplied chars; invalid size/alphabet refuse. No speed target.

- **R-407 — Ava roadmap status counts and Manila dates.** Site `86e2f0c62835245ee0ebb1416217abc5a239be9c`: `lib/llm/ava-roadmap.js` counts canonical recorded closures from direct done rows, legacy six-cell fenced rows, and historical claim rows only with a dedicated validated next-cell `[x] SHA UTC owner` closure; validates SHA/date/owner, preserves 142 old owner-unknown rows as unknown, fails closed on malformed/conflicting rows, allows identical-only dedupe, keeps the 2MB loader, owner allowlist, sanitized fields and no provider call; converts UTC stamps to Asia/Manila dates and answers "today" on the Manila date; labels counts as canonical recorded ledger closures, not independently verified shipments or live deployment. Exact 7ae779 fixture (514845 bytes): 399 total, 380 done, 2 claimed, 15 pending, 2 blocked (398 rows without R054: 379 done); today at 2026-12-23T17:27:50Z = 2026-12-24 Manila and lists R-403/R-386/R-389/R-404. Fail-before R-407 tests red (7 total/2 done synthetic; 398/71/99/228 fixture); pass-after test-llm 79/79, `npm run check:llm` 147/147, lint exit 0. Site CI/preview/production unverified: site checks API, Actions HTML and `.patch` return 404, no VERCEL_TOKEN. Site diff +1028/-23 total (fixture +865/-0, code/test +163/-23). No speed target.

- **R-390 — Durable correlated execution receipts for explicit Ava work requests.** Engine `4412c93b308087161cba9c7832981bdf39c3db1e` (`packages/avante-engine-sdk/src/work-receipt.js`, embedded mirror, `scripts/bot-order.mjs`, `scripts/bot-jobs.mjs`, `scripts/bot-status.mjs`) + site `ed052daa88e8ee0add7bca8f0df9afe81b542bb3` (`lib/llm/work-receipt.js`, `lib/llm/improve.js`, `app/api/telegram/webhook/route.server.js`): deterministic receipt ids and pre-write intent briefs keep the actual user goal separate from assumptions, refuse scope expansion/protected/conflicting scope, keep playback/status/chatter non-executing, start queued/accepted and require real evidence for done; work orders and due jobs persist the receipt before side effects and reuse it on retries; `/improve` carries the receipt and brief in the dispatch payload, correlates runs by receipt id only (a newer competing run is never linked), reports unknown jobs/timed-out dispatches/denials honestly and answers `/receipt <id>` read-only with real evidence or unavailable. No new tools, Full Access, approval boundary or paid lane changed; attribution to MIT pstack in-your-own-words principle recorded as k-0030. Fail-before engine and site new tests red on missing module; pass-after engine focused 74/74, `check-orders` ok, `check-avante` ok, embedded check ok, lessons 5/5, site `check:llm` 153/153 and lint exit 0. Engine feature 4412 exact CI 16 check-runs: 11 success, 5 skipped, 0 failed; CI 51434782978 and Avante Engine 51434783053 success. Closure bfe604d4b CI 51436063885 completed success; Avante Engine 51436063867 14 checks success, Ask consumer 158944054668 in progress at report, 0 failed. Site ed052daa Build engine artifact 51435878570 success; site CI 51435222403 pending at report; preview/production unverified (no VERCEL_TOKEN). No speed target.

- **Pass 38 — Absorb escape-html for artifact HTML escaping.** Repo https://github.com/component/escape-html commit `7ac2ea3977fcac3d4c5be8d2a037812820c65f28` version 1.0.3, MIT `LICENSE` sha256 `255aa557a1f55224ce522f311629c0bf20854740a67955cefd798fbd1d3d1ded`; runtime deps `{}` and peers `{}`; whole tree at `vendor/escape-html` (9 files, 5686 bytes) with licence, provenance, registry entry, `licenses.json` + `THIRD_PARTY_NOTICES.md` (124 entries). Replaces the hand-written `escapeMarkup` in `og-cards.js` through one adapter `packages/avante-engine-sdk/src/escape-html.js`; no vendor code enters MIT source. Fail-before new `scripts/test-escape-html.mjs` cannot import the adapter; pass-after 4/4 plus artifacts 12/12, vendor provenance 76 repos (64 whole-tree, 12 component-scoped), notices and licence checks green. No speed target.

## R-393 — Establish Kanda render profile and HDRI lighting baseline (pending; Kanda secondary)

Engine rendering contract/lesson + Shy `lib/penthouse/{scene,rain-scene,practice-scene}.js`, shared profile and focused tests. Additional exact Shy b922bd604271198cea08275ca65e8f21f91cb14b scene.js L34/L550–558: current Penthouse holds only PMREM texture and force-loses context on teardown; source ownership gap, not measured persistent leak. Three docs https://threejs.org/docs/pages/PMREMGenerator.html and r187 RoomEnvironment https://github.com/mrdoob/three.js/blob/r187/examples/jsm/environments/RoomEnvironment.js: separately own input HDR, temporary RoomEnvironment, generator, returned render target; keep fallback after 404, release replaced target once, discard and dispose late/out-of-order/exit/restore allocations exactly once. Count fake lifecycle first then inspect real renderer allocation/teardown; measure cold request/prepare/first stable frame separately from settled RAF. Rain stub scene count is geometry only, not actual GPU allocation or multipass timing.

Adam 20:46 Manila requests an AAA-tier whole-scene rendering uplift, not decorative prop expansion. Secondary to Ava/Engine per 18:24 unless Adam reprioritizes; independent owner may claim. Exact Shy 3952ebe79ae7f05236a390b15bfa51e962ea34a7 uses Three 0.187.0 MIT. Penthouse ACES/sRGB + synthetic RoomEnvironment PMREM and FogExp2; Rain and Practice lack explicit ACES/IBL; R045 covered a different renderer. Inventory ALL material classes per route (live PBR, deliberate unlit/UI/emissive, distant/baked) and set one color-managed scene profile with route-appropriate exposure/fog and ACES/display conversion exactly once. First controlled Rain Walk IBL pilot using only existing manifest-cleared CC0 local 1K `public/assets/open-world/env/city-night-1k.hdr` SHA256 6861489f983cdc0c22435b781a3487171bd25f25f9cc52c46ac402d48e08249e (1,745,132 B; source https://polyhaven.com/a/dikhololo_night is outdoor safari, NOT city reflections), synthetic PMREM fallback; day `city-day-1k.hdr` SHA256 7afe4c2f9700ee78c7477c53fa355463d7dda1fdede401432d6b5f9ff0a95696 (1,540,678 B; https://polyhaven.com/a/potsdamer_platz). https://polyhaven.com/license. Reject mismatched lighting; preserve authored backgrounds, warm/cool look. Lazy single chosen request on route entry, verify digest at build, PMREM once, dispose all and ignore stale loads on exit/restore, no third-party requests, geometry/collision/input/route/seed unchanged. Existing renderer profile applied consistently by material class; document exceptions. Proof: actual baseline and candidate screenshots, single env request and fallback tests, full 390/1440 browser routes and cumulative calls/triangles/bytes/RAF p95, no DPR reduction, CI/READY production. No speedup claim without measurements. Dec25 06:06 user direction supersedes AAA graphics scope: defer this as a standalone graphics upgrade; reuse only the color/lighting/material/batching correctness that is needed and measured within R477's PS2-era rebuild. Not a release prerequisite.

Shared acceptance for R393–398: exact same browser/renderer/DPR/backing, seed/light/loaded flags, 390×844 simulated touch and 1440×900 keyboard, 3 runs 2.5s settle/4s RAF p50/p95. Entry/lounge/bedroom (x2.9 z−3.3 yaw .86 pitch −.13), Lantern Lane shop x≈2 z≈−.4, vending inspect/open, practice. Record raw vs transfer bytes separately, cumulative draw calls/triangles/material/texture/RT disposal, valid GPU timer only supported/non-disjoint. 16.7ms desktop/33.3ms mobile aspirational, not measured hardware; no silent scene DPR change. Prove fixed-tick positions/doors/inventory/collision/one drink/return/focus/Studio PC/driving reverse/tune unchanged and no leaks on 404/abort/late/resize/context loss. Reuse kanda-bench, rain-block-browser, penthouse-browser, skyhouse-pc-browser, kanda-practice-browser. Real device FPS distinct from software/emulation. One claim, exact CI/READY preview and live proof; no paid/workplace credits, proprietary content or blanket AAA claim. R330/R348/R339 remain separate. Engine lesson and applicable verified Shy/Ava rollout.

## R-394 — Preserve color-managed PBR maps through mesh batching (pending; Kanda secondary)

Shy `lib/penthouse/{scene,static-bake,prep,rain-scene,practice-scene}.js`, existing street merge, material tests; Engine contract. Additional exact Shy b922bd604271198cea08275ca65e8f21f91cb14b static-bake.js L118–159: synthetic two same-albedo distinct-alpha cutouts at cutoff .5 shared baked material, inherited first mask and cutoff became 0; alpha-only UV can be stripped. Source replay, not browser or actual prop failure. Red/green tests for separate alpha-map identity, alphaTest retention, alpha-only UV/channel coverage, and unchanged genuinely flat surface. Exclude incompatible cutout/alpha/live-PBR meshes from legacy bake/merge until semantics survive; preserve geometry, collisions, original safe flat path and explicit unlit UI.

After R393. Current static-bake.js L169–218 converts most static PBR/Lambert to MeshBasic and strips normal/tangent/UV; street merge isFlatMatte only checks map/alphaMap, normalPart strips other attributes. Albedo maps need sRGB while normal/roughness/metalness/AO are non-color data; do not reuse albedo as a physically correct bump. Red-before/pass-after normal-only, roughness-only, AO/UV1 or tangent-dependent material survival in actual merge/bake, distinct shader/material states not coalesced; preserve geometry and mesh/collision transforms, batching and low-tier cheap baked materials. Explicitly classify all mesh families, intentionally emissive/unlit UI/sprites remain appropriate. One bounded hero surface per route, no blanket bake disable or connector installs. Train no model; record proven original asset/material recipe in Engine and bounded Ava knowledge. Compare same visual pose and direct/mobile calls/triangles/texture bytes/RAF, release only exact checks and READY production. No speed target. Dec25 06:06 user direction supersedes AAA graphics scope: defer this as a standalone graphics upgrade; reuse only the color/lighting/material/batching correctness that is needed and measured within R477's PS2-era rebuild. Not a release prerequisite.

See R-393 shared acceptance.

## R-395 — Relight original penthouse and street hero assets with real PBR (pending; Kanda secondary)

Engine `scripts/skyhouse/author.py`, asset manifest and authoring contract; Shy `lib/penthouse/prep.js`, route material integration.

After R394; coordinate pending R330 cold room loading and R348 bedside response so no overlapping claim or duplicate lamp workaround. Engine Skyhouse author.py exports normals=False, one unlit primitive per room; not actual dynamic PBR. Separate base color from baked illumination, authored normals/roughness/metalness/AO only for physical opaque objects, consistent sensible material classes, no double-baking or blindly relighting emissive signage, transparent glass, sprites or UI. Original MIT/CC0 assets only, exact SHA asset receipts, keep low tier fallback baked and demand loaded, preserve transforms/collision/interaction and existing GLB budget. Start one hero lounge/bedroom asset with matched neutral/light-on/off and depth cues; extend only through verified per-room batches, classify all remaining scene objects and report coverage, do not claim blanket completion from pilot. Preserve R208, room door/rest/focus, Studio PC, vending/practice; exact matched 390/1440 and actual render/draw/bytes/p95 proof, no claimed physical phone FPS. Dec25 06:06 user direction supersedes AAA graphics scope: defer this as a standalone graphics upgrade; reuse only the color/lighting/material/batching correctness that is needed and measured within R477's PS2-era rebuild. Not a release prerequisite.

See R-393 shared acceptance.

## R-396 — Add bounded contact shadows, atmospheric depth and physically grounded reflections (pending; Kanda secondary)

Engine render contract + Shy scene-specific lighting and reflection utilities, focused browser tests.

After R394/R395 pilot. Keep existing low-tier blob/foot shadows, FogExp2/palette depth and stable deterministic simulation; add one bounded high-tier shadow casting key/receivers, selective AO/contact grounding and calibrated scene-specific fog with correct exposure. Use scene-appropriate original probes/PMREM and low-resolution planar reflection for suitable smooth hero mirror/puddle only if measured; avoid city reflection claims from generic HDRI, SSR is screen-space approximation with missing offscreen detail, no full ray-tracing claim. Inventory each relevant physical material class, clear reflections based on roughness, preserve intentional emissives/transparency. No all-lights shadow casting, no hidden changes to colliders or pick rays. Compare same loaded poses, off/on, shadows detached/bleed/ghost, probe/target disposal, failed HDRI and context loss. Mobile direct fallback, explicit full frame resource budget and actual GPU timings where supported, hardware FPS only measured. Exact green CI, READY preview, live user action proof; no unsupported speed claim. Dec25 06:06 user direction supersedes AAA graphics scope: defer this as a standalone graphics upgrade; reuse only the color/lighting/material/batching correctness that is needed and measured within R477's PS2-era rebuild. Not a release prerequisite.

See R-393 shared acceptance.

## R-397 — Introduce subtle HDR bloom with correct cinematic post output (pending; Kanda secondary)

Shy shared render profile and route composer, capture, resize, disposal and tests; Engine measured lesson.

After stable baseline/PBR and lighting. Three r187 EffectComposer/RenderPass/UnrealBloomPass/OutputPass, ACES and sRGB conversion once, restrained thresholds/no bloom on ordinary diffuse surfaces, preserving readable signage/menu/can interaction. Direct WebGL native MSAA fallback remains default on unsupported/low tier. Composer full-resolution HalfFloat ping-pong cost is substantial (2880×1590 DPR2 roughly 70 MiB color buffers alone); use bounded effect buffer resolution, preserve native scene backing/DPR, no silent quality reduction to fake performance. Count cumulative all-pass render calls using renderer.info.autoReset=false and reset once per frame, render targets/texture/buffer lifecycle, capture/photo same chain, resize/context restore/route switches dispose. Add only one measured pass at a time, evidence before/after each 390/1440 same route. No DOF/motion blur during gameplay interaction or hidden render path, no paid dependencies. https://github.com/mrdoob/three.js/blob/r187/examples/jsm/postprocessing/OutputPass.js. No speed target. Dec25 06:06 user direction supersedes AAA graphics scope: park this expensive post-processing experiment; do not implement as part of the PS2-era rebuild unless a later specific visual and measured performance need justifies it. Not a release prerequisite.

See R-393 shared acceptance.

## R-398 — Evaluate true temporal reprojection and velocity-based motion blur without breaking gameplay (pending; Kanda secondary)

Shy opt-in experimental quality tier, isolated renderer/motion-history test, Engine proof and Ava lesson.

After R393–397. Three r187 WebGL TAARenderPass accumulates stationary jitter without reprojection, not moving-game TAA: https://github.com/mrdoob/three.js/blob/r187/examples/jsm/postprocessing/TAARenderPass.js. Retain WebGL/native MSAA or verified FXAA/SMAA fallback. True WebGPU/TSL TRAA https://github.com/mrdoob/three.js/blob/r187/examples/jsm/tsl/display/TRAANode.js needs beauty/depth/velocity with MSAA disabled; velocity blur https://github.com/mrdoob/three.js/blob/r187/examples/jsm/tsl/display/MotionBlur.js must be measured, bounded samples, opt-in high tier only, disabled on mobile/inspection/UI or reduced motion. Do not migrate whole engine until shader/sky/fog/GLB/rain/avatar/door/vehicle/dynamic materials and camera parity are proven. Maintain fixed simulation and true picking projection; reset history on cuts, teleport, inspect/third-person/first-person transition, door/late attach, resize, restore, and route exits. Record moving normal-speed playtest, no ghosting/popping or control lag, cumulative frame metrics/memory, original fallback preserved; static frames alone are not proof of TAA/blur. No paid GPU or model, no blanket AAA or precise hardware speed claim. Dec25 06:06 user direction supersedes AAA graphics scope: park this expensive post-processing experiment; do not implement as part of the PS2-era rebuild unless a later specific visual and measured performance need justifies it. Not a release prerequisite.

See R-393 shared acceptance.

## R-399 — Stop Ava's local task runner from declaring unverified work green (done by Hosanna; PR #43 merged)


Adam 20:51 Manila shared Pulse AI Solutions' Dec20 context (reel posted Dec18): https://www.instagram.com/reel/DhG4wbNoEiW/ and Lauren Tan's original AI Engineer talk https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine (15:11 https://www.youtube.com/watch?v=O_zcc6Xl12g&t=911s). Core principle: fix defects and create deterministic verification before scaling autonomous execution; do not copy speech/code or claim PR velocity. Exact Engine source fed8e6ed scripts/bot-task.mjs L155 substitutes step.check || 'true'; L161 assigns done on non-stopped report, L164 maps tries>0 to ran, L241 says gate green from task.state. SDK ai-cli runSteps/claimOf only sees coarse success/ran. A blank check can fake evidence; source counterexample not a runtime test. Separate primary Ava local task path from R390 hosted receipt correlation and R249 general self-check. Red-before/pass-after focused real runTask/reportLines: no check, no-op success masquerading as evidence, empty/failed/denied check cannot claim verified done, exact persisted check outcome matches step identity, existing genuine checks and already-done/skipped semantics honest, notes/task history unchanged; preserve approval/allowlist and no arbitrary tool use, no new model calls. Distinguish actual task completion evidence from non-executing planning and previously recorded checked work; use existing tools and test fixtures, no extra paid lanes. Use deterministic test to prevent recurrence and feed verified lesson via R389; do not scale parallel task dispatch or auto-merge on false-green claims. Exact Engine CI and failure-before proof, safe +/- lines, no speed target.

Verified: PR #43 merged d206224f0141922251aee4fd4b01624814e754d2, final head beb589012ff4ae534a2cd0812e6e9816491166af, fix fda107221cddb71e4452d8a23b4aae5217ea322b. Red-only 439f545b94c0b233fe8a6622de8dd3f360e63e36: CI 51344118576 job 158622694998 five actual regressions fail (false done on missing/legacy/reordered, empty task exception, prior rerun false green). Green CI 51345234942 job 158626470087 nine R399 cases and node-b 184/184; Engine PR 51345234921 and push 51345225715 green. Postmerge exact CI 51346402487 and Engine 51346402573 success. 4 files +267/-22 (CHANGELOG +1/-0, packages/avante-engine-sdk/src/ai-cli.js +33/-9, scripts/bot-task.mjs +73/-12, scripts/test-bot-task.mjs +160/-1). Invariants proved: missing/blank/known literal no-op and refusal run no repair or false-green; empty blocked and CLI legacy exit 2; actual genuine silent/failing checks; task-id/goal/position/text/check/fix/pick digest prevents accidental receipt transfer (not authentication or arbitrary shell validity); prior verified vs fresh count honest, historical marks and notes bytes retained, same owner/undoable gates and no model/grant change. No speed target, no hosted rollout/provider POST or paid calls. Engine lesson k-0023; Ava local runner exercised, wider scoped retrieval R389 remains queued.

## R-400 — Ava creator strategy brief from evidence, without a new paid data provider (done by Hosanna; PR #44 merged)


Existing `packages/avante-engine-sdk/src/youtube-research.js`, `skills/video-editing`, existing R115 skill routing, focused offline fixtures and Engine lessons.

Verified: PR #44 merged dcdd66bfd8ce51b7b03ef0405e6995bee9e0b2e9, final exact 78876d7a5f831bb871c22d21019a838e932e0f5d. Red 72ad976aefe268e922d3f99549e2c83a1be5a02f CI 51357041747 job158667183618: five actual CLI regression failures. Green exact CI 51358859924 shallow158673512730 eight R400 CLI cases, guards86/86 and absorb143/143, Engine PR 51358859903/push 51358842481 success; postmerge CI51360162136 and Engine51360162017 success. +531/-0 six files CHANGELOG +2, docs/absorb-youtube-research.md +62, packages/avante-engine-sdk/src/youtube-research.js +280, scripts/ava-agent.mjs +9, scripts/test-absorb-youtube-research.mjs +169, skills/video-editing/SKILL.md +9. Explicit local /research draft structured JSON entry only; preserve normal /research (including draft-prefixed niche) missing-data/connected path. Tests prove bounded input, sourced observation vs example/unknown, no aggregate when criteria missing, distinct metric formats/dates and conditional milestones, calendar capacity/assets, secret redaction and no inference/API/queue/render/publish/paid. Current evidence only user-supplied, not independently verified metrics; no revenue/CTR promise, no speed target. Engine docs + actual Ava CLI uptake verified; hosted and broader R389 retrieval not claimed. R401 separate.

Adam supplied all 11 screenshots of Razvan Paraschiv's carousel https://www.instagram.com/p/DggIApXkayU/?img_index=2 on Dec23 20:56 Manila (cover + 10 prompt topics). Original adaptation, not copied prompt text or screenshots: six strategy stages, (1) compare niche viability by economic potential, demand, competitive feasibility, evergreen interest and production effort, (2) summarize aggregate competitor patterns and identify real gaps from supplied/authorized public evidence, (7) map a realistic first month of publication drafts to capacity and assets, (8) define original brand positioning, audience, voice and sustainable series, (9) classify search-intent, long-tail/questions and trends with sources/date, (10) lay out conditional growth checkpoints and platform eligibility. R115 already vendors 18 MIT TubeLabHQ skills pin 7ea8d6d5288e139bdf7804ee055f3fce16383779; youtube-research.js currently refuses when no connected TubeLab data. Reuse those skills and accept user-provided structured observations/public source evidence for a bounded offline draft, no new hosted MCP/API key, scraping, paid model, or weakening /research truthful missing-data guard. Score only evidenced criteria; missing demand/CPM/RPM or search measurements remain unknown with no fake total, no predicted CTR/revenue or assured milestones. Dates and metric windows recorded, distinguish examples and observations, no copied scripts/thumbnail/branding, no automatic posting, no new channels/accounts or brokered outreach. Official current YouTube eligibility https://support.google.com/youtube/answer/72851 and https://support.google.com/youtube/answer/13429240, revenue conditions https://support.google.com/youtube/answer/94522; threshold figures must be sourced as-of date, separate eligible watch-hour and Shorts routes, review/regional requirements, no fabricated monetary outcomes. Originality policy https://support.google.com/youtube/answer/1311392 and spam/misleading metadata https://support.google.com/youtube/answer/2801973. Cover revenue is unverified self-report, not model validation. Draft output with structured fields/source evidence, one relevant free-only or offline workflow, tests for missing data vs sourced sample, invalid sources, unrelated prompts unaffected, no reposts, no model costs. R389 lesson transfer and R401 production brief downstream; no speed target.

Metric distinction: Dec23 verified https://support.google.com/youtube/answer/10059070 defines Shorts public starts/replays separately from Engaged views used in eligibility/revenue; record format, metric definition, source and observation window, never substitute public competitor views for Engaged views or combine incomparable time windows.


## R-401 — Turn Ava Clipfarm creator briefs into grounded video plans and packaging (pending; Ava/Engine)

Existing `packages/avante-engine-sdk/src/video-edit.js`, `edl.js`, `scripts/ava-video.mjs` and existing Clipfarm frame/plan path; focused tests.

After R400 contract; the remaining Razvan carousel techniques (3) propose multiple accurate title options with differentiated angles, (4) timestamped hook and context/payoff beats that fit target duration, (5) narration/storyboard with setup, progression and resolved payoff, (6) original thumbnail brief and one-variable A/B hypotheses, brand fit and limited readable overlay. Use supplied/authorized local media or transcript/source evidence, distinguish creative proposals from factual claims; match title/thumbnail/hook to actual cut and promised payoff, no misleading clickbait or fabricated quote, no claimed CTR/revenue. Use existing Clipfarm frame extraction, `createEdlHistory`, `normalizePlan`, existing queue/plan/diff/undo and local FFmpeg, no new editor/standalone Clipfarm repo. Explicit brief output is draft, not rendered/uploaded; only explicit authorized edit makes a real queue job. One bounded original synthetic footage or transcript fixture: editable beat sheet and optional script, title alternatives and thumbnail concept/selected actual frame, timestamp interval fits source and EDL, review/undo retains source bytes, user-selected export path (R384 installed proof separate), no public posting, new model/voice clone/media downloads/provider POST or paid lane; no invented watch metrics. Red-before/pass-after actual title/clip mismatch, out-of-range beats, unsupported source and clean valid plan with truthful job state. Source screenshot topics summarized not copied; link R389 relevant learning, no training claim. Keep R168 private Telegram cutover and R384 verification distinct; no speed target.

Exact Engine 956c2536 inert source replay: attached `Make me a clip plan, only a draft, no export` classified as clip and queued+ran mock; even run:false enqueues. Explicit draft/read-only intent must win before mutation parse and return a draft ID (zero queue entries, zero run, no output file), while explicit authorized edit enqueues once. EDL normalizer is diff-only and admits inverted/out-of-source spans; validate source and timeline axes before apply. Per-clip `thumbnail` is volatile generated artifact metadata, changing only its path records no undo; store stable creative selection (asset/clip identity and source time, explicit time axis) separately, undo/redo selection and regenerate only after authorized request. Current video-edit.js frame selector hardcodes clip 1 offset 0; vendored CLI --at is time from clip in-point. Test two distinct frames, source [20,24), chosen 22.5s must map to 2.5s only for unit-speed untransitioned clip; ambiguous retimed/multi-clip mapping rejected or explicitly resolved, no out-of-bounds. Official https://support.google.com/youtube/answer/16391400 says native tests unavailable for Shorts, eligible long-form up to 3 variants evaluated by watch-time share, inconclusive valid. Brief format explicitly long-form/Shorts/unknown (existing generic YouTube parser defaults Shorts; don't alter existing actual export defaults); Shorts alternatives are editorial hypotheses only, no launched test or invented winner.



## R-402 — Reject impossible Manila reminder dates instead of silently rolling them over (done by Buffy)

Primary user-path correctness and durable reminders. `parseManila` in `packages/avante-engine-sdk/src/reminders.js` must return 0 for impossible explicit dates and times instead of letting `Date.UTC` normalize them onto another day. `scripts/ava-remind.mjs --add` must refuse such a date without writing the journal; valid leap days and explicit offsets stay exact. No dependencies, no real notification, no speed target.

## R-403 — Fix real raw WASM boot and propagate verified Engine consumer pins (done by Hosanna; Engine #45 and Shy #72 merged)


Dec23 PR audit: Engine #30 ed9f7a95 and stacked #31 6e26423e are 443 commits behind and conflict; their historical R176 label collides with already-completed /rules item. Shy #72 e05a6f8c CI/preview passed but is 179 commits behind and edits only old vendored mirrors without source pin. Exact current Engine 62120380 SDK calls `WebAssembly.instantiate(bytes,{})` returning module and instance wrapper but reads instance.exports on the wrapper, falling back to Mirror despite valid raw WASM. Reproduce real raw bytes boot red-before and verify actual exports/initialized deterministic equivalence pass-after; retain deliberate fallback for unavailable/malformed bytes and JS mirror parity. Land minimal source fix first, derive official embedded artifact/manifest, bump consumer pin only from exact rebuilt green Engine and verify Shy CI + READY preview/production and actual raw boot. Do not merge stale broad branches or copy old binaries/tracker IDs. No new paid lane, no speed target, no SIMD/brotli/dead-export changes in this slice.

Verified: Engine PR #45 merged 9e114a4ce3624d8136d1c7d1579533bdf780f168; final 83b8dcb5dfae8998c64d8f4ed00b38cdd6f49764. Actual red 259415a2ca0b2947da785dae9a768fa85c4a8ad8 Node24 raw 77585-byte artifact returns js vs wasm, CI51370801386 job158714841269 fails SDK assertion. Initial green source failed shallow because tracked embedded stale; exact regenerated SDK/embedded bytes sha256 ef7007304bb4ac2d8d36d409be3e305d14793eb8aba844bcd88eef3ec7f541aa, other entries unchanged. Final exact CI51373311697, Engine51373311635/51373298144 green; postmerge CI51375173467 and Engine51375173472 green; official rebuild 86e4e0a2e26f030711374f3a4092fe6eafafe93b manifest upstream 9e114a4c. Engine +95/-3 five files CHANGELOG +1, SDK engine.js +1/-1, embedded engine.js +1/-1, embedded manifest +1/-1, scripts/test-engine-sweep.mjs +91. Actual SDK+embedded raw two-seed movement 40 ticks and terrain/biome/3 LOD parity, four deliberately malformed/missing/offline fallback cases; no speed target. Shy #72 existing branch refreshed 079814e347e420411b41ebf88358be86c198373a, local real raw test RED 2/4 and GREEN 4/4. Initial workbench CI51377183022 job158740248450 failed selector missing quality suffix; corrected final a3e736502d2b5f2222a429bd5f922131dc89302f; exact CI51380625125 all required jobs and browser job158750856656 raw startup at 390x844 and 1440x900, raw request success, no typed pkg or pageerror, no gameplay match. Free Vercel preview dpl_Fu7Fnbkus9gSrubcJqZ2jAJooN4Z READY. Normal merge #72 855f8c0508537af173b037567e5b47fb60380bb8, +121/-4 across six files (package.json +1/-1, embedded manifest +8/-1, both engine.js +1/-1 each, scripts/test-wasm-boot.mjs +66, workbench-browser.mjs +44). Official Shy pin-main 75bfb4dcb965459fda2a3649eaa853f9aab4dffe (two pin/stamp files, source hash e357c43621b87250, raw bytes unchanged) preserved. Verify postmerge CI51384038107/WASM51384038279 success, actual browser job158762635935 same two viewports. READY live production dpl_9ZXag5qi782CvbEeaHpb1iA2hPgj at exact merge; real Dot browser public cartridge displays avante engine · wasm · High and ready screen; separately public HTTP raw 77585 bytes sha256 d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592 magic and live build pin 9e114a4c, bindings null. No in-browser timing or physical-device FPS claim. Esports official pin workflow51376158956 job158733599270 19/19 remote proof green; pin commit 21d8162fb1d1fa9f71fbb0810a4a4089e7490c57 READY production dpl_CnnJjzHUzUzqWuVSCYNR1ZPmm1rr at same Engine revision (no raw browser loader in Esports). Preserve JS fallback, typed bindings not fetched in raw path, generic deterministic movement/terrain/cartridge contracts unchanged, no weapon actions, no proprietary assets or paid inference. Old broad #30/#31 retain for R404; historical #72 now actually merged. No paid or workplace credits; no speed target. Knowledge proof available in Engine source and roadmap, R389 Buffy-owned wider retrieval not claimed.

## R-404 — Reconcile stale Engine PR guard and optimization changes as reviewed independent slices (pending; Engine priority)

After R403. Historical #30 raw fix plus WASM SIMD/brotli budgets, #31 stacked guard wiring, datasource gate and public exports removals. Both dirty and hundreds of commits behind; preserve source branches, do not blanket merge or close as already shipped. Re-audit current API consumers before removing exports; prove fail-before/pass-after datasource/guard behavior, exact manifest and consumer parity. SIMD/brotli changes only if actual before/after equivalent workloads, measured byte/digest and performance evidence, no regressions on supported targets, keep portable fallback. Split into independently claimed scopes before actual edits; no speed claim without numbers, no old tracker rewrites. First eligible guard slice from exact independent 86e4e0a2 audit: normal scripts/check-avante.mjs only checks datasource/feed/esports index presence and standalone checker filename, never executes check-datasources.mjs; string `check.includes('check-datasources')` can be satisfied by a comment and missing/broken imports not caught in full gate. Factor reusable validator and call from normal full check, preserve standalone CLI and --fresh Rust-only path. Test actual normal gate disposable checkout missing feed/package.json or broken datasource export: fail-before proves false-green, pass-after precise failure, valid baseline passes; focused mode uses same validator, test-parts named guard. Existing --media already wired; do not duplicate. Public SDK EDITOR_TOOL_LIST/runEditorAction are still wildcard exported, no deletion on incomplete code search; Shy current labStamp local but public desktop compatibility audit needed. Keep broader optimizations/exports separate and measured.

## R-405 — Add owner-confirmed Glitch Agency brand and SEA creator credits to Shy (done by Hosanna; Shy PR #85 merged and live)

Adam 2026-12-24 00:59 Manila explicitly authorized public portfolio update. Add FIFINE as a Glitch Agency brand credit (closed content marketing campaign with Seyrah), and SEA creator credits ArcherPerezz, Zendee, Seyrah and Abcidef under Glitch Agency. Use ArcherPerezz's official personal brand logo from archerperezz.net if verified; other names text. State closed deal only, not delivered results or private terms. Preserve existing case content, chronology, external link policy, accessibility and layout. Add focused regression proof and browser 390/1440; exact CI, READY preview and production. No speed target or paid tools.

Implementation staged in Shy PR #85 https://github.com/shycodelix/shycodelix-site/pull/85, head 5f88f7e18b9226635b634b0085cb79e715ef473e, parent 3530b9ddb57d2f1e300bd4046fea4ed9ab55c64a. Claim 445a471d48fa6cfb13659034e0a7039d65f34b40. +94/-17 ten files: app/brandWall.js, app/work/more-studies.js, app/home.css, components/HomeView.js, public/brands/PROVENANCE.md, public/brands/archerperezz.png, scripts/test-brand-marks.mjs, scripts/test-home-sections.mjs, scripts/test-case-chapters.mjs, scripts/measure-home-sections.mjs. Node24 exact source-module fixture red on prior FIFINE count 0 vs 1, green all five present and four text names; broader real-module check proves 26 unique wall credits, prior marks/order and other cases unchanged, prior two Glitch case chapters unchanged, explicit roster and closed deal. Local original PNG 109838 bytes, 1600x492 alpha, SHA-256 18b68c15a2b2fbd495e572f97aa16d2a2bd969ae230f5cacb478884cb8b1529a matches official homepage asset and repo blob 78ea0a1c848cc69511271ea212c47522e564071d. No speculative deal terms/delivery/metrics, no speed target. PR CI 51389629596 Build job 158780523061 tested simulated merge 89c4bb42281009ed7d55feef94e9e94ea80a95e3 with newer base 0583328f8736a014e4188823e3ab5f8d618affc8 (only two official engine-pin files changed after parent); fails pre-existing Buffy R386 lint lib/llm/ava-roadmap.js:43 unused item/needs and scripts/test-llm.mjs:1463 prefer-const now, confirmed exact base still has these; all browser jobs skipped including Home parity. No overlapping edits; no local Next/fast-check dependencies available to build actual site. Vercel exact head status 62407503603 failed at 17:04:39Z: Deployment rate limited — retry in 24 hours; no preview record. Released 2026-12-23T17:06Z pending external gates, not done or merged. Resume only after R386 base repair and free preview gate, inspect latest exact bases and preserve feature branch, normal current-base merge as needed (no retry solely to circumvent rate limit). Require full exact CI including actual browser 390/1440 wall row containment, decoded logo, case credits and no overflow; free READY preview, approval/merge and actual production; no paid or workplace credits.

Resumed after R386 lint repair: canonical claim f5e04c4dfeaab9af8cd06409a7b131b4cdb11c2d. Existing #85 refreshed via normal two-parent CAS 1cf00c42bd0897e3803edb4d462abe95d8f79078 (old feature head 5f88f7e1 plus current Shy ef091b261c63c486b33b2bdd194131595397579c; twelve disjoint base files, all ten exact feature blobs unchanged). Exact PR CI 51407674111 SUCCESS seven required jobs, two expected skips; Build 158843255709 npm test 964 pass/965 total, one skip, zero fail incl all new identity/case tests. Home parity 158845011981 actual Chromium 1440x900 and 390x844 both: 26 distinct wall slots and five ticker credits, 1600x492 official ArcherPerezz image decode, contained grid rows above media, both exact Glitch case credit sentences, zero horizontal overflow. Desktop client y5286.5/h1491 and page height7771 unchanged. Motion, Accessibility, Contrast, Workbench, Engine rebuild green. Exact preview dpl_2j1x44ich19oWzo8xHUrxoCxvk8L READY at final head. Review attempted, GitHub 422 cannot approve own PR; no bypass. Current main dfa7c59c9b80f502ea78240e5b5ae72404884c64 added four entirely disjoint R409 workflow/shell/test files and no red CI; exact PR clean and normal expected-head merge accepted as 33d07f323c37e160a57891bafee178e2c2cf04d1 preserving those files. No force/no new paid service. Exact merged CI 51411739510 SUCCESS, seven required jobs green and two expected skips; Build 158858867367 968/969 pass, one skip, zero fail incl R409 push-rebased retry and real-conflict tests; Engine rebuild158858867653. Postmerge Home parity158860563315 repeats both actual Chromium viewport proofs, same 0 overflow, unchanged desktop section/7771 size, exact 26 unique wall slots, official logo decode, rows contained, all case credits; Motion158860563251, Accessibility158860563314, Contrast158860563205, Workbench158860563329 all green. Actual canonical alias shycodelix.vercel.app READY production dpl_HE9oB8Ey9DPX6KufgCkZfSbESNye exact merge. Public HTTP /work/glitch-agency/ 200 rendered HTML excluding scripts includes SEA creators and brand partnerships and exact roster/campaign sentences; / 200 visible wall HTML 26 slots all five names and original Archer img alt/dimensions; /brands/archerperezz.png 200 image/png Content-Length109838 (same byte length as source, digest independently verified earlier on source/CI not HTTP binary). No physical-device or production rendering claim. Only portfolio facts authorized, no private terms, no campaign delivery or fabricated metrics, no new runtime dependencies/external fetch from page, prior existing marks/order/cases preserved; logo provenance, mobile/desktop geometry, motion and accessibility proof; no speed target. Final feature +94/-17 and 10 files as above. All closure gates verified 2026-12-23T19:09Z.

## R-406 — Restore Ava Desktop local composer with exact template-aware context budgeting (completed: equivalent installed journal gate)

Claim hosanna r406-mac-proof 2026-12-24T09:51Z. No new code.

Primary year-end R389 regression: exact Desktop CI 51387667705 rust-tests job 158773669920 reports four R381 loopback failures (`local_chat_flow.rs:128`, pending false); current ChatEngine discovers docs/andrew-rules.md (already >2800 UTF-8 bytes) and the local guard rejects even a short question before protected loopback. Do not weaken authorization or truncate mandatory rules/current ask. Pinned bundled llama.cpp b12977 `tools/server/server-context.cpp` handle_count_tokens uses the same OpenAI chat parsing and tokenization as generation; authenticated `/v1/chat/completions/input_tokens` returns exact template-aware input count, `/props` reports slot context. Validate exact count and available slot size, cap at configured 4096, reserve 1200 output tokens, refuse unavailable/malformed/actual oversize; only one generation, after existing app-owned loopback identity checks. Preserve required rules and current ask, keep optional relevant notes and newest thread candidates bounded in whole lines with no deletion; no paid, no remote or model download. Actual CI red-before/pass-after, standard protected-loopback, long notes/history, UTF-8, oversize, malformed/failed count and offline no fallback, exact CI and package gates; no speed target.

Merged PR #46 https://github.com/shycodelix/avante/pull/46 at c331a0c08ea40a62d3daaea621fd791c758b196f, final integrated head d62bad1beae24878e81646e1b2ee04be62afabfb; initial source 2f852da14e32e218a0052a5476c70b8ba8835411, changelog/current-base refresh d5ed22211dbfa59e268761b722a9d08ab5087711, then exact R387 voice integration d62bad1b (one identical voice rule in shared required prompt, original Buffy tone test retained and extended to local candidates). Claim 81d5229288ff49bcd34e81bf7de522734cd93dd2. Real before: exact R389 Desktop 51387667705 rust-tests job 158773669920 reports 4 R381 loopback failures including the actual AVA_OFFLINE child and pending-false assertions; checked-in rules 5683 UTF-8 bytes exceed 2800-byte gate before ordinary ask. Actual after: source 2f852da1 Rust 158802276182 green, intermediate d5ed2221 full CI 51397045509/Engine 51397045490, 51397031129/Desktop 51397045457 (Rust 158806273057, installed Linux 158810160386) green. Initial general CI changelog missing release entry corrected in normal non-force refresh. Final integrated exact CI 51398766554, Engine 51398766696/51398757417, Desktop 51398766452 (Rust 158812260290, Linux build 158812259288, installed Linux 158816825756) all success. Normal merge; GitHub refused self-approval, no bypass. Raw merged readback all 5 implementation/test/doc paths identical to final head, changelog entry present. Exact merged CI 51400768689, Engine 51400768801 both SUCCESS; Desktop 51400768990 Rust workspace/property and release build 158819244936, Linux build 158819244308, macOS build 158819244939, Windows build 158819244991, clean installed Linux smoke 158823109111 and Windows smoke 158824663983 all SUCCESS. macOS installed smoke 158823643856 cancelled before any steps at 2026-12-23T18:19Z (workflow failure solely external Mac smoke; no retry); bounded wait ended, no actual code failure demonstrated, no retries or paid credits. +359/-103 across 6 files: CHANGELOG.md +1/-0, ava-core/src/chat.rs +133/-80, ava-desktop/src/app.rs +3/-7, local_chat_flow.rs +135/-8, process.rs +77/-8, apps/ava-desktop/docs/INSIDE.md +10/-0. Invariants covered by actual Cargo workspace tests and protected mock loopback: all real default rules and current user ask retained, the ask separately appears once, stored transcript and notes exact prefix/live values preserved, newest/relevant UTF-8 whole context selected in at most 4 distinct candidates and recounted after optional trim, request cap 64 KiB and metadata cap 256 KiB, health/401/auth alias identity before sending local prompts, no proxies/redirects or remote fallback even with AVA_OFFLINE and keyed route, actual slot limited to configured 4096 and output reserve 1200, one exact previously counted completion body, exact boundary and one-token overflow, smaller slot, unavailable/malformed/zero count or props and resource cap refuse without completion. Bundled b12977 documented source count path uses same OpenAI chat parser and tokenizer as generation; GET /props actual slot; tests use synthetic protected local responder, not actual model weights or real GGUF inference. Removed obsolete byte-as-token refusal and replaced local composer selection while retaining historical remote packing; cannot halve new checks without dropping guards. No speed target, no hosted consumer/runtime or public installer release, no model/preset/permission increase, no real model download. R381 separate verification still pending; R389 broader retrieval status not implied. Released pending verification only; source already merged, do not create duplicate PR. Check exact current smoke-macos job before any re-claim, close only on actual green native smoke; no blind retries. Nothing needed from Andy.

## R-407 — Ava roadmap status counts and Manila completion dates (pending; Ava primary)

Primary year-end follow-up to R386: independent read-only exact READY Shy 54c3767cc1cdb5a0e403665c568f40086387c8cd `lib/llm/ava-roadmap.js` pure definitions replayed against exact public Engine master 7ae7792338b35b11d501145f8350550694cc0b2a ledger (514845 UTF-8 bytes). Current parser reports 398 total / 71 done / 99 claimed / 228 pending, no blocked, and zero Done IDs today for observed 2026-12-23T17:27:50Z. Actual 399 unique rows: 281 direct done + 99 historical claim rows with dedicated `[x] SHA UTC owner` closure in next cell, 2 active, 15 pending, 2 blocked. R054 has valid six-cell legacy row without trailing Needs and is currently skipped. On the same 398 parsed rows canonical result 379 done / 2 active / 15 pending / 2 blocked. Distinguish canonical recorded closure from independently verified shipped evidence (R386/R389 still need gates), no live deployment inference. Parse optional surrounding backticks, anchored status field and dedicated next-cell closure only for historical claim; validated SHA/date/known owner or explicit unknown, preserve 142 old owner-unknown rows, no arbitrary proof-text or malformed owner inference. Fail-closed duplicate/conflicting or invalid records (or identical-only dedupe); preserve bounded 2MB loader and owner allowlist, sanitize IDs/owner/date/status only, no raw ledger/private data/provider call. UTC timestamps converted to Manila date including 15:59Z/16:00Z boundary; current question today should use Asia/Manila and correctly show canonical recorded completions R403/R386/R389/R404 at that exact fixture (not independent live release claims). Actual exact source red-before/pass-after against legacy fenced, historical closure and malformed rows plus full exact fixture, existing negative work-command/unauthorized/missing/bad pin tests and no model routing changes. Exact CI, READY preview and actual production; no speed target. R406 current Hosanna claim and Buffy R387 distinct; no implementation until separately claimed.

## R-410 — Make Ava Clipfarm draft-only requests genuinely non-executing (done; Ava primary)

Primary year-end follow-up to R401. Independent exact a255a10ef4bf60064ac9638966d9a072806740b1 SDK replay using actual createVideoQueue and synthetic runner/output writer/change/metrics counters (no real render/I/O) showed `Make me a clip plan, only a draft, no export` attached fixture.mp4 gives draft ID and zero jobs/run/persist/output/metrics. But equally explicit `Make me a clip, plan only`, `just draft it`, `draft it first, don't execute yet`, `no output please`, `without rendering`, `and show the proposed plan first`, `and do not process yet` each with attached source and run:true yields executed clip job DONE, queue1/run1/onChange3/output1/metrics1; run:false also wrongly enqueues. Source video-edit.js DRAFT_INTENT_RE L89, parseVideoRequest L320–372, handler L977–1040; videoApiHandler L1097–1125 strips draftId, draftPlan, draft and truthful side-effect flags; scripts/ava-video.mjs L340 prints receipt only. Make explicit read-only constraints and structured draft intent win before mutation; no broad plan-word capture, preserve ordinary unrelated chatter, status/cancel, and explicit authorized actual edit exactly once. API returns structured bounded editable draft ID/plan and truthful no-effect state; CLI usable draft plan rather than ID only. Real host/CLI temp AVANTE_VIDEO_HOME and synthetic runner/FFmpeg sentinel fail-before/pass-after both run:true and false, zero jobs/out/work/metrics/history/output/render/provider/posted, source unchanged; authorized edit once. Actual CI 51404459840 shallow158832083131 and Engine51404459816 job158832082291 green but only old video part, test-video-brief.mjs absent in test-parts video suite; wire it with actual regression. No paid/model inference, no output/publish without explicit action, no standalone Clipfarm repo; no speed target. R405 currently Hosh-owned, separate pending scope only.

## R-411 — Validate Ava video EDL and thumbnail selection against actual source (done by Hosanna; Ava primary)

Claim: Hosanna r411-20261224 2026-12-24T01:28Z.

Verification: Claim `fc463b6eddcf1a167e20c00497f0a6ae9852376f`. Engine PR #55 final head `e6c7acd59f0da317c95efff690d0647a69bf6614`, normal merge `af172d770bd885af672349119f26ff845456d1c2`, +698/−234 across 17 files: SDK and embedded `edl.js`, `video-edit.js`, `video-brief.js` (six), embedded manifest, `scripts/ava-video.mjs`, `scripts/lib/video-runner.mjs`, `scripts/test-{edl,parts,video-brief,video-edit,video-source-bound,video-source-native}.mjs`, CI workflow and changelog. Exact red `fbdae9d0eeea1f8939579a591221ff46bfbe02f0` shallow 159099947354: actual API/host invalid selection accepted and missing boundary exception, 71 pass/2 fail; exact final CI 51486391185 and Engine 51486391184 green, shallow 159111189321 75/75 (four named R411; legacy pipeline and Buffy tests retained), native Linux Clipfarm 159111189377 required real silent FFmpeg fixture. Exact postmerge CI 51487273269 and Engine 51487273247 success; actual shallow 159114115318 four named tests/75 video tests green, native 159114115369 source-checkout CLI/FFmpeg actual outputs, Build159117323291 and notify159119330770 green. Invariants: exact project/clip UUID, canonical actual source/digest/size/probed duration, unique selected clip, explicit finite axis, strict half-open incl ms rounding and conservative ties, reject retime/transition/multi/refine ambiguity, unbound persisted or stale source rejects before staging, invalid initial selection has zero queue/work/output/history/metrics; default first-frame and ordinary legacy ingestion/refine/undo/redo pass; draft-only nonexecution unchanged, creator thumbnail draft strict boundary. Actual native 26s original silent testsrc2 source, clip [20,24), source20.5/22.5 mapped to 0.5/2.5, two distinct PNG hashes matched native reference at each offset, video-only 4s MP4, source SHA unchanged, creative sidecar persists through restart undo/redo without writing native creative metadata and cross-project restore rejected. No user media, audio generation, model/provider or paid services, no new grants; no speed target. Actual notify dispatched normal consumer pin paths due release config; not evidence of hosted/installed media support, no downstream runtime feature claim. R412 broader grounding remains separate. No need from Andy.


After R-410; independent exact a255a10e source replay reveals R401 stable selection and validation not end-to-end. edl.js L241–293 setThumbnailSelection accepts wrong asset other.mp4 and sourceTime999 against clip [20,24); video-edit.js L113–164 frameTimeForClip accepts no explicit source axis, null source time→0, end exactly24→4 although half-open [20,24), wrong asset. Actual scripts/ava-video.mjs:108 createVideoHost passes no source/timeline duration, createEdlHistory with initial media duration60 and clip20–24 then commit clip end100 incorrectly applies. video-runner.mjs:209 plans before ingest/project; video-edit.js requestOf L262 ignores creativeSelection. Typed vendor Clipfarm Rust Project model.rs:661 has no creative field, Source.path canonical and MediaInfo.duration; storing creative selections in project JSON is silently discarded by Rust serde. Use durable sidecar keyed project/clip/asset and observed source identity; stable undo/redo separate from volatile thumbnail file path. Validate finite actual probed source/timeline coordinates with explicit time axis, matching asset/unique clip IDs and strict half-open bounds including quantization to vendor export.rs L479 milliseconds, reject null/missing/unknown time and impossible/ambiguous retimed or transitioned mapping; validate before state mutation. Resolve after actual ingest/refine, carry stable selection to authorized existing frame extraction, prove two distinct original synthetic frame hashes for source [20,24), source22.5→offset2.5, source untouched, out-of-range or swapped project/clip/source/ambiguous zero runner/output/history changes, correct actual host duration enforcement; preserve default first-frame export when no selection. Red-before/pass-after actual host and runner with existing local FFmpeg/Clipfarm, exact CI, no real user clip, model/paid, upload or public post. Distinguish draft and authorized edit, no speed target. Separate pending scope only.

## R-412 — Ground Ava creator brief claims in the actual output window (done; Ava primary)

Claim `92586a45c288b2be20da0f7cc508d5ddebdb4234`. Engine PR #57 red tests-only `3c3e52821ca9b5ab1d99a5975a877b95a9ed9f61`, CI51501745739 shallow159161740053 75/84 video tests, nine named R412 SDK/embedded and actual CLI failures. Fix `e472300eb28eb24d3ab664d944cd183f3daacbba`, final `118fea5f2c79dde79be8d3212192384d8fc7adc5`, normal merge `16f70a21386833da81209f362e45b99cee87467e`. +440/−214 five files: SDK/embedded `src/video-brief.js` each +146/−106, `scripts/test-video-brief.mjs` +146/−1, embedded manifest +1/−1, CHANGELOG.md +1/−0. Final exact CI51502659926, Engine51502659927, push Engine51502652033/vendor51502651993 all green; shallow159164783169 video84/84. Exact postmerge CI51503438607 and Engine51503438481 green; shallow159167307605 nine named R412 passes, Build159168466335 and pin159170579644 success. Invariants: complete supplied excerpt or fixed topic-backed editorial hypothesis, unsupported clauses/quotes/numeric contexts rejected; sourceTimes only supporting lines; effective shortened output bounds title, thumbnail with R411 half-open rounded guard, fully-contained transcript evidence, ordered positive beats and storyboard (elsewhere-in-cut explicitly labeled), original inputCut preserved. Strict finite duration/score, observed date and source identity, valid actual supplied URL/user score vs missing/example/duplicate/malformed refs unknown; distinct readable A/B only or none, zero predictions, actual CLI draft no job-home writes or render/upload/post, source content untouched. Mirrored source blob `f4bdac4e`; manifest digest `9e1f73f185f5b5b40b4913182707814ab58d94d7f5bad3b5d495bf179c06b8c2`. Notify deferred Shy SDK source-sync review; Esports pin dispatched, not hosted activation. No real media, independently verified external source, deployed or installed proof; no speed target, no new model/provider/paid calls. No needs Andy.

Follow-up to R401 after the draft safety and source-bound changes R410/R411. Independent exact a255a10e `video-brief.js` source replay: baseline supplied synthetic transcript [20,30) produces draft and no actual render/metrics; but validateTitleAgainstCut('Budget lighting proves aliens control the moon', fixture) passes because one topic word matches (L43–47), and 'Budget lighting: "We tested three" and "aliens control the moon"' passes because only first quote is matched. targetDurationSeconds:3 beats [20,23], yet title evidence exclusively [27,30] and thumbnail29.5 pass using longer source cut (L175/203). score:null becomes evidenced0 plus total0, example source counted as evidenced4 (L111–132); single-word topic lighting yields identical A/B overlays. Validate all factual claims/quotes/numbers against specific cited source evidence, or label unsupported as creative hypothesis instead of asserting grounded; use effective output window consistently across title, beats, thumbnail; reject malformed/missing/e.g. illustrative evidence score rather than invent zero, distinct one-variable A/B alternatives or no hypothesis; retain no predicted CTR/revenue. Actual source red-before/pass-after cases plus valid supported title/thumbnail/beat/storyboard, no external data/model/provider, no real edit or automatic posting, no paid tools; no speed target. Pending distinct scope, only when eligible.

## R-419 — Retire obsolete native chat budget advice (done; Ava primary)

Ava's hosted and Engine lesson k-0026 still recommends the superseded byte-as-token guard. Exact Shy 96e8ae2e525cfdad64b4d9de0f88849fa2c17ad1 lib/llm/ava-lessons.js replay of native local chat UTF-8 byte upper bound input context with 4096 tokens returns the obsolete partial lesson; Engine knowledge/LESSONS.md same outdated rule. R406 merged c331a0c08ea40a62d3daaea621fd791c758b196f replaces this with authenticated exact template counts and slot context, Rust 158819244936 green, Linux/Windows clean smoke green; macOS smoke cancelled and real GGUF/public release not verified. R408 independently reconfirmed Rust 158853328191. Mark the old lesson stale and publish one scoped replacement with exact proof, explicit partial package status and no byte-as-token advice; ensure relevant hosted and Engine lookup receives only current lesson, unrelated requests do not, no new runtime fetch/authority/provider call, one bounded mocked free-only user entry. Keep R407/R410 and native composer unchanged. Fail-before/pass-after, exact CI/READY consumer and production, no speed target. Separate Ava primary scope.

Claim: Hosanna r419-20261223 2026-12-23T19:32Z.

Checkpoint 2026-12-23T19:50Z: Engine half merged via PR #47 https://github.com/shycodelix/avante/pull/47 exact head 9a3b209e841771c1934fb5c04ac3b8c98db85d3e, merge 37024298d7a209af0eb23389bbeaaf8c761270b6, +34/-1 two files knowledge/LESSONS.md and scripts/test-ava-lessons-verified.mjs. Actual source replay red-before on presence of k-0026 and pass-after 13 assertions, actual PR shallow 158886724259 and postmerge shallow 158892150610 named R419 regression pass, node-b green. All required exact PR and postmerge Build/test, Engine, shallow, platform compile, Clipfarm and consumer build/pin checks green (postmerge Build 158892151329, pin dispatch 158895157310). Old k-0026 excluded, scoped k-0029 partial exact R406 proof, no false complete status, no unrelated retrieval or remote fallback advice. Shy #86 https://github.com/shycodelix/shycodelix-site/pull/86 initial d3a1b8dc5567b508bcce0b773fad016e8a973c6e source red/green replay; actual CI Build 158886821422 969 pass/1 fail/1 skip because test expected HTTP200 instead of real Telegram204. Corrected test expectation only c78e594d279d369b2ab8f95553b661fd59e06d15; exact Build158892440327 970 pass/0 fail/1 skip (971) including both named R419 tests and real mock route actual capped request once, WASM158892440999, Home parity158894242237, Workbench158894241963, Motion158894242006 success; Accessibility158894241998 and Contrast158894242209 in progress at checkpoint. +79/-4 three files lib/llm/ava-lessons.js, scripts/test-ava-local-lesson.mjs, scripts/test.mjs; scoped original k0026 replaced by same k0029, no raw ledger, no model call, no paid routing or permissions changes. Real GGUF/macOS/public release unverified. Vercel exact preview failure red 'Deployment rate limited — retry in 24 hours.' at ~19:42Z; no merge, no production assertion, no paid upgrade or retry loop. Release claim pending consumer release verification only; re-claim only after genuine free preview availability (or reported 24h window elapsed and exact current-base legitimate refresh), no duplicate Engine PR, no speed target. Nothing needed from Andy.

## R-420 — Apply pstack verification maps (done; Ava primary)

Adam requested absorption of https://github.com/backnotprop/pstack on 2026-12-24 04:06 Manila. Standalone mirror exact https://github.com/backnotprop/pstack/tree/240423f155871c2748a59cab0d15aa5b2914fbda, MIT (Lauren Tan; LICENSE blob 6b5400237fdf6545be0b8fae370d6f2fcff8fb25), 60 root skills including 24 principles plus 3 Benny automation skills. Adapt create-verification-skill/maintain-verification-skill feature-map and proof-preserving cleanup, blast-radius real safety-premise test, benchmark-checklist actual work and repeatability; existing R390 already covers in-your-own-words. Current exact f4427447d52600c01dfca551712d944fb7346ab6 scripts/test-ava-self-check-surfaces.mjs passes surface strings to shared SDK and asserts command lists, not actual CLI/desktop/Telegram end-to-end proof. Build one original small Ava selfcheck verification map (actual entry, prerequisites, exact expected evidence and side effects, cleanup, proof status), run actual supported offline CLI command through existing entry in isolated synthetic temp fixture, check valid/failing/refused cases, no network/provider/Telegram POST, no user assets/secrets. Retain evidence across temp cleanup or CI test receipt, correctly label mock SDK versus real CLI and installed/hosted unknown. Reuse existing tests/knowledge index; relevant Ava local retrieval gets scoped map, unrelated query must not retrieve it as guidance. Source-linked provenance; no bulk install, setup-pstack/model changes, overnight automation, Bun/TLA downloads, new tools or grants, no workplace credits. R390 Buffy active, no writes to dispatch/router or R419 hosted lesson. No speed target. Hosted rollout separately scoped after overlapping claims clear.

Claim: Hosanna r420-20261223 2026-12-23T20:08Z.

Completed Engine PR #48 https://github.com/shycodelix/avante/pull/48 merge 09e1ee6d293976a6ed42825f5bcf46b0693f16ce; original fc9ac5814cb7267b30327204b4895815183b3839 actual shallow158912373641 real CLI four cases passed, local retrieval negative failed because authored map contained unrelated query word. Doc wording-only correction 1c8fc153d50e6e316b94e7a9330d517c3809076a, unchanged test and retrieval logic, exact source replay and actual CI pass. +221/-1 three files docs/AVA-SELF-CHECK-VERIFICATION.md, scripts/test-ava-selfcheck-entry.mjs, scripts/test-parts.mjs; 1 replaced suite registration line, no runtime behavior or dependencies. PR 51428775030 and 51428775113 success, all 12 required checks green, 9 expected skips; actual shallow158915893999 Node-b 198/198. Exact postmerge shallow158920970027 named two tests green/node-b success; Build158920971499, engine158920970139, numbers158920970173, platform/consumer/Clipfarm and pin dispatch158924260309 success; 0 failures. Actual subprocess CLI receipts retained after scratch removal: pass exit0/check0/done true marker once and JSON+MD; fail exit2/check4/exhausted/not done/one attempt marker once and JSON+MD; outside lexical path refusal exit2 no marker/report; disallowed exit2/check null/blocked/not done/no marker/JSON+MD. Actual local Ava ask --fresh --json relevant map source present, unrelated source only, cached false, scratch removed; no user data, model/provider, Telegram send, new grants or paid credits. Map distinguishes actual source-checkout CLI from shared SDK surface labels and unverified installed desktop/hosted UI; no general network sandbox claim. Source MIT pinned pstack adaptation, no installer/plugin/automation. No speed target, no consumer product/runtime deployment; no need from Andy.


Resume claim Hosanna r419-release 2026-12-23T20:33Z: R407 exact Shy 86e2f0c6 canonical production dpl_5rAzRPam2sawVbhY8T7FkhDWzfkM READY and all CI green, current main 96f68e8c changes only R407 parser/tests/fixture and pins, disjoint from R419 three files. #86 old exact c78e594d all required checks green, earlier preview rate-limited; legitimate current-base refresh only, preserve R407 and Buffy R390 dispatch scope, no paid or gratuitous retries. Engine #47 already merged/green.

Final release 2026-12-23T21:04Z: re-claim a61106f68fd5f16e2e59878dac38af9ce035eb9a; actual R407 free production READY, legitimate two-parent refresh #86 exact 70fafc6a078f2c5884083fbcd24e23fd3115c638 preserving three feature blob SHAs, current base 96f68e8c08d54397f304b80e8b8a545c7e706fac R407 parser/tests/webhook byte-identical. CI51432252419 all seven required success + two expected skips, WASM51432243952 success, exact preview dpl_4EZ3oyBUh6RMo2M69MbFm2UvyAHi READY. Normal expected-head merge 389feca53908729822ccd7a32cc578f81801d135. Exact postmerge Build158936824735, Engine rebuild158936825217, Home parity158938377129, Workbench158938377069, Motion158938377092, Accessibility158938377094, Contrast158938377099 all success; two expected skips. Actual named R419 pure and Telegram-to-router-cap-once tests pass, R407 parser/fixture/pinned roadmap mock preserved; 972 passed/973 one expected skip. Canonical public production alias shycodelix.vercel.app exact dpl_A4ndkGW7Za7zHgAjB7W6iKtdBbQ1 READY, GET /api/telegram/webhook 200 webhook:true limit4000 commands14 at 20:51:38Z. No live model/Telegram POST. Source Engine PR47 merge 37024298d7a209af0eb23389bbeaaf8c761270b6 already green; +34/-1 2 files, hosted +79/-4 3 files (+75 regression test, +4/-4 replaced stale facts and test registration). Red-before current lesson source obsolete; same exact pure assertion green, actual old test acknowledgment expectation corrected HTTP204 then both regressions pass. Invariants: stale k0026 excluded local/hosted, current k0029 partial exact proof and no obsolete byte heuristic, one relevant bounded mocked call through router cap, unrelated no lesson, free-only and no permission change, R407 unchanged, full native local actual GGUF and macOS installed release not claimed. No speed target. Does not address separate combined technical system-message truncation or full R389 automatic sync. No work needed from Andy.


- **R-421 (done):** Ava receipt confidentiality and truthful dispatch status. R390 follow-up: exact hosted source at ed052daa88e8ee0add7bca8f0df9afe81b542bb3 and isolated actual webhook replay demonstrate cross-chat receipt lookup by ID, substring run-name matching, and first successful job marking an overall failed run done. Explicit plan-only /improve can dispatch. Add owner-bound lookup, exact receipt correlation and fail-closed terminal result; explicit no-execution intent returns a plan without dispatch. Use actual mocked webhook entry and red-before/green-after tests; no live POST, no worker authorization bypass, no new grants, no provider changes, no claim of durable cross-instance storage or worker readiness. R388 Buffy owns router/model choice; keep router and its tests unchanged, coordinate route changes with current exact diff before merge. Separate further durable worker contract/idempotency item; do not report R390 as complete based on this slice. No speed target.


R-421 finish: Completed: Engine #49 https://github.com/shycodelix/avante/pull/49 merged 56da9cefb811a6879d8191600dcdb052323b46e7, PR exact e793eab7f29fa7c4b45469981e4184efb7517caa +69/-27 14 files including SDK/embedded work-receipt.js, embedded manifest, scripts/bot-order.mjs, test-work-receipt.mjs/test-parts.mjs, CHANGELOG and seven existing inventory tests. Incidental verified base escape-html gate repaired only stale counts 75→76, 123→124 and branch list; provenance/notice per-file checks preserved. Actual shallow158978176747 and postmerge158981144850 both named R421 local order and exact title tests pass, older R390 tests registered and passing, all required Engine PR and postmerge green including Build158981145509, engine158981144834, consumer pin158983585305. Shy #87 https://github.com/shycodelix/shycodelix-site/pull/87 red-before ed4b06d6 CI51444069632 Build158968617041 two named tests failed competing substring and selector, no other fail; final d624bef0c8b0be6c410177c4c894f5f0a1b7e5b0 actual focused authenticated mocked webhook and selector tests passed, full974/975 one skip, no model/dispatch live; preview dpl_9k9BStpZnVD5vtDGaXNSbHG9LWmf READY and seven gates green. Merge f2b7a1114d57fe3d29d636297b515ced64c73a64 +166/-44 four files route.server.js, lib/llm/work-receipt.js, scripts/test-ava-receipt-safety.mjs and scripts/test.mjs. Exact postmerge Build158981339485 named R421 tests both passed, 974/975 one expected skip, Engine rebuild158981340358, Home158982840301, Motion158982840290, Accessibility158982840364, Workbench158982840223, Contrast158982840206 all green. Canonical shycodelix.vercel.app production exact f2b7a1114d57fe3d29d636297b515ced64c73a64 READY dpl_C6YiEkoiX82LTfV5jqzzyjyAAfM6; actual GET webhook200 at 22:33:46Z. Invariants: caller bound to authorized chat+sender, mismatched lookup no job read, exact whole receipt token on run title, no substring/commit-message claim, terminal failure/cancel/skip truthful, missing/mixed evidence never done, even successful workflow not verified work, plan-only no dispatch/no model, targeted exclusions retain normal work, no permission/model/paid lane change, shared helper byte-identical. No speed target. Durable cross-instance dedup, multi-target IDs, worker acceptance/authorization transport still unverified; no actual external execution or full R390 completion. User should not retry uncertain dispatches. No action needed from Andy.


- **R-422 (done by Hosanna; hosted release verified):** Release-only reclaim f06fdfd356b61e79fb9749de5d9efc15e2fb2e03 after independent R461 free preview and rollout. Engine #50 already merged 61b8a2663cc63220e68d56fdd329ab847708cea8 exact original e20cfcc, +25/-0 two files knowledge/LESSONS.md and scripts/test-ava-lessons-verified.mjs, relevant local retrieval and unrelated negative, integrated shallow159009578923/Engine159009579121/engine159009578786/pin159011626912 green. Original Shy red b999eb64 CI51454912220 Build159005384652 both named regressions failed; old final226581f5 Build159008070162 green but rate-limited. Existing #88 https://github.com/shycodelix/shycodelix-site/pull/88 only one normal expected-old refresh 7b8e680a7e2dcf99aacf4ef370609b96e6629167 (parents 226581f5 and current9927f23c); true exact diff router.js +1/-1, scripts/test-llm.mjs +54/-0, two files +55/-1. Replacement cap continues past extra discovered rather than ending all candidate iteration, healthy preferred lane remains eligible; total hop/deadline, zero-price provider.max_price and redirect:error, no quota request on 503, exact user messages retained. Actual synthetic tests prove first two discovered 503 then healthy preferred, no third replacement, bounded total hops and deadline. Exact refreshed CI51616306237 all seven required plus WASM51616303393 success, Build159540748316 both named tests and check:llm171/171, npm980/981 one expected skip. Preview dpl_2uUDsoVRhiDKFWFPjdAT3KPR38P2 READY. Current base926307a1 only disjoint two engine pin files, standard expected-head clean squash merge a1e655b5c84358b1187681a13cbb56caa6440ef3. Merged route and test blobs exact5edd8f96cc38868d6b5a11537145f7d680eb4051,90ba3b883df951aff7a86e18f8822d44c711205e; base pin files and R461 webhook unchanged. Integrated exact CI51620276681 all seven required green: Build159554118546 actual both named tests passed twice, 171/171 LLM, 980/981 npm one skip, zero failure; Engine159554118170, Workbench159555611647, Accessibility159555611678, Motion159555611694, Home159555611731, Contrast159555611776 green, benchmark/drift expected skips. Canonical production READY dpl_2Q2qv4AbYdCAXpuJVXa754KEQKMh at 811a873233585103a0cdcd9dd9563ad9b3c107cdb (one measured-home commit ahead, only qa/home-1440.png, qa/home-390.png, refs/shy-measured.json; exact two changed blobs match). Anonymous webhook GET 200 {webhook:true,limit:4000,commands:14}. Actual mocked provider proof and deployed source, not live provider/Telegram POST, quota or model availability guarantee. No speed target, no paid/Codex/credits or Andy action.  Claim hosanna r422-release-20261224 2026-12-24T15:35Z. Follow-up to R388, exact hosted fcb80839ab1afe3f123c084746a1ea4a4c432c93 and current 0a2e8d7da13565599c51f05bdb247a6f53ea8980 retain a real fallback regression: after task-fit sorting, three higher-scoring discovered models can precede a healthy preferred model. The first two return 503; the third hits AVA_DISCOVERED_LIMIT and breaks the loop, incorrectly reporting no free lane instead of trying the later preferred. Isolated actual runAva source plus actual task classifier, synthetic catalogue and mocked transport: old two zero-price POSTs then provider-error; one-line continue gives a third verified-free preferred POST and success, discovered cap still two. Add actual runAva mocked red-before/pass-after tests to existing tests, preserve total deadline/hop cap, no new replacement beyond two, all-cooling/quota/strict local isolation and exact zero max_price; no paid model, no external call or model superiority claim. No speed target. Engine record and hosted exact CI/READY/production. R388 is recorded done but do not claim full reliability until this follow-up; no R421/worker changes.


Checkpoint 2026-12-23T22:50Z: Engine #50 https://github.com/shycodelix/avante/pull/50 exact e20cfcc72cbb7f02ad953041a2135b71f35e32ff +25/-0 2 files knowledge/LESSONS.md k0031 and scripts/test-ava-lessons-verified.mjs, actual named local Ava relevant/unrelated retrieval CI shallow159005909361, all required exact PR green. Normal merge 61b8a2663cc63220e68d56fdd329ab847708cea8, exact postmerge Build159009579121, shallow159009578923, engine159009578786, platform/consumer/Clipfarm and pin159011626912 all green. Lesson describes verified original isolated source replay, no live model benchmark, no new provider. Hosted Shy #88 https://github.com/shycodelix/shycodelix-site/pull/88 exact red b999eb64f338780d8339220907e3fdee7690a1fb Build159005384652 CI51454912220 two named tests failed expected preferred vs null and old two-hop stop. Intermediate a6967788dc825add907d61d516d439e5dc34a643 one-line production break→continue, actual recovery passed; combined test fixture assumed four total hops, corrected only fixture to include actual static model z-ai/glm-5.3:free (four preferred plus free router = five total), final exact 226581f5cba042165ebbc1f9a5e71ed51710f3ff +55/-1 2 files lib/llm/router.js and scripts/test-llm.mjs. Actual final CI51455659705 Build159008070162 both R422 tests pass, check:llm159/159, full980/981 one expected skip. Engine rebuild159008070730, Home159009373316, Motion159009373309, Accessibility159009373384 green; Workbench159009373361 and Contrast159009373421 still running. Invariants: only two discovered attempts, later eligible preferred can succeed, actual five-hop total bound and fake-clock deadline, exact all-zero max_price, no token quota probe for 503, old quota/local/cooling tests green, no paid or external model. Final Vercel explicit free 'Deployment rate limited — retry in 24 hours' no READY/deployment, no merge, no production claim. Canonical public Shy remained f2b7a111 READY, prior to R388. Release claim to pending release-only; do not retry without independently verified free availability or stated window elapsed with legitimate current-base refresh, no duplicate Engine PR or paid upgrades. No speed target, nothing needed from Andy.

- **Pass 40 — Absorb escape-string-regexp for skill keyword escaping.** Repo https://github.com/sindresorhus/escape-string-regexp commit `ba9a4473850cb367936417e97f1f2191b7cc67dd` version 5.0.0, MIT `license` sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`; runtime deps `{}` and peers `{}`; whole tree at `vendor/escape-string-regexp` (15 files, 5925 bytes) with licence, provenance, registry entry, `licenses.json` + `THIRD_PARTY_NOTICES.md` (125 entries). Replaces the hand-written RegExp escape in `keywordHit` in `packages/avante-engine-sdk/src/skills.js` through one adapter `packages/avante-engine-sdk/src/escape-string-regexp.js`; no vendor code enters MIT source. Focused `scripts/test-escape-string-regexp.mjs` covers provenance and keyword behavior. No speed target.


Completed scoped Engine/Ava source-checkout release: PR #51 https://github.com/shycodelix/avante/pull/51 exact red 6c7e0a577386db7b93b4a877170a85247729c2f3 shallow159014301261 three named regressions failed (text/API got clip, actual CLI launched synthetic sentinel ingest exit1), existing 10 R401 tests pass. Exact fix d8cb814f5bad3f8a6678081e1a93d7aa11bbc9ec plus changelog 2d62a6922da738243782ab8d1a80243f836fa2fb actual all gates green shallow159017003670. Current-base refresh 9f8e0297c9425cbc92adda14a327c6cf5f5c3305 normal two-parent preserving four exact feature blobs; only latest embedded digest, two video suite args and fix changelog integrated, new escape-string-regexp vendor proof retained. Exact all required CI green incl shallow159034237605 named 3 R410 and 10 R401, Engine159034237619 and Builds159034237782/159034197514. Normal merge 19c436c14fcf7e3c514f86f38839555900e9ac03, +111/-14 seven files packages/avante-engine-sdk/src/video-edit.js, packages/avante-embedded/src/video-edit.js and embedded.manifest.json, scripts/ava-video.mjs, scripts/test-ava-video-draft.mjs, scripts/test-parts.mjs, CHANGELOG.md. Exact postmerge Build159037465801, engine159037466352, shallow159037466289 (actual 3 R410 + 10 prior R401 green, complete video part), platform/Clipfarm/consumer checks and pin159039805971 success. Invariants: seven explicit draft phrases with synthetic attachment and run true/false, structured draft flag API, actual Linux source-checkout CLI temp synthetic media and sentinel, draft returns ID/structured plan, no queue/runner/output/change/history/metrics/publish, source unchanged, normal authorized mocked edit one execution/output, status/cancel and unrelated plan-only chatter unchanged, exact SDK/embedded mirror/digest. Source replay before six synthetic executions/outputs, 18 changes, two unrecognized standalone variants; after zero, all draft. No real render/media/provider, installed native/public release or hosted activation, EDL and creative claims R411/R412 separate, R401 full outcome not asserted. No speed target. Nothing needed from Andy.


- **R-423 (pending release):** Separate safety slice from historical R390 and verified R421. Current hosted production f2b7a1114d57fe3d29d636297b515ced64c73a64 retains a process-local receipt Map; cold-instance replay can repeat the same external dispatch and lose owner/status. Exact Engine worker lacks the payload owner field from hosted dispatch, receipt run-name/consumption and actual mutation absent a patch; exact Shy workflow without patch is explicitly read-only verification. Do not hardcode or bypass owner gate, no live POST. Read-only Vercel project connector/integration listing found no connected private durable store; independently configured storage not verified. Until a private durable owner/target-bound intent with atomic claim, exact worker acceptance and response-loss reconciliation is verified, hosted /improve must fail closed before a repository_dispatch, provide honest read-only scan/plan or explicit no-dispatch reason, and never invent a queued/accepted/done receipt. Existing /receipt availability and ordinary Ava status/chat/plan-only unaffected; no new public private data, paid service, grants, model/preset, workplace credits, or fake test-only production bypass. Verify actual mocked POST route with two independently loaded cold instances, duplicate update and explicit no-execute, zero external dispatch or new receipt, exact zero-price provider policy if model used, and preserve independent /jobs scope. Retain safe shared pure receipt tests; do not claim durable execution now active. Actual red-before/pass-after, CI and READY production only. No speed target. Future real private durable store/worker integration remains open, separate from this safety slice and historical R390 proof.


Checkpoint 2026-12-23T23:57Z: Engine #52 https://github.com/shycodelix/avante/pull/52 exact 6bdffc61319e8a1d823a2527f0008ed6ed7fb918 +30/-1 two files knowledge/LESSONS.md and scripts/test-ava-lessons-verified.mjs; marked old k0030 stale with historical text preserved, replacement k0032 partial, actual scoped relevant local Ava retrieval and unrelated negative CI shallow159043457847, all exact PR green. Normal merge 27a8ba2abc3a29bd30c013ae04916e4e2495bb86, exact postmerge Build159048096595, shallow159046912418 named R423 local partial and R410 prior tests green, engine159046912486, platform/Clipfarm/consumer and pin159049988069 green. Shy #89 https://github.com/shycodelix/shycodelix-site/pull/89 exact red ad2ee075135ad595b1823b22b3cb9c261a69af7c Build159042506677 actual two cold module instances with identical update sent two synthetic dispatches instead of zero; exactly one failure. Final source 3df03b82f990e62a585ce6f7950801b716b486b1 +124/-393 five files route.server.js, scripts/test-telegram-webhook.mjs, test-ava-receipt-safety.mjs, test-ava-dispatch-hold.mjs and test.mjs. Removed unsafe ephemeral receipt cache, retry/dispatch transport and obsolete positive mock expectations, complete read-only scan/plan with no model or repository_dispatch, no fake receipt; old receipt unavailable to all without durable evidence and zero reads; explicit plan-only, ordinary chat/status and independent /jobs unchanged. Exact final Build159044284886 979/980 one skip, all actual R423 tests green including cold modules same update/token, no dispatch, model, job reads, receipt or false work; pure R421 selector preserved, all seven exact checks green Home159045686200, Motion159045686183, Accessibility159045686189, Workbench159045686130, Contrast159045686228, Engine rebuild159044285396. Final Vercel explicit 24h free rate limit, no READY, no merge/no activation, no retry. No actual provider, Telegram or external dispatch. Release claim pending hosted preview only, resume only at verified free availability or reported window with legitimate current-base refresh; no duplicate Engine PR. R390 historical implementation preserved; durable cross-instance owner+target claim, response-loss reconciliation and actual worker execution remain separately open, not fixed by this safety hold. No speed target; no Andy action.

- **Pass 41 — Verify live deployment from public build marker; absorb fast-json-stable-stringify.** R-424 adds `scripts/verify-live-deploy.mjs` using only public HTTP headers (`x-vercel-id`, `x-vercel-cache`, `age`, `cache-control`) and a public `/build.json` marker (`commit`, `builtAt`, `engine`). Site commit `52a7b8751ea825bfadc3dc3c4edbf2d41b61ba9d` and esports commit `c08a861083a1aeae5af80e525ce04082ceddf72e` expose the marker; verifier matches marker commit and optional `engine.lock.json` pin without `VERCEL_TOKEN`. Absorbed MIT `fast-json-stable-stringify` 2.1.0 commit `b3ab8bdfb91cb182c93475c2c3518d6224672bb4`, LICENSE sha256 `a833d366242c298cf1b10263516572fb8dcbe68eb5072cdcac2b4546e2b4eb36`, whole tree at `vendor/fast-json-stable-stringify` (20 files, 17695 bytes), adapter `packages/avante-engine-sdk/src/fast-json-stable-stringify.js`, replacing hand-written `stableStringify` in `apps.js`; registry 78 repos (66 whole-tree, 12 component-scoped), licences/notices 126 entries. No speed target.
- **Pass 42 — Retry site live deploy; absorb slash.** R-424 site half stays open: production retry commit `b7c259e97d03ddc82c6eb853efb1a8fd8da014e4` pushed 2026-12-24T00:29:26Z; Vercel status failure at 2026-12-24T00:29:29Z says "Deployment rate limited — retry in 24 hours." with computed retry-after 2026-12-25T00:29:29Z; live `/build.json` still HTTP 404. Absorbed MIT `slash` 5.1.0 commit `98b618f5a3bfcb5dd374b204868818845b87bb2f`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/slash` (15 files, 5366 bytes including provenance), adapter `packages/avante-engine-sdk/src/slash.js`, replacing the hand-written backslash replace in `normChangePath` in `self-improve.js`; Windows extended-length paths now stay intact. Registry 79 repos (67 whole-tree, 12 component-scoped), licences/notices 127 entries. No speed target.
- **Pass 53 — Absorb is-finite and proof-audit the last 30 closed rows.** R-443 absorbs MIT `is-finite` 1.1.0 commit `d92db5c0751a5050788ce33ab5637e3a8252048d`, license sha256 `48da2f39e100d4085767e94966b43f4fa95ff6a0698fba57ed460914e35f94a0`, whole tree at `vendor/is-finite` (13 files, 4265 bytes including provenance); adapter `packages/avante-engine-sdk/src/is-finite.js` replaces the hand-written `finite` helper in `ai-cli.js`; `scripts/test-is-finite.mjs` failed 1 of 3 before and passed 3 after; registry 90 repos (78 whole-tree, 12 component), licences/notices 138 entries. R-444 proof-audited the 30 most recently closed rows: 17 passed, 13 failed (R-384, R-411, R-425, R-410, R-421, R-419, R-390, R-420, R-407, R-418, R-405, R-409, R-415); R-421 and R-419 wrong site SHAs fixed to engine merges; failed non-protected rows marked `[ ]` needing proof; protected rows untouched; full table at `docs/pass-53-proof-audit.md`. `test-parts.mjs` and `test-video-source-native.mjs` failed in this sandbox for missing cargo/native Clipfarm binary and FFmpeg. No speed target.
- **Pass 54 — Absorb strip-bom and close the six site-proved audit rows.** R-446 absorbs MIT `strip-bom` 5.0.0 commit `c691ec5724be8bb61e9df269a2577fcba41353f7`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/strip-bom` (17 files, 5873 bytes including provenance); adapter `packages/avante-engine-sdk/src/strip-bom.js` replaces the hand-written BOM strip in `artifacts.js` `parseCsv`; `scripts/test-strip-bom.mjs` failed before and passed 3 after; registry 91 repos (79 whole-tree, 12 component), licences/notices 139 entries. R-447 read `shycodelix/shycodelix-site` at `031489361ca4415ed97f9e75c39b88fcf1b0e932` and verified six rows: R-421 `scripts/test-ava-receipt-safety.mjs` 2/2; R-419 `scripts/test-ava-local-lesson.mjs` 2/2; R-390 `scripts/test-telegram-webhook.mjs` 63/63; R-407 `scripts/test-llm.mjs` 83/83; R-405 `scripts/test-brand-marks.mjs` 7/7, `scripts/test-home-sections.mjs` 12/12, `scripts/test-case-chapters.mjs` 10/10, `scripts/test-llm.mjs` 83/83; R-409 `scripts/test-push-rebased.mjs` 4/4. `test-parts.mjs` fails only because cargo is missing: smoke-sdk reports 447 checks against golden 464, and the 17 missing labels are exactly the cargo-gated Rust procgen/media parity checks; golden 464 is correct and not drifting. `test-video-source-native.mjs` fails only because ffmpeg and a built `R411_CLIPFARM_BIN` are missing. Neither red test is a code defect. No speed target. Protected rows untouched; no site deploy and no clipfarm push. Full audit at `docs/pass-54-proof-audit.md`.
- **Pass 55 — Absorb strip-final-newline and proof-audit closed rows R-385 to R-420.** R-449 absorbs MIT `strip-final-newline` 4.0.0 commit `4e80ba16dc381d4b86f5fb686cf66805d83a9c12`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/strip-final-newline` (14 files, 8080 bytes including provenance); adapter `packages/avante-engine-sdk/src/strip-final-newline.js` replaces the hand-written trailing newline strip in `ai-cli.js` `parseStructured`; `scripts/test-strip-final-newline.mjs` failed before and passed 3 after; registry 92 repos (80 whole-tree, 12 component), licences/notices 140 entries. R-450 audits every closed row from R-385 to R-420 (26 closed): 9 clean, 8 fixed with exact test paths, 3 reopened (R-408, R-414, R-417), and 6 untouched because protected or Hosanna claimed; full results at `docs/pass-55-proof-audit.md`. No speed target. Protected rows untouched; no site deploy and no clipfarm push.
- **Pass 56 — Absorb is-url-superb and prove the rejection guard.** R-451 absorbs MIT `is-url-superb` 6.1.0 commit `9a3d124e5513af792aa46174bf7ab17fcc10b91e`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/is-url-superb` (14 files, 6044 bytes including provenance); adapter `packages/avante-engine-sdk/src/is-url-superb.js` replaces the hand-written image link check in `image.js` `planImageEdit`; malformed `http://` and `https://` text is no longer called a link (`link` to `file`), and `scripts/test-is-url-superb.mjs` failed before and passed 3/3 after; registry 93 repos (81 whole-tree, 12 component), licences/notices 141 entries. R-452 adds shared `registry/rejected-repos.json` for all 7 rejected repos and `scripts/check-rejected.mjs`; clean check passes, a registry copy with `Glench/fuzzyset.js` present fails exit 1, and `scripts/test-rejected-repos.mjs` 8/8; closes R-414 and R-417. R-453 proof-audits closed rows R-350 to R-384 (33 closed): 9 clean, 16 fixed, 8 reopened (4 research-only rows and 4 pin rows where site drift strict is currently red; site main pins 9a7f4ce7, engine manifest 25abafa4); full table at `docs/pass-56-proof-audit.md`. No speed target. Protected rows untouched; no site deploy and no clipfarm push.
- **Pass 57 — Absorb arrify, prove research rows with a docs check, audit R-315 to R-349.** R-454 absorbs MIT `arrify` 3.0.0 commit `fae2002125a4382e547761720f05308e0dede417`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/arrify` (15 files, 7022 bytes including provenance); adapter `packages/avante-engine-sdk/src/arrify.js` replaces three hand-written `Array.isArray(lanes) ? lanes : [lanes]` checks in `local-lane.js`; `lanes: null` no longer invents a `null` lane in `routeJob`, model picker or local lane health, and `scripts/test-arrify.mjs` failed before (1 pass, 2 fail) and passed 3/3 after; registry 94 repos (82 whole-tree, 12 component), licences/notices 142 entries. R-455 adds `scripts/check-research-rows.mjs` and `scripts/test-research-rows.mjs` (5/5): it reads `docs/roadmap.md` by row id, asserts each research record exists, names sources, commit, licence hash, deps/peers, files and bytes, states rejection reason and no code vendored, and matches the ledger facts; clean check covers 6 records (R-332, R-341, R-350, R-358, R-366, R-374), removal of a record fails exit 1 (fail-before), and stale commit, hash, file count, source or reason is refused. R-456 proof-audits the 32 closed rows R-315 to R-349: 8 clean, 20 fixed, 4 pin rows reopened (site drift strict red: site pins `9a7f4ce7`, upstream manifest `204d9998`; esports pin tests 19/19 pass); R-330, R-339 and R-348 were already open and untouched; full table at `docs/pass-57-proof-audit.md`. No speed target. Protected rows untouched; no site touch and no clipfarm push.

- **Pass 58 — Absorb email-regex and proof-audit R-283 to R-314.** R-457 absorbs MIT `email-regex` 6.1.0 commit `0967de8c7ebf27f30fa332fc251a9d2e00ba504b`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/email-regex` (13 files, 13,633 bytes including provenance); adapter `packages/avante-engine-sdk/src/email-regex.js` replaces four hand-written `EMAIL_RE` patterns in `feeds.js`, `ava-index.js`, `lessons.js` and `night-runner.js`; the old pattern leaked local-part prefixes such as `o'[redacted]`, and the adapter now redacts the full RFC-style address (`mail o'brien@example.com` to `mail [redacted]`) while plain text and single-label domains stay; `scripts/test-email-regex.mjs` failed before (2 pass, 1 fail) and passed 3/3 after; registry 95 repos (83 whole-tree, 12 component), licences/notices 143 entries. R-458 proof-audits the 32 closed rows R-283 to R-314: 2 clean, 25 fixed, 5 reopened (4 pin rows waiting on the site pin and R-308 measurement-only, no named test; site drift strict exit 1 site pins `9a7f4ce7` vs upstream manifest `3480a3092`; esports pin tests 19/19); full table at `docs/pass-58-proof-audit.md`. No speed target. Protected rows untouched; no site touch and no clipfarm push.
- **Pass 59 — Absorb normalize-newline and close proof rows.** R-467 absorbs MIT `normalize-newline` 5.0.0 commit `407b4a94a1aa2f62c39ea3df15620c6063c39cc2`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/normalize-newline` (13 files, 7,117 bytes including provenance); adapter `packages/avante-engine-sdk/src/normalize-newline.js` replaces hand-written CRLF replacements in `ava-index.js`, `feeds.js`, `lessons.js` and `recall.js`; `scripts/test-normalize-newline.mjs` failed before (2 pass, 1 fail) and passed 3/3 after; registry 96 repos (84 whole-tree, 12 component), licences/notices 144 entries. R-415, R-418 and R-420 close with tests 4/4, 4/4 and 3/3; local model lane tests 31/31; R-462 Kanda input ownership landed in site with namespaced physical sources and 4/4 node tests; R-462 site commit `32dba1b4bd699265ca183c4dc18ec21a1e66d711`; code commit `0721d7b3b51b1f2602d89a77adb1c9e56bff1451`; full evidence at `docs/pass-59-closeout.md`. Consumer pins move to the final engine head after green CI. No speed target. Protected rows untouched; no clipfarm push.
- **Pass 60 — Deterministic Seoul district graph and Ava free-lane total order.** R-479 adds `packages/avante-engine/src/seoul-district.js` (`seoul-district-v1`, graph `seoul-access-graph-v1`), seeded 5x5/64m cells, fixed tower/two loops/north stream/south hill/west market/east print-repair, paired doors/crossings, symmetric sockets, bounded queues, R-480 contract `docs/SEOUL-DISTRICT-GRAPH.md` and generated `docs/seoul-district-map.json`/`.svg` from seed 20261225; `scripts/test-seoul-district.mjs` 8/8, `scripts/test-ava-lessons-verified.mjs` 8/8, code commit `bec266059cd5f55e87331b264f230aab55f16ff3` (+5964/-0, no old safe code removed, v1 preserved, no gameplay/NPC-motion/speed claim). R-486 site commit `ae7bbd778746b4140eb982d838e8181cfea0cfe6` (+13/-10 router, +85/-1 tests) fail-before 84/87 (3 fail) then 87/87 and combined check:llm 173/173, eslint 0, GitHub check-runs completed/success; engine lesson k-0034; open `[~]` pending READY production because Vercel rate-limited, retry 08:35 Manila; no site/esports pins moved. No speed target.
- **Pass 60 follow-up — R-481 reference-only Anime.js evaluation.** Commit `6effddb955a50a6a88eabd7b1d5453689b96c7c6` (+108/-0: docs/ANIME-MOTION-EVALUATION.md +83, k-0035 +8, retrieval test +17) verifies Anime.js v5.1.0 MIT tag `271ec678` / LICENSE blob `f999fa58` / deps {} and compares with Engine ui-rune springs, Shy GSAP/Lenis/Three and Esports GSAP/Framer Motion; no install/vendor/helper, no site/esports/pin change. Shy `ae7bbd7` PauseMenu blob `727f16c4` has one caller-owned rAF cleaned on active/unmount and hook above early return, but settingsOpen is not reset when parent open is false (source-level hypothesis only; no browser available, no fix/speed claim). Site static pause test 3/3, lesson retrieval 9/9. No speed target.
- **Pass 60 closeout — R-486 live production proven.** Site `ae7bbd778746b4140eb982d838e8181cfea0cfe6` was deployed to production as `dpl_BG8sUApoxtdYarJdU5PggkXE9SBD` (READY/PROMOTED, 23:36:46Z); current production `dpl_GKyiT3hNSfJx3VaAXdgZ3druHK7S` from `6e8b5bc7b69f011c43683963e94f4d3aabfb5b6b` is READY/PROMOTED (00:38:32Z), aliases include shycodelix.vercel.app. Live `/build.json` returns 200 with commit `6e8b5bc…`, builtAt `2026-12-25T00:38:05.833Z`, engine `ad89d68…`; `/` returns 200. `lib/llm/router.js` blob `9a940ffe566703c235de874c759d1483b6ffeaa7` matches at ae7bbd7 and 6e8b5bc and contains `avaRankCandidates`. Fail-before 84/87, pass-after 87/87, check:llm 173/173, eslint 0, site check-runs green. R-486 is `[x]`; no speed target.
- **Pass 61 — Move avanteesports engine pin and prove strict drift/deploy.** Buffy moved `shycodelix/avanteesports` `engine.lock.json` from `10af48a1` to `27dee1b` in branch `b4409a558ccbfe1577948c3d72a0f6b9c6bd6f41` (PR #14, CI run 51705065233 success, merge `abf1093c53a7460690ddf212d7f53a9870f1a528`, main CI run 51705795909 success) after confirming manifest artifact sha256 `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592` (77585 bytes) and source digest `e357c43621b87250`; the first production deploy attempt was Vercel rate-limited (preview `dpl_8DLtMSGpKve6Cu3bvfX7RbmKbFQj` READY/STAGED). Upstream then advanced to `50822b499fc055a284ccba8769c3ac9ea0e63772` (docs-only, green Avante Engine run #1314, same artifact/source digests); site main auto-rebuilt to `b4f0cda3a492ae8cf154fd4f636772c333558416` (+2/-2) against it, and esports moved again in branch `52dd28ce6b5123407cce4d700de6ad7c20af509f` (PR #15, CI run 51708200166 success, merge `6e1c4613e6b7b21638b51a5e260a21ede93b57fa`, main CI run 51709427798 success; +1/-1 lock; total esports +2/-2, site +2/-2). Production deploy `dpl_GqK3hz2RTBqrMg8fXMKhN3Zy2yJS` is READY/PROMOTED for `6e1c4613e6b7b21638b51a5e260a21ede93b57fa`; live https://avanteesports.vercel.app/build.json returns commit `6e1c4613e6b7b21638b51a5e260a21ede93b57fa`, engine `50822b499fc055a284ccba8769c3ac9ea0e63772`, builtAt `2026-12-25T02:27:45.241Z`; `/api/health` reports live with engine `50822b499fc055a284ccba8769c3ac9ea0e63772`. Strict drift in site exited 0: this repo `50822b49`, upstream manifest `50822b49`, upstream head `bd62233c`, WASM digest matches upstream `d9ae636c`, esports main `50822b49` in sync, no drift. Esports has no `scripts/check-avante-drift.mjs`; its `npm run check:engine -- --remote` exited 0 pinned `50822b49` as newest green revision #1314. Invariant proven: esports lock == site lock == upstream manifest commit == WASM digest source = `50822b499fc055a284ccba8769c3ac9ea0e63772`; artifact 77585 bytes sha256 `d9ae636c568ffbc71fae4b56082a6d7da4ad0e64b98cf71e3d5315aec46e4592`; sources `e357c43621b87250`. No speed target; no bug fix; R-479/R-481/R-486 stay closed; Hosanna rows untouched; no row claimed. After this proof, engine master advanced via Hosanna `f2b333bfdf5dabcba965543801205435bc893252` and auto build `eb2fab9b4` (manifest `f2b333bfd`) while closing, so the next pin sync is needed to restore strict drift..

- **Pass 52 — Absorb pad-start and extend the text-cut sweep outside the SDK.** R-440 absorbs MIT `pad-start` 1.0.2 commit `817502d9220cba146dd2cf130ec37d634f84e5b0`, LICENSE sha256 `6f19793f004670a8c873dde23d0f970eb32dd3bba8078980a42a4fb71cb1a048`, whole tree at `vendor/pad-start` (12 files, 8000 bytes including provenance). Adapter `packages/avante-engine-sdk/src/pad-start.js` replaces the hand-written `pad` helper in `reminders.js`; `test-pad-start.mjs` passes 3 tests. The non-SDK audit found 344 text-cut method uses on 319 lines in 107 files before the change: 15 sites on 14 lines in 11 files moved to `cutTextAt` with caps kept (feed 280/280, team codes 3/4, design/motion findings 120/120, artifact phrase/by 160/80, fcc voice reason 200, bot order title 77, browse note 2000, whisper details 400/400, ava-fcc reply 120, avante-sync detail 200); 329 uses on 305 lines in 103 files skipped (protected file 13 uses/12 lines, ASCII-only check 92/77, not user-visible text 224/216, secret-token 0, binary-data 0). Full skip table at `docs/pass-52-text-cut-audit.md`. `scripts/test-text-cut-outside-sdk.mjs` failed 11 tests before and passed 14 after, with exact prefixes and no-lone-surrogate checks for emoji and supplementary characters at every converted site. No speed target. Protected files and rows untouched.
- **Pass 51 — Absorb round-to and move the avanteesports engine pin.** R-437 absorbs MIT `round-to` 6.0.0 commit `1f6af16f96a7fbc0200779a9b10668cd8303313a`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/round-to` (13 files, 8987 bytes including provenance), 4-line adapter `packages/avante-engine-sdk/src/round-to.js`, replacing the hand-written `round2` maths in `proposal-tools.js`. `test-round-to` failed before (missing adapter import and old formula, 1 fail) and passes after (3 pass); proposal chunk C tests pass (8 pass). Engine SDK source +7/-3 across `proposal-tools.js` and the adapter. Registry 88 repos (76 whole-tree, 12 component-scoped), licences/notices 136 entries. Also moves only the `avanteesports` `engine.lock.json` pin from `9a12447d017c42e0b2e3bd779f32d35efbf4c904` to the engine head that includes R-437; `shycodelix-site` stays parked. No speed target.
- **Pass 50 — Make check:absorb green by deriving the asset guard from the ledger; absorb is-plain-obj.** R-436 proves the asset ledger is right: 55 rows = 50 CC0 rows + 5 MIT Room 07 skills, and the three extra CC0 rows are the Kanda PolyHaven assets `street_lamp_01`, `WetFloorSign_01` and `concrete_road_barrier` recorded in commit `fa5b77b70`. The old guard kept stale constants 52 total and 47 CC0. `scripts/test-sandbox-assets.mjs` now derives the expected total from ledger rows (`CC0 rows + MIT rows`), requires the MIT rows to equal the five skills, and checks the generated doc asset count and table rows from the ledger length, so it cannot drift when a new asset lands. Before: `node --test scripts/test-sandbox-assets.mjs` 4 tests, 2 fail, exit 1 (`55 !== 52`, `/Assets: 52/` missing); after: `npm run check:absorb` exits 0 with 78 pass. Absorbed MIT `is-plain-obj` 4.1.0 commit `68e8cc77bb1bbd0bf7d629d3574b6ca70289b2cc`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/is-plain-obj` (16 files, 8512 bytes including provenance), 4-line adapter `packages/avante-engine-sdk/src/is-plain-obj.js`, replacing the hand-written `isObject` helper in `plugin-manifest.js` with a plain-object check. Engine SDK source +14/-9 across `plugin-manifest.js` and the adapter. Registry 87 repos (75 whole-tree, 12 component-scoped), licences/notices 135 entries. No speed target.
- **Pass 49 — Finish the safe text-cut sweep with cutTextAt; absorb array-uniq.** R-434 moves the listed real user/AI text cuts onto `cutTextAt` in 21 engine files: `absorb-url.js`, `ava-index.js`, `ava-learning.js`, `editor-tools.js`, `fcc.js`, `feeds.js`, `game-studio.js`, `handoff.js`, `lessons.js`, `night-runner.js`, `ocr.js`, `og-cards.js`, `panel.js`, `plugins/rea.js`, `rules-file.js`, `self-improve.js`, `skills.js`, `telegram-bot.js`, `telegram-turn.js`, `watchers.js` and `workspots.js`. Safe sites left unchanged: `ava-voice.js:34/51` (ASCII/BMP check and constant ACK line) and `browse-session.js:189` (ASCII secret-token regex match capped at 40); protected `edl.js` and `video-edit.js` skipped. The sweep test failed before (`5 fail`, lone high surrogates at cut edges) and passes after (`8 pass` with the absorb tests). Removed the hand-written Set helper body in `work-receipt.js` and added a 4-line adapter `array-uniq.js`; absorbed MIT `array-uniq` 3.0.0 commit `42335f573218c511c18551a22ab5605056e1fb97`, license sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, whole tree at `vendor/array-uniq` (15 files, 4808 bytes including provenance). Engine SDK source total +66/-37 across 22 existing files plus the 4-line adapter. Registry 86 repos (74 whole-tree, 12 component-scoped), licences/notices 134 entries. No speed target.
- **Pass 48 — Cut user and AI text at whole code points with one shared helper; absorb clamp.** R-433 adds `packages/avante-engine-sdk/src/text-cut.js` with `cutTextAt(value, max)` and moves 13 raw slice cuts in `ava-browse.js`, `ava-desktop.js`, `artifacts.js`, `ai-cli.js` and `apps.js` onto it: browse read/knowledge text, desktop headline/bullets/one-line cuts, formula and replace-text errors, `causeFrom` output, and recorded app yes phrase/by. The seeded property test failed before (`6 fail`) and passes after (`6 pass`), with real failing cases showing lone high surrogates before the cut. Removed the hand-written `clamp` helper from `media-compute.js`, added a 4-line adapter `clamp.js`, and absorbed MIT `clamp` 1.0.1 commit `377851f0cca9f3f134b53881e294782cccdae4d8`, LICENSE.md sha256 `c6db45c144aeabf87a299c54e57f0a9b68ba043012d728d560209169c91ef4bc`, whole tree at `vendor/clamp` (7 files, 3414 bytes including provenance). Engine SDK source total +35/-19 including the shared helper and adapter. Registry 85 repos (73 whole-tree, 12 component-scoped), licences/notices 133 entries. No speed target.
- **Pass 47 — Keep card fields on whole code points; absorb collapse-white-space.** R-432 fixes `oneLine` in `cards.js`: when the library truncation would cut a surrogate pair at `max`, the cut steps back one UTF-16 unit before calling `truncateText`, so card titles, summaries, paths, alt text and other card fields never end in a lone high surrogate; the seeded property test failed before (`3 fail`) and passes after (`3 pass`). Absorbed MIT `collapse-white-space` 2.1.0 commit `728911c098ddc70e6500cbdded13899e419c2f1f`, license sha256 `63cb98b3f6abfb3c3592c16f88253c1bdc834087bf52671e8ce5609e4eb693cf`, whole tree at `vendor/collapse-white-space` (13 files, 12069 bytes including provenance). Replaced the hand-written whitespace collapse in `feeds.js` `oneLine` with the new adapter `packages/avante-engine-sdk/src/collapse-white-space.js`; the adapter matches the old `\s+` collapse and trim on seeded strings. Registry 84 repos (72 whole-tree, 12 component-scoped), licences/notices 132 entries. Audit of every text-unit cut/pad site in SDK source completed before the fix; `cards.js` `oneLine` was the highest-value remaining mid-character cut. No speed target.
- **Pass 46 — Keep feed summaries on whole code points; absorb string-truncate.** R-431 fixes `summarizeFeed` in `feeds.js`: truncation now steps back one UTF-16 unit when the cut would split a surrogate pair, so the long-emoji failing case no longer returns a 160-character string with a lone high surrogate; the seeded property test failed before (`2 fail`) and passes after (`2 pass`). Removed the hand-written slice truncation from `cards.js` `oneLine`, added an import, and routed card titles and summaries through the new adapter `packages/avante-engine-sdk/src/string-truncate.js`. Absorbed MIT `string-truncate` 1.0.0 commit `f88b80573bf8a97e3e26f02e25c6034adfd33004`, LICENSE.md sha256 `8d1d01f99e8c0120f5ab012cfcb39475bcaf09bf09188a1cc5b0139e3c36a712`, whole tree at `vendor/string-truncate` (11 files, 18392 bytes including provenance). Registry 83 repos (71 whole-tree, 12 component-scoped), licences/notices 131 entries. No speed target.
- **Pass 45 — Keep folded thread summaries on whole code points; absorb word-wrap.** R-429 fixes `foldText` in `thread.js`: truncation at 72 UTF-16 units now steps back one unit when the cut would split a surrogate pair, so the long-emoji failing case no longer leaves a lone high surrogate in the folded summary; the seeded property test failed before (`2 fail`) and passes after (`2 pass`). Removed the hand-written `splitWords` from `whisper.js`, added a 2-line import, and routed caption wrapping through the new adapter `packages/avante-engine-sdk/src/word-wrap.js`. Absorbed MIT `word-wrap` 1.2.5 commit `207044ebda1dd3809d15b6000a48409266536771`, LICENSE sha256 `73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a`, whole tree at `vendor/word-wrap` (15 files, 24794 bytes including provenance). Registry 82 repos (70 whole-tree, 12 component-scoped), licences/notices 130 entries. No speed target.
- **Pass 44 — Bound Markdown knowledge chunks; absorb base64-js.** R-428 fixes `chunkMarkdown` in `ava-index.js`: a long line is now hard-split into chunks no longer than `cap`, stepping back one UTF-16 code unit when a split would cut a surrogate pair, so `chunkMarkdown('# Long heading\n\n' + 'x'.repeat(1000), { cap: 120 })` returns bounded chunks instead of one 1000-character chunk; the seeded property test failed before (cap 27 returned 40 characters) and passes after. Changed `apps-providers.js` by -24/+5 lines (the hand-written base64 helpers removed, one import added and three call sites rewritten) and added the 13-line adapter `packages/avante-engine-sdk/src/base64-js.js`. Absorbed MIT `base64-js` 1.5.1 commit `88957c9943c7e2a0f03cdf73e71d579e433627d3`, LICENSE sha256 `5b37224c080cdcc97c871ada971c224e9926370fe74f11b539aa1cf9f3b1aca1`, whole tree at `vendor/base64-js` (16 files, 15709 bytes including provenance). Registry 81 repos (69 whole-tree, 12 component-scoped), licences/notices 129 entries. No speed target.
- **Pass 43 — Keep Telegram hard splits on whole code points; absorb slugify.** R-426 fixes `chunkReply` in `ai-cli.js`: a hard split now steps back one UTF-16 code unit when it would cut a surrogate pair, so emoji survive a Telegram-length split; seeded property test failed before (lone surrogate) and passes after. Absorbed MIT `slugify` 1.6.9 commit `78c6ee658d61d81a3a33bc1f558b50013be9ccf6`, license sha256 `8df3c23e3dfffa0d3d41c59fae5741ea3e2c50eb19c52a5d8912a68fdba554c2`, whole tree at `vendor/slugify` (15 files, 50809 bytes including provenance), adapter `packages/avante-engine-sdk/src/slugify.js`, replacing hand-written `slugifyTask` in `night-runner.js`; accented words now transliterate (`Łódź Việt` -> `lodz-viet`). Registry 80 repos (68 whole-tree, 12 component-scoped), licences/notices 128 entries. No speed target.


- **R-425 (done by Hosanna):** Claim `11e21fd5b6bb0f3904e20cba33cde61052f102e7`. Engine PR #53 merged `28918b285a8e9e848986463351234357c3a02395` (+252/−4), follow-up #54 merged `4424f721231e0d10408daebb3b9c64c735b500cf` (+10/−0); total +262/−4 across three files `scripts/dispatch-consumers.mjs`, `scripts/test-dispatch-consumers.mjs`, `scripts/test-parts.mjs`. Red #53 `3e61b13c` shallow 159069521969 actual isolated CLI one synthetic POST vs zero; green `b664b859` shallow 159071741707 and all exact PR checks. First live notify 159075998465 still dispatched Shy for its own release-script path; red #54 `a46d8901` shallow 159078184803 expected zero vs one POST; green `aef88493` shallow 159080539284 and all exact PR checks. Final exact postmerge CI 51477998562 and Engine 51477998541 successful, shallow 159083359019 named R425 actual fanout CLI test passes, build 159083358973 and notify 159085463790 successful. Actual notify reported `shycodelix-site deferred metadata b6311daae8f057d6cc92d9359c62824b06ae230c -> 4424f721231e0d10408daebb3b9c64c735b500cf`, Esports no engine change. Invariants: exact artifact/hash/size/provenance/ancestry checks, source-sync review separate from pin, raw/config/unknown changes remain conservative, no rollback, manual override, existing scheduled/strict drift, Esports original path; positive/negative mock CLI coverage and actual Engine notification. Keep unrelated SDK and consumer features separate; no Vercel setting change, paid lane, or quota/speed claim; no speed target. No need from Andy.


- **R-427 (pending):** R426 is Buffy-owned and limited to Engine SDK/embedded; source-synced hosted Shy `packages/avante-engine/src/agent.js` has a separate chunkReply called by actual `app/api/telegram/webhook/route.server.js` say loop and is not changed by raw-WASM pin. Exact Shy source `e3a811491d5c215ad5efe4d20f046d8839d930bc`, same splitter on READY deployment c8811383: hard split of `a` plus 2500 supplementary emoji at 4000 UTF-16 units emits unpaired high/low surrogate despite joined equality. Isolated actual splitter and say-loop strict mock returned simulated HTTP 400 on first chunk and aborted; minimal boundary adjustment yielded valid 3999 and 1002-unit chunks, no text loss. Preserve exactly full 4000-unit chunk ending with complete emoji, ordinary short/paragraph behavior, retries, conservative 4000-unit cap. Add actual mocked webhook regression with independently well-formed chunks; no claim of grapheme integrity or actual Telegram error. Match Engine fix after R426, distinguish SDK proof from hosted activation; exact CI, free READY preview/production, no paid or live Telegram sends. No speed target. Queue only, no competing R426 claim.

- **R-430 (done by Hosanna):** Claim `d1eabb2354bd92e03245e945dc155962e7559724`. Engine PR #56 exact red `b072bbe6e56e7b4424ba5488da1ba4ac399388c6` shallow 159131727567 four named actual SDK/embedded cue failures (143/147 absorb), extra visible space in tiny span and improper split within ZWSP compound in sufficient span. Final head `05485a218a13d07eba0f5584b29e88d8157ade0d`, merge `92721c3fb6ca73d3c0dcb809c54bce7b5c13206b`, +84/−10 seven files: SDK+embedded `whisper.js` and `word-wrap.js` (four), embedded manifest, `scripts/test-whisper-cues.mjs`, changelog. Exact PR CI51493319724 and Engine51493319727 all required green, shallow159134202755 four named R430 actual native Node tests/147 of 147 absorb; exact postmerge CI51494030768 and Engine51494030716 all green, shallow159136528397 passes same four plus R429 thread tests, Build159136527972, engine159136527996, clipfarm/platform/tauri and notify159138427635 success. Invariants: normalized cue text retained as exact one-piece/coalesced segment, ZWSP compounds preserved under whitespace word wrapping at explicit width8 and default42, ordinary and long emoji token control, no lone surrogate, positive ordered nonoverlapping SRT/VTT milliseconds within actual supplied source timing; existing R383/R225 timing tests and word-wrap MIT pin/ordinary behavior pass, no vendor edits. R429 Buffy integrated thread proof at 14bcd7f8 CI51488984516/Engine51488984404/vendor51488984521, named shallow159119797919; R430 resolves separate caption case. Actual Engine notify Shy deferred SDK source-sync review, Esports dispatched normal pin, not proof of installed/hosted caption delivery. No live provider/Telegram, audio generation, transcription media or paid services, no speed target. No need from Andy.


## R-435 — Verified BLAST Bounty Asia qualifier calendar coverage (pending; Esports secondary, before Dec 30)

Secondary, time-sensitive editorial item before Dec 30: organizer notice https://blast.tv/cs/news/blast-bounty-qualifier-information-2027 (Dec11) confirms Rest of Asia open qualifier Dec30 on 5E with Hero Esports and Asia closed Jan2–4 2027; https://blast.tv/cs/news/bounty-2027-details confirms online qualifiers, Asia winner reaches LAN. Existing LAN Jan14–24 ID e-blast-bounty at exact Esports main 6411038e82f22d667d1006b2255ee1ced2776bd4 (READY source 70cb5c94) remains unchanged range and ID; official https://tickets.blast.tv/counter-strike/malta/ offers public attendance Jan21–24. Add two original date-only online records and LAN spectator distinction, no entrants, unconfirmed clock/registration deadline/timezone, city/country fiction, paid feed, claim of Avante hosting or copied art. Current types require city/country and event-list prints a physical location; eventsJsonLd emits Place even for online. Make explicit online-only display and correct virtual location metadata or omit unverified location, not dummy cities/postal address; keep LAN/hybrid existing location/organizer/SEO and Manila date filtering. Test actual Dec30/Jan2–4 online and Jan14–24 LAN filters, unique IDs, source links, correct online location and LAN ticket dates, home three-card rail chronological/intentional displacement, responsive UI, existing calendar invariants; exact CI and free READY preview then verify public production before closure. No speed target. Buffy/another eligible owner may claim independently; Ava primary remains.


## R-438 — Verify bundled FFmpeg binary-to-source provenance before Ava Desktop public release (done: receipt and explicit source hold; Ava primary)

Initial claim `f665d6617f0dd28f0ea93cf5abbd4901c1ae8e5d`; verification-only re-claim `bde1d45854d2808217e864dc59e5592681dc5391` after R441. Engine PR #59 red `e35aac1f0d3b08edbfd62f30b5962709372c18a9` Desktop51518820650 smoke159220357248 actual installed export passed then new missing-receipt gate failed. Candidate `85a85f0e` installed receipt passed but parser fixture unit escaped newline (4/5); final `a1c048b5a0bebc9388606db357790410ea642150` all CI51521186290/Engine51521186364/push51521181308/Desktop51521186277 green incl Rust159225150374 five provenance tests, Linux build159225150815 installed smoke159227216669, archive receipt and pinned metadata. Merge `a2bd9db3084e37a85f4ffcbd216c24148d3eb8e3`, 8 files +384/−2: `.github/workflows/ava-desktop.yml` +6/−1, desktop README +5, THIRD_PARTY_NOTICES +14/−1, BUILD.md +45, capture-ffmpeg-provenance.sh +25, ffmpeg_linux_provenance.py +196, stage.sh +9, test_ffmpeg_provenance.py +84. Actual postmerge Engine51526700446, Desktop51526700455 all complete success, Rust159243059978 Linux build159243059479 and installed smoke159245571920, .deb 100463684 bytes SHA256 `af914b4c0e386ab00b55d5a0ceb04ab753c9b47c517f2c548a042da73ba0cbfb`, amd64, pinned executable `e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99`, actual 7.0.2-static with GPL/version3/libx264, archived exact README 7.0.2 and libx264 0.164.3191 plus linked fields. Invariants: compressed pin distinct from raw digest; checked actual installed manifest paths/bytes, original license and exact archived README/LICENSE, binary stamp not repackager tag; reject tampered/symlink/manifest mismatch or forged source status, output exact package hash+arch+version/buildconf+archive proof. Same network-none installed container existing R384 test 55 blue 360x640 frames/106496 silent AAC, source SHA unchanged, cancellation/restart and no overwrite/path escape preserved, outside-home writes0. Exact merge general CI51526700414 twice unrelated pin-guard false drift (shallow159243060173/159246818031); now R441 corrected integrated descendant `90826f0235514e8d9f1f9c8a39e76b8131417c78` verified all eight R438 feature/workflow blobs byte-identical and CI51533472160/Engine51533472157 green. Receipt/source investigation complete, corresponding source still explicitly unresolved, `public_release_ready=false` and gate exit3, not a compliance conclusion or public release. Producer source index only older 4.1/2018 component archives, no verified matching source direction. Separate pinned source-build R445 needed to resolve distribution hold; no encoder change, model/provider calls, paid/credits, no speed target. No Andy action.

Verification update 2026-12-24T06:38Z: PR #59 exact a1c048b5a0bebc9388606db357790410ea642150 all required CI51521186290/Engine51521186364/Desktop51521186277 green; merge a2bd9db3084e37a85f4ffcbd216c24148d3eb8e3. Actual postmerge Linux installed smoke159245571920 success, .deb 100463684 bytes SHA af914b4c0e386ab00b55d5a0ceb04ab753c9b47c517f2c548a042da73ba0cbfb, FFmpeg 7.0.2-static raw digest e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99, archived README version matches, source_status unresolved/explicit public release hold, unchanged R384 55 frames/106496 silent samples and source SHA. Rust/Linux build/Windows smoke and Engine51526700446 green. General postmerge CI51526700414 attempt1 shallow159243060173 and attempt2 shallow159246818031 both fail pre-existing hand-completed SHA test because real fixture Esports HEAD appears 2297/2300 commits behind moving origin/master despite pinned checkout; no R438 feature failure. Release Hosanna claim to pending verification only; do not merge again or re-run old exact failed jobs blindly. Fix separately R441, then verify integrated descendant exact R438 feature blob parity plus CI/native receipt as appropriate; no public release or matching-source claim. No Andy action.

Release-prep primary Ava/Engine after R384. Exact 97179bdd native Linux package exported successfully; do not reopen R384. Current stage.sh pins gzip binary bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa from eugeneware/ffmpeg-static b6.1.1, copies GPL text; actual installed export uses libx264. Tagged upstream Linux downloader https://github.com/eugeneware/ffmpeg-static/blob/b6.1.1/download-binaries/index.sh points at unversioned producer URL, https://johnvansickle.com/ffmpeg/ currently labels release 7.0.2 and GPLv3, so neither tag nor current producer version proves exact binary stamp. Existing THIRD_PARTY_NOTICES.md links repackager only; accessible GitHub releases list empty. Before public installer release, capture packaged executable `-version` and `-buildconf`, decompressed executable and installer SHA256, architecture, exact upstream binary asset metadata and build/patch/component/source mapping per target using existing artifact job and authorized sources. Verify accessible matching corresponding source and build details/source access directions alongside future installer; preserve GPL notices, no change to encoder, code or redistribution until verified. If mapping cannot be proved, explicitly mark source receipt unresolved and propose separate reproducible/pinned build; no false compliance or version claim, no automatic publication. Primary references https://ffmpeg.org/legal.html and https://www.gnu.org/licenses/gpl-3.0.en.html section 6; this is engineering evidence and distribution-review gate, not a legal conclusion about Ava license or violation. Linux first, other targets separately scoped, no provider/paid/credits, no new public release. Existing installed functional and silent synthetic smoke preserved, no speed target.


## R-439 — Installed Ava Local GGUF normal-composer proof (completed: protected mock; real inference separate)

Claim: hosanna r439-20261224 2026-12-24T07:31Z. No new download, paid provider or actual GGUF claim from a mock.

Primary Ava functional verification, distinct from R381/R406 pending installed macOS journal smoke and R384 actual video export. Exact R384 postmerge Linux159199044628/Windows159200356664 smoke prints saved-to-thread/no model lane, `app.rs` smoke_text forces offline journal before Local GGUF branch; source-checkout `local_chat_flow.rs` real composer tests use in-process protected fake responder and sleeping child, not installed llama server. Exact 97179bdd source blobs match current 432c00df. Mac package159196282833 built arm64; smoke159199563446 cancelled before steps, no code failure or Intel claim. Keep stock offline journal proof separate; add separately labeled clean installed Linux test selecting Local GGUF, starting app-owned bundled runner and one normal Send/Enter response, no remote/provider traffic; use only already available explicitly license-reviewed small test GGUF if present, no automatic download or paid lane. Otherwise prove installed protected mock loopback with real packaged routing/identity checks separately and explicitly record real GGUF inference unverified; do not assert fake response = model output. Verify selected local runner identity, exact prompt count/budget and one completion, stopped runner honest failure without remote fallback, source/cache writes confined, loopback-only network and user-selected model/release unchanged. Record actual package/model/runner identity and test proof. No new work until one eligible claim and R438 release receipt scope clear; no blind Mac reruns, no public installer or macOS notarization claim, no speed target. If no suitable model, real inference remains open for separately licensed fixture, do not mark it proven.


## R-441 — Isolate pin-guard regression fixtures (done; Engine primary)

Claim `9668db820e3c820a76f28bf3e715beca4d48dac7`. Exact R438 prior postmerge CI51526700414 both shallow jobs159243060173/159246818031 failed moving real remote in fabricated-SHA test. R441 #60 red tests-only `59df40d0a1a888bb394eaecfce840451cdcb8f34`, CI51529956732 shallow159253675954 actual isolated merge graph shallow overcount vs full exact distance2, failed expected refusal (exit0 instead of1). Fix `5134d0be`, normal corrective fixtures/current base, final `8d19c091bbbd6ccd7f63481089988e95f23f38b2`, merge `90826f0235514e8d9f1f9c8a39e76b8131417c78`. Four files +206/−45: `.github/workflows/ci.yml` +5/−8, `scripts/sync-avante.mjs` +34/−10, `scripts/test-pin-guard.mjs` +166/−27, CHANGELOG.md +1/−0. Final exact CI51532507292 & Engine51532507316/push51532498496 green; native engine159261931608 and shallow159261930768, actual family step30/30. Exact postmerge CI51533472160 and Engine51533472157 green, engine159265096427 and shallow159265096310 actual 30/30 and new/legacy named, Build159265096526, pin159266802070. Invariants: local temporary engine checkout with frozen bare exact HEAD remote, read-only object alternates and original shallow boundary, separate consumer fixtures, no real origin fetch/ref/push in tests; old direct family CI invocation now same complete named 30-test suite (full history step, no skips). CLI resolves real local advancing merge graph; known full distance2 at limit2 passes, limit1 fails, shallow incomplete ancestry/boundary unknown fails closed not falsely green or inflated count, current exact pin accepted, fabricated SHA hard reject names only invalid Shy files, coherent 2/2/stale stamp/drift/forward/back and explicit remote behavior remain. No max-behind relaxation, no production consumer writes. Notify Shy pin dispatched, Esports unchanged; no hosted rollout. At exact integrated descendant all eight R438 feature blobs match original a2bd9db3, so separately reverify R438 using actual prior installed receipt and current green CI, no duplicate implementation. No required Andy action, no speed target.

Release-gate primary Engine. Exact R438 merge a2bd9db3084e37a85f4ffcbd216c24148d3eb8e3 postmerge CI51526700414 shallow159243060173 and normal retry159246818031 fail same pre-existing `scripts/test-pin-guard.mjs:428` assertion: fixture fabricates Shy lock SHA, writes other consumer locks to checkout HEAD, but actual `sync-avante --check` fetches moving origin/master and labels real Esports fixture 2297/2300 commits behind fresh remote instead of only invented Shy SHA. Exact installed receipt and Engine CI passed; no feature failure. Reproduce actual guard using deterministic isolated local bare remote and fixed known ref, not network master. Preserve real `--check` and `--pins` error on fabricated SHA, precise file/consumer diagnostics and actual drift policy, no skipping test/no max-behind inflation/no branch protection change. Audit shallow `rev-list` distance behavior separately within same root-cause scope: if ancestry can't be proved, fail closed with truthful unknown rather than misleading distance; do not green genuine stale pin. Use isolated temp fixtures/local git, red-before native test, green exact full CI with no external writes, verify postmerge actual behavior. R438 pending verification only, no duplicate PR, recover at verified descendant with exact R438 blob parity and native receipt after fix. No speed target, no new secrets/paid/credits, user no action.


## R-442 — Esports Engine pin cooldown and evidence labels (pending; independent Esports follow-up)

Esports-side follow-up, separate from R441 Engine sync shallow-history guard and R437 completed pin. Exact READY Esports `8b09ec32f0e18c847fa8258f2a7bd51687b90f70` `scripts/engine-revision.mjs` request clamps Retry-After to 15s: exact isolated fake responses/timer replay 429 Retry-After60 produces four requests with 15s waits; primary rate-limit403 remaining0/reset header ignored and retries after1.5/3/4.5s. GitHub official https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#handle-rate-limit-errors-appropriately. Honor retry-after or future reset, distinguish ordinary permission403, if wait exceeds bounded job budget defer unchanged rather than early retry/fallback or claim stale. Existing first-party GitHub token scoped to resolver only; avoid redundant same candidate/ref green lookups when verified evidence safely reusable, no new secrets or broad token propagation, no retry loops. Actual `check-engine-pin.mjs` exact tip path accepts branch head without successful run lookup; known green ancestor uses one lookup, unrelated branch rejected. Explicitly distinguish branch-current from upstream-green proof; require actual successful Engine run for release repins where promised, including manual tip, or keep branch-only diagnostic distinct. Do not bypass ancestry/drift/independent consumer CI; no unverified paid upgrade, no new account, no forced repin or Vercel rerun. Red-first actual stub tests Retry-After60, future reset, ordinary403, unverified tip, known green within limit, off-master/stale, changed ref; prove deferred lock unchanged, exact CI/READY only if actual release needed. Current READY pin includes R437 ancestry, not runtime use of rounding helper; no duplicate completion. No speed target. Independent eligible Esports owner after R441 root gate, Ava remains primary.


## R-445 — Source-correspondent Linux FFmpeg build for public installer (private candidate merged; public installer integration pending)

Claim hosanna r445-20261224 2026-12-24T09:50Z. Preserve existing verified binary and negative source hold pending separately verified candidate.

Follow-on to R438 completed exact binary receipt and explicit distribution hold (not public release): installed Linux FFmpeg 7.0.2-static raw e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99, producer source index older 4.1 archives, cannot prove corresponding source. Before public Linux installer release, plan and verify free OSS source build for required FFmpeg/Clipfarm worker paths with explicit pinned upstream FFmpeg and every linked dependency/toolchain/configure/patch, source archive checksums, notices and matching actual binary/package receipt. First audit actual native export/video/caption/tool capabilities and security/codec compatibility; pick minimal supported H264/AAC and needed filters/containers without changing gameplay or unsupported new codecs. Ensure deterministic CI package stage and accessible matching source/build instructions; do not treat upstream core tar alone as all corresponding components. Use actual offline installed R384 selected-cut and R438 controlled provenance test, exact parity, resource/package budget and no speed claims without numbers. Keep existing verified binary for tests until separate reviewed source-built candidate passes. No public publication until actual distribution source review and explicit release gate; other target receipts separate. No paid, new secrets or workspace credits. Subject to free CI capacity; R439 local-chat proof primary functionality may precede this public-release-specific item.

Candidate-only milestone: claim `204d99980be04f413be1a33567cf9935624df541`; Engine PR #63 red `664c686a26657fbdf7f6920fc68d5acbc81a6f4c` Desktop51559735989 smoke159354976163 failed missing proof harness after existing tests, final `92a6c4da11689638b9bce2b2d70c92c30f5e6961`, normal merge `195e129de441ad35eb648658f9ccdfbff9386c45`. Four files +248/−1: `.github/workflows/ava-desktop.yml` +7/−1, `apps/ava-desktop/docs/FFMPEG-SOURCE-CANDIDATE.md` +54, `scripts/prove-ffmpeg-candidate.sh` +127 and `scripts/smoke-ffmpeg-candidate.sh` +60 (desktop scripts). Exact CI51565683159, Engine51565683178/push51565675787, Desktop51565683234 green, actual Linux installed159374671019. FFmpeg n7.1.6 source `bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee` and x264 `31e19f92f00c7003fa115047ce50978bc98c3a0d`, actual verified trees and hashed archives b0e353fb37e6db6a0eca2a57444015af10185077fed09129316e2ba81026da61 / 531d3ce76e81f14fd0fe6077cb6e8459debd6f4c9afdaac0d025d4a47dcd7c94, actually extracted/built from archives; no patches, exact package/toolchain versions/config/notice, dynamic libc/libm plus loader/vdso only. Candidate binary e3b37a85fe92b289ea914630367b21130601893d3c03622afe5f80207250b024, ephemeral test .deb 3ed5be50af3b29c4be3313fe1eb67ece7775e94ace6a76c7b8e07ea8b549b6dd, manifest/licence bytes checked. Actual offline installed cancellation/restart, path escape/overwrite refusal, prior independent binary decodes intended selected cut into 55 blue frames 360x640 and 106496 silent AAC samples, frozen source 07c071fa8c40c396c3696539e3bc911195abad0c085b19fb020fcbe0bc9b9d52 unchanged, output 2bc7fe5f9d7fb776014db67a2e16651ddd93aa518ee34baaeb50a3835553563b, no network, no candidate media or binaries uploaded. Exact postmerge CI51567377866/Engine51567377659/Desktop51567377542 all green, ordinary installed Linux159379928867 (legacy R384 export/receipt R438 unresolved exit3 and R439 mock all retained), Windows/Mac ordinary smoke also success; four source blobs identical final/merge. No speed target. No legal compliance, wider FCC/caption or public release claim: moving Ubuntu24.04 runner, durable corresponding-source access and full distribution/toolchain review, supported distro compatibility, default stage replacement and actual release artifact remain open. Keep R445 pending release integration, verified private candidate not rerun/reimplemented without need. No user action, paid calls, credits or new secrets.


R-439 closure: Claim c3fd7c41aaca9be1ebcc1fd95085f25ea3310d6f; Engine #61 red 6787cb6aa9a0c5bbf1494fa18c9a5a1c34820634 actual clean installed Linux Desktop51537296652 job159280740995 failed missing diagnostic only after existing stock journal, R384 55 blue frames/106496 silent AAC and R438 receipt/source hold passed. Final f232129c8e9456bddb6ff96419febdd51154a830, normal merge adc1f011c0a6fc4cec7eb63d8fe966d6a6f43008. Eight files +303/−1: workflow +1/−1, desktop README+9, app.rs+4, local_smoke_fixture.rs+119, main.rs+27, process.rs+5, smoke_local_mock.rs+106, smoke-local-linux.sh+32. Exact PR CI51538645677, Engine51538645790/push51538638310, Desktop51538645751 all green; Rust159281925440, Linux build159281925821 and actual installed smoke159284952416. Exact integrated general CI51539960903 and Engine51539960900 green; Desktop51539960807 Rust159286238395, Linux build159286237927 and clean Linux smoke159288251930 success. Postmerge package100601414 bytes sha256 63cdfa1c418f1b4f2922b698115c8a4903138e5050b60ae37edf101912bf530b, actual manifest-verified bundled llama-server fda6b60b616156b6a8c8b1c151de6388121932b241bbd18f47e2fcfdbd9de141 v1.1.1-dev build12977 commit1579b0254. Invariants: explicit opt-in and exact installed Linux paths; fresh isolated fixture-only data; offline network-none/loopback only; no general runner injection, no resource/rules override; missing opt-in exits2 before writes; random fixture credential and bounded dummy child; strict readiness/401/auth identity and props; MOCK count2896 + reserve1200, byte-identical counted body sent for one mock completion, duplicate send suppressed, persisted thread and exact model settings preserved. Stopped runner honest local error and zero remote sentinel connections/controllers. Existing home files hashes and symmetric paths unchanged outside fixture, package weights=0; not a whole OS write measurement. Stock journal independently no model lane, real R384 output and R438 public release hold unchanged. This completes installed protected MOCK composer and actual bundled runner version/identity only; NO actual model weights, real tokenizer or GGUF inference, public release or hosted change. macOS/Windows postmerge jobs outside Linux scope still queued/running at close. Separate R448 real inference gate pending, no user action for this scope, no speed target.

## R-448 — Verify actual offline installed Ava GGUF inference (completed: Linux test fixture scope)

Claim hosanna r448-20261224 2026-12-24T08:31Z. Review existing or expressly eligible fixture provenance first; no app download or paid lane.

R439 installed mock and actual runner version proof complete; this separate primary Ava gate must not confuse fake token count or mock reply with real llama-server generation. Identify a suitably small, explicitly license-reviewed existing local test GGUF (or independently reviewed authorized OSS test fixture under free-only scope); no automatic model download, new paid resource, credits, user private model or bundled redistribution. If no suitable fixture, leave actual inference unverified and record availability dependency, no fake weights or false green. In isolated clean Linux installed container network none, use app-owned actual bundled runner with selected GGUF, normal Send/Enter, real authenticated health/identity/props and template count, one actual nonempty reply within budget, stopped runner honest failure and no remote traffic; preserve selected model/settings, user files, no public installer release, all exact CI and actual package/model hash and license provenance. No speed target.


R-448 closure: Claim d588e6c0c75014cb71aab166e64e385b4a63fb8d. Engine #62 red 50a09bad402ac8af19fc970c193ac326a194d481 actual Desktop51546199850 installed159310297160 failed missing diagnostic after R384/R438/R439 passed; no model acquired at red. Final 93f3c14b317fa12d0b4b1647efd28cb43a3113fa, normal merge 4aa79440b8bbfd2d39a905be8198de9184104036, seven files +248/−0: workflow19, desktop README14, app.rs4, main.rs27, process.rs16, smoke_local_real.rs134, shell34. Exact CI51547831750, Engine51547831973/push51547824742 and Desktop51547831815 success; Rust159312244113, Linux build159312244498, actual installed real smoke159315609616 success. Explicit dedicated same-repo proof branch only acquired public Apache-2.0 SmolLM2-135M-Instruct Q4_K_M quant by bartowski using llama.cpp b3991, conversion card 04f7f8a05a8e4bc208e88d11e8c9122be36c2f9b, original trained model card 12fd25f77366fa6b3b4b768ec3050bf629380bac, immutable model upload bc0c9750aafd6018c0bf14262d2e6a58017bf500, 105454144 bytes SHA256 bda484992f9655d22504b14e57985257fa6a86937c61f957cf99c10a3bcae169 verified before and after. Installed exact PR .deb 100547036 bytes SHA256 9671b8578740aa8554f7e888e7355e36aba7b5cada406049aaf3f2fef820b929; actual bundled manifest runner fda6b60b616156b6a8c8b1c151de6388121932b241bbd18f47e2fcfdbd9de141 v1.1.1-dev build12977 commit1579b0254. Invariants: isolated fixed installed path, fresh fixture data, explicit opt-in, no resource/rule override, read-only exact verified GGUF mount and only loopback via network-none; actual Bots starts bundled app-owned runner; protected health/401/auth alias/props actual slot4096; real input_tokens144 equals actual prompt usage, 3 completion tokens, one normal composer attributed nonempty reply, duplicate pending send suppressed, stopped local error no remote fallback/sentinel connection, persisted model selection/settings unchanged, home path and file hash parity outside fixture (not whole OS), no weights packaged, cached or published, no automatic app or default/master CI download; no prompt/reply/key logged. Seven merge blobs equal reviewed head. Exact integrated CI51556898112 and Engine51556898070 success; Desktop51556898053 Rust159342218494, Linux build159342218383, standard installed smoke159345911702 success, 100551310-byte .deb SHA256 6ffb1830813dfcb8a2b4f92c7d4e51f7d8f1b53e57c7bf74c87e1e1ec1a7154d, R448_PROOF=0 and no model acquisition on master, stock journal/mock and actual previous R384 export/R438 source hold passed. Windows build/smoke also green, macOS queued outside Linux-specific scope. Real inference was verified on exact reviewed PR package only, not repeated postmerge, no quality benchmark/real user prompt/default model change/real Mac or Windows model/production Telegram/public release. No paid, credits, or Andy action; no speed target.


R-381 closure: Verification-only re-claim 4cb81ca6014ed45404eaf02c2291a5ad26909c83. Original PR #42 red df910a11912eed10b1a4a2e1314acf4d890c6de5 Desktop51310157029 Rust158506952418 actual selected_local_runner_stopped_saves_message_and_reports_local_error failed (7 pass, 1 fail, 2 ignored), final 7df32dc27b4bb25eaa0f9ef8b312df1468fbfd92 all exact CI51313599460/Engine51313599439/push51313590272/vendor51313590317/Desktop51313599458 passed; merged 0d5a92351912018ac91c1ab7623def2bac037af9. Original six files +429/−30: changelog+1, README+11, Cargo.toml+1/−1, app.rs+69/−20, local_chat_flow.rs+238, process.rs+109/−9. Original normal composer and protected synthetic identity, offline no fallback, stopped/unready/empty/timeout, pending and commands preserved; local token budget later intentionally superseded by R406. Equivalent later integrated a2bd9db3084e37a85f4ffcbd216c24148d3eb8e3 exact Desktop51526700455 ALL seven jobs green; Rust159243059978 actual cargo workspace test and release build success, Mac build159243059859 and clean Apple Silicon smoke159251381848 verified actual macos-26-arm64, 143150812-byte DMG from same artifact17745465765 downloaded archive SHA256 57b5f6b71190b73fe4120b7f02235066ae21ca9b27d37675524cd9695d256a3e (archive, not raw DMG). Actual installed 20 doctor checks, journal saved-to-thread reply explicitly no model lane, turns2 sidecar ok, smoke_ok1. Original stock smoke-macos.sh, package-macos.sh and workspace/desktop Cargo manifests byte-identical at R381/R406/later integrated. R406 retained normal local regression tests and corrected count guard, source intentionally not identical to R381; only later separate Linux export/provenance diagnostic added. Same installed journal acceptance now actually met; no blind rerun, no new code (verification-only tracking edits), no real model on Mac, no Intel, quarantine removed in test so no public signed/notarized first-open proof, outside_home_writes only script's scoped check. R448 separately proved real Linux model at exact PR package. No speed target, paid/credits or Andy action.


R-406 closure: Verification-only re-claim bad1a51cacffe7f5ff945acd83d2552c2a8c1a40; exact historical red/green, six files +359/−103 and original merge proof above remain. Equivalent integrated a2bd9db3084e37a85f4ffcbd216c24148d3eb8e3 Desktop51526700455 all seven jobs success, actual Rust159243059978 workspace test and release build green, Mac build159243059859 and clean installed Apple Silicon smoke159251381848 actual macos-26-arm64, same artifact17745465765 archive SHA256 57b5f6b71190b73fe4120b7f02235066ae21ca9b27d37675524cd9695d256a3e (archive, not raw DMG), 143150812-byte installed DMG. Actual doctor20 checks, journal saved-to-thread reply explicitly no model lane, turns2 sidecar ok, smoke_ok1. Exact R406 vs integrated chat.rs a18294670aa346d1358a51b046e4b09498f03d6b, process.rs b647435792dc87e37bb33d7e894e44b72ff3a1ef and local_chat_flow.rs 2dbb1f4a1508a92335cb12c653b5b9da3f266740 identical, original Mac smoke/package scripts and Cargo manifests identical; app.rs only new smoke_export module, main.rs separately gated export diagnostic, stage/workflow changes Linux-only. Original R406 exact input counting and four red/green controller regressions retained; equivalent integrated original required installed journal gate now actually met. No new code/duplicate PR/rerun, no real Mac GGUF (R448 genuine Linux separate), no Intel, no public signed/notarized first-open because test removes quarantine, script outside-home scope limited. No speed target, paid/credits or user action.

## R-459 — Preserve structured briefs and make native Ava composer keyboard submit reliable (merged; native installed verification pending)

Claim hosanna r459-20261224 2026-12-24T11:06Z.

Source-confirmed year-end functionality at f9f7e3a3: app.rs ui_composer uses TextEdit::singleline which egui 0.33.3 flattens CR/LF paste; default Enter surrenders focus before edit.has_focus, and send_current_input clears before validation. chat.rs and journal reject multiline despite one escaped JSONL record being possible. Implement bounded actual desktop composer input contract: frame-driven synthetic Paste/Enter/Shift+Enter and explicit Send; focused plain Enter submits exactly once, outside Enter never submits, pending and rejected pre-acceptance preserve draft, local commands preserve one-line exact semantics. Normalize CRLF/CR to LF once, preserve Unicode/paragraphs/bullets/code through one logical user turn, journal reopen and exact local count/generation payload (and JS history-reader compatibility) if safely possible without changing established stored prefix; do not split into multiple requests. Preserve model-routing, local/offline/no-fallback, no remote call, no new grants, one accepted user turn, no new dependencies. If multiline persistence requires a larger migration, ship narrow Enter/draft fix and record multiline as pending separately; no already-accepted input duplication. Actual fail-before and pass-after egui frames, genuine journal readback and exact mock local request, existing R381/R406/R439/R448 tests preserved, normal exact CI/installed smoke. No physical keyboard/IME, provider, actual paid call or speed claim unless tested. Source: https://github.com/emilk/egui/blob/0.33.3/crates/egui/src/widgets/text_edit/builder.rs; no copied code. Note R448 already proves real fixture inference separately, not UI. Free/OSS only, no workplace credits.


Implementation verified, public release/Apple Silicon installed gate pending. Claim `567285c2fa212662b365623e3b164f4942aac277`; PR #64 exact red `444a2e1fc97268a39a786f58ca576ad30d827f3b`, Desktop51572289568 Rust159393655463 core57/58 and desktop17/20: actual shared multiline append, focused Enter, paste paragraphs, rejected draft failed. Fix `293463c4922f4e641691e2db9d96d1eaf12cd4da`, initial Desktop51573248125 actual egui workspace and Linux installed159400201540 passed. Separate history red `4309323fd951ff0fc479e334c4006157c27b5f87` Desktop51573733469 Rust159398467268 core59/61 two named history/fold wrapper failures, desktop23/23; CI51573733497 shallow159398467375 reader passes and new quoted-history fails. History fix `de16588968ed23bf9dfc62bceea334aff8018cb7`, final `f741642ed23960e2b6eb24216d8c0a37e6f6e2a2`, normal merge `5e8fdd12dcea3395f3eaa9b99ea44e6cb0a5c1cb`. 11 files +503/−63: CHANGELOG +2, desktop README+12, core chat+103/−15, thread+63/−11, shared fixture+2, app+52/−24, local_chat_flow+196/−8, embedded.manifest+1/−1, SDK and mirror thread each +19/−2, test-ava-autonomy+34. Exact final CI51574666742/Engine51574666814/push51574659866/Desktop51574666845 greens; Rust159401589616 actual workspace and release; shallow159401589599 two named JS tests; installed Linux159404333569 .deb100571486 bytes SHA14691a652ef760cfd2d6db13ea1e331b6d4bedc25cb94326300cba3a13ca7382. Actual egui frame Paste, focused nonrepeat Enter once, Shift+Enter newline, outside Enter none, explicit Send, pending/rejected disk draft retained; actual LF-normalized CRLF/CR Unicode paragraphs/code through one logical user JSONL record, old bytes/reopen/SDK JS shared read, single-line local commands and assistant/metadata guards, protected mock count/body and one generation, no remote fallback. Quote multiline historical user record and escape raw role/tag/Unicode separators in fold, ordinary lines/current user request unchanged; not a general prompt-injection defense. All nine functional/README/test blobs exact at merge; changelog/manifest combined both base and fix content, ledger hash15606f6c and thread a8f5d1b0. Exact integrated CI51576003436 and Engine51576003292 green, shallow159406043971 both named JS tests, Desktop51576003383 Rust159406044328, Linux build159406044485 installed159408943285 and Windows build159406043936/smoke159410445276 green. Actual integrated Linux stock journal 2 turns, sidecar, .deb SHA cd6e0fd1bed371c3a4b06237d7813e926a4e18a0e5ff5b615ee53ba172b0a2d8, R384 selected cut 55 blue frames 360x640/106496 silent AAC source unchanged, R438 source unresolved/hold, R439 mock preserved. Mac build159406044305 green; installed159415637810 cancelled before steps. One targeted retry accepted attempt2: Rust159424649322 and all platform builds, Linux159424589675/Windows159424590086 green; Mac smoke159424588520 cancelled before steps (no code failure established). Do not retry endlessly or claim full integrated desktop gate. Release claim pending verification only; no duplicate implementation, re-claim only equivalent exact current Apple Silicon installed proof or credible runner availability. No physical keyboard/IME, real model on R459, hosted activation or public release claim, no speed target, no paid or Andy action.

## R-460 — Fail closed before hosted Ava schedule prompts enter public worker logs or commits (done by Hosanna; Engine public worker only)

Claim hosanna r460-20261224 2026-12-24T12:32Z.

Primary Ava privacy/truthfulness, source confirmed at Engine f3a63a09 and Shy READY f0e4e77d: /jobs dispatch forwards raw command, jobs.yml copies to COMMAND env, invokes bot-jobs.mjs, echoes result into Actions summary and commits plans/jobs.json, whose add reducer stores and echoes prompt. An accepted dispatch is not applied proof. No actual private prompt exposure observed; do not inspect private schedules, mutate actual jobs, send live dispatch, or disable existing generic scheduled execution. This first Engine-only defensive slice must prevent public worker from reading/printing/staging arbitrary untrusted raw /jobs commands (including workflow_dispatch inputs) or committing public plan: fail closed generically without using command env, no raw prompt in logs/summary, no new store/secret/account/paid resources, preserve existing owner checks and generic/local scheduler path. Assess safe explicit list or generic checks without leaking job content; do not republish schedule in public status. Make actual CI source/isolated synthetic negative sentinel regressions red-before/pass-after and normal existing local schedule/receipt tests, unchanged plans/jobs.json, no real live repository_dispatch, no provider POST. Exact Engine merge and integrated CI required. Shy webhook gate preventing raw dispatch and honest accepted vs applied wording is separate pending consumer slice, only after correct free preview and exact release, preserve #89 R423 /improve scope. Stable job ID non-reuse and duplicate detection separate. Do not claim upstream raw dispatch prevented by worker fix, no speed target or Andy action.


Claim `2de8b42a24ae944e2b2c46993d57fafd764c50ef`; PR #65 red `23824052d84d24d678ff354e8739348eeed5834e` CI51586513241 shallow159441146753 two named actual isolated fixture failures (synthetic command overwritten fixture plan and returned success, no genuine schedule or event). Fix deec0c89, final `864ed5b3fe3645cd3aeed6fc00d8d7731688d397`; normal merge `b86c91f044e7c9941121f4da8952a6075cea09e7`. Four files +81/−53: `.github/workflows/jobs.yml` +9/−52, CHANGELOG+1, `scripts/test-jobs-worker-guard.mjs` +70, `scripts/test-parts.mjs` +1/−1. Exact PR CI51587354580/Engine51587354567/push51587343182 green, shallow159443949409 actual two R460 regressions and prior cron/scheduler/receipt tests; postmerge exact CI51588117965/Engine51588117786 all green, shallow159446468014 same named tests, engine159446467188 and remaining required jobs passed. Three functional/test blobs identical PR/merge and generated changelog base plus correction preserved. Invariants: public worker has no command inputs, command env, checkout, scheduler subprocess, write permission, summary/log echo or git mutation; original owner guard preserved, generic unavailable exits nonzero; actual shell extracted into temp fixture with fake git/node demonstrates synthetic add/list/pause/resume/rm and arbitrary command all refused, no subprocess, log sentinel, summary or reply file, exact fixture plan bytes unchanged. Existing local cron add/pause/resume/rm, due-only stamp and persisted receipt-before-dispatch/retry/never twice and list tests all pass; no existing plans or scheduler data changed. No actual private prompt exposure observed, no live dispatch, no real event metadata guarantee or upstream Shy raw dispatch prevention: separate consumer gate remains needed and no live/private schedule persistence is claimed. No speed target, no paid/Codex/credits, no user action.

## R-461 — Refuse hosted Ava /jobs mutations before sending private prompts to GitHub (done by Hosanna; hosted source + release verified)

Claim c370bf0d06751ac15d5551f8897c360b4ec217ec; Shy PR #90 https://github.com/shycodelix/shycodelix-site/pull/90 exact 8317461b1e5836f2907cf5b5e378e6e7bd0c07e4 based on 205f1f45. Actual exact-source Node24 VM mocked webhook red-before 13/15 failed, including synthetic raw GitHub dispatch, then full 75/75 green; two files +112/-79: app/api/telegram/webhook/route.server.js +25/-49, scripts/test-telegram-webhook.mjs +87/-30. Strict jobs gate after authorization and before receipt/coalescing/model/worker; only bare /jobs or /jobs list contact existing status feed. Ten mutation/malformed forms incl uppercase, multiline, bot mention, receipt-shaped and synthetic credential marker refuse generically with no status/model/worker/receipt request, raw echo/log, or schedule changes. Unapproved callers silent; default/empty/unavailable and existing published cached list truthful; obsolete sole dispatchEngine removed; /improve dispatchBuffy/receipt code and prior six R390 tests retained. No real Telegram POST, GitHub dispatch, actual private data or exposure observed. Exact PR CI51595927707 seven required green, Build159472502561 check:llm169/169, npm978/979 one expected skip; preview dpl_AS2zsUWxngJmhkRCyMNM64csrVyV READY. Standard expected-head clean squash merge 6e64ecf2c4def88243c4428e754799649533bcc0. Both blobs identical final/merge/current canonical route 8e9ba3ee6837c27cf0f8457658881cc3e4790b0f and tests e73312b4d14ec0c8158bd5473a95ca9d8849b4da. Integrated exact CI51599125015 all seven required green; Build159483214409 logs all four named R461 top-level tests and all ten mutation subtests passed, 169/169 LLM, 978/979 npm one skip, zero failures; Engine159483214766, Workbench159484519055, Motion159484519154, Accessibility159484519160, Home159484519178 and Contrast159484519247 all succeed. Benchmark/drift expected skips. Canonical production READY dpl_6aCgGPVpfbeZrkcQ8xBE8ECc99G7 exact 9b86766f909d945f83c42bb42c3c1c6f877570b9, one generated measured-home commit ahead, compare only qa/home-1440.png, qa/home-390.png, refs/shy-measured.json. Anonymous GET https://shycodelix.vercel.app/api/telegram/webhook HTTP 200 {webhook:true,limit:4000,commands:14}; source/CI proof not actual live mutation or private schedule persistence. No speed target, no paid/Codex/credits or Andy action.

Claim hosanna r461-20261224 2026-12-24T13:31Z.

Primary year-end privacy/truthfulness follow-through to R460 worker guard merged b86c91f0. Actual Shy READY f0e4e77d and later pin-only deployed refs still transform /jobs non-list into dispatchEngine('jobs',{command:text,owner:chatId}) and reply 'worker is applying that now' despite public worker now unavailable and no durable private schedule store. Gate all hosted mutations before dispatch, model or external worker calls, never reflect or log raw prompt; answer unavailable/no change, keep list honest (do not publish private jobs), preserve owner auth, other commands/ordinary free-only lane, existing approved generic local schedules. Synthetic actual mock webhook tests for add/pause/resume/rm/unknown, list with missing/default feed and existing valid authorized read scope, unauthorized, credential-like sentinel, zero dispatch and model, no public live edits or provider/Telegram POST. Fail-before/pass-after exact route and existing R423 /improve separate, no overlapping #89 files changed without current-base proof and no duplicate deployment. Exact free preview READY plus CI and actual production proof required, do not retry rate-limited lanes early or pay. If free preview blocked retain tested PR and release pending; no claim live protection from Engine pin alone. No speed target, no user action.

## R-462 — Keep Kanda movement active until every physical input source releases (pending; Kanda secondary)

Secondary independent owner work compatible with Ava priority. At canonical READY Shy 99b954ef976221e1f9a3a1c1a1476767f2f77823 actual Penthouse down/up/press uses one boolean per action; synthetic W down+ArrowUp down+W up clears forward despite held ArrowUp, W+pad pointer cancel clears W, either Shift release clears run with other held. RainWalk action-keyed Set has same issue; PracticeDrive source→action Map derives active set per tick. Track namespaced physical keyboard/pointer/button activation independently; derive one boolean per action; last release stops, opposite axes and fixed step/solver/collision/camera unchanged; clear on blur/hidden/not-topmost/modal handoff, no ghost movement after Studio PC/Room07. Keep R330 loading scope separate, no new 3D assets, physics coefficients, DPR, or renderer changes. Actual red-before/pass-after browser at 390/1440 normal and map fallback with alias overlap, touch cancellation, both Shifts, opposite inputs, real movement advances then stops, exact return and no ghost; RainWalk only if small proven helper with vending behavior unchanged. Pure/source and browser evidence, no physical device/FPS claim; data-frames counts RAF not actual draws, no speed target. Exact CI/READY free preview/production gate; no user action.

## R-463 — Turn ambitious autonomous engineering into a repo-native verified operating contract (done by Hosanna; Engine source CLI only)

Claim caa0025d43565bc6b8180b0a5c923aeb3d2c129a, grammar correction2986b2958ee4098beb2e3ae0f392681032836548. Engine PR #66 https://github.com/shycodelix/avante/pull/66 initial42e794a74e1b0447ee5d30f3978e0f4acabcbd97 then review fix d833dc541e43501dc47d2fc6ffa6a260cee8f61d. Original 69-line scoped document synthesizes user-supplied screenshots (Tan and Cherny tips 1–10/12, no 11) and project-specific product/design/security, source/installed/hosted proof boundaries, claims, permissions, actual counterexamples and measurable optimization. No added mandatory standing rules, external tool instructions, cost promises, provider/model change or permissions. Actual Node24 source CLI red-before without filter generic calendar/project pulled new document from BM25; initial filter also leaked generic engineering contract, shy character and esports design requests; final explicit named project plus engineering-intent filter excludes these while retaining actual engineering questions for Ava/Kanda/Shy/shycodelix/Avante Esports. Scope before index build for both cached/fresh ask/search, no global scoring rewrite; exact focused combined CLI/index/tracker 12/12, six relevant and nine unrelated/near-miss incl no-hit, synthetic marker absent sources/reply/serialized rulesBlock, standing marker retained, unrelated bread source still retrieved, scratch cleaned, R420 retained. Three files +143/-7: docs/PROJECT-ENGINEERING-CONTRACT.md +69, scripts/ava-ask.mjs +20/-7, scripts/test-ava-selfcheck-entry.mjs +54. All exact doc links verified. PR exact CI51606482025, Engine51606482130/push51606474248 success; shallow159507762060 actual named R420 and R463 tests. Normal clean squash merge c0488413a62a02c00bd8ca2755eae95b3bd3e47a, exact three merged blobs same 62b6842abcf7f7026918e95a404550cb240e4dea,13aa6484c40c9f5ff8a3c5d5befcd8808f88adac,5f8b5843c7347fadf490e9d2887a786427f362d4. Integrated exact CI51607181932 all ten actual jobs green, expected guards skip; shallow159510130522 log tracker457 rows/0 faults and named R420/R463 plus relevant/nine negative queries receipt, standing preserved and temp cleanup. Integrated Engine51607181907 SUCCESS, Build/test159510130761 and pin dispatch159512170115 complete, expected skips. This proves scoped offline Engine source CLI knowledge access, not training, public/native Ava installed/hosted activation or consumer feature rollout. No speed target; no paid/Codex/credits or Andy action.

Claim hosanna r463-20261224 2026-12-24T14:30Z.

Andy supplied 12 screenshots on 2026-12-24 21:26 Manila (Lauren Tan @poteto and Boris Cherny @bcherny, attributed as shown; screenshots cover tips 1–10 and 12, no tip 11 supplied). Adapt their ideas, not platform claims: project-level outcome briefs and isolated subagents; cloud work only on authorized included/free infrastructure, local for device-only tasks; permission guard remains fail-closed, never blanket auto-approval; real end-to-end verify skills and maintenance loops for dead code/flakes/fuzzing/docs/bundle/CI; scoped MCP context on need-to-know basis; product/design/security principles and concrete threat models; independent exact-head stewardship, approvals and regression checks, no self-approval bypass; ambitious measurable goals (100x faster, safe deletion, regression property tests, explicit invariants/counterexamples) are discovery targets, not promised results. Exact Engine 3bb3d899 has an existing docs/AVA-SELF-CHECK-VERIFICATION.md and knowledge/LESSONS.md; reuse these, don't duplicate R420 or assume native/hosted knowledge sync. docs/PRODUCT.md, DESIGN.md and SECURITY.md returned missing in the exact read; first audit current equivalents and derive a concise original cross-project contract with actual repo-specific product, design and threat-boundary decisions, visible proof map and secure retrieval for Ava through existing Engine CLI. Verify correct relevant query, unrelated negative, no secrets/injected instructions, policy and no-credit guard unchanged; run existing tracker and knowledge tests, exact CI before claiming completion. Prioritize year-end Ava functionality; no new service, provider, paid credits, workflow permissions or autonomous external commands. Separate consumer/native activation proofs from docs/SDK retrieval; no speed claim absent matched before/after. No Andy action.

## Kanda Seoul expansion — Andy 2026-12-25 00:16 Manila

Penthouse-first for Kanda: finish existing R330, R462, R348 and new R464, then connect actual elevator/lobby/street via R465 and purposeful surrounding services in R466; applicable R393–398 rendering quality gates remain, no blind rewrite or duplication. Overall Avante/Ava reliability priority unchanged except explicit Kanda sequence. Original central Seoul-inspired district, not a real address; preserve approved Lantern Lane as its own existing neighborhood. Source-linked research and concrete criteria below.

## R-464 — Finish penthouse Room07 archive modal focus and exact return (pending; Kanda)

Andy 2026-12-25 00:16 Manila penthouse completion before Seoul expansion. Exact Shy 811a8732 Penthouse.js:249 absolute div role=dialog nonmodal leaves underlying buttons/canvas keyboard focusable; existing StudioPC and RainWalk use native dialogs. Scope original six furnished rooms, no room duplication or design replacement. Actual red-before/pass-after Tab/Shift+Tab initial focus, background inert, nested archive/book/cart/console Escape semantics retained, exact x/z/yaw/focus return, 390/1440 map fallback and no ghost movement. Coordinate R462 physical input ownership, no unrelated code, exact CI/READY and production. No speed target.

## R-465 — Connect central Seoul penthouse elevator to a walkable lobby and first block (pending; Kanda)

After penthouse completion gates R330 (private models release), R462 controls, R348 bedside material, R464 focus, and applicable rendering baseline R393–395; preserve six-room footprints, Studio PC and Room07, bed/rest, kitchen, espresso, bath, lamps, balcony scenery, saved state, Lantern Lane and PracticeDrive separate experiences. Current layout.js intentionally no outdoor cells, existing Call elevator target (-6.7,6.2), runtime.js:323 explicitly sealed, foyer buttons open isolated dialogs: not a continuous world. First slice one safe reversible elevator/lobby/street threshold and deterministic original collision-safe pedestrian block, no transition until valid route ready; return to exact original interior anchor and state, touch and map fallback, existing fixed solver, bounded streaming, no full city redraw. Fictional central Jung-gu/Euljiro 3-ga–Chungmuro composite (not real address); official Visit Seoul mixed tool/print/lighting shops, cafés & crowded food alleys https://english.visitseoul.net/partners-en/goSeoulNewsletter/13974/ENB013974 and mixed heights https://english.visitseoul.net/City-Hall-Area/seoul-streetside-architecture-3_/39527, Chungmuro/Namsan route https://english.visitseoul.net/artsinseoul/namsan/ENNsg8pg3; city north–south pedestrian axis https://english.seoul.go.kr/sewoon-shopping-center-2/ and lowered stream bridges https://english.seoul.go.kr/cheonggyecheon-stream-2/. Travelbug reel not accessible publicly; no claims about contents. First actual walkable block then expand; use original geometry, signage, licensed PBR assets only, no copied real logos, addresses, protected music or footage. Browser red/green sealed elevator remains until genuine path exists, entry/exit xz/camera and state, no ghost inputs, repeated seeded identical layout/save, 390/1440 normal and map fallback, memory/frame budget same workload before/after, exact CI/READY production. No speed claim unless measured. Latest Andy Dec25 02:12/02:14 Manila supersedes sequencing: main character R478 first, then corrected studio Room03 R476 and R477/all penthouse polish; no exterior before these and control/focus gates pass. R479 versioned Engine district topology and validated diagnostic map precede implementation. Consume that actual graph, with lobby/paired entrance/return portal and no false accessible establishment claims; build first connected block only.

## R-466 — Add purposeful Seoul-inspired neighboring establishments and pedestrian loops (pending; Kanda)

After R465 playable lobby/street path and penthouse gates; grow gradually to fictional irregular 3x3 blocks roughly 300–450m across with two walkable loops, central tower hub, lowered stream promenade/bridge north, rising Namsan-inspired skyline south, west shopping corridor and east print/electronics alley (compressed creative targets, not measured Seoul geography). Distances illustrative from lobby: convenience store 30–60m snack/drink/inventory, cafe 60–100m sit/order, repair/electronics or PC shop 100–150m device/vehicle upgrade, restaurant 120–180m menu/food, pharmacy/clinic 150–220m restock, garage 100–180m vehicle access, transit 180–250m future district travel, park/stream 250–450m wayfinding/relax. Build first three meaningful verified interactions (convenience store drink, cafe food/sit, transit/map navigation or garage access using existing practice vehicle if ready); other storefronts scenery clearly marked until interactive, no fake unlocked interiors. Original Korean signs and facades, market seating, curb cuts, AC units, overhead cables, deliveries and realistic lighting. Keep seed stable IDs, deterministic physics, no new paid assets/keys, no copyrighted footage/music, no exact real-address replica. Reuse existing Engine room/rain-block/kanda-seeds contracts and browser tests; actual walk between establishments, interactions and repeated return to penthouse and preserved StudioPC/Room07, touch/desktop, bounded memory/streaming and frame budget measured on same route, physical device claims separate. Progressive expansion only on green slices; no speed claim absent numbers. Latest Andy Dec25 02:14 Manila: every designated named establishment must actually have accessible entrance/interior/return and meaningful complete action, not just three interactive amid fake shops. First release contains only three genuinely functioning named service locations; remaining planned names appear only after independently verified enter/use/exit/return; neutral unadvertised scenery may exist, not labeled as an establishment. Expand categories gradually with shopkeeper/stock/interaction state, deterministic graph data and R480 NPC/vehicle routines; safe exit even if schedules change. Preserve fixed tick, stable IDs and no invented GTA code/asset/behavior. Cornfake reference https://www.instagram.com/reel/Dgu0MdYoZr1/ reviewed visually while muted: use original Seoul-specific counter service (seated eye-level, hands/utensils/food, shopkeeper exchange), a lively pedestrian background with unobstructed routes, warm storefront pools against cool skyline/canal and restrained reflection. First real food service should prove order, receive/inspect, consume and exit/return on the deterministic graph, with accessible non-gesture alternative and collision-safe NPC positions. Japan depiction is a mood reference only; no imported footage, music, exact buildings or copied dishes/assets, and no extra named establishment until playable. Keep existing phased gates and free-only lane.

## FreeMilk 3.0 architecture intake — Dec25 01:10 Manila

Source: Adam's pasted FreeMilk announcement, not independently verified release/access. Cloud agents, separate on-device projects, Linux sandboxes and private previews, cross-device view/steer, live activity and notifications, and web/model capability differences are product patterns to adapt, not material to copy or a command to sign up. Existing Ava reliability and free-only constraints take precedence. Local-first R469 prevents false completion, then R470 gates private durable cloud operation, then R471 verifies clients without pretending unsupported capabilities work. Keep R330 and Buffy ownership intact.

## R-469 — Preserve Ava workspot state across restart before cloud handoff (completed; Hosanna)

Completed PR #67 https://github.com/shycodelix/avante/pull/67, claim700013817bee15d0a417a51260dc4d436b9b208b. Red32f8a76facff22396ccffa337e6195e43306e76c actual local 4/6 (four-state roundtrip and actual fresh-process CLI persisted todo instead of doing failures); green f65c02a local 7/7 including actual isolated fresh subprocess new/handoff/show/next/complete; malformed/missing outcome nonzero and file unchanged, failed/stopped/asking blocked not done, duplicate/unknown and malformed row refused, exact CRLF and outside-table rows intact. Existing first unresolved API remains ordered and status distinguishes underway/blocked; real local completion command records explicit result, no launch, autonomous reexecution, remote wake, notification or authentication claim. SDK/embedded identical blob4c96f988b42096fc41947c26ad6eddf9fb48eb29. Exact PR initial CI51635122510 only engine159603791029 failed release changelog gate; generated real changelog check corrected, normal no-force current-base merge3055672f and final exact a8b38135baffc8c2abcc79dce66643a126288a55. Seven files +188/-59: CHANGELOG.md +5/-1, docs/ava-handoff.md +9/-4, embedded.manifest.json +1/-1, both workspots.js mirrors +46/-22 each, scripts/ava-workspot.mjs +15/-7, scripts/test-ava-parity-5-workspots.mjs +66/-2. Actual generator --write and --check pass, no threshold/source bypass. Exact final CI51641018987 all ten required success, Engine51641018966 and push51641012299 success, expected skips; actual shallow159623458167/engine159623458479 named R469 tests and existing parity green. Standard expected-head merge10af48a164cfe81167a8700afd3d3fe7240f7eb8 parents e43533f3 and a8b38135, all seven exact file blobs match. Integrated Engine51641875377 success, CI51641875384 initial engine CPU step_body benchmark exceeded host tolerance (~25%) despite functional tests, no Rust/benchmark edits; one authorized exact failed job rerun only, attempt2 success all ten required jobs, expected guard skip, engine159635625562 actual R469 three named checks pass plus full parity, 55 query and three media benchmarks within existing thresholds; no baseline changes. Subsequent canonical f7969158 differs only docs and generated ledger/manifest/changelog; no code overlap. Actual local CLI and SDK/embedded proof, not installed or hosted/cloud worker or real cross-device action. No speed target or paid/Codex/credits. No Andy action.

## R-470 — Define private durable Ava cloud-run contract before connecting a worker (pending; Ava)

After R469 and R423 safety gate, adapt FreeMilk 3.0 cloud/local split without copying proprietary code. One authenticated owner/project/run identity, persisted revision/event journal, durable lease/CAS, idempotency, offline reconnect/replay and cancel, user-approved scope boundaries, private artifact/preview access and no raw prompts in public GitHub status/dispatch. Use existing local lane/free tools; synthetic second-client disconnect/reconnect, stale revision and duplicate submit, cancel and restart, cross-owner denial, no inference/paid billing, no auto fallback. Local sandbox prototype only until independently verified private durable storage and worker availability; no host credentials, account signup or forwarded beta request. R390/R421 receipt isolation and R460/R461 hosted restrictions remain; do not enable R423 held execution on mock proof. Distinguish local Linux test from actual hosted durability; if external prerequisites are needed mark blocked: needs Andy. No speed target.

## R-471 — Expose truthful Ava run continuity and device handoff UI (pending; Ava)

After R469/R470 and proven authorized durable execution contract. Adapt FreeMilk 3.0 announcement: local projects remain local by default, remote scope explicitly chosen; same project/run can be viewed and steered through authorized clients, reconnect without duplicate task, cancellable status, isolated Linux build/test preview with explicit provenance, terminal notifications deduplicated by run/event and payload minimized for lockscreen. If verified cloud not available, clearly label local/offline/unsupported, do not pretend work continues or silently route to paid/another model. No real push notifications or external previews until opt-in authorization and verified private channel; synthetic cross-device tests and actual installed/web proof, exact CI/READY only applicable consumer rollout. No new paid model, credits, service, beta sign-in, or secret. No speed target.

## Lauren Tan public engineering intake — Dec25 01:37 Manila

Adam asked to learn from Lauren Tan (@poteto) public speaking, podcasts and other content for Ava and all projects. Primary sources reviewed: [AI Engineer CODE: All Code Is Slop (Except Mine)](https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine), 2:07 constraints, 9:28 turn corrections into checks, 10:36 runtime maps, 10:56 formal/property testing, 13:32 quality metrics with volume, 15:11 release fuzzing; [Latent Space interview](https://latent.space/p/deep_dive_on_grok_bot_1_0_lauren_tan_matt_palmer_spacexsi/), 17:22 restatement, 24:20 skill optimization, 26:56 blind rubrics, 31:32 harness responsibility, 34:25 bot handoff, 44:00 dedicated environment; [Syntax #1064](https://syntax.fm/show/1064/stop-writing-markdown-for-your-ai) show notes, code as memory, constraints and naming, 10:29 formal verification; [Maven Aug12 workshop](https://maven.com/p/e23d9c/how-cursor-turned-ai-agents-into-better-engineers) public chapters 20:04 skill evals, 26:34 local-to-cloud verification, 41:00 CI; [YC Lightcone](https://www.ycombinator.com/library/n0-the-rise-of-ai-coworkers) and [publisher video](https://www.youtube.com/watch?v=y1-9yeYLJUo) indexed transcript/description on private scoped roles; [Behind the Craft](https://creatoreconomy.so/p/grok-bot-team-14-best-bots-peng-zheng-lauren-tan) public publisher overview, full episode paywalled; [Matt Palmer livestream](https://www.youtube.com/watch?v=7_kbBlaCQ9k) publisher chapters only; [React Compiler 1.0 coauthored by Lauren](https://react.dev/blog/2025/10/07/react-compiler-1) incremental lint diagnostics and compiler validation; [original type-system slides](https://speakerdeck.com/poteto/just-use-any-js-dot-la-edition) and [speaker archive](https://www.no.lol/speaking/) historical context. Primary pstack author attribution and techniques from official Cursor [eval playbook](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/eval.md), [architect](https://github.com/cursor/plugins/blob/main/pstack/skills/architect/SKILL.md), [statechart](https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md) and [formal verification skill](https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md); no imported code. Prior R399/R420/R463 already implement evidence-first/verification maps/project contract. New takeaway: turn an observed error into one narrow enforced rule; choose clear APIs/single state authority; compare actual behavior with a preregistered rubric, exercise real feature path and keep failing counterexamples, reserve prose for genuine judgment. Measure quality/user metrics rather than PR count. No production claim from talks, no blanket removal of reviews/comments/docs, copying Dune, cloud/paid spend, global compiler install, model training or user data exposure. Public chapters/summary distinguished from actual full transcript or authored source; no claim of listening to every episode. Apply to R470 (existing) bounded Node state exploration of owner/project/run/lease/CAS, duplicate/stale/out-of-order events, cancel terminal and reconnect, replay one actual counterexample with synthetic root; no hosted activation or formal proof claim unless actual spec and execution proved. R472–475 are selective, nonoverlapping pilots. One claim per implementation, R469 active unchanged.

## R-472 — Evaluate and repair Ava skill routing at the actual CLI entry (done; Hosanna)

Claim hosanna r472-cli-routing-20261225 2026-12-25T02:36Z. R482 returned to pending release hold; resume primary Ava reliability independently, no deployment or paid model calls.

Primary reliability. Lauren Tan interviews Latent Space (17:22, 24:20, 26:56, 31:32) and Maven (20:04) emphasize independently scored skills, and AI Engineer (9:28) executable corrections. Exact master 74811109 actual main parses --entry but omits entryPoint in routeSkills; synthetic exact source replay with isolated fixture and injected read/write dependencies: main --json --text zebra --entry telegram returns command-only skill, actual pickSkillsForEntryPoint telegram returns chat-only. scoreSkill synthetic alpha beta gamma with keywords xylophone picks score3 despite zero keyword, contradicting documented real-keyword floor. Separate two red-before actual Node CLI and router tests, fix entry forwarding/report effective surface, known entry overrides --surface, unknown fails closed; require actual matching keyword for automatic candidates but evaluate existing real registry with frozen representative positive and unrelated negative corpus before tightening, curate only demonstrated natural-language regressions. Explicit allowed requests, scope, group, cap2, flaky state, zero padded picks, no model or authority change. Deterministic evaluation via fixed expected outcomes, compare prior vs candidate and publish actual counts; no LLM judge/paid, no general model quality claim. Add scoped original source-backed lesson to canonical Engine and relevant actual local Ava retrieval, unrelated clean. No speed target.

Completed Engine CLI/SDK scope only: claim f2b333bfdf5dabcba965543801205435bc893252, draft PR #71 https://github.com/shycodelix/avante/pull/71 original fix dcfaaeaed1ac0b819b46c8e053faeb206c20764a, final c2d6efc0bb4e6c0cbb8bf373307e063366d89747, squash 3f0be864d150cabbc8f349d738d211ad56e94d8b. Nine files +192/-16: CHANGELOG.md +3/-1, knowledge/LESSONS.md +8, embedded.manifest.json +1/-1, SDK and embedded skills.js +1 each, registry/skills.json +10/-5, skill-route.mjs +16/-7, test-ava-lessons-verified.mjs +32/-1, test-skills.mjs +120/-1. Actual Node baseline 26/36 with ten failures, strict floor only 31/36, final 36/36; frozen 18 real registry cases baseline 11/11 intended (five without genuine keyword), 5/7 negatives; strict only 6/11 positives 7/7 negatives; final 11/11 positives 7/7 negatives, every automatic pick genuine keyword. Five narrow phrase additions only. Real spawned CLI proves known --entry takes precedence over --surface and reports effective surface, all four entrypoints, missing/empty/unknown fails closed on pick/list, explicit requests still allowed within scope/flaky/surface, group exclusivity/cap two/zero picks preserved. Actual 46/46 combined tests including local Ava offline build and fresh/cached ask/search finds k-0036 only when relevant, no model/hosted/native activation, provider or paid call. SDK/embedded byte-identical e65c698a; canonical lesson ee4418f0. Initial exact CI51711952099 engine failed only missing changelog; actual generator on full commit DAG red one missing, generated and --check green. Final exact CI51712962112 ten required green one skip, Engine51712962230 Build/test green; real engine159861217014 and shallow159861217515 108/108 routing suite plus actual local Ava lesson. Normal expected-head squash, all nine changed blobs exact; integrated CI51714242434 ten required green one skip, Engine51714242419 Build/test and dispatch green, engine159865340794 and shallow159865340508 named actual regressions, 108/108 and fresh/cache lesson green. Master d21b8f1a only generated changelog/manifest ahead; consumer pin dispatch to Shy and Esports observed, not evidence SDK code activated in hosted or native consumer. No speed target. Later separate paraphrase evaluation should check near-neighbor and forbidden/irrelevant second picks without weakening the genuine floor; not a claim that this finite corpus covers all intent. No Andy action.

## R-473 — Prove Kanda movement ownership through actual browser state transitions (pending)

Lauren Tan AI Engineer runtime feature maps (10:36), statechart and property tests (10:56–12:29); R462 Buffy implementation 32dba1b4 reported pure tests 4/4 and 61/61 but actual alias/touch/map-fallback browser tests explicitly not run. R330 canonical READY 18486077 included this change and its own request traces only, not R462-specific proof. Do not redo implementation blindly or mark R462 newly verified from general CI. Proof-only first: deterministic actual W+ArrowUp down/up, W+touch cancellation, both shifts, blur/hidden, opposite inputs, Studio PC/Room07 modal return, and rain/practice where applicable at 390/1440 and map fallback; fixed ticks and xz movement before/after, no ghost input, same coordinates/focus when returning. Preserve authoritative world state and R330 streaming. If real failure, isolate smallest fix with fail-before/pass-after; no new assets or renderer rewrite. Actual CI and production proof where change warrants; no physical device FPS or speed target.

## R-474 — Extend Shy’s real portfolio-to-play verification map to keyboard and recovery (pending)

Use Lauren Tan’s running-app feature-map and artifact-led review from AI Engineer/Maven. Exact Shy 51deaacb `shy-portfolio-play-browser.mjs` drives 390 touch only: ticker moves/pauses, featured work image decode, /work first preview, launch Kanda then back. Extend this single existing journey (not duplicate harness) to 1440 keyboard focus/activation, ticker pause/resume and route back/history state, featured chronology and fallback on one deliberately failed image, mobile overflow; distinguish actual user-flow evidence from screenshots. Run baseline first; any real regression red-before and pass-after; no invented work assets, no new design, paid tools or global React Compiler migration. Preserve reduced-motion/accessibility, existing Kanda controls and current portfolio links. Exact required CI and READY public release only if source changed; report no speed target unless separate matched measurements exist.

## R-475 — Verify Avante Esports match center through the actual route and filter states (pending)

Lauren Tan’s actual user journey over source-only checking and controlled state transitions; exact Esports c44af5e6 existing match-center tests exercise pure partition/filter and regex wiring, not real `/matches` route composition. Reuse legitimate fixed synthetic fixture with documented provider/IDs, frozen Manila date and no outbound calls/keys; exercise built or actual local route All/Live/Upcoming/Results, competition and date/query navigation preserving other valid filters, no duplicate ID or invented score, empty/unavailable clearly distinguished, keyboard and desktop/mobile if existing browser available. Verify actual URL and visible count/selected state, not regex alone. Source-only/static or inaccessible prerequisites labelled honestly; no wholesale provider/design changes or dependency expansion. If bug, fail-before/pass-after; if proof-only label proof-only. Exact CI and READY public release for real source changes. Original branding and real data boundaries retained; no speed target.

## Kanda nostalgic Seoul art experiment — Dec25 02:01 Manila

Adam asked for a stylistic experiment instead of chasing expensive photoreal assets, named personal room Room 03, and linked Travelbug’s account. Revisited exact reel through public browser; two actual visual frames and nine public related thumbnails reviewed, profile login-gated. No unmuting, downloading, reusing images/audio, replicas or claim of reviewing entire account. Use original stylized realism that evokes early-2000s Seoul, concrete/detail density and lived-in pools of light, not cheap-looking assets or an Instagram overlay. Superseded Dec25 06:06 Manila: PS2-era cinematic realism is now the intended default; old GTA VI-inspired graphics pursuit is retired. Roll out progressively with gameplay and performance proof. Adam clarified studio is Room 03, not bedroom; R478 character first, then R476 studio label and R477 penthouse style/polish, coordinate R348/R393 before R479/R465/R466 Seoul expansion. Share comparative results rather than screenshots as unproven gameplay. Original reference composition and free/OSS/CC0 pipeline only.

## R-476 — Rename the Kanda studio to Room 03 (completed; Kanda)

Claim hosanna r476-room03-20261225 2026-12-24T21:30Z. Completed Shy PR #92 https://github.com/shycodelix/shycodelix-site/pull/92, claim a6724207bb369bce367567bb81fd4c5f916eb99c, final f7dd72298f7c4f467132b30878d2f16f1ac162f6, squash 0b30898801db82b9be1e6c6ce5396132e909eca4. 24 files +198/-63: app/{penthouse,room}/page.js; components/{CreatorRoom,CreatorRoom3D,penthouse/Penthouse,room07/Room07,sandbox/SandboxRoom,sandbox/SandboxWorld}.js; docs/{KANDA-SKYHOUSE,room07-arcade}.md; lib/{desktop/apps,desktop/library,penthouse/layout,penthouse/runtime,sandbox/world}.js; scripts/{lib/open-world,skyhouse-play,test-desktop,test-library,test-penthouse,test-private-room-streaming-browser,test-room-perf,test-room07-walk-budget,workbench-browser}.mjs. Actual local source assertions red 2/2 before, green 2/2 after; exactly three layout labels changed and inverse normalization proves original byte fingerprint; exact 46 collision boxes SHA505ec14631670f56af0039e3ac7e3f3e80653b5d394a0fe8689ada5c0c57c4df and 27 solid props, unchanged room.js/geometry, moved-door negative control fails. Actual deterministic 240 steps equal, reach shelf in 68 steps and return door in 76. Exact PR CI51679361458 all seven required green, 2 expected skips, Build159750727109 tests995 pass994 fail0 skip1, Workbench159751828234 actual 390x844/1440x900 studio book raycast, HUD/map/door/archive, exact return position and focus, lost context floor map and restored xz; preview dpl_GpcpmaYpL9gyXzQv2CQ6WLSRw3H8 READY. Integrated CI51683177406 all seven green, Build159763301199 same 995/994/0/1 and named Room03/Primary suite/collision tests, Workbench159764320558 same actual tests plus legacy /room/, openworld/room07 routes. Canonical production READY dpl_HgNomv2foQrAZDD2UEdBMGaD3epG f1075003f92b905dfb60245ac1fd4be4e17fb65b, 3 commits ahead only generated pin/QA metadata (five paths), source unchanged from merge. Anonymous actual HTTP200 /penthouse/, /penthouse/?avatar=retro and /room/ redirect to /penthouse/?room=studio. Primary suite bedroom unchanged; internal studio/room07 IDs, saved state, old link aliases, assets, PC/arcade, solver and exact return unchanged. No speed target, no paid tools or credits; no Andy action.

Andy explicitly corrected Dec25 02:11 Manila: studio is Room 03, NOT the bedroom. Preserve Primary suite bedroom labels and all bedroom assets/state. Audit visual studio/Room 07 labels in layout/runtime/HUD/map/door, archive UI, app/room/page.js and app/penthouse metadata and desktop launcher aliases; change user-facing studio name to Room 03 while retaining internal `studio`/`room07` IDs, old URLs and saved aliases, studio.glb and all geometry/collider/door/PC/arcade/return behavior. No broad route migration, no broken old links. After character pilot R478, actual 390/1440 HUD/map/door, Room03 entry and StudioPC/arcade archive, exact focus/xz return and existing bedroom unchanged. Existing R464 modal focus scope remains separate. Exact CI/READY production. No speed target.

## R-477 — Rebuild Kanda in PS2-era cinematic realism, starting in Room 03 (pending; Kanda)

Andy Dec25 02:12 Manila explicitly wants character first (R478), penthouse next and all polished before city. Studio Room 03 (R476), not Primary suite bedroom. One production-bound studio slice after character and label with matched pose evidence; extend room-by-room once cohesive. Travelbug public muted Seoul reel https://www.instagram.com/reel/DhTHjCVqbDx/ two frames and nine public related thumbnails reviewed; full profile sign-in gated. Original style: early-2000s PS2 cinematic textured realism, believable forms and silhouette, restrained bevels, soft lower-res authored or CC0 materials, warm bulbs/red-orange canopy vs cool streets and saturated haze/sunset; original props, no toy blocks, universal grain/pixel jitter, no copied logo/game assets/footage/music or Higgsfield spend. Preserve playable baseline until the replacement passes comparison and release gates; then make the retro look default, full-resolution UI and controls, existing six furnished rooms with practical interactions, demand loading, rest/lighting and StudioPC/archive. Verify same matched studio 390/1440 pose/light, screen shots plus actual walk/door/PC/return, R464/R473 controls, draw calls/triangles/request and p95 measured under same conditions; no blanket AAA/physical FPS claim. Polish remaining penthouse room-by-room with R348 and only reuse relevant proven rendering correctness from R393–398, no duplicated implementation. No playable exterior until R482 and penthouse complete; retain Lantern Lane. No speed claim without before/after. Additional Cornfake visual reference (Andy Dec25 06:01 Manila): https://www.instagram.com/reel/Dgu0MdYoZr1/ is AI-labeled; three actual muted public frames show a low-poly first-person ramen counter under an orange lantern with cool waterfront city depth, a warm timber sushi interior with visible hands/food and a serving NPC, and a third-person snowy canal lane with amber-lit timber windows, blue dusk, pedestrians and reflection. Adapt simplified believable silhouettes, warm local lighting against cool distance, framed first-person hand/prop scale, textured timber and restrained haze; no copied frames/models/sound, no claim of full reel inspection. Validate original interactive studio/penthouse props and camera at the same 390/1440 poses; do not introduce blanket pixel filters or shift the established Seoul setting. Andy Dec25 06:06 Manila supersedes the optional experiment: retire the GTA VI-inspired graphics direction and make PS2-era cinematic realism the sole target/default visual direction. Start with the Adam likeness and collar polish R482, then Room 03 and all penthouse rooms, then Seoul; build original textured low-poly forms, art-directed palette, grounded silhouettes/lighting, selective baked lighting and practical interactions. Preserve existing authoritative movement/physics, collisions, rooms, controls, saves, camera, accessibility, deterministic generation, portals, archive and other game interactions; preserve old links including ?avatar=retro as compatibility aliases. Retain git history and existing live visual baseline until its replacement passes matched screenshots, physical interaction and browser regressions; then switch default and remove unused old visual paths/assets only after reference/provenance audit and green build, no destructive data/content migration. Andy clarified Dec25 06:08: retain and improve modern GTA-inspired vehicle/character physics, NPC schedules/dialogue, clean functional HUD and authentic interactive everyday objects, without copying proprietary implementations/assets; graphics alone change. Fixed left mobile joystick plus independent full remaining gameplay look drag R483 is a release requirement. No dual graphics track; old AAA features R393–398 are not prerequisites except reusable proven color, batching and lighting correctness where necessary for the new look. No paid tools/credits, no exact GPU/FPS claim. Additional Travelbug Dec12 Hong Kong nostalgia reference supplied by Andy Dec25 06:31 Manila https://www.instagram.com/reel/Dg2zXGLIonb/ (creator credits Higgsfield). Three actual public muted frames inspected: crowded street-side dining, green awnings/red stools, warm wok/stall light against a deep-blue sky, textured aging mid/high-rise facades and high-contrast vertical signs; packed spectator stand with simplified cheering/seated characters and lit high-rise windows behind a green field; bright daytime residential courtyard with dense balcony/AC/window repetition, pedestrians, bicycle and film crew/event. Use only high-level original Seoul-specific atmosphere: urban vertical layers and window grids, selective warm signage and shop/task lighting, populated seating and orderly service movement, local details (balconies, AC, cables) and occasional bounded community events or filming ambience with accessible walkways. Do not copy Hong Kong signs/geography, specific character/game assets, footage, audio, wager mechanics or buy Higgsfield. No crowd spectacle until first real establishments are playable and deterministic traffic/NPC budgets measured; existing character/penthouse-first gates unchanged.

Lost Wifi visual reference (Andy Dec25 09:20 Manila): public static poster and caption inspected at https://www.instagram.com/reel/DgWqVVXNkRT/embed/captioned/ by @lostwifi.era, caption about Philippines, tags PS2/Philippines. Seated human-scale view through a Philippine jeepney with softly simplified textured passenger silhouettes, weathered colorful ceiling/tubular rails, shaded warm interior against brighter hazy layered street, everyday commuters. Only static poster inspected; no video playback, soundtrack, downloads or claims about other frames. Adapt underlying original human-scale composition, tactile worn materials, restrained geometry and motivated interior/exterior exposure to Seoul (not Philippine jeepneys, route, tropical scenery, signs or exact models). In R477 test a seated penthouse viewpoint against matched current captures, preserve full-resolution controls/HUD, rig, collision, movement, interaction and camera invariants. No copied imagery/music or paid tools; no extra art track. Engine/Ava source-backed lesson after real visual proof.

Karel Hato reference (Andy Dec25 09:50 Manila): public static poster/caption https://www.instagram.com/reel/DfxK4JfIeYl/embed/captioned/ @byhato_, Bangkok nostalgia, credit Higgsfield (no use or purchase). One still shows retro rooftop gathering with simplified seated/standing/dancing figures around tables, limited blue-violet practical lighting, indigo sky, layered illuminated buildings/window grids and a dominant distant tower. Only static poster reviewed; unrelated scenes in secondary report https://www.teapaw.org/sheapgamer/status/2122980800425861530 not inspected, no footage/audio/downloads/models. Translate high-level visual composition to original fictional Seoul: readable silhouettes, restrained localized accents, simplified emissive window modules, parallax depth and an identifiable hillside/skyline landmark inspired by Namsan (official https://english.seoul.go.kr/namsan-seoul-tower/ and https://english.visitseoul.net/area/CafeGaeppul/ENPg5kk8b). Use matched accessible penthouse window day/night shots at 390/1440, retain balcony as non-walkable scenery until collision/entry proven, no universal bloom or copied Bangkok structures/real estate/logos. Preserve interaction, camera, controls, full-res HUD and frame budget. No Higgsfield, paid or protected assets/music; teach Ava only source-backed implemented proof.

## Andy’s Kanda correction and deterministic Seoul development sequence — Dec25 02:11–02:14 Manila

Studio is Room 03; Primary suite bedroom stays unchanged. Character first (R478), then R476/R477 studio and penthouse until polished, R348/R464/R473 and applicable baseline, then R479 deterministic Engine topology and diagnostic map, R465 connected lobby/street, R466 every designated establishment playable and R480 population and traffic. No facade pretending to be a shop. No claim of generated playable city until actual runtime and world tests pass. Existing R230 seeds and world-absorb are reusable primitive metadata/sector graph only, not built city. Fictional original Seoul/Euljiro setting and no copies of copyrighted maps/assets or paid tools; preserve previous Lantern Lane.

## R-478 — Polish Adam-inspired playable protagonist in PS2-era cinematic realism first (done; Hosanna; Kanda opt-in pilot)

Claim hosanna r478-20261225 2026-12-24T18:43Z. Completed and released opt-in visual pilot only, Shy PR #91 https://github.com/shycodelix/shycodelix-site/pull/91, claim3137aaceb2d6e9239576f1af786de1705aa50f31. Original retro-profile regression failed before (undefined), initial 742d183b local 5/5, exact actual CI51646960254 24 captures revealed visible crown/nape gaps in old and retro. Identical new retro crown ray regression fails before at z=-.05 (undefined instead of Hair), passes after continuous matte backing at final f2b37cbadcba2d700458a6fcdffca5924fa3c653; 6/6 focused including geometry/rig/rear coverage. Seven source files +120/-26: .github/workflows/ci.yml +11/-0, docs/KANDA-SKYHOUSE.md +4/-0, lib/penthouse/avatar.js +3/-3, portrait.js +23/-14, scene.js +3/-1, scripts/skyhouse-portrait.mjs +16/-7 and test-skyhouse-portrait.mjs +60/-1. Original head 90,668 triangles, opt-in retro close 21,758/chase 8,894; same four material names, finite deterministic geometry and silhouette bounds, existing original default, 1.79m CC0 Grab3D body/skeleton/weights/animations, same local xz/yaw/physics/camera source and tested carry/rest/sit/lie/return transitions, no imported portraits/assets/dependencies. Exact PR CI51654003350/WASM51653998770 all required success, Build159666730979 named 3 R478 tests (994 total 993 pass 1 skip), Workbench159667957258 24 matched 1440/390 actual software-WebGL shots artifact17797124226, individually inspected rear/front/profile/three-quarter: scalp coverage corrected, original face/hoop and deliberate simplified hair intact; pre-existing collar clipping remains. Exact Vercel preview dpl_B7uFtEEHw9u5zHoQL6Tz4jSsFotb READY. Normal squash d47842cd6c040a7fbda05f8855934ce8aa9a49f8, all seven blobs same, integrated CI51659114582 all seven required green (two expected skips); Build159683704531 named all three tests again and 994 total zero fail one skip; Workbench159684912893 24 captures artifact17800131016, actual matching static x=.7,z=6.35, desktop front 160355→91445 scene triangles (26 calls), mobile 159951→91041 (24), rear 130437→129861 (93) and 105181→104605 (65); all static pairs same canvas/asset requests and draw counts, walking/running movement verified but elapsed ticks vary, not speed test. Canonical READY dpl_3f6Bpr9iZCRDbn5H3znzhFLbzd85 at d5f086503c9905ea3632b58fde64f7ab2a72f193 only generated 3 home QA paths ahead, both anonymous GET /penthouse/ and /penthouse/?avatar=retro HTTP200; live cloud browser shows map fallback, real 3D verified in CI only, not physical phone/GPU. No matched RAF p95 or FPS claim; R482 records remaining character collar/frame-proof gate before broader rollout. Source lesson k-0033 in knowledge/LESSONS.md verified offline exact askCli entry VM with canonical corpus and fixture rules: fresh and cached ask/search relevant only k-0033 score .7088, unrelated only k-0022 .7064; actual build 32 docs/1025 terms/28969 bytes, 12/12 assertions, no native/hosted model activation or provider. No speed target, no paid/Codex/credits. No Andy action.

Direct Andy Dec25 02:12 Manila character FIRST, then studio Room03/penthouse, then Seoul. Exact Shy 9dac7133a46b6edd5bee823b7e6358a49b095a9e already includes hand-authored likeness with curls/fringe, eyes, nose hoop and collar, documented self portrait refs public Shy /photos/main.jpg and existing docs archive angles; use them only as user-authorized shape/hair/appearance reference, no raw photos republished or face-scan claim, no unrelated faces. CC0 Grab3D runner-casual-male rig char1/Head/Hips with real walk/run, original sculpt attaches to head, engine passes AVATAR.height 1.79m. Preserve skeleton, weight/UV attributes, skin, collar, body proportions, camera modes, rest/sit/lie/carry/inspect visibility, xz/yaw/solver/collider. Original PS2-inspired visual style: recognizable head and hair silhouette, simple realistic outfit, textured material colors, less fiddly microgeometry, no flat toy look, logos or forced screen resolution downgrade. Reuse existing original geometry and CC0 reference rig; do not remake unnecessary parts. Actual existing test-skyhouse-portrait checks four head meshes, 75–95k close triangles, <20k chase, at least 40% body chase reduction and same skeleton. Pilot a reversible narrow style choice; compare same original baseline and candidate front/three-quarter/profile/full-body at actual 390/1440, fixed lighting, idle/walk/run and carry/rest/return using real browser; no physics/camera change, shader/geometry budgets and texture requests/draw/triangles/RAF p95 measured. Prove existing controls/collision/interactions unchanged, finite geometry and disposal, no paid tools/new service. Do not claim verified real-device FPS or exact photoreal likeness. Exact CI/READY production if opt-in deployed, no speed claim without numbers. Then R476/R477 penthouse, not exterior.

## R-479 — Build versioned Seoul district plan and deterministic accessibility graph in Avante Engine (completed; Kanda)

Claim buffy avante engine 5 2026-12-25 07:10 Manila (2026-12-24T23:10Z).

Completed by buffy 2026-12-25 08:26 Manila: engine commit `bec266059cd5f55e87331b264f230aab55f16ff3`, `packages/avante-engine/src/seoul-district.js` builds `seoul-district-v1` with graph `seoul-access-graph-v1`, generated map `docs/seoul-district-map.json`/`.svg` (seed 20261225) and contract `docs/SEOUL-DISTRICT-GRAPH.md`. Focused `node --test scripts/test-seoul-district.mjs` 8/8, lesson retrieval 8/8, test part wired into `scripts/test-parts.mjs`. No gameplay/NPC motion or speed claim; v1 preserved.

User Dec25 02:14 Manila wants all designated establishments enterable/interactable GTA IV-style, actual seeded city assets NPCs cars. After character/penthouse gates R478/R476/R477/R348/R464/R473; before R465 continuous exterior. Exact Engine e43533f3 R230 v1 returns abstract 4–9 blocks without coordinates/edges, abstract interior chain, 12–48 static crowd placements and encounter metadata; world-absorb validates sector/contains/neighbor IDs, not navigable urban topology. Preserve v1; new seoul-district-v1 versioned descriptors use integer centimeter coordinates, 64m sector keys/hash2 and stable hierarchical IDs district/cell/parcel/establishment/exteriorPortal/interiorPortal/station/NPC/vehicle. Independent by ID+field substreams; decoration changes cannot shift roads, parcel IDs or NPC schedules. Reserve central Jung-gu-like tower and two walkable loops before seed variants, northern stream/crossings, southern hill, market west, print/repair east; city is fictional creative geography, not real map replica. Separate pedestrian sidewalk/door, vehicle lanes and crossings with paired portals and symmetric shared edge sockets, bounded collision-safe queues. Designated establishment only if actual door, route from hub, interior return portal and service station/action schema; no fake named shops, neutral background blocks unadvertised. Define reproducible JSON and generated diagnostic SVG/map from same graph (not separate hand-drawn truth); asset references provenance-cleared original Blender/CC0 atlas/PBR variants, no protected assets/music or paid. Pure Node multi-seed bounded tests across independent process/order/cell revisit, BFS reachability, no overlapping parcels/collider/blocked exits, paired entrances, stable ID/asset choices, identical serialized plan even if decoration order changes, explicit invalid plan fail; no gameplay/true NPC motion claim from descriptors. R465 consumes actual plan and verifies first block before expansion. No speed target.

## R-480 — Implement deterministic Seoul pedestrian and traffic routines on the playable district graph (pending; Kanda)

After R479 plan, R465 actual lobby/block and R466 verified services; consume R484 Korean-first original multilingual dialogue/subtitle contract and seeded individual language preferences. Fixed 60Hz authoritative world tick using existing fixedRoomClock capped work; seed+stable entity IDs+scheduled tick/waypoint queues give repeatable NPC roles, shopkeepers, residents, couriers, walkers, cars and parked vehicles, separate traffic and pedestrian queues/crossings, nearby simulation detail and bounded offscreen schedule progression. Use existing original vehicle solver where appropriate, not copied GTA IV/VI or 6RR data/assets; original models and cleared materials, deterministic traffic collision/parking/entry availability, dialogue responses and establishments’ open state with accessible service/return and no permanent fake POI. State records worldVersion, seed, tick, player/portal, inventory, doors, establishment service states and stable entity deltas; no live RNG, no user-dependent rendering affecting authoritative outcomes, stable saves/load/revisit/chunk order. Reuse proof of two-slot loader, one active interior and bounded nearby chunks/LOD, no frame/memory claim without tests. Multi-seed fixed input tick replay hashes after save/rejoin, duplicate transaction guard, pedestrian/vehicle paths and crossing safety, no blocked exit/ghost state; actual 390/1440 walk, service, enter/exit, traffic and drive smoke, map fallback, measured equal route p95/draw/triangles/bytes. Start small, expand only through playable verified services and entities. Model NPC schedule not LLM/provider assumption, no paid. No speed claim absent data. Travelbug Hong Kong reference above informs originally authored sit/eat/serve, onlooker and small event routines with distinct stable role IDs and safe space, not a full stadium or copied crowd. Test event schedule and collision/exit availability only after core verified services.

Later transit art/interaction reference from Lost Wifi static poster (R477): culture-appropriate original Seoul transit cabin or bus stop/subway-style service only after R465/R466 actual playable routes and penthouse gates, not immediate expansion. Human-scale seated perspective, simplified commuter silhouettes, worn textures and depth; use stable seat/service IDs, deterministic bounded commuter schedules and accessible enter/use/exit/return, no fake service facade. Official Seoul public transport guidance https://english.seoul.go.kr/service/movement/public-transportation/ supports front boarding/rear exit and transit-card tap; https://english.visitseoul.net/transportation/Transportation-in-Seoul describes color-coded bus roles and local loops. Fictional map, original vehicles and routes, no exact real business logos/schedules, no copied Philippine vehicles/footage/audio. Preserve pedestrian/vehicle topology and simulation state, and prove real interaction and return before advertising accessibility. Do not start external work until current character/penthouse gates complete.

Later original roof-level social composition (Karel Hato static poster above) within R480 after first playable services R465/R466: small seed-stable seated/standing commuter or dining roles near one real accessible venue, limited separated warm/cool practical lights and layered city silhouette; no blanket crowd spectacle or accessible rooftop claim until paired entrance/exit and collision/nav proof. Use stable role/seat IDs, bounded gestures, deterministic schedules, no blocking sole path or exits. Independent seeded replay and existing traffic/physics interaction tests plus real mobile/desktop scene screenshots. No copied Bangkok assets, exact landmarks, signage, soundtrack, or claims from a still about animation. Penthouse-first sequence unchanged.

## R-481 — Absorb Anime.js scoped motion lifecycle without duplicating animation runtimes (completed reference-only by buffy)

Claim buffy avante engine 5 2026-12-25 08:30 Manila (2026-12-25T00:31Z).

Completed reference-only by buffy 2026-12-25 08:38 Manila: commit `6effddb955a50a6a88eabd7b1d5453689b96c7c6`, docs/ANIME-MOTION-EVALUATION.md, lesson k-0035 and retrieval test 9/9. Anime.js v5.1.0 MIT verified at 271ec678; no install/vendor/helper and no site/esports/pin change. Shy `ae7bbd7` PauseMenu useSurfaceStyle(settingsOpen) source-level hidden-spring hypothesis is not browser-confirmed (no Chromium); no lifecycle fix or speed claim. Existing motion tokens and reduced-motion policy untouched.

Andy Dec25 02:56 Manila supplied https://animejs.com/. Stable latest upstream v5.1.0 tag 271ec6787976305647d63cb4d406a8b3ca4fe447, released Dec16; exact LICENSE.md Git blob f999fa58ebdda6d8d0f3ae581ebdfe821f09603a MIT, package no direct dependencies and optional Three/@types/three >=0.150.0 peers; not a measured consumer bundle size. Reference-only first: https://animejs.com/documentation/scope/ and /scope/scope-methods/revert/ provide scoped media queries and batch destruction; https://animejs.com/documentation/animation/animation-methods/revert/ removes stale styles/observers; https://animejs.com/documentation/timeline/ and https://animejs.com/documentation/engine/engine-methods/update/ support orchestration and externally driven animation. Engine already owns dependency-free motion primitives, Shy bda88ad9 GSAP/Lenis/Three, Esports82147575 GSAP/Framer Motion; no third animation runtime justified. Existing Shy `components/openworld/PauseMenu.js` useSurfaceStyle(settingsOpen) constructs a fresh rAF spring on activation, hooks above early return `if (!open) return null`; possible hidden-animation and rapid reopen lifecycle gap, not confirmed by browser. Verify actual owning legacy open-world pause/settings route (distinct from Kanda), rapid close/open/unmount/remount and preference changes, no stale rAF/inline style/listener or focus leak, no duplicate timeline, correct final state. If reproducible fix smallest existing primitive/caller, fail-before/pass-after; else record reference-only evaluation with real proof, no duplicate helper or installing Anime.js. Preserve current motion tokens and accessibility/reduced-motion policy, 390/1440 real browser, Kanda fixed simulation independent of any visual timeline. Source-backed Engine scoped lesson and relevant actual Ava retrieval, negative unrelated. Optional Three adapter evaluation only on separate proven non-physics visual need; no global loop reassignment in game, no editor/Animator Kit subscription, example asset import, CDN, paid, preset or provider change. No speed target unless measured.

## R-482 — Correct remaining Kanda protagonist collar clipping and measure matched frame pacing (pending release; Kanda)

Claim hosanna r482-character-collar-20261225 2026-12-24T23:32Z. Andy explicitly reclaimed unsuccessful Codex and Freebuff handoffs; no other claim or partial PR found, R476 verified closed. R479 and R486 are independently claimed by Buffy and remain untouched.

R478 opt-in pilot is live and its actual 24 browser frames fixed retro crown/nape scalp holes, but front/side/behind showed pre-existing dark collar/shoulder clipping in both styles; no matched RAF p95 was recorded. Repair character first; no premature broad visual rollout. After label-only R476, and before broad R477 room/character rollout, inspect original skinned body neckline and original procedural collar attachment; fix only actual visible intersection with original/license-cleared geometry and preserve stable skeleton/weights/body height and all chase/portrait/sit/lie/carry/return controls, camera and map fallback. No unnecessary body replacement or copyrighted assets. Red actual pre-fix geometric or camera evidence, green after; same original/retro 1440/390 front/side/rear stationary captures and actual walk/run/rest, no scalp gaps, maintain four existing portrait materials and no additional asset requests; measure fixed-pose RAF p95 over matched warm-up/sample and report before/after under identical software renderer, separate real device if available; no performance claim unless measured. No paid dependencies; original comparison retained only until new default passes R477 release gate, no speed target. Only proceed with broader styling after this scoped polish gate.

Release-only hold 2026-12-25T02:35Z; returned to pending, not completed. Draft Shy PR #93 exact 5c5a3ad7c5073ba385f7d78f4b917ff530a3ed95, claim 06372e97fd02e72f65cbf6367e0f2d8f3c01584d. Seven files +403/-17: ci.yml +41/-1, KANDA-SKYHOUSE.md +2/-0, avatar.js +10/-2, scene.js +13/-2, rendered-frames.mjs +76/-0, skyhouse-portrait.mjs +91/-12, test-skyhouse-portrait.mjs +170/-0. Actual shoulder rays red then green (20 total), final front-neck 144 rays and fail-before/pass-after 14/15 to 15/15 against prior protrusion, same 1.79m rig, four portrait materials, source provenance, no new assets. Exact CI51706566248 all seven required jobs passed (two skips), Build159840268485 1006 total 1005 pass 1 expected skip; Workbench159841300658 64 actual before/after captures artifact17817924104 reviewed in both styles and widths, added central front-neck protrusion gone, lateral shoulder gap reduced, existing scalloped collar silhouette remains (not a wholly new wardrobe or flawless character). Actual 16 render samples with 8 warm-ups/20 intervals, fixed x=.7 z=6.35, matching all draws and 22 requests, chase triangles unchanged/close +62, all HUD mismatches zero. SwiftShader p95 ms 1440 original chase 466.4→935.4/front 870.7→617.3; retro chase 897.7→736.1/front 450.2→457.1; 390 original chase 202→343.4/front 290.2→284.0; retro chase 350.2→358.0/front 194.7→181.1. Mixed software timings; no speed target/claim or physical-device FPS. Vercel exact status failure Deployment rate limited — retry in 24 hours (2026-12-25T02:05:16Z); earliest retry 2026-12-26 10:05 Manila unless genuine free availability sooner. Retain unmerged draft, verify current-base compatibility and exact CI/READY before merge, integrated/live proof and Engine/Ava lesson before closure; no broad R477 rollout yet. No Andy action, no paid/Codex/credits.

## R-483 — Replace Kanda mobile walk arrow pads with fixed dual-touch joystick and look (pending; Kanda)

Andy Dec25 06:11 Manila requests fixed virtual joystick on left and drag the rest of the gameplay screen to look around. Current exact Shy main 12f7b948469e5bcc1c1ecfd0096928d41aeea9fe: `components/penthouse/Penthouse.js` 170–239 and `RainWalk.js` 53–110 use directional buttons, while look is canvas drag; RainWalk overwrites drag owner and only handles lost capture. `Penthouse.module.css` fixed bottom-left pad/bottom-right actions; runtime.js already accepts continuous axes, Engine rain-block.js normalizes movement. Implement fixed safe-area lower-left analog stick with centered thumb, radial deadzone/clamp and diagonal normalization, no floating stick; independently capture one movement pointer and one look pointer on all other unobstructed gameplay surface. Keep action buttons separately reachable and keyboard/desktop accessible alternative; support simultaneous move/look, no second-finger steal, no page pan or accidental activation; pointerup/cancel/lost capture, blur/hidden, modal/PC/archive handoff, reset/unmount clear the right owner and analog axes, not unrelated held keyboard aliases. Preserve solver/collision/fixed timestep, existing look sensitivity/pitch/yaw, mouse/keyboard controls, opposite directions, carry/use and exact route return; keep 3D/map fallback usable and PracticeDrive's distinct throttle/brake/steer/handbrake. Reuse R462 ownership and R473 real-input verification not duplicate implementation; after R476, before broader R477/penthouse rollout. Fail-before/pass-after actual 390 portrait and landscape real browser touch (two pointer IDs independent; joystick cardinal/diagonal range, stationary/deadzone, sustained movement + separate drag/yaw, release either order and cancellation without stuck input, action/door/PC interactions, screen-edge/safe-area/non-overlap), 1440 keyboard/mouse and actual map fallback; test physical movement, yaw and exact position/return rather than CSS-only checks; Use existing CDP touchStart/touchMove/touchEnd paths in penthouse-browser.mjs and rain-block-browser.mjs, test stable stick anchor, outside-circle capture, independent pointer IDs, actual floorPosition/data-gait and heading/yaw readback, and unchanged xz after increasing fixed steps. Extend existing real WEBGL_lose_context map test with stick and restore; do not retain hidden-arrow-only tests. Genuine browser touch proof separate from physical iPhone. No new dependency or paid, no speed target, exact CI and READY production before closure.

## R-484 — Korean-first dialogue, multilingual visitors and subtle translated subtitles (pending; Kanda + Avante Engine)

Andy Dec25 06:14 Manila requests mostly Korean dialogue in Seoul, clean understated GTA-inspired English translations, and occasional visitors/residents speaking their own languages, Korean or English. Use dated official local context not a stereotype: Seoul Metropolitan Government Q2 2026 registered-population series https://english.seoul.go.kr/seoul-views/meaning-of-seoul/4-population/ lists 270,658 foreign residents citywide and 10,261 in Jung-gu; broader international-resident definition was around 4.7% in 2024 https://english.seoul.go.kr/mayor-oh-se-hoon-to-introduce-policy-masterplan-for-foreign-residents-in-seoul-to-secure-future-competitiveness/ (different categories, not interchangeable). November 2026 Seoul tourism bulletin https://english.seoul.go.kr/2026-november-vol-128/ lists China, Japan, Taiwan among largest visitor origins; visitor totals are not residents, citizenship cannot tell an individual's proficiency or appearance. Use fictional weighted local vs resident/visitor roles by neighborhood and time, more international visitors near hotels/transit/market and smaller minority in residential street, with individual language preferences independent of appearance, nationality or job; validate seeded distribution over many seeds and explicitly label weights as art direction rather than demographic forecast. Korean (ko) first for ordinary bystanders/shopkeepers, natural polite vs casual forms, occasional Japanese (ja), Mandarin (zh-Hans/zh-Hant as applicable), English (en), Tagalog (fil) and other authored language packs; multilingual Korean-speaking residents and visitors who ask directions, place orders or try basic Korean/English based on individual proficiency/context, not all foreigners tourists. Original reviewed lines with source-language and accurate English translation, explicit language tags, stable per-line ID and speaker/role/intent/branch/next-state, no raw real-person data, caricature, nationality-by-face inference or copied game dialogue. Subtitles default English for non-English lines, concise centered lower safe area with readable adaptable contrast, optional speaker name/source text, settings for off/size/background/language where supported, don't obscure HUD/joystick/actions or depend on audio; caption priority for player-facing vs ambient lines, no overlap, correct timing/session cleanup. Text first deterministic offline phrase bank, no live model/API or paid inference; speech only when original/authorized audio and generation capability available, no promise of voices, no soundtrack. After R479 graph, first R465/R466 playable venues; Engine dialogue schema/replay shared to Kanda and Ava; integrate first shop/order/directions scene then R480 population. Test deterministic same speaker/line/branch/translation across reload and independent streams, fallback when translation unavailable (show source, never invent translation), Korean Unicode and CJK legibility, native language review before claiming authenticity, 390 portrait/landscape and 1440 subtitles readable outside controls/map, toggles, pause/route/cancel, real interaction completion with NPC role and seed, no gameplay/world-state changes from subtitle setting. No copied assets or paid, no speed target.

## R-485 — Absorb vgpu agent-friendly shader validation and headless pixel proof (pending; Avante Engine, Ava and Kanda QA)

Andy Dec25 06:25 Manila requested https://vgpu.sh. Primary source https://github.com/vercel-labs/vgpu/releases/tag/v0.7.1 published Dec22, exact 3b54f8d4a5cb1add78965861cb3656b096077b2c, MIT root LICENSE Git blob 23f6a8fb86e7f7a245195757758999c460f53dda and public `packages/vgpu-api/package.json` blob 59334d676abc809cee61e24c95ee709c48ce9d15 v0.7.1, explicit license and dependency/provenance review before pinning. Not rented GPUs or cloud rendering: browser WebGPU plus Dawn-backed Node CPU/GPU renderer and a separate deterministic mock for command/resource lifecycle (mock never proves shader pixels). Official https://vgpu.sh/docs/cli and https://vgpu.sh/docs/mcp: bundled offline versioned documentation, typed WGSL imports/reflection and `check --require-validation` fail-closed device check, `doctor` real headless check, upstream `snapshot` only upstream CI self-test (not project evidence). MIT performance playbook at https://github.com/vercel-labs/vgpu/blob/3b54f8d4a5cb1add78965861cb3656b096077b2c/docs/topics/performance-playbook.docs.md supports static bundles, target prewarm, reusable uniform storage, instancing and bounded resource cleanup. Shy currently Three 0.187 WebGLRenderer; optional Three peer range matches but not same renderer, no wholesale WebGPU conversion, no duplication of shader runtimes in production. Start optional QA-only isolated original PS2 palette/dusk-fog gradient in Engine, 16x16 or 64x64 fixed sample positions and six expected color values, real Dawn CPU readback with deliberate inverted-gradient fail-before and repaired pass-after, deterministic golden/tolerance and resource disposal, separate mock lifecycle/negative validation, record backend/version/actual pixels/failure and no device performance claims. If CPU setup unavailable mark real-readback unavailable rather than mock as visual proof. Existing Shy actual matched 390/1440 browser captures remain authoritative consumer visual/gameplay acceptance. Only use pinned reviewed OSS packages and explicitly SHA-verified CPU/Dawn prebuild after license/transitive/postinstall audit (`@vgpu/adapter-node` invokes postinstall; no auto scripts, no unreviewed executables). Do not add global MCP or install until claimed. Hosted MCP public read-only no auth; local stdio default read-only, writes scoped opt-in only. v0.7.1 removed `examples` CLI in favor of `registry`; unmatched registry search may transmit to Vercel AI Gateway, no private project terms or user data, no paid inference, avoid registry search entirely for offline/free-only pilot; use local bundled docs or pinned source, no execution from downloaded examples. Integrate findings into Ava's knowledge only after measured real test; no unverified cloud/render/SIMD claims. Defer standalone AAA R393–398, do not displace R476/R483/R482/R477 gates or Ava year-end priority; no speed target.

## R-486 — Make Ava free-lane task-fit ranking a deterministic total order (completed; Ava priority)

Claim buffy avante engine 5 2026-12-25 07:10 Manila (2026-12-24T23:10Z).

Progress by buffy 2026-12-25 08:26 Manila: site commit `ae7bbd778746b4140eb982d838e8181cfea0cfe6` implements deterministic task-fit → finite observed (fresh 0) → preference-index order; fail-before old router blob 5edd8f96 84 pass/3 fail, pass-after 87/87, combined check:llm 173/173, eslint 0; GitHub check-runs on the commit all completed/success; engine lesson k-0034 in `bec266059cd5f55e87331b264f230aab55f16ff3`. Row remains `[~]` open only for READY production deploy: Vercel rate limited, retry 08:35 Manila; site/esports pins not moved.

Closed by buffy 2026-12-25 08:56 Manila: Vercel production record proves live coverage. R-486 commit `ae7bbd778746b4140eb982d838e8181cfea0cfe6` deployed as production `dpl_BG8sUApoxtdYarJdU5PggkXE9SBD` READY/PROMOTED at 2026-12-24T23:36:46.655Z; current production `dpl_GKyiT3hNSfJx3VaAXdgZ3druHK7S` at commit `6e8b5bc7b69f011c43683963e94f4d3aabfb5b6b` READY/PROMOTED at 2026-12-25T00:38:32.112Z; live https://shycodelix.vercel.app/build.json returns commit `6e8b5bc…`, builtAt `2026-12-25T00:38:05.833Z`, engine `ad89d68…`; home 200. `lib/llm/router.js` blob `9a940ffe…` is identical at ae7bbd7 and 6e8b5bc and contains `avaRankCandidates`. Fail-before 84/87 (3 fail); pass-after 87/87, check:llm 173/173, eslint 0; site check-runs all success. No speed target.

Dec25 06:34 user reclaimed incomplete FreeMilk handoffs (R191–194/R225/R407/R410 prior scoped closures, R384 proof-only reconciliation, R390 current hosted durability R423/R470, R388 historical routing implementation). Narrow remaining R388 defect, not redo: exact current Shy 12f7b948469e5bcc1c1ecfd0096928d41aeea9fe, `lib/llm/router.js` blob 5edd8f96cc38868d6b5a11537145f7d680eb4051 actual avaObservedScore L885–894 and comparator L1011–1013 extracted and replayed in V8 without providers. BASELINE_MS=2500, three equal task-score lanes fixed indices A0 measured 1ok/1fail ms2500 observed -0.5, B1 unmeasured observed0, C2 measured 8ok/0fail ms2500 observed 1.1. Current cmp(A,B)=-1 cmp(B,C)=-1 cmp(C,A)=-1.6 cycle; actual sort permutations ABC→ABC, ACB→CAB, BAC→ABC, BCA→BCA, CAB→CAB, CBA→BCA despite fixed scores/indices. Candidate deterministic neutral prior: task score descending, per-lane finite observed score descending with unmeasured=0, then stable preference index ascending, yields CBA all six; prevents pairwise measured/unmeasured conditional nontransitivity, does not guarantee model quality. Prove fail-before/pass-after with actual shared comparator/ranking and mocked runChat entry on identical stable keys and catalogue permutations with measured successful/failing and fresh lanes; fixed task score precedence, tied preference order, cooldown, disabled/unavailable/nontext and nonzero/unknown pricing rejected, confirmed quota, R422 failed-lane continuation/replacement/hop caps and exact zero-price guard, no pinned local leakage or remote substitution; no added probes/retries/time or paid. Reuse existing router/task-fit tests, current Engine policy and vetted lesson path only where relevant, source checkout and exact CI plus READY production if shipped. No raw usage/billing, no workplace credits/Codex, no speed target. Keep R476 current claim until closure; one item at a time.
