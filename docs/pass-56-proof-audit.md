# Pass 56 proof audit — R-350 to R-384

Date: 2026-12-24 (Manila). Engine base before this pass: `b9318def4866a2d385a7a7d924aa5a298bda0af8`.
Site clone: `shycodelix/shycodelix-site` main `21ba69c08217186fc9dac89ee73d8259ef2b9efc`.
Esports clone: `shycodelix/avanteesports` main `0b01826efb3bf7b80398a28dce220c64058a200d`.

## Method

For each closed row in R-350..R-384:

1. Check that the row's code commit exists in the engine or consumer repo.
2. Check that the named test file exists at that path.
3. Run the test now and record the command, exit status and result.
4. Fix a missing or short proof path, or set the row back to open with one short reason.

Site tests ran in `/tmp/shy-site` with `node --test`. Esports tests ran in `/tmp/p56-esports` with `node --test`. No site code was copied and no site deploy or clipfarm push was made. No protected row was touched.

## Counts

There are 33 closed rows in the batch. R-381 and R-384 were already open and were left open.

- **Clean: 9** — row already names the exact test path, the commit exists, and the test passes now.
- **Fixed: 16** — commit exists and a passing test now backs the row; the ledger names the exact path and current result.
- **Reopened: 8** — 4 research-only rows have no named test and no vendored code; 4 pin rows have no named test and the current site drift check is red because site main pins `9a7f4ce7` while the engine manifest is `25abafa4`. Esports pin tests pass 19/19.

## Row table

| Row | Result | Commit evidence | Named proof now | Current run and result |
|---|---|---|---|---|
| R-350 | Reopened | engine `2a5584f1f` exists | none; research record only | no named test; no vendored code |
| R-351 | Clean | engine `2a5584f1f` exists | `scripts/test-quickselect.mjs` | `node --test scripts/test-quickselect.mjs` exit 0, 4/4 pass |
| R-352 | Fixed | engine `2a5584f1f` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbLockLugs` |
| R-353 | Clean | site `a98df882` exists | site `scripts/test-home-brands-toggle-focus.mjs` | `node --test scripts/test-home-brands-toggle-focus.mjs` exit 0, 1/1 pass |
| R-354 | Fixed | esports `cdc2e4e882` exists | esports `tests/league-strip.test.mjs` | `node --test tests/league-strip.test.mjs` exit 0, 3/3 pass |
| R-355 | Fixed | engine `2a5584f1f` exists | `scripts/test-bot-task.mjs` | `node --test scripts/test-bot-task.mjs` exit 0, 34/34 pass |
| R-356 | Reopened | site `7c1ee531` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs engine manifest `25abafa4`); esports pin tests 19/19 pass |
| R-357 | Fixed | engine `da1a0836` exists | `scripts/test-bezier-easing.mjs` | `node --test scripts/test-bezier-easing.mjs` exit 0, 4/4 pass |
| R-358 | Reopened | engine `da1a0836` exists | none; research record only | no named test; no vendored code |
| R-359 | Clean | engine `da1a0836` exists | `scripts/test-bezier-easing.mjs` | `node --test scripts/test-bezier-easing.mjs` exit 0, 4/4 pass |
| R-360 | Fixed | engine `da1a0836` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbCollarCaps` |
| R-361 | Clean | site `50dbbc89` exists | site `scripts/test-home-footer-focus.mjs` | `node --test scripts/test-home-footer-focus.mjs` exit 0, 1/1 pass |
| R-362 | Fixed | esports `832ea0f9c0` exists | esports `tests/matchday-rail.test.mjs` | `node --test tests/matchday-rail.test.mjs` exit 0, 5/5 pass |
| R-363 | Fixed | engine `da1a0836` exists | `scripts/test-bot-task.mjs`, `scripts/test-ava-unknowns.mjs` | `node --test scripts/test-bot-task.mjs` 34/34; `node --test scripts/test-ava-unknowns.mjs` 4/4 |
| R-364 | Reopened | site `c96b14c2` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs engine manifest `25abafa4`); esports pin tests 19/19 pass |
| R-365 | Fixed | engine `a723f33c` exists | `scripts/test-kdbush.mjs` | `node --test scripts/test-kdbush.mjs` exit 0, 4/4 pass |
| R-366 | Reopened | engine `a723f33c` exists | none; research record only | no named test; no vendored code |
| R-367 | Clean | engine `a723f33c` exists | `scripts/test-kdbush.mjs` | `node --test scripts/test-kdbush.mjs` exit 0, 4/4 pass |
| R-368 | Fixed | engine `a723f33c` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbTiePlates` |
| R-369 | Clean | site `45accbe2` exists | site `scripts/test-home-folio-current.mjs` | `node --test scripts/test-home-folio-current.mjs` exit 0, 1/1 pass |
| R-370 | Fixed | esports `926306bf5c` exists | esports `tests/matchday-rail.test.mjs` | `node --test tests/matchday-rail.test.mjs` exit 0, 5/5 pass |
| R-371 | Fixed | engine `a723f33c` exists | `scripts/test-bot-task.mjs`, `scripts/test-ava-unknowns.mjs` | `node --test scripts/test-bot-task.mjs` 34/34; `node --test scripts/test-ava-unknowns.mjs` 4/4 |
| R-372 | Reopened | site `0837c757` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs engine manifest `25abafa4`); esports pin tests 19/19 pass |
| R-373 | Fixed | engine `95a450d7` exists | `scripts/test-point-geometry.mjs` | `node --test scripts/test-point-geometry.mjs` exit 0, 4/4 pass |
| R-374 | Reopened | engine `95a450d7` exists | none; research record only | no named test; no vendored code |
| R-375 | Clean | engine `95a450d7` exists | `scripts/test-point-geometry.mjs` | `node --test scripts/test-point-geometry.mjs` exit 0, 4/4 pass |
| R-376 | Fixed | engine `95a450d7` exists | `scripts/test-street-dressing.mjs` | `node --test scripts/test-street-dressing.mjs` exit 0, 23/23 pass, covers `afterlightCurbAnchorShims` |
| R-377 | Clean | site `25e55832` exists | site `scripts/test-home-pill-focus.mjs` | `node --test scripts/test-home-pill-focus.mjs` exit 0, 1/1 pass |
| R-378 | Fixed | esports `ace42f5a` exists | esports `tests/matchday-rail.test.mjs`, `tests/league-strip.test.mjs`, `tests/team-record-strip.test.mjs` | `node --test` those three files exit 0, 16/16 pass (5/5, 3/3, 8/8) |
| R-379 | Fixed | engine `95a450d7` exists | `scripts/test-bot-task.mjs`, `scripts/test-ava-unknowns.mjs`, `scripts/test-ava-todo-plan.mjs` | `node --test` those files exit 0, 34/34, 4/4, 5/5 |
| R-380 | Reopened | engine `466d5436` exists | no named test | site drift strict exit 1 (`site 9a7f4ce7` vs engine manifest `25abafa4`); esports pin tests 19/19 pass |
| R-381 | Left open (already open) | — | — | not audited as closed; untouched |
| R-382 | Fixed | site `02319cf3` exists | site `scripts/test-llm.mjs`, `scripts/test-telegram-webhook.mjs` | `node --test scripts/test-llm.mjs scripts/test-telegram-webhook.mjs` exit 0, 146/146 pass (83/83 + 63/63) |
| R-383 | Clean | engine `44adea2b` exists | `scripts/test-whisper-cues.mjs` | `node --test scripts/test-whisper-cues.mjs` exit 0, 9/9 pass |
| R-384 | Left open (already open) | — | — | not audited as closed; untouched |

## Notes

- Site tests ran at site main `21ba69c08217186fc9dac89ee73d8259ef2b9efc`. The four site rows each have their named focus test in that repo and pass 1/1.
- Esports tests ran at main `0b01826efb3bf7b80398a28dce220c64058a200d`; the row commits exist in that repo. The three test files cover league strip rows, matchday rail rows, and team record strip rows.
- The four pin rows are reopened honestly: their proof is a remote drift claim, not a named test path, and the current site main pins `9a7f4ce7b54a24324ebd895d61f188b65d3efa27` while the current engine manifest is `25abafa4f1cff5347a7b1f8cf60c3ca856d893be`. The esports pin tests pass 19/19, and the site push-rebase helper test passes 4/4, but the site drift claim does not pass now.
- The four reopened research rows (R-350, R-358, R-366, R-374) are loser or rejected-loser research records with no code vendored. They have no test path. R-357, R-365 and R-373 now point at the exact vendored test files that carry their research and absorption proof.
- R-381 and R-384 were already open before this audit. They were not closed rows and were not touched.
- No speed target and no speed claim.
