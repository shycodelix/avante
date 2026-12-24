# Pass 53 proof audit of the last 30 closed rows

Date: 2026-12-24. Scope: the 30 rows closed most recently by close time in `ROADMAP_LEDGER.md` (R-440 down to R-415 in close-time order). Each row was checked against `origin/master`:

- the code commit named by the row exists on master, is not empty, and changes the files the row claims;
- every test file its proof names exists on master and passes now with `node --test`;
- the commit diff does not touch `edl.js` or `video-edit.js`, and does not change a protected (Hosanna) row in the shared ledger;
- the claim commit and the close commit both exist in master history.

## Counts

- Rows checked: **30**.
- Passed: **17** — R-440, R-437, R-436, R-434, R-412, R-433, R-432, R-430, R-431, R-429, R-428, R-426, R-416, R-417, R-408, R-413, R-414.
- Failed: **13** — R-384, R-411, R-425, R-410, R-421, R-419, R-390, R-420, R-407, R-418, R-405, R-409, R-415.
- Protected rows not edited by this pass: R-427, R-411, R-412, R-422, R-423, R-410, R-425, R-430. R-410, R-411 and R-425 fail the audit and stay untouched.

## Failed rows and smallest fixes

| Row | What is missing or wrong | Smallest fix | Action now |
|---|---|---|---|
| R-384 | No node test file is named. Proof relies on a CI installed Linux `.deb` smoke and Rust/container jobs; it cannot be run with `node --test` here. | Add a node test for the smoke contract, or record the CI smoke artifacts as external proof. | Marked `[ ]` needing proof. |
| R-411 | Protected row. Commit `af172d770bd8` changes `edl.js` and `video-edit.js` (SDK and embedded copies). `test-video-source-native.mjs` fails because `R411_CLIPFARM_BIN`/`ffmpeg` are absent; `test-parts.mjs` fails because cargo is absent. | Protected row: no edit here. Re-run native test with the built Clipfarm binary and FFmpeg. | Left untouched. |
| R-425 | Protected row. `test-parts.mjs` fails in this sandbox because cargo is absent, so 17 Rust-gated checks are skipped (golden expects 464 checks, 447 ran). `test-dispatch-consumers.mjs` passes. | Protected row: no edit here. Re-run `test-parts.mjs` with cargo available. | Left untouched. |
| R-410 | Protected row. Commit `19c436c14fcf` changes protected `video-edit.js` (SDK and embedded copies). `test-parts.mjs` fails because cargo is absent; `test-video-brief.mjs` and `test-ava-video-draft.mjs` pass. | Protected row: no edit here. Use `video-brief.js` or a separate non-protected module for the draft gate; re-run with cargo. | Left untouched. |
| R-421 | Status commit `f2b7a1114d57` was a site commit, not on engine master. Proof names site test `test-ava-receipt-safety.mjs`, which is not on engine master (engine tests `test-work-receipt.mjs` pass; `test-parts.mjs` fails because cargo is absent). | Wrong SHA fixed to engine merge `56da9cefb811a6879d8191600dcdb052323b46e7`; verify the site test in `shycodelix-site`, and re-run `test-parts.mjs` with cargo. | SHA fixed; marked `[ ]` needing proof. |
| R-419 | Status commit `389feca53908` was a site commit, not on engine master. Proof names site test `test-ava-local-lesson.mjs`, which is not on engine master; engine `test-ava-lessons-verified.mjs` passes. | Wrong SHA fixed to engine merge `37024298d7a209af0eb23389bbeaaf8c761270b6`; verify the site test in `shycodelix-site`. | SHA fixed; marked `[ ]` needing proof. |
| R-390 | Proof names site test `test-telegram-webhook`; it is not on engine master. Engine tests `test-work-receipt.mjs`, `test-bot.mjs` and `test-bot-task.mjs` pass. | Name the site repo/path explicitly or add an engine-side test for the engine half. | Marked `[ ]` needing proof. |
| R-420 | `test-parts.mjs` fails because cargo is absent (golden expects 464 checks, 447 ran). `test-ava-self-check-surfaces.mjs` and `test-ava-selfcheck-entry.mjs` pass. | Re-run `test-parts.mjs` with cargo available. | Marked `[ ]` needing proof. |
| R-407 | Site commit `86e2f0c62835` is not on engine master. Proof test `test-llm` is a site test, not on engine master. | Audit against `shycodelix-site` and record the engine-side proof, or name the site commit in a site ledger row. | Marked `[ ]` needing proof. |
| R-418 | `test-parts.mjs` fails because cargo is absent; `test-nanoid.mjs` passes. | Re-run `test-parts.mjs` with cargo available. | Marked `[ ]` needing proof. |
| R-405 | Site commit `33d07f323c37` is not on engine master. Proof tests `test-brand-marks`, `test-home-sections`, `test-case-chapters`, `test-llm` are site tests, not on engine master. | Audit against `shycodelix-site` and record the site proof, or add engine-visible proof. | Marked `[ ]` needing proof. |
| R-409 | Site commit `dfa7c59c9b80` is not on engine master. Proof test `test-push-rebased` is a site test, not on engine master. | Audit against `shycodelix-site` and record the site proof. | Marked `[ ]` needing proof. |
| R-415 | `test-parts.mjs` fails because cargo is absent; `test-dequal.mjs` passes. | Re-run `test-parts.mjs` with cargo available. | Marked `[ ]` needing proof. |

## Environment limits seen

- `scripts/test-parts.mjs` fails in this sandbox at the `sdk` part: `smoke-sdk` skips Rust parity because `cargo` is absent, so 447 checks run against a golden file of 464 checks. All other named tests pass.
- `scripts/test-video-source-native.mjs` fails because `R411_CLIPFARM_BIN` is not set and the native binary/`ffmpeg` are not built here.
- No audited row claims a hardware run, a macOS smoke or a GPU capture as its proof. R-384 is the only installed-binary smoke claim; it is CI-only and has no node test, so it is marked as needing proof.

## Notes on passed rows

- R-431's commit refreshes generated copies of the R-411 and R-430 rows in `packages/avante-embedded/docs/ROADMAP_LEDGER.md`; the shared `ROADMAP_LEDGER.md` is untouched, so it counts as passing the protected-row check.
- R-408's commit is a proof doc plus manifest; it names no node test file. R-413, R-414, R-416 and R-417 are research rows with no test file named. Each has a non-empty commit on master, and its claim and close commits are present.
- R-440, R-437, R-436, R-434, R-412, R-433, R-432, R-430, R-429, R-428, R-426, R-416, R-417, R-408, R-413 and R-414 named tests all exist on master and pass with `node --test`.
