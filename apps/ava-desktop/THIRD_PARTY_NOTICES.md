# Third-party notices — Ava desktop

Everything bundled with the desktop app is free and open source. Nothing paid
is used and no paid tier is required. The installer carries every runtime so a
clean machine needs no manual install.

| Component | Licence | Where it lives in the installer | Source |
| --- | --- | --- | --- |
| Avante engine sidecar | MIT | `bin/ava-engine-sidecar` (built from `crates/avante-engine` and `apps/ava-desktop`) | this repository |
| Free Claude Code (FCC) | AGPL-3.0-only | `fcc/src/free_claude_code` (separate process, own CPython) | https://github.com/Alishahryar1/free-claude-code |
| CPython 3.12 (python-build-standalone) | PSF-2.0 | `fcc/python` | https://github.com/astral-sh/python-build-standalone |
| FCC Python packages | MIT / Apache-2.0 / BSD / PSF-2.0 (see `fcc/site-packages/*.dist-info`) | `fcc/site-packages` | pypi, locked by `vendor/free-claude-code/uv.lock` |
| FFmpeg static build | GPL-3.0-or-later (repackager tag b6.1.1; actual binary version from receipt) | `bin/ffmpeg` | https://github.com/eugeneware/ffmpeg-static (binary repackaging origin, not verified corresponding source) |
| llama.cpp (`llama-server`) | MIT | `bin/llama-server` (+ its shared libs) | https://github.com/ggml-org/llama.cpp |
| whisper.cpp (`whisper-cli`, Linux only) | MIT | `bin/whisper-cli`, `licenses/whisper.cpp.LICENSE` | https://github.com/ggml-org/whisper.cpp/tree/c331e9ca30b539cb5104150cabd654b6d6cd011c |
| TLS root certificates | MPL-2.0 (Mozilla CA list via curl) | `certs/cacert.pem` | https://curl.se/ca/cacert.pem |
| DM Sans | OFL-1.1 | `fonts/dm-sans-variable.ttf` + `fonts/dm-sans-OFL.txt` | https://fonts.google.com/specimen/DM+Sans |
| Silkscreen | OFL-1.1 | `fonts/silkscreen.ttf` + `fonts/silkscreen-OFL.txt` | https://fonts.google.com/specimen/Silkscreen |
| egui / eframe and Rust crates | MIT / Apache-2.0 / BSD / ISC / MPL-2.0 (dependency tree) | linked into `ava-desktop` | https://github.com/emilk/egui and crates.io |
| minisign-verify 0.3.2 | MIT | linked into `ava-core` (update installer signature check) | https://github.com/jedisct1/rust-minisign-verify |

The FCC router is AGPL-3.0-only and runs as its own process with its own
bundled CPython; it is never linked into the MIT Rust binary. Its `LICENSE` is
copied to `licenses/free-claude-code.LICENSE` beside the bundled files. FFmpeg
is a standalone static executable (`licenses/ffmpeg.LICENSE`); llama.cpp's MIT
licence and CPython's licence travel in `licenses/` too. Model weights are not
shipped and are the user's choice.

## FFmpeg distribution evidence (Linux x86_64)

The Linux installer includes the exact upstream release README and licence in
`licenses/ffmpeg-linux-x64.README` and `licenses/ffmpeg-linux-x64.LICENSE`.
The isolated installed CI smoke records the actual executable's version and
configure flags, package and executable digests, and archived asset hashes in
`ffmpeg-provenance.json`. The release tag is not the FFmpeg version. The source
mapping is explicitly **unresolved**: the binary origin and licence text do not
establish the corresponding FFmpeg, linked component sources, patches and build
scripts. The [repository release gate](https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/docs/BUILD.md#ffmpeg-publication-hold-linux-x86_64)
must remain on hold before public installer distribution. This is a source
verification gate, not a conclusion about the Ava app's own licence.
