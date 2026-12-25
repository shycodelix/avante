# Pass 54 proof audit — site proofs and red tests

Date: 2026-12-24 (Manila). Scope: six rows reopened by the Pass 53 audit (R-421, R-419, R-390, R-407, R-405, R-409) and the two red environment tests (`scripts/test-parts.mjs`, `scripts/test-video-source-native.mjs`).

No protected row was edited: R-427, R-411, R-412, R-422, R-423, R-410, R-425, R-430. No site deploy and no clipfarm push. No speed target.

## Site proof read

Read `https://github.com/shycodelix/shycodelix-site` at main commit `031489361ca4415ed97f9e75c39b88fcf1b0e932` in a separate clone. Installed dependencies from its lockfile with `npm ci --ignore-scripts`. Ran the named tests with `node --test` from that repo root. No site code was copied into this repo.

| Row | Repo | Exact test path | Result at site main `0314893` |
|---|---|---|---|
| R-421 | `shycodelix/shycodelix-site` | `scripts/test-ava-receipt-safety.mjs` | 2 tests, 2 pass, 0 fail, exit 0 |
| R-419 | `shycodelix/shycodelix-site` | `scripts/test-ava-local-lesson.mjs` | 2 tests, 2 pass, 0 fail, exit 0 |
| R-390 | `shycodelix/shycodelix-site` | `scripts/test-telegram-webhook.mjs` | 63 tests, 63 pass, 0 fail, exit 0 |
| R-407 | `shycodelix/shycodelix-site` | `scripts/test-llm.mjs` | 83 tests, 83 pass, 0 fail, exit 0 |
| R-405 | `shycodelix/shycodelix-site` | `scripts/test-brand-marks.mjs`, `scripts/test-home-sections.mjs`, `scripts/test-case-chapters.mjs`, `scripts/test-llm.mjs` | 7/7, 12/12, 10/10, 83/83 pass, exit 0 |
| R-409 | `shycodelix/shycodelix-site` | `scripts/test-push-rebased.mjs` | 4 tests, 4 pass, 0 fail, exit 0 |

All six test files exist and pass. Each row now names the site repo and its exact test paths so anyone can run the proof in that repo. R-421 and R-419 keep the corrected engine merge SHAs from the Pass 53 audit.

## The two red tests

### `scripts/test-parts.mjs` — missing tool, no golden drift

`node scripts/test-parts.mjs sdk` fails because `cargo` is absent. `smoke:sdk` reports 447 checks while `scripts/sdk-checks.golden.json` records 464. I ran `SMOKE_UPDATE=1 node scripts/smoke-sdk.mjs` and compared labels with the golden:

- missing: 17 labels, added: 0 labels.
- All 17 missing labels sit inside the two `if (!rust)` blocks in `scripts/smoke-sdk.mjs`: the Rust procgen parity block (12 labels) and the Rust media parity block (5 labels). Both blocks run `cargo run --quiet -p ... --example procgen_dump|media_dump`.
- Both Rust examples exist: `crates/avante-engine/examples/procgen_dump.rs` and `crates/avante-runtime/examples/media_dump.rs`.
- The current `scripts/sdk-checks.golden.json` is restored unchanged (git diff empty).

So the golden count 464 is correct for an environment with cargo; it is not drifting. `SMOKE_UPDATE=1` would wrongly lower it to 447 without cargo, so I did not keep that update. This red test is only a missing cargo tool. No code or golden fix is needed.

### `scripts/test-video-source-native.mjs` — missing tools

Fails with `required native Clipfarm binary must be built`. It needs `ffmpeg`, `ffprobe`, and a built Clipfarm binary at `R411_CLIPFARM_BIN`. None is installed in this sandbox. This red test is only missing tools. The row stays protected (R-411); no code change.

## Result

None of the six rows now needs proof. Both red tests are missing-tool failures, not code defects. No speed target; no speed claim.
