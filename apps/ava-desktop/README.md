# Ava desktop (apps/ava-desktop)

A native desktop app for Ava on Windows, macOS and Linux, shipped as one
installer per platform with every runtime inside it. Free and open source only.

- **UI**: pure Rust with egui/eframe 0.33 — no WebView, no WebKitGTK, no
  WebView2 installer. Warm paper, dark ink, one mint signal, DM Sans + Silkscreen
  (OFL), the Desktop OS tokens, corner labels and motion that stays on. Windows
  draws through Direct3D 12 (wgpu, with the WARP software adapter), Linux and
  macOS through OpenGL (glow).
- **Screens**: Chat (one endless thread with memory), Sessions, Bots, Models
  (picker with use hints, modes and effort, APINEX free-only guard), Watchers &
  schedules, Connected apps, Settings.
- **Desktop shell**: tray icon (pure-Rust KSNI on Linux, native on Windows and
  macOS), global hotkey (`Ctrl+Shift+Space`), desktop notifications, background
  auto-update download with bundled CA roots.
- **Bundled**: Avante engine sidecar (Rust), Free Claude Code router with its
  own CPython 3.12 + site-packages (AGPL, separate process), static ffmpeg,
  llama.cpp `llama-server`, TLS CA roots, fonts. No first-run download.
- **Offline**: chat turns, memory notes and offline recall, sessions, watchers,
  connected-apps registry and settings work with no network and no model key.
  Model lanes connect when online.

Docs: [BUILD.md](docs/BUILD.md) — how to build each installer;
[INSIDE.md](docs/INSIDE.md) — what is inside it;
[INVARIANTS.md](docs/INVARIANTS.md) — the four invariants and their proofs;
[PROOF.md](docs/PROOF.md) — measured clean-machine results.

Quick check:

```sh
cargo test --workspace            # from apps/ava-desktop
bash scripts/check-motion-always-on.sh
```

Command-line modes of the app binary itself: `--doctor` prints a JSON report of
every bundled runtime and exits non-zero on any problem; `--smoke-chat TEXT`
runs doctor, opens the window, sends one message through the composer path,
prints `smoke: ok ...` and exits.
