# Pass 57 proof audit — R-315 to R-349

Date: 2026-12-24 (Manila). Engine base before this pass: `e969962c5` (claim commit; parent `81e31cc4e`).
Site clone: `shycodelix/shycodelix-site` main `21ba69c08217186fc9dac89ee73d8259ef2b9efc`.
Esports clone: `shycodelix/avanteesports` main `0b01826efb3bf7b80398a28dce220c64058a200d`.

## Method

For each closed row in R-315..R-349:

1. Check that the row's code commit exists in the engine, site or esports repo.
2. Check that the named test file or proof script exists at that path.
3. Run it now and record the command, exit status and result.
4. Fix a missing or short proof path, or set the row back to open with one short reason.

Site tests ran in `/tmp/shy-site` with `node --test`; site code was not modified. Esports tests ran in `/tmp/p56-esports` with `node --test`. Engine tests ran in the engine workspace with `node --test`. No site deploy and no clipfarm push were made. Protected rows and Hosanna/Codex claims were not touched.

## Counts

There are 32 closed rows in the batch. R-330, R-339 and R-348 were already open and were left open and untouched.

- **Clean: 8** — row already names the exact test path, the commit exists, and the test passes now.
- **Fixed: 20** — commit exists and a passing named test or proof script now backs the row; the ledger names the exact path and current result. This includes 8 research rows (2 rejected licence rows now proved by the rejection guard, 4 winner rows proved by their vendored component tests, and 2 loser rows now covered by the research-record check).
- **Reopened: 4** — pin rows have no named test path and the current site drift strict check is red: site main pins `9a7f4ce7b54a24324ebd895d61f188b65d3efa27`, upstream manifest is `204d99980be04f413be1a33567cf9935624df541`, and esports pins `c517441097f2e3a3126216a7b85898be244ad2dc`; esports pin tests pass 19/19.

## Row table

| Row | Result | Commit evidence | Named proof now | Current run and result |
|---|---|---|---|---|
| R-315 | Fixed | engine `560a00b8` exists | `scripts/check-rejected.mjs`, `scripts/test-rejected-repos.mjs` | `node scripts/check-rejected.mjs` exit 0, 7 rejected repos none in registry or licences; `node --test scripts/test-rejected-repos.mjs` exit 0, 8/8 pass |
| R-316 | Clean | engine `560a00b8` exists | `scripts/test-d3-ease.mjs` | `node --test scripts/test-d3-ease.mjs` exit 0, 4/4 pass |
| R-317 | Fixed | site `c20d4d7b` exists; engine `560a00b8` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbUtilityLids` |
| R-318 | Clean | site `c20d4d7b` exists | site `scripts/test-home-clients-motion.mjs` | `node --test scripts/test-home-clients-motion.mjs` exit 0, 1/1 pass |
| R-319 | Fixed | esports `6cf2816c` exists | esports `tests/team-record-strip.test.mjs` | `node --test tests/team-record-strip.test.mjs` exit 0, 8/8 pass |
| R-320 | Fixed | engine `560a00b8` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass |
| R-321 | Reopened | site `11b1ad9e` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `204d9998`); esports pin tests 19/19 pass |
| R-322 | Fixed | engine `0befd254` exists | `scripts/test-d3-color.mjs`, `scripts/check-research-rows.mjs` | `node --test scripts/test-d3-color.mjs` exit 0, 4/4 pass (header covers R-322/R-324); `node scripts/check-research-rows.mjs` exit 0, 6 research records match |
| R-323 | Fixed | engine `0befd254` exists | `scripts/check-rejected.mjs`, `scripts/test-rejected-repos.mjs` | `node scripts/check-rejected.mjs` exit 0, 7 rejected repos none in registry or licences; `node --test scripts/test-rejected-repos.mjs` exit 0, 8/8 pass |
| R-324 | Clean | engine `0befd254` exists | `scripts/test-d3-color.mjs` | `node --test scripts/test-d3-color.mjs` exit 0, 4/4 pass |
| R-325 | Fixed | site `1ea2d3df` exists; engine `0befd254` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbGaugePlates` |
| R-326 | Clean | site `1ea2d3df` exists | site `scripts/test-home-intro-motion.mjs` | `node --test scripts/test-home-intro-motion.mjs` exit 0, 1/1 pass |
| R-327 | Fixed | esports `db8a3671` exists | esports `tests/team-record-strip.test.mjs` | `node --test tests/team-record-strip.test.mjs` exit 0, 8/8 pass |
| R-328 | Fixed | engine `0befd254` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass |
| R-329 | Reopened | site `41d29fae` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `204d9998`); esports pin tests 19/19 pass |
| R-330 | Left open (already open) | — | — | not audited as closed; untouched |
| R-331 | Fixed | engine `97ed31c9` exists | `scripts/test-d3-dispatch.mjs`, `scripts/check-research-rows.mjs` | `node --test scripts/test-d3-dispatch.mjs` exit 0, 4/4 pass (header covers R-331/R-333); `node scripts/check-research-rows.mjs` exit 0, 6 research records match |
| R-332 | Fixed | engine `97ed31c9` exists | `scripts/check-research-rows.mjs`, `scripts/test-research-rows.mjs` | `node scripts/check-research-rows.mjs` exit 0, 6 research records match docs and ledger; `node --test scripts/test-research-rows.mjs` exit 0, 5/5 pass (record now names its full licence sha256 and rejection reason) |
| R-333 | Clean | engine `279cf9ed` exists | `scripts/test-d3-dispatch.mjs` | `node --test scripts/test-d3-dispatch.mjs` exit 0, 4/4 pass |
| R-334 | Fixed | engine `279cf9ed` exists; site `7fae673f` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbDrainClips` |
| R-335 | Clean | site `7fae673f` exists | site `scripts/test-home-close-motion.mjs` | `node --test scripts/test-home-close-motion.mjs` exit 0, 1/1 pass |
| R-336 | Fixed | esports `565ee7ee` exists | esports `tests/team-record-strip.test.mjs` | `node --test tests/team-record-strip.test.mjs` exit 0, 8/8 pass |
| R-337 | Fixed | engine `279cf9ed` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass |
| R-338 | Reopened | site `e760374c` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `204d9998`); esports pin tests 19/19 pass |
| R-339 | Left open (already open) | — | — | not audited as closed; untouched |
| R-340 | Fixed | engine `d0f42247` exists | `scripts/test-tinyqueue.mjs`, `scripts/check-research-rows.mjs` | `node --test scripts/test-tinyqueue.mjs` exit 0, 4/4 pass (header covers R-340/R-342); `node scripts/check-research-rows.mjs` exit 0, 6 research records match |
| R-341 | Fixed | engine `d0f42247` exists | `scripts/check-research-rows.mjs`, `scripts/test-research-rows.mjs` | `node scripts/check-research-rows.mjs` exit 0, 6 research records match docs and ledger; `node --test scripts/test-research-rows.mjs` exit 0, 5/5 pass |
| R-342 | Clean | engine `d0f42247` exists | `scripts/test-tinyqueue.mjs` | `node --test scripts/test-tinyqueue.mjs` exit 0, 4/4 pass |
| R-343 | Fixed | engine `d0f42247` exists; site `c9d66f99` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbValveCaps` |
| R-344 | Clean | site `c9d66f99` exists | site `scripts/test-home-close-focus.mjs` | `node --test scripts/test-home-close-focus.mjs` exit 0, 1/1 pass |
| R-345 | Fixed | esports `baf28ce9` exists | esports `tests/team-record-strip.test.mjs` | `node --test tests/team-record-strip.test.mjs` exit 0, 8/8 pass |
| R-346 | Fixed | engine `d0f42247` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass |
| R-347 | Reopened | site `e0dfc24a` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs upstream manifest `204d9998`); esports pin tests 19/19 pass |
| R-348 | Left open (already open) | — | — | not audited as closed; untouched |
| R-349 | Fixed | engine `2a5584f1` exists | `scripts/test-quickselect.mjs`, `scripts/check-research-rows.mjs` | `node --test scripts/test-quickselect.mjs` exit 0, 4/4 pass (header covers R-349/R-351); `node scripts/check-research-rows.mjs` exit 0, 6 research records match |

## Notes

- Site tests ran at site main `21ba69c08217186fc9dac89ee73d8259ef2b9efc`. Each site row's feature commit exists and its named focus/motion test passes 1/1.
- Esports tests ran at main `0b01826efb3bf7b80398a28dce220c64058a200d`; each esports feature commit exists and `tests/team-record-strip.test.mjs` passes 8/8. Esports pin tests (`tests/check-engine-pin.test.mjs`, `tests/engine-revision.test.mjs`, `tests/engine-pin.test.mjs`) pass 19/19.
- The four newly reopened pin rows are honest: their proof is a remote drift claim, not a named test path, and the site drift strict check currently exits 1 because site main pins `9a7f4ce7` while the upstream manifest is `204d9998` and esports pins `c5174410`. The four pass-57 pin rows R-356, R-364, R-372 and R-380 remain open and untouched.
- The eight research rows in this batch are now backed by real checks: R-315 and R-323 by the shared rejection guard (7 rejected repos, none in registry or licences, allow-list refuses all), R-322, R-331, R-340 and R-349 by their vendored component tests, and R-332 and R-341 by the new research-record check (`scripts/check-research-rows.mjs`). The R-332 record was corrected to name the full licence sha256 and state its rejection reason explicitly; no vendored code changed.
- R-330, R-339 and R-348 were already open before this audit. They were not closed rows and were not touched.
- No speed target and no speed claim.
