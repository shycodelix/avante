# Pass 55 proof audit — closed rows R-385 to R-420

Date: 2026-12-24 (Manila). Batch: every closed row from R-385 to R-420 (26 rows). Site proofs read `https://github.com/shycodelix/shycodelix-site` at main commit `21ba69c08217186fc9dac89ee73d8259ef2b9efc` and ran there with `node --test` after `npm ci --ignore-scripts`. No site code was copied into this repo.

No protected row was edited: R-427, R-411, R-412, R-422, R-423, R-410, R-425, R-430. No Hosanna- or Codex-claimed row was edited: R-399, R-400, R-403, R-410, R-411, R-412. No site deploy and no clipfarm push. No speed target.

## Counts

- Closed rows audited: **26**.
- Clean, left as closed: **9** — R-385, R-390, R-391, R-392, R-402, R-405, R-407, R-409, R-419.
- Fixed and kept closed: **8** — R-386, R-387, R-388, R-389, R-401, R-404, R-413, R-416. Each now names the exact test path(s) and the run result.
- Reopened with a one-line reason: **3** — R-408, R-414, R-417.
- Untouched because protected or Hosanna claimed: **6** — R-399, R-400, R-403, R-410, R-411, R-412. Four have passing node tests (R-399, R-400, R-410, R-412); two have gaps reported below (R-403, R-411).

## Row results

| Row | Outcome | Commit exists | Exact test path(s) and current result |
|---|---|---|---|
| R-385 | clean | engine `53a3620e` | `scripts/test-whisper-worker-media.mjs`: 4/4 pass |
| R-386 | fixed | site `3530b9dd`, engine `d24d60f3` | site `scripts/test-llm.mjs`: 83/83; site `scripts/test-telegram-webhook.mjs`: 63/63; engine `scripts/test-bot.mjs`: 30/30 |
| R-387 | fixed | site `baf06896`, engine `2c39f1a4` | site `scripts/test-llm.mjs`: 83/83; site `scripts/test-telegram-webhook.mjs`: 63/63; engine `scripts/test-bot.mjs`: 30/30. Old proof notes the Rust prompt test was written but not run with cargo. |
| R-388 | fixed | site `fcb80839` | site `scripts/test-llm.mjs`: 83/83 |
| R-389 | fixed | engine `d24d60f3`, site `3530b9dd` | engine `scripts/test-ava-lessons-verified.mjs`: 7/7; engine `scripts/test-bot.mjs`: 30/30; site `scripts/test-llm.mjs`: 83/83. Old proof notes Rust cargo tests were written but not run. |
| R-390 | clean | engine `7252dda1` | site `scripts/test-telegram-webhook.mjs`: 63/63; engine `scripts/test-work-receipt.mjs`: 12/12 |
| R-391 | clean | engine `738d3afc` | `scripts/test-video-job-store.mjs`: 3/3 pass |
| R-392 | clean | engine `b3b4a251` | `scripts/test-whisper-doctor.mjs`: 3/3; `scripts/test-whisper-worker-media.mjs`: 4/4 |
| R-399 | untouched (Hosanna) | engine `d206224f` | `scripts/test-bot-task.mjs`: 34/34 pass; not edited |
| R-400 | untouched (Hosanna) | engine `dcdd66bf` | `scripts/test-absorb-youtube-research.mjs`: 20/20 pass; not edited |
| R-401 | fixed | engine `a255a10e` | `scripts/test-video-brief.mjs`: 20/20; `scripts/test-video-edit.mjs`: 30/30; `scripts/test-edl.mjs`: 10/10; `scripts/test-video-job-store.mjs`: 3/3 |
| R-402 | clean | engine `97b77983` | `scripts/test-reminder-dates.mjs`: 4/4; `scripts/test-ava-autonomy.mjs`: 68/68; `scripts/test-ava-parity-2-watch-schedule.mjs`: 4/4 |
| R-403 | untouched (Hosanna), gap | engine `9e114a4c` | `scripts/test-engine-sweep.mjs`: 7 tests, 6 pass, 1 skipped, 0 fail. Named `scripts/test-wasm-boot.mjs` is missing. Not edited. |
| R-404 | fixed | engine `d401882c` | `scripts/test-datasource-gate.mjs`: 3/3; `node scripts/check-avante.mjs`: exit 0 |
| R-405 | clean | engine `7252dda1` | site `scripts/test-brand-marks.mjs`: 7/7; `scripts/test-home-sections.mjs`: 12/12; `scripts/test-case-chapters.mjs`: 10/10; `scripts/test-llm.mjs`: 83/83 |
| R-407 | clean | engine `7252dda1` | site `scripts/test-llm.mjs`: 83/83 |
| R-408 | **reopened** | engine `654e57bb` | No node test path named. Proof is the Rust CI `rust-tests` job plus `apps/ava-desktop/LOOPBACK-INVARIANT.md`; Rust loopback tests need cargo/rustc, which are absent. Needs proof. |
| R-409 | clean | engine `7252dda1` | site `scripts/test-push-rebased.mjs`: 4/4 |
| R-410 | untouched (protected, Hosanna) | engine `19c436c1` | `scripts/test-ava-video-draft.mjs`: 3/3; `scripts/test-video-brief.mjs`: 20/20. Not edited. |
| R-411 | untouched (protected, Hosanna), gap | engine `af172d77` | `scripts/test-edl.mjs`: 10/10; `scripts/test-video-source-bound.mjs`: 3/3; `scripts/test-video-brief.mjs`: 20/20; `scripts/test-video-edit.mjs`: 30/30. `scripts/test-video-source-native.mjs` fails because ffmpeg and a built `R411_CLIPFARM_BIN` are missing. Not edited. |
| R-412 | untouched (protected, Hosanna) | engine `16f70a21` | `scripts/test-video-brief.mjs`: 20/20 pass; not edited |
| R-413 | fixed | engine `11510e9a` | `scripts/test-dequal.mjs`: 4/4 pass |
| R-414 | **reopened** | engine `11510e9a` | No test file named. Silero rejection is recorded in `docs/roadmap.md` and the ledger only, with no code vendored. Needs a small engine-side proof or a real test path. |
| R-416 | fixed | engine `969e5c39` | `scripts/test-nanoid.mjs`: 4/4 pass |
| R-417 | **reopened** | engine `969e5c39` | No test file named. SteerTTS rejection is recorded in `docs/roadmap.md` and the ledger only, with no code vendored. Needs a small engine-side proof or a real test path. |
| R-419 | clean | engine `7252dda1` | engine `scripts/test-ava-lessons-verified.mjs`: 7/7; site `scripts/test-ava-local-lesson.mjs`: 2/2 |

## Notes

- Site tests ran at current site main `21ba69c0`; all named site tests passed.
- R-403 names a missing test file and belongs to Hosanna, so it was not edited. R-411 is protected and its native test is blocked by missing ffmpeg/built Clipfarm binary; it was not edited.
- R-408, R-414 and R-417 were set back to `[ ]` with the reasons above. No code behaviour was changed to make the audit pass.
- No speed target; no speed claim.
