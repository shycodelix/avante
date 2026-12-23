# What is inside the installer

One installer per platform carries every runtime. The user installs nothing
else: no Node, no separate Python, no ffmpeg, no WebView, no model runtime.

## Installed layout

| Platform | App binary | Resources root |
| --- | --- | --- |
| Linux `.deb` | `/usr/bin/ava-desktop` → `/usr/lib/ava-desktop/ava-desktop` | `/usr/lib/ava-desktop/resources/` |
| macOS `.dmg` | `Ava Desktop.app/Contents/MacOS/ava-desktop` | `Ava Desktop.app/Contents/Resources/` |
| Windows `.exe` | `%LOCALAPPDATA%\Ava Desktop\ava-desktop.exe` | `%LOCALAPPDATA%\Ava Desktop\resources\` |

The user data folder is `~/.avante/desktop` (or `$AVA_DATA_DIR` when set).
Everything the app writes on a normal run lands there — settings, the thread
journal, memory facts, watchers, secrets, logs, caches and downloaded updates.

## Resources

| Path | What it is | Licence |
| --- | --- | --- |
| `bin/ava-engine-sidecar` | Rust sidecar linking the repository's `avante-engine` and `ava-core`; speaks JSON on stdin/stdout (`serve`), answers `ping`, `caps`, `doctor`, `chat`, `remember`, `notes` | MIT |
| `bin/ffmpeg` | static ffmpeg build (eugeneware/ffmpeg-static b6.1.1) | GPL-3.0-or-later |
| `bin/llama-server` + libs | llama.cpp CPU server (b12977); weights are not shipped | MIT |
| `bin/whisper-cli` (Linux x86_64 only) | CPU-only offline caption runtime from pinned whisper.cpp `c331e9ca`; no weights | MIT |
| `fcc/python/` | CPython 3.12 runtime (python-build-standalone, no torch) | PSF-2.0 |
| `fcc/site-packages/` | the locked FCC Python packages from `vendor/free-claude-code/uv.lock` (the unused desktop tray extras Pillow/pystray/pyobjc are pruned) | per-package, mostly MIT/Apache/BSD |
| `fcc/src/free_claude_code/` | Free Claude Code source (AGPL-3.0-only), runs as its own process | AGPL-3.0-only |
| `fcc/run_fcc.py` | launcher that starts FCC's `serve()` from the bundled tree | AGPL-3.0-only |
| `certs/cacert.pem` | Mozilla CA root bundle, used by the Rust HTTPS client | MPL-2.0 |
| `fonts/` | DM Sans (UI) and Silkscreen (corner labels), plus their OFL texts | OFL-1.1 |
| `icons/` | generated PNG/ICO/ICNS icons for the OS shell | MIT |
| `licenses/` | licence texts for FFmpeg, llama.cpp, CPython, curl CA bundle and FCC | — |
| `THIRD_PARTY_NOTICES.md` | human-readable notice table | — |
| `bundle.manifest.json` | every file's relative path, size and sha256 | — |

## How the app uses them

- **Engine sidecar**: started at launch with `serve --data-dir <user data>`;
  the Bots tab shows its caps/version. The GUI's chat/memory/watchers use the
  same `ava-core` library the sidecar links.
- **FCC router**: spawned lazily (on first keyed free-route turn or Start in
  Bots) with `HOME=<data>/fcc-home`, `TMPDIR=<data>/tmp`, `PYTHONPATH` pointing
  at the bundled source and site-packages, and `PATH` containing only bundled
  dirs. The free-only guard refuses any route whose tier is not `free` before a
  request is built.
- **whisper-cli (Linux)**: `--doctor` runs the bundled binary's `--version` and checks its MIT notice and installer manifest. Captions require your own local GGML Whisper model and compatible audio (16 kHz PCM WAV works); the installer does not download models. This does not add a caption UI or a hosted service.
- **ffmpeg**: checked by `--doctor` (`ffmpeg -version`) and available for media
  work; resolved only inside the install folder.
- **llama-server**: started from Bots when a `.gguf` path is set; bundled
  binary and libs live next to it, with `LD_LIBRARY_PATH`/`DYLD_LIBRARY_PATH`
  set to the bundled bin dir.
  Local Chat keeps one supervised, authenticated loopback slot with a 4096-token
  requested context and reserves 1200 tokens for output. After the existing
  runner identity check, it reads the actual slot size from `/props` and uses
  the bundled [b12977 chat input token counter](https://github.com/ggml-org/llama.cpp/blob/b12977/tools/server/README.md#post-v1chatcompletionsinput_tokens-token-counting)
  before generating. The counted HTTP body is the same one used for completion.
  Rules and the current ask stay intact; up to four distinct candidates can
  trim only optional whole notes/recent history without changing the journals.
  A 64 KiB request cap bounds transport, not model tokens. Missing or invalid
  preflight data, an undersized slot or overflow produces an honest saved-turn
  error, with no generation or remote fallback. No weights are supplied.
- **TLS roots**: read from `certs/cacert.pem` by the HTTP client and checked by
  `--doctor` (more than 50 CA certificates). No native TLS store is needed.
- **Updates**: an installer and its `.minisig` asset are checked with
  `minisign-verify` 0.3.2 (MIT) against the public key pinned at build time by
  `AVA_DESKTOP_UPDATE_PUBLIC_KEY`. A missing key, missing signature or bad
  signature fails closed in one plain line and keeps the current build and
  `update.json` unchanged. No real key is stored in the repo.
- **Fonts**: embedded in the Rust binary for the egui font atlas and also
  present in `fonts/` for the notice and manifest.

## What is not in the installer

- Model weights. The runners are bundled; a model file is the user's choice
  and nothing is downloaded on first run. Offline chat, memory, sessions,
  watchers, connected-apps registry and settings work with no model at all.
- A webview. The UI is egui/eframe drawn natively; there is no WebView2,
  WebKitGTK or system browser dependency. Linux and macOS draw with OpenGL
  (glow); Windows builds draw with Direct3D 12 (egui/wgpu, including the WARP
  software adapter), so the window opens even when no OpenGL 2.0+ driver is
  installed.
- A Node runtime. Nothing in the app is JavaScript.
