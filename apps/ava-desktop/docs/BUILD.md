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

## FFmpeg publication hold (Linux x86_64)

The existing installed export smoke stays unchanged. In the same offline
container after it runs, the provenance check creates `ffmpeg-provenance.json`
within the existing `ava-desktop-smoke-linux` CI artifact, with the original
release README and licence copies. It verifies the decompressed executable's
release digest, installed bundle-manifest entries, actual FFmpeg `-version`
and `-buildconf`, installer digest and architecture. The compressed asset pin
and the raw release digest are distinct. `b6.1.1` is a repackager tag, not
an asserted executable version.

**Do not publish the installer yet.** `corresponding_source.status` is
`unresolved`, `source_access_directions` is null and `public_release_ready` is
false. The binary producer's current source index is an investigation lead,
not a verified match; the producer's download URL in the tagged repackager is
unversioned. The producer index observed on December 24, 2026 lists older
FFmpeg 4.1 and older linked component archives, not an established match to
these pinned release bytes. The initial installed receipt proof at
[`85a85f0e`, smoke job 159223797815](https://github.com/shycodelix/avante/actions/runs/51520028267/job/159223797815)
reports `7.0.2-static`, GCC 8.3.0, and `--enable-gpl --enable-version3`
with `--enable-libx264`; the archived release README independently reports
7.0.2 and libx264 0.164.3191. Even this matching version and digest are not
matching-source proof. A matching version string alone is insufficient. The check below
intentionally exits 3 for the unresolved receipt and fails closed on malformed
or unreviewed source statuses (it has no release-success path yet):

```sh
python3 apps/ava-desktop/scripts/ffmpeg_linux_provenance.py \
  --require-source-ready smoke-out/ffmpeg-provenance.json
```

Before public distribution, separately review the exact corresponding core and
linked libraries' source revisions, patches, configure/build scripts and
licence requirements for this binary and make matching source accessible
alongside the actual installer. If the present prebuilt asset cannot be mapped,
plan a separate pinned source build: lock each component and toolchain/build
recipe, archive exact sources and patches, produce and hash the executable,
verify installed manifest and rerun the R-384 offline selected-cut test. Do
not substitute a different executable in this receipt-only change. Official
reference: [FFmpeg licensing notes](https://ffmpeg.org/legal.html),
[GPLv3, section 6](https://www.gnu.org/licenses/gpl-3.0.en.html).
This is engineering evidence and a distribution-review gate, not a legal
conclusion or a public release. Other targets need their own receipts and
matching source review.

## Opt-in source-built FFmpeg stage (R-445)

The default Linux stage above is unchanged while the distribution review is
pending. To exercise the private source-built candidate, set
`AVA_FFMPEG_SOURCE_KIT` to a complete verified v1 source kit created with
`apps/ava-desktop/scripts/ffmpeg_source_kit.py create` and run
`apps/ava-desktop/scripts/stage.sh linux`. The stage verifies the recipe digest
against `scripts/ffmpeg-source-manifest.json`, verifies all seven kit members,
builds with the frozen `build-ffmpeg-candidate.sh` recipe, and stages the
binary, GPL texts, source manifest and `licenses/ffmpeg-source-receipt.json`.
That receipt records the source pins, actual binary digest, GLIBC symbol floor
and toolchain, and keeps `public_release_ready` false. The staged resources
also carry `licenses/ffmpeg-source-offer.json` and
`licenses/ffmpeg-source-offer.md`. The raw `R445_BUILD_INPUTS=ci-archives`
route stays an explicit one-off proof mode only. The public source offer,
retrieval commands, licence terms and exact tested runtime table are in
[`FFMPEG-SOURCE-OFFER.md`](FFMPEG-SOURCE-OFFER.md); run
`python3 apps/ava-desktop/scripts/ffmpeg_source_offer.py verify` (add
`--remote` to check the published URLs and licence bytes). The source-built
candidate currently requires glibc 2.38+; Ubuntu 24.04 and Debian 13 are
proven, while Ubuntu 22.04 and Debian 12 are refused by their older loaders.
The default installer switch, public release artifact and any wider distro
claim remain open; this option does not publish or replace the default binary.
