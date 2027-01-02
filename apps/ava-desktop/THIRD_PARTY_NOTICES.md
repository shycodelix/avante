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

## FFmpeg source-built staging option (R-445, Linux x86_64)

The opt-in `AVA_FFMPEG_SOURCE_KIT` Linux stage replaces `bin/ffmpeg` with a
candidate built from the pinned FFmpeg n7.1.6 commit
`bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee` (archive SHA-256
`b0e353fb37e6db6a0eca2a57444015af10185077fed09129316e2ba81026da61`) and
x264 commit `31e19f92f00c7003fa115047ce50978bc98c3a0d` (archive SHA-256
`531d3ce76e81f14fd0fe6077cb6e8459debd6f4c9afdaac0d025d4a47dcd7c94`) through
the frozen `build-ffmpeg-candidate.sh` recipe from a complete verified v1
source kit. FFmpeg upstream is LGPL-2.1-or-later by default; this build is
GPL-2.0-or-later because it uses `--enable-gpl --enable-libx264`; x264 is
GPL-2.0-or-later. The pinned trees are
`1b7a172a670a09e280ab1e5f34b2c79ad02386c9` (FFmpeg) and
`898c5c5b3851a8736e44fcb69ccd2b29fd84a48f` (x264), and the licence text
SHA-256 values are
`8177f97513213526df2cf6184d8ff986c675afb514d4e68a404010521b880643` and
`32b1062f7da84967e7019d01ab805935caa7ab7321a7ced0e30ebe75e5df1670`.
The staged resources carry the FFmpeg `COPYING.GPLv2` and x264 `COPYING` texts
as `licenses/ffmpeg.LICENSE` and `licenses/x264.LICENSE`, the source pins as
`licenses/ffmpeg-source-manifest.json`, the published source offer as
`licenses/ffmpeg-source-offer.json` and `licenses/ffmpeg-source-offer.md`, and
the actual build receipt as `licenses/ffmpeg-source-receipt.json`. The ELF
dynamic table has a GLIBC symbol floor of `2.38`. The source offer and
retrieval commands are published at
https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/docs/FFMPEG-SOURCE-OFFER.md.
This is a private candidate stage only: the default installer keeps the legacy
binary below and public distribution stays on hold pending the owner release
gate.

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
