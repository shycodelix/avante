# Invariants and how each is proved

The four invariants named by the brief, each with the test or check that
would fail if it stopped holding.

## 1. A clean machine installs and opens the app with zero manual steps

- **Property / unit tests** (`crates/ava-core/src/bundle.rs`,
  `crates/ava-engine-sidecar/tests/protocol.rs`): the sidecar answers `ping`
  and `caps` with an empty `PATH`; `doctor` on an empty resources folder fails
  naming every missing runtime; every required key is present in
  `bundle::requirements` for linux, macos and windows.
- **Clean-machine smoke** (`scripts/smoke-linux-container.sh` in a fresh
  `ubuntu:24.04` container; `scripts/smoke-macos.sh`; `scripts/smoke-windows.sh`):
  download/copy the one installer, install it, launch the app with
  `--smoke-chat "..."` (which runs `--doctor` first and sends the message
  through the same composer path as the Send button), and fail unless the
  window opens and the message/reply are in the journal. No Node, Python,
  ffmpeg or WebView is installed beforehand.

## 2. Every runtime dependency is inside the installer

- `stage.sh` / `stage.ps1` copy the sidecar, ffmpeg, llama-server (+ its
  shared libs), CPython, FCC source/site-packages, TLS roots, fonts, notices
  and write `bundle.manifest.json` (sha256 + bytes for every file).
- **Property test** (`bundle.rs`): `every_platform_requires_the_same_kinds_of_runtime`;
  `a_complete_bundle_passes_and_each_missing_runtime_fails_by_name` removes
  each requirement in turn and requires `verify_bundle` to name it;
  `a_corrupted_file_fails_its_sha_and_a_wrong_size_fails_its_size`.
- **Runtime `--doctor`**: resolves every tool under the resources root only
  (no PATH lookup), runs the sidecar, ffmpeg, llama-server, bundled CPython and
  the FCC imports from bundled packages, counts TLS roots, and verifies the
  manifest sha256s. `--smoke-chat` refuses to launch unless doctor passes.
- **CI smoke Linux** also boots the bundled FCC router with its bundled CPython
  and requires `/health` to answer `healthy`.

## 3. The app starts and stays usable offline

- **Property / unit tests** (`chat.rs`, `apps.rs`, `watchers.rs`, `memory.rs`):
  a message with no transport saves both turns and answers honestly;
  a forgotten fact never reaches the prompt; watchers fire and wake the thread
  on a pure clock; the app writes only under `UserPaths`.
- **Smoke runs offline**: all three smoke scripts set `AVA_OFFLINE=1` and pass
  `--smoke-chat`; the successful run requires the user turn on disk, an Ava
  reply turn, a live engine sidecar and doctor passing with no network model
  call. The Linux container has no Node/Python/ffmpeg installed.

## 4. No file is written outside the install folder and the user data folder

- `UserPaths` is the only writer in `ava-core`; `safe_relative` refuses
  absolute paths and `..` (proptest in `paths.rs`), and `ensure` creates only
  folders under the root.
- `all_writes_stay_inside_the_user_data_folder` (chat.rs) and
  `ensure_creates_only_under_the_root` (paths.rs) walk the temp parent after a
  normal chatter/memory/compact run and fail on any file outside the root.
- Child processes get `HOME`/`USERPROFILE` inside the data folder, `TMPDIR`/
  `TEMP` inside the data folder, and `XDG_*` inside the data folder, so FCC's
  `~/.fcc`, Python bytecode/tmp and llama-server caches never touch the real
  home. `PYTHONDONTWRITEBYTECODE=1` stops bytecode writes into the install.
- **Smoke Linux** snapshots `/home/tester` before and after the app run and
  fails if any new path appears outside `/home/tester/.avante/desktop` (its
  parent `/home/tester/.avante` is allowed because it holds the data folder);
  the macOS/Windows smoke checks the same for `~/.avante/desktop`.
- The sign-in and model key files are written with mode 0600 on Unix and their
  values are never shown, logged or sent to FCC for APINEX
  (`apps.rs`, `process.rs` tests).

## Motion stays on everywhere

`scripts/check-motion-always-on.sh` (run in `rust-tests`) fails if any file in
`crates/` or `packaging/` introduces a reduced-motion branch or switch, and
requires the motion token use in the UI. `theme.rs` tests pin the four
durations and three staggers from `packages/avante-engine/src/design/tokens.js`.

## Rule 3: bugs fixed in this pass

| Bug found while building | Fix | Regression test |
| --- | --- | --- |
| `asset_for_platform` lacked a named lifetime (E0106, first CI run) | `<'a> release: &'a Release` → `Option<&'a ReleaseAsset>` | compiles and `each_platform_picks_its_own_installer` drives it |
| `ChatEngine::send` marked a transport failure as `used_model: true` (the first draft's boolean expression) | explicit `used_model` flag set only on a non-empty model reply | `a_transport_reply_is_recorded_and_a_failure_keeps_the_turn` fails before the fix (`reply.used_model` false) |
| app secret store wrote a bare map while the repository's store wraps `{version, apps}` | `load_connected` reads both, `write_connected` writes the wrapper | `a_connected_store_round_trips...`; token round-trip and 0600 mode |
| `prepare_chat_call` needed `baseUrlEnv` from `registry/fcc.json` but the struct dropped it | added `base_url_env` to `Apinex`, mirrored the parked APINEX lane (`apinex.enabled: false` + `APINEX_ENABLED=1`) in the guard | `the_chat_call_for_a_parked_apinex_route_is_refused_and_a_keyed_fcc_route_builds_a_local_call` |
| model picker showed parked APINEX routes as if usable | `picker_rows` filters through `route_guard`, and `route_guard_with` proves the parked refusal without touching process env | `apinex_refuses_a_paid_or_unknown_model_before_a_request`, `the_picker_has_a_hint_on_every_row_and_keeps_free_only` |
| `thread::summarize` split on `?` before testing `ends_with('?')`, so open questions were dropped from every fold summary | `split_inclusive` + trim the delimiter, keeping the question mark on the open-question entry | `a_fold_is_idempotent_and_keeps_every_original_turn` fails before the fix (`lines[0]` had no friday) and passes after |
| `thread::recent_turns` read entries after the latest fold, which is empty in an append-only journal (the fold is written after the turns it summarises), so `prompt_lines` lost the last 12 turns after compaction | take the last `limit` turns from the whole journal | the same fold test checks the turn-11 sha is still in `prompt_lines` after folding; fails before, passes after |
