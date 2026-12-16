# ava-desktop/0001 — the Ava desktop app in Rust, one installer per platform with every runtime bundled

Base SHA: `f3d7274ef4648e36807015ae42ea567f72f224b3` (`f3d7274`, the master head
before this pass opened its roadmap row and ledger entry).
Code head: `8d30311f3334dde08bf052e85b65b40b90d362bd` (`8d30311`).
Published on `shycodelix/avante` `master`; the proof/docs commit follows the
code head. The pass is published as this patch set (README + base sha); apply
from a clean checkout at the base SHA with the repository's git history:

```sh
git fetch origin 8d30311f3334dde08bf052e85b65b40b90d362bd
git diff --binary f3d7274ef4648e36807015ae42ea567f72f224b3 8d30311f3334dde08bf052e85b65b40b90d362bd -- \
  apps/ava-desktop .github/workflows/ava-desktop.yml docs/roadmap.md ROADMAP_LEDGER.md | git apply
```

or check out the exact tree with `git checkout 8d30311 -- <same paths>`.
`--binary` keeps the two OFL font files (`assets/fonts/*.ttf`) intact; the
README of the patch set lists every file.

The pass adds one native desktop application for Ava on Linux, macOS and
Windows in `apps/ava-desktop/`, built as a single self-contained installer per
platform. There is no webview and no separate runtime to install: the UI is
pure Rust (egui/eframe 0.33), the Avante engine sidecar is a Rust binary, the
Free Claude Code router runs as its own process on its own bundled CPython
3.12, and static ffmpeg, llama.cpp `llama-server`, TLS roots, fonts, icons and
licences travel inside the installer. No model weights are bundled; offline
chat, memory, sessions, watchers, connected apps and settings work with no
model.

The patch changes `57` files, adds `12,105` lines and removes `0` against the
base at `8d30311` (the pass is new files plus the ledger row; the proof/docs
commit moves a few lines inside those new files).

## Measured numbers (code head `8d30311`, run `49645212796`)

- Installers: Linux `.deb` 99,354,978 bytes (94.8 MiB); Windows NSIS `.exe`
  69,565,560 bytes (66.3 MiB); macOS `.dmg` 205,663,145 bytes (196.1 MiB) at
  `c301818` (final ULMO/prune mac packaging build queued on the constrained
  macOS runner).
- Clean-machine smoke: Linux clean `ubuntu:24.04` container install 4,430 ms,
  first frame 67 ms, launch→reply 1,774 ms, 20 doctor checks, 11 data files,
  0 outside writes, bundled FCC boot 2,773 ms; Windows install 22,554 ms,
  first frame 261 ms, launch→reply 2,764 ms, 20 doctor checks, 1 data file,
  0 outside writes; macOS install 20,000 ms (1 s timer), first frame 1,403 ms,
  launch→reply 19,000 ms (1 s timer), 20 doctor checks, 1 data file, 0 outside
  writes.
- Tests: `cargo test --workspace` 55/55 pass (48 ava-core, 3 sidecar protocol,
  4 app); release build check and motion gate pass.

## Files by part

- **Rust workspace** (`apps/ava-desktop/Cargo.toml`, `crates/`):
  - `ava-core`: paths (the only writer, always under the user data folder),
    append-only thread journal with folds, append-only memory facts with
    offline search, watchers and schedules, connected apps registry and
    secret redaction, model policy and FCC config with the OLD_LANE free-only
    guard and parked lane, bundle requirements and manifest verification,
    release asset selection, Desktop OS theme tokens.
  - `ava-engine-sidecar`: one Rust binary linking `avante-engine` and
    `ava-core`; JSON commands `ping`, `caps`, `doctor`, `serve`, `chat`,
    `remember`, `notes` with no runtime dependency.
  - `ava-desktop`: pure Rust egui/eframe window with Chat, Sessions, Bots,
    Models, Watchers, Apps and Settings screens; tray icon (KSNI on Linux,
    native elsewhere), global hotkey `Ctrl+Shift+Space`, notifications,
    auto-update with bundled CA roots, child-process environment that keeps
    every write inside the user data folder. Windows builds use `wgpu`
    (Direct3D 12 with the WARP software adapter) through the optional
    `wgpu-render` feature; Linux and macOS use `glow` (OpenGL).
- **Bundling** (`scripts/stage.sh`, `scripts/stage.ps1`,
  `scripts/sanitize_python.py`, `scripts/write_manifest.py`): pinned
  sha256-checked downloads of ffmpeg-static b6.1.1 and llama.cpp b12977; uv
  installs managed CPython 3.12 and syncs the frozen FCC lockfile; every
  `lib*.so*` / `*.dylib` from the llama archive and every DLL on Windows is
  copied; unused stdlib tests and the FCC desktop tray extra (Pillow, pystray,
  pyobjc) are pruned; `bundle.manifest.json` records every file's size and
  sha256.
- **Packaging** (`scripts/package-*.sh|ps1`, `packaging/`): Linux `.deb` with
  the X11/GL/Wayland runtime library Depends, macOS `.app` bundle in a ULMO
  (UDZO fallback) `.dmg` with ad-hoc signing, Windows per-user NSIS install
  under `%LOCALAPPDATA%\Ava Desktop`.
- **Proof** (`.github/workflows/ava-desktop.yml`, `scripts/smoke-*.sh`): CI
  matrix for Rust tests and release builds plus per-platform clean-install
  smoke jobs; the Linux smoke runs in a fresh `ubuntu:24.04` Docker container
  with no Node, Python or ffmpeg present.
- **Tests and docs** (`crates/ava-core/src/*.rs`, `crates/*/tests/`,
  `apps/ava-desktop/docs/`): property tests for the four invariants,
  `docs/BUILD.md`, `docs/INSIDE.md`, `docs/INVARIANTS.md`, `docs/PROOF.md`,
  `README.md`, `THIRD_PARTY_NOTICES.md`, or the OFL fonts and licences.

## Invariants and proofs

1. **A clean machine installs and opens the app with zero manual steps.**
   Every smoke job gives the installer alone to a machine/container with no
   Node, Python, ffmpeg or WebView, installs it in one command, launches
   `ava-desktop --smoke-chat "hello ..."`, and requires `doctor` plus the
   window, the user turn, Ava's reply and the on-disk journal.
2. **Every runtime dependency is inside the installer.** `bundle::requirements`
   and its tests require each runtime for all three operating systems;
   removing any one makes `verify_bundle` name it; `verify_manifest` checks
   every file's size and sha256; `--doctor` runs every bundled binary from the
   install folder with a restricted `PATH`; the Linux smoke also boots the
   bundled FCC router on its bundled CPython and requires `/health` healthy.
3. **The app starts and stays usable offline.** All smoke jobs run with
   `AVA_OFFLINE=1`; the reply comes from the journal path with no network or
   model key; unit tests cover offline chat, memory notes/offline recall,
   forgotten facts, watcher wakes and the UI tests run with no network.
4. **No file is written outside the install folder and the user data folder.**
   `UserPaths` is the only writer and refuses absolute/`..` paths (proptest);
   `all_writes_stay_inside_the_user_data_folder` and
   `ensure_creates_only_under_the_root` walk the parent folder; children get
   `HOME`/`TMPDIR`/`XDG_*` inside the data folder; the Linux smoke snapshots
   `/home/tester` before/after and requires 0 outside writes; macOS/Windows
   smoke check the same for `~/.avante`.

## Checks run

See `.github/workflows/ava-desktop.yml` on the code head:
`rust-tests`, `build-linux`, `build-macos`, `build-windows`, `smoke-linux`,
`smoke-macos`, `smoke-windows`. The measured results are in
`apps/ava-desktop/docs/PROOF.md` and in ledger row R-100.

Bugs found while building and their regression tests are listed in
`apps/ava-desktop/docs/INVARIANTS.md` (Rule 3 table), including the
`used_model` boolean, the app-secret store wrapper, the OLD_LANE parked guard,
the fold summary dropping open questions and `recent_turns` losing the kept
turns after a fold.

## Speed

There is no speed target for this pass and no before/after speed claim.
Installer sizes, install times, first-frame and launch-to-reply times are
recorded measurements, not speedups.

## Lines deleted

The pass is almost entirely new files. A few helpers and variables were
removed in follow-up commits (an unused `panel_frame` helper, unused warnings,
duplicated format arguments); the net diff against the base is `12,105` lines
added and `0` removed. It cannot be halved without dropping screens, bundled
runtimes, smoke checks or property tests.

## For Andy to decide

- **Installer signing.** All three installers are unsigned / ad-hoc signed
  (macOS ad-hoc signed; Windows and Linux unsigned). A real macOS Developer ID
  + notarisation and a Windows code-signing certificate need paid accounts;
  current builds show Gatekeeper/SmartScreen warnings on other machines.
- **Architectures.** CI builds Linux x86_64, Windows x86_64 and macOS arm64
  (the GitHub macOS runner is Apple Silicon). `stage.sh` carries pins for
  Intel macOS too, but no Intel macOS job runs in CI.
- **Model weights.** Not bundled. Local models use the bundled `llama-server`
  with a user-supplied `.gguf` path; cloud lanes use a user key stored with
  0600 permissions.
- **OLD_LANE.** Parked off by default (`old-lane.enabled: false`); enable with
  `OLD_LANE_ENABLED=1` and a key, still free/ model ids only.
- **Minimum platforms.** Windows 10 1809+ (Direct3D 12), macOS 11+, Ubuntu
  24.04 / glibc 2.34+ (the .deb declares its X11/GL/Wayland library
  dependencies so apt resolves them with the install command).
- **Linux install size.** The installer carries a full CPython + FCC
  environment (~99 MB .deb); if a smaller Linux installer matters, the FCC
  package set can be trimmed further at the cost of FCC features.
