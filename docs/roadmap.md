# Roadmap

Progress for the work in this repository. Every commit and push updates this
file so Freebuff and Freemilk see the same state. The ledger in
`ROADMAP_LEDGER.md` holds the canonical R-number row for each pass.

## R-100 — Ava desktop app, everything bundled (in progress)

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

## Earlier passes

See `ROADMAP_LEDGER.md` for the full R-001 … R-099 record.
