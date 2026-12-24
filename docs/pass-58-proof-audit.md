# Pass 58 proof audit — R-283 to R-314

Date: 2026-12-24 (Manila). Engine base before this pass: `3480a3092` (claim commit; parent `13b598dd4`).
Site clone: `shycodelix/shycodelix-site` main `21ba69c08217186fc9dac89ee73d8259ef2b9efc`.
Esports clone: `shycodelix/avanteesports` main `0b01826efb3bf7b80398a28dce220c64058a200d`.

## Method

For each closed row in R-283..R-314:

1. Check that the row's code commit exists in the engine, site or esports repo.
2. Check that the named test or check exists at that path.
3. Run it now and record the command, exit status and result.
4. Check that the row text matches the code that runs now.
5. Leave clean rows closed, fix missing paths or missing named tests, or set the row back to open with one short reason.

Site tests ran in `/tmp/shy-site` with `node --test`; site code was not modified. Esports tests ran in `/tmp/p56-esports` with `node --test`. Engine tests ran in the engine workspace with `node --test`. No site deploy and no clipfarm push were made. Protected rows and Hosanna/Codex claims were not touched.

## Counts

There are 32 closed rows in the batch; no row in the batch was already open.

- **Clean: 2** — row already names the exact test path, the commit exists, and the test passes now: R-284 and R-289.
- **Fixed: 25** — the work is real and a named passing test or check now backs the row. This includes 7 research rows (4 selected winners now pointed at their component tests and roadmap records; 3 rejected-licence rows now pointed at the shared rejection guard), 4 Kanda street rows, 4 site home rows, 3 esports rows, 4 bot-task rows, the R-294 site fetch fallback, R-298 and R-307 vendor rows, and R-299 provenance check.
- **Reopened: 5** — 4 pin rows (R-286, R-295, R-304, R-313) have no named test and the current site drift strict check exits 1; 1 measurement-only row (R-308) has no named test or reproducible check.

## Row table

| Row | Result | Commit evidence | Named proof now | Current run and result |
|---|---|---|---|---|
| R-283 | Fixed | site `0175fdc7` exists | site `scripts/test-home-trace.mjs`, `scripts/test-home-ledger.mjs`, `scripts/test-home-folio.mjs` | `node --test` those three files exit 0: 4/4, 4/4, 5/5 pass; `components/HomeLedgerTrace.js` exists |
| R-284 | Clean | esports `3844c7aa` exists | esports `tests/tournament-facts.test.mjs` | `node --test tests/tournament-facts.test.mjs` exit 0, 2/2 pass; `TournamentFacts` exists |
| R-285 | Fixed | engine `41a53fbd` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass; report prints `steps: passed/total` |
| R-286 | Reopened | site `0175fdc7` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `3480a3092`); esports pin tests 19/19 pass |
| R-287 | Fixed | engine `553aec47` exists | `scripts/test-d3-quadtree.mjs`, roadmap record R-287 | `node --test scripts/test-d3-quadtree.mjs` exit 0, 4/4 pass; research record exists in `docs/roadmap.md` |
| R-288 | Fixed | engine `553aec47` exists | `scripts/check-rejected.mjs`, `scripts/test-rejected-repos.mjs` | `node scripts/check-rejected.mjs` exit 0, 7 rejected repos none in registry or licences; `node --test scripts/test-rejected-repos.mjs` exit 0, 8/8 pass; registry `neat-log` lists R-288 |
| R-289 | Clean | engine `553aec47` exists | `scripts/test-d3-quadtree.mjs` | `node --test scripts/test-d3-quadtree.mjs` exit 0, 4/4 pass |
| R-290 | Fixed | site `3f1d46e0` and engine `553aec47` exist | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbPavers` |
| R-291 | Fixed | site `23bafbfb` exists | site `scripts/test-home-scan.mjs`, `scripts/test-home-trace.mjs` | `node --test` those two files exit 0: 3/3 and 4/4 pass; `ho-scan-slide` exists |
| R-292 | Fixed | esports `664716fe` exists | esports `tests/tournament-calendar.test.mjs`, `tests/tournament-facts.test.mjs` | `node --test` those two files exit 0: 2/2 and 2/2 pass; `TournamentCalendar` exists |
| R-293 | Fixed | engine `553aec47` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass; report prints `retries: N` |
| R-294 | Fixed | site `55347076` exists | site `scripts/test-fetch-engine-fallback.mjs` | `node --test scripts/test-fetch-engine-fallback.mjs` exit 0, 2/2 pass |
| R-295 | Reopened | site `381567b4` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `3480a3092`); esports pin tests 19/19 pass |
| R-296 | Fixed | engine `4ff03347` exists | `scripts/test-d3-format.mjs`, roadmap record R-296 | `node --test scripts/test-d3-format.mjs` exit 0, 4/4 pass; research record exists in `docs/roadmap.md` |
| R-297 | Fixed | engine `4ff03347` exists | `scripts/check-rejected.mjs`, `scripts/test-rejected-repos.mjs` | `node scripts/check-rejected.mjs` exit 0, 7 rejected repos none in registry or licences; `node --test scripts/test-rejected-repos.mjs` exit 0, 8/8 pass; registry `mimic-browser` lists R-297 |
| R-298 | Fixed | engine `4ff03347` exists | `scripts/test-d3-format.mjs` | `node --test scripts/test-d3-format.mjs` exit 0, 4/4 pass |
| R-299 | Fixed | engine `4ff03347` exists | `scripts/check-vendor-provenance.mjs`, `scripts/test-vendor-provenance.mjs` | `node scripts/check-vendor-provenance.mjs` exit 0, 95 repos (83 whole-tree, 12 component-scoped), every provenance sha256 matches disk; `node --test scripts/test-vendor-provenance.mjs` exit 0, 5/5 pass |
| R-300 | Fixed | engine `4ff03347` and site `b9b1b805` exist | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbSeams` |
| R-301 | Fixed | site `b9b1b805` exists | site `scripts/test-home-featured-motion.mjs`, `scripts/test-home-ledger.mjs` | `node --test` those two files exit 0: 2/2 and 4/4 pass; commit adds `test-home-featured-motion.mjs` |
| R-302 | Fixed | esports `8e300d6b` exists | esports `tests/team-record-strip.test.mjs` | `node --test tests/team-record-strip.test.mjs` exit 0, 8/8 pass; `TeamRecordStrip` exists |
| R-303 | Fixed | engine `4ff03347` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass; report prints `unfinished: N` |
| R-304 | Reopened | site `21b6cb17` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `3480a3092`); esports pin tests 19/19 pass |
| R-305 | Fixed | engine `4d2da284` exists | `scripts/test-d3-timer.mjs`, roadmap record R-305 | `node --test scripts/test-d3-timer.mjs` exit 0, 4/4 pass; research record exists in `docs/roadmap.md` |
| R-306 | Fixed | engine `4d2da284` exists | `scripts/check-rejected.mjs`, `scripts/test-rejected-repos.mjs` | `node scripts/check-rejected.mjs` exit 0, 7 rejected repos none in registry or licences; `node --test scripts/test-rejected-repos.mjs` exit 0, 8/8 pass; registry `cavecms` lists R-306 |
| R-307 | Fixed | engine `4d2da284` exists | `scripts/test-d3-timer.mjs` | `node --test scripts/test-d3-timer.mjs` exit 0, 4/4 pass |
| R-308 | Reopened | site `9b72b1f0` exists | no named test | measurement explanation only; no named test or reproducible check exists to re-run |
| R-309 | Fixed | engine `4d2da284` and site `9b72b1f0` exist | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbEdgeCaps` |
| R-310 | Fixed | site `9b72b1f0` exists | site `scripts/test-home-what-motion.mjs` | `node --test scripts/test-home-what-motion.mjs` exit 0, 1/1 pass; `ho-what-rule` exists |
| R-311 | Fixed | esports `6821aa1e` exists | esports `tests/team-record-strip.test.mjs` | `node --test tests/team-record-strip.test.mjs` exit 0, 8/8 pass; `TeamRecordStrip` accepts `limit` |
| R-312 | Fixed | engine `4d2da284` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass; report prints `attempts: N` |
| R-313 | Reopened | site `457a66c4` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `3480a3092`); esports pin tests 19/19 pass |
| R-314 | Fixed | engine `560a00b8` exists | `scripts/test-d3-ease.mjs`, roadmap record R-314 | `node --test scripts/test-d3-ease.mjs` exit 0, 4/4 pass; research record exists in `docs/roadmap.md` |

## Notes

- Site tests ran at site main `21ba69c08217186fc9dac89ee73d8259ef2b9efc`; site code was not changed. Esports tests ran at `0b01826efb3bf7b80398a28dce220c64058a200d`.
- The four reopened pin rows are honest: their proof is a remote drift claim, not a named test. Site drift strict currently exits 1: site main pins `9a7f4ce7b54a24324ebd895d61f188b65d3efa27`, upstream manifest is `3480a30925f585c9e8a26b26338afcf8c82bd55e`, and esports pins `34449571c94337861659810f85ba96a970d47157`. Esports pin tests pass 19/19. The protected pin rows R-356, R-364, R-372, R-380 and R-321, R-329, R-338, R-347 were not touched.
- R-308 records why the site 390 page height moved from 6447 to 8779. It is a measurement note with no test file. It was reopened with that reason rather than given a fake proof.
- R-288 pins neat-log at an older master commit `64d7fef9`, while the shared rejection guard pins 3.1.0 commit `a6392cc1`; both share the same licence sha256 `e2124e4030ecf694b9b25ded25c5eb0e6256067543b1cc77387775c13a71acdd`. The guard entry lists R-288 and R-323 and still proves the licence is refused.
- Historical registry and licence counts inside old rows (for example 63 repos, 110 entries) are kept as the counts at that time. Current checks report 95 repos and 143 licence entries after the pass 58 absorb.
- No speed target and no speed claim. Protected rows and Hosanna/Codex claims were not touched; no site deploy and no clipfarm push.
