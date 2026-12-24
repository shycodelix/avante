# Pass 59 closeout — 2026-12-24 (Manila 2026-12-25 00:10 run)

Base: engine `70e95b983` claim commit; code commit `0721d7b3b51b1f2602d89a77adb1c9e56bff1451`.
Site commit for R-462: `32dba1b4bd699265ca183c4dc18ec21a1e66d711` (`shycodelix/shycodelix-site` main).
No speed target and no speed claim. No clipfarm push. Protected Hosanna rows and open rows R-438, R-439, R-445, R-448, R-459, R-460, R-461, R-463 were not touched.

## STEP 1 — Close open rows with real checks

- **R-415 (dequal).** `node --test scripts/test-dequal.mjs` exit 0, 4/4 pass. Registry `vendor/dequal` (18 files, 32,180 bytes, MIT), licence and notice checks pass; whole tree and provenance hashes match disk.
- **R-418 (nanoid).** `node --test scripts/test-nanoid.mjs` exit 0, 4/4 pass. Registry `vendor/nanoid` (47 files, 229,348 bytes, MIT), licence and notice checks pass; whole tree and provenance hashes match disk.
- **R-420 (pstack verification map).** `node --test scripts/test-ava-selfcheck-entry.mjs` exit 0, 3/3 pass. Actual `bot-task.mjs selfcheck` pass/fail/path-refusal/disallow receipts and local `ava-ask` retrieval match `docs/AVA-SELF-CHECK-VERIFICATION.md`; the row was open only because the older proof lacked the named test path. Existing roadmap record cites Engine PR #48 merge `09e1ee6d`.
- **Left open, no fake pass:** R-408 needs `cargo`/`rustc` to run the Rust loopback test; both are absent here. Protected pin rows R-286, R-295, R-304, R-313, R-356, R-364, R-372, R-380 and R-347 stay open until the site production pin series settles. R-384 needs the installed native Linux export path and cargo. R-424 still waits on live site marker verification after its last recorded rate-limit window.

No new audit row was queued by the tracker for an older closed block; the existing open rows above were settled directly.

## STEP 2 — Absorb normalize-newline (R-467)

- **Source:** `https://github.com/sindresorhus/normalize-newline`, version 5.0.0, MIT, branch `main`, commit `407b4a94a1aa2f62c39ea3df15620c6063c39cc2`.
- **Licence sha256:** `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`.
- **Vendored:** whole tree in `vendor/normalize-newline` plus `AVANTE-PROVENANCE.md`: 13 files, 7,117 bytes. It stays outside Avante's MIT files.
- **Adapter:** `packages/avante-engine-sdk/src/normalize-newline.js` (+9 lines).
- **Call sites:** `ava-index.js`, `feeds.js`, `lessons.js`, `recall.js` (adapter +14/−10 lines in the four files). Four raw `.replace(/\r\n/g, "\n")` chains are gone. No other files changed for the absorb.
- **Invariant:** for every text input, the adapter equals the old CRLF replace (`\r\n` to `\n`); lone `\r`, plain LF, Unicode and empty text stay unchanged; `Uint8Array` input also normalizes CRLF bytes. Proved by `scripts/test-normalize-newline.mjs` (3 tests): provenance hashes, 69 string/byte property samples, and call-site import/no-raw-pattern checks plus `parseJournal` CRLF parsing.
- **Fail-before / pass-after:** restoring the four old call-site files makes the test exit 1 with 2 pass and 1 fail; after restore it exits 0 with 3/3 pass. The adapter lives in a new module, so the first failing check is the call-site wiring; the old behavior was not a bug, so this is an equivalence property, not a bug-fix test.
- **Registry and notices:** registry now 96 repos (84 whole-tree, 12 component); licences and notices now 144 entries. `check-absorb`, `check-licences`, `check-vendor-provenance`, `notices --check` and `build-embedded --check` pass. Absorb regression tests 78/78 pass.
- **Lines:** full code commit `0721d7b3b` is 40 files, +480/−40 including the whole vendor tree and generated files. Own SDK source is +23/−10 plus the 9-line adapter; cannot be halved further without losing whole-tree provenance or one of the four real call sites.

## STEP 3 — Ava and engine work

- **Local model lane (verified):** `modelPickerRows` use hints, `machineSelector` chips and `fullAccessSwitch` are present in `ava-desktop.js` and wired into the desktop preview HTML controls (`#model-picker`, `#machine-chips`, `#full-access`). `node --test scripts/test-ava-local.mjs scripts/test-ava-hermes-pass.mjs` exit 0, 31/31 pass. No new code was needed; the preview is not a live desktop launch.
- **Hosted job dispatch:** R-460 and R-461 were already completed by Hosanna and remain untouched; no hosted dispatch code was changed.
- **R-462 Kanda input ownership (site `32dba1b4b`):** new `lib/penthouse/input-ownership.js` tracks namespaced physical sources (`keyboard:KeyW`, `pointer:<id>`, `control:<action>`). `Penthouse.js`, `RainWalk.js` and `PracticeDrive.js` derive one boolean per action from the ownership map; blur, hidden, modal handoff and Studio PC/Room 07 clear it. Invariant: an action stays active until its last physical source releases; alias keys, both Shifts and pointer cancellation never clear another held source; opposite axes stay independent. `scripts/test-kanda-input-ownership.mjs` fails before (3 pass, 1 fail) and passes after 4/4. Site focused tests (`ownership`, `practice-drive`, `penthouse`, `rain-look`, `kanda-dressing`) 61/61 pass; eslint on changed files exit 0; `check:motion` clean; `scripts/test.mjs` registers the new test. Site diff: 6 files, +174/−47; new helper 33 lines, test 92 lines; cannot be halved without losing per-source ownership. **Actual 390/1440 browser play, touch cancellation and map fallback were not run in this sandbox; the visual/UI behavior is unverified.** No speed target.
- **Motion:** no CSS or motion preference rule changed; both sites keep motion on every part. `check:motion` clean.

## STEP 4 — Consumer pins and drift

Site deploy is live again: `https://shycodelix.vercel.app/build.json` returned 200 for site `32dba1b4b`, builtAt `2026-12-24T16:53:58.814Z`, engine `603aebcfc`; the Vercel status on `32dba1b4b` is success. The site is not rate limited at this check. Esports remote main is `33b56a3d` with lock `5e8fdd12d`.

Engine checks are run before the final push. The consumer pins move to the final engine head after green CI and the drift check is run then; exact pin commits and drift output are reported at the end of the run. No site deploy and no clipfarm push were made in this pass; site code was pushed for R-462 only.
