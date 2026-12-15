# Build the Ava desktop installers

One file per platform, every runtime inside it: Linux `.deb`, macOS `.dmg`,
Windows NSIS `.exe`. The UI is pure Rust (egui/eframe, no webview); Windows is
built with the `wgpu-render` feature (Direct3D 12) while Linux and macOS use
glow (OpenGL); the bundled
runtimes are the Avante engine sidecar (Rust), Free Claude Code with its own
CPython 3.12 and site-packages, static ffmpeg, llama.cpp `llama-server`,
TLS CA certificates and the OFL fonts.

## Prerequisites (build machine only — none of these run on the user's machine)

- Rust stable 1.92+ (the workspace pins `rust-version = "1.92"`)
- `uv` 0.13.7+ (only used to fetch managed Python 3.12 and sync the FCC lockfile)
- Python 3 (only `scripts/sanitize_python.py`, `scripts/write_manifest.py`,
  `packaging/make_icons.py`; all use the standard library only)
- Linux: `dpkg-deb`, `tar`, `gzip`, `curl`
- macOS: Xcode command line tools (`hdiutil`, `iconutil`, `codesign`)
- Windows: NSIS (`choco install nsis -y`), PowerShell, Git Bash

No Apple Developer account is needed: the macOS app is ad-hoc signed (first
launch may need right-click → Open on a real Mac if Gatekeeper quarantines a
build copied through a browser; the installer itself is unsigned). No Windows
code-signing certificate is needed either.

## Linux (.deb)

```sh
bash apps/ava-desktop/scripts/stage.sh linux
bash apps/ava-desktop/scripts/package-linux.sh
# -> apps/ava-desktop/dist/ava-desktop-linux.deb
```

Test from a clean container with none of the app's runtimes present:

```sh
docker run --rm -v "$PWD/artifact:/artifact:ro" -v "$PWD/smoke-out:/out" \
  -v "$PWD/apps/ava-desktop/scripts:/scripts:ro" \
  ubuntu:24.04 bash /scripts/smoke-linux-container.sh
```

The .deb targets glibc 2.34+ and declares its X11/GL system library
dependencies (`Depends:` is resolved by apt in the same install command).

## macOS (.dmg)

```sh
bash apps/ava-desktop/scripts/stage.sh macos
bash apps/ava-desktop/scripts/package-macos.sh
# -> apps/ava-desktop/dist/ava-desktop-macos.dmg
```

The app bundle is `Ava Desktop.app` with the resources in
`Contents/Resources/`; the dmg holds the app and an Applications symlink.

## Windows (NSIS .exe)

```powershell
./apps/ava-desktop/scripts/stage.ps1
./apps/ava-desktop/scripts/package-windows.ps1
# -> apps/ava-desktop/dist/ava-desktop-windows-setup.exe
```

The installer is per-user (`$LOCALAPPDATA\Ava Desktop`, no UAC elevation).
Because the UI is pure Rust there is no WebView2 installer to bundle or run.

## What `stage` downloads (pinned and sha256-checked)

| Component | Pin | Integrity |
| --- | --- | --- |
| ffmpeg static | `eugeneware/ffmpeg-static` b6.1.1 `.gz` per platform | sha256 pinned in `stage.sh` / `stage.ps1` |
| llama.cpp CPU | `ggml-org/llama.cpp` release `b12977` (ubuntu-x64, macos-arm64, macos-x64, win-cpu-x64) | sha256 pinned in the stage scripts |
| CPython | `uv python install 3.12` (python-build-standalone, install_only, managed only) | uv verifies its download |
| FCC Python packages | `vendor/free-claude-code/uv.lock` via `uv sync --frozen --no-dev --no-install-project` | uv verifies the lock hashes |
| FCC source | `vendor/free-claude-code/src/free_claude_code` (AGPL-3.0-only, separate process) | repo copy |
| TLS roots | `assets/cacert.pem` (curl CA bundle) | repo copy, count checked by doctor |
| Fonts | DM Sans and Silkscreen (OFL-1.1) from `assets/fonts/` | repo copy |

`stage` writes `stage/resources/bundle.manifest.json` with the sha256 and size
of every file. The app's `--doctor` mode verifies that manifest and runs each
bundled binary from the install folder alone.

## CI

`.github/workflows/ava-desktop.yml` runs on every change under
`apps/ava-desktop/`:

- `rust-tests`: motion gate, `cargo test --workspace`, release build
- `build-linux`, `build-macos`, `build-windows`: stage, package, upload installer
- `smoke-linux`: clean `ubuntu:24.04` container — install the `.deb`, launch,
  send one chat message, check home-folder writes and boot the bundled FCC
  router
- `smoke-macos`: fresh runner — attach the `.dmg`, copy to `/Applications`,
  launch, send one chat message
- `smoke-windows`: fresh runner — silent install of the NSIS `.exe`, launch
  with restricted PATH, send one chat message

Each smoke job prints installer size, install time, first-launch time and the
smoke result before and after, and uploads `metrics.json`.
