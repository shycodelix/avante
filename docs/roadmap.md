# Roadmap

Progress for the work in this repository. Every commit and push updates this
file so Freebuff and Freemilk see the same state. The ledger in
`ROADMAP_LEDGER.md` holds the canonical R-number row for each pass.

## R-100 — Ava desktop app, everything bundled (in progress)

_Update 2026-12-16:_ core, sidecar, GUI, packaging scripts, CI matrix and
clean-machine smoke scripts are in the tree. The build now pins FCC to its
Python 3.12 managed runtime, mirrors the parked APINEX lane, fixes the Windows
Python prefix and macOS dylib signing, and the CI logs print compile errors
compactly so the next run can close any remaining failures. The f9a8af8 CI run
still shows one `ava-desktop` compile error (E0599); the workflow now captures
the workspace test/build error lines before exiting so the next run names it.
The next commit fixes the ava-core test borrows and the sidecar protocol test
join, and runs the release build check even when tests fail so its error lines
are printed last. The following fix derives Serialize on the bundle manifest
(for the manifest round-trip test), removes the remaining temporary borrows in
the memory tests, clears warnings and makes CI capture cargo output without
colour. The next fix names the toast text as String (the one ava-desktop
E0599) and uses explicit format arguments inside prop_assert (the remaining six
ava-core test errors); the Linux build job runs on ubuntu-24.04 so its glibc
matches the clean smoke container. The next fix binds the formatted strings
before prop_assert (proptest's macro rewrites format strings), makes the
smoke first-frame timing start after the doctor preflight, adds mkdir guards
before staging copies, normalises the Windows smoke data path, and keeps smoke
scripts from exiting early on an empty grep. The Windows packaging script now
resolves makensis with one explicit path variable (the first Windows stage
passed at 299.8 MB; the Linux .deb built at 98,935,356 bytes and the Windows
installer at 72,709,653 bytes). The clean-container smoke installed the .deb in
2,938 ms and passed sidecar/ffmpeg/CPython/FCC-import/cert checks; it stopped at
llama-server missing libllama-common.so.1, so stage.sh now copies every
lib*.so* / *.dylib from the whole llama archive (dereferencing symlinks) and
stage.ps1 copies every DLL from the llama zip. The thread fold summary now
keeps open questions (split_inclusive), the memory test counts its three fact
records, and the process layout test creates its certs folder. The Windows
smoke installed the NSIS exe in 25,192 ms and doctor passed 20 checks, then the
window hit `egui_glow requires opengl 2.0+` on the runner's basic display
adapter; Windows is now built with the `wgpu-render` feature (eframe/wgpu,
Direct3D 12 with WARP fallback) while Linux and macOS keep glow. Measured
numbers and proof rows are pending a green CI run. The thread fold test checked
for a sha from a turn that is kept in the recent window (turn 11, not in the
folded first eight); it now checks the folded open question and decision on
lines[0] and the sha on the recent turn lines. The Linux smoke now passes
doctor (20 checks) and boots the bundled FCC router in 3,057 ms; it failed on
winit because the bare container lacked libXcursor/libXrandr/libXi and
libxkbcommon-x11, which are now declared in the .deb Depends (plus libxcb1,
libxext6, libxrender1, libxfixes3, libxinerama1). The outside-write filter also
allows the parent ~/.avante folder that holds the user data folder. macOS
smoke passed on c301818 (install 20,000 ms, first frame 1,403 ms, launch to
reply 19,000 ms, 20 doctor checks, offline reply on disk, outside writes 0) and
its .dmg was 205,663,145 bytes; the dmg now tries ULMO (LZMA) before UDZO and
sanitize_python prunes the unused FCC desktop tray packages (Pillow, pystray,
pyobjc). Windows wgpu needs an explicit wgpu dependency backend: added
wgpu = 27.0.1 with dx12+wgsl under the wgpu-render feature. thread::recent_turns
now reads the last turns from the whole journal (folds are appended after the
turns they summarise), and the append proptest excludes all-space strings.
Measured numbers and proof rows are pending a green CI run.

Goal: a native Rust desktop app for Ava on Windows, macOS and Linux, shipped as
one installer per platform with every runtime dependency inside it. After
installing, the app opens and works offline; no Node, Python, ffmpeg, WebView,
model runtime or script runtime is installed by hand. Free and open source only.

- [ ] **R-100.1 — Rust app and screens** (`apps/ava-desktop/`): pure Rust UI
  (egui/eframe, no WebView dependency), chat with Ava as one endless thread with
  memory, sessions and bots tabs, model picker with use hints, watchers and
  schedules, connected apps, settings; tray icon, global hotkey, notifications
  and auto-update. Same design tokens, corner labels and motion as the Desktop
  OS; motion stays on everywhere.
- [ ] **R-100.2 — everything bundled**: Avante engine sidecar (Rust), Free
  Claude Code router with its own CPython runtime and site-packages, static
  ffmpeg, llama.cpp `llama-server` local model runner, a script runtime if used,
  TLS CA certificates and OFL fonts inside the installer. No first-run download.
- [ ] **R-100.3 — one-step install proof**: clean container/runner smoke test
  per platform (download/install, launch, send one chat message), with installer
  size, install time and first-launch time printed before and after. CI matrix
  for Linux, Windows and macOS; Windows installer ships the WebView2-free pure
  Rust UI, Linux .deb carries no WebKitGTK dependency.
- [ ] **R-100.4 — property tests, docs and patch set**: property tests for the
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

## Earlier passes

See `ROADMAP_LEDGER.md` for the full R-001 … R-099 record.
