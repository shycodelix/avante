# Ava desktop (apps/ava-desktop)

A native desktop app for Ava on Windows, macOS and Linux, shipped as one
installer per platform with every runtime inside it. Free and open source only.

- **UI**: pure Rust with egui/eframe 0.33 — no WebView, no WebKitGTK, no
  WebView2 installer. Warm paper, dark ink, one mint signal, DM Sans + Silkscreen
  (OFL), the Desktop OS tokens, corner labels and motion that stays on. Windows
  draws through Direct3D 12 (wgpu, with the WARP software adapter), Linux and
  macOS through OpenGL (glow).
- **Screens**: Chat (one endless thread with memory), Export cut, Sessions, Bots, Models
  (picker with use hints, modes and effort, free-only route guard), Watchers &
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

## Chat composer

**Enter** sends when the composer has focus; **Shift+Enter** adds a line.
The Send button remains available, and an active reply or rejected journal
write retains the next draft. Pasted briefs preserve paragraphs, bullets and
code; CRLF/CR becomes LF and one accepted user turn is one escaped JSONL
record, readable by the existing JS history reader. Historical multiline turns
are quoted as one JSON record in prompts without changing the saved text or
current model request. Local slash commands still require one line. A saved turn is not
resubmitted on model failure. The native workspace tests use actual synthetic
egui events and a local mock transport, not a physical keyboard or real model.

## Chat with your local GGUF (no provider key)

Choose an existing local `.gguf` in **Bots → Local Model Runner** and start the
bundled llama-server. Choose **Local GGUF** under **Models → Modes**, then use
the regular Chat Send/Enter composer. Ava checks the app-owned localhost runner
before sending the prompt and labels a successful reply `[local GGUF]`.
Stopping the runner, loading/error states and empty replies keep the user turn
without falling back to remote FCC. `AVA_OFFLINE=1` disables remote FCC but
allows this explicit local route; offline installer smoke remains offline.
No models are downloaded. Real inference requires your own compatible GGUF.

Linux installer CI separately tests the normal Local GGUF composer through a
fixed, authenticated **mock** loopback in a network-none container. The
installed package's manifest and actual bundled llama-server version are
checked independently. The diagnostic uses a fresh fixture-only folder,
checks exact counted-request reuse and a stopped-runner refusal, and never
loads weights or changes a user's selected model. It does not establish
that real GGUF generation or a specific model works; the ordinary
journal-only `--smoke-chat` is a separate check.

R448 is an explicit real-inference proof, separate from the mock.
The proof branch alone stages the public Apache-2.0 SmolLM2-135M-Instruct
Q4_K_M test fixture (105454144 bytes; SHA-256
`bda484992f9655d22504b14e57985257fa6a86937c61f957cf99c10a3bcae169`),
[immutable upload](https://huggingface.co/lmstudio-community/SmolLM2-135M-Instruct-GGUF/commit/bc0c9750aafd6018c0bf14262d2e6a58017bf500).
The [conversion card](https://huggingface.co/lmstudio-community/SmolLM2-135M-Instruct-GGUF/blob/04f7f8a05a8e4bc208e88d11e8c9122be36c2f9b/README.md)
identifies the [original Apache-2.0 trained model](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/blob/12fd25f77366fa6b3b4b768ec3050bf629380bac/README.md)
and bartowski quantization using llama.cpp b3991. No model is included in the
installer, repo or CI artifacts; ordinary CI cannot acquire it. The isolated
network-none diagnostic mounts the exact verified fixture read-only and starts
the bundled runner via the ordinary Bots controller; it never downloads a model.
This is a local transport/generation proof only, not a quality benchmark or
recommendation to use the small model as a production assistant.

## Export one local cut (Linux tested)

Open **Export cut**. Drop a local H.264/AAC MP4 or paste its absolute path.
Set In and Out in source seconds (up to three decimal places). Use **Add cut**
to define another range. Select the cut, adjust both bounds and choose a
new file name. **Export MP4** freezes that selection and center-crops to 9:16.
The desktop chat command `/help export cut` only shows these instructions.

One worker uses the bundled FFmpeg. Completed means both streams decoded
through the requested duration (100 ms timing tolerance) and the exact file
was published under the Ava data folder in `exports/`. Publication requires
hard-link support. Existing files are never replaced. Cancel stops the job.
After an interruption, start a new export to discard abandoned staging files.

The Linux installer CI also runs the explicit `--smoke-export cancel` and
`--smoke-export complete` diagnostic in a separate offline container using a
fresh `export-smoke` data folder and a small colored, silent MP4 fixture. It
uses the real cut controls and selected export worker, then independently decodes
the result with installed FFmpeg. It checks cancellation and restart, the inner
source interval, both track lengths, unchanged source, and refused path escape
and overwrite. This diagnostic is not a general media command or a release.
The app does not resume or publish interrupted jobs automatically.

The Linux CI artifact also contains the exact FFmpeg installed-binary receipt.
The [publication gate](docs/BUILD.md#ffmpeg-publication-hold-linux-x86_64) keeps
public distribution on hold pending matching source/build details, independently
of the passing functional export smoke.

To run the native media tests offline with the staged Linux resources,
set `AVA_RESOURCE_DIR` to the absolute folder containing `bin/ffmpeg` and run
`cargo test --offline -p ava-desktop -- --include-ignored --nocapture`.
