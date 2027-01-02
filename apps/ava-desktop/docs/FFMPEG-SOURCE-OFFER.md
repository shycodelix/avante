# R-445 FFmpeg/x264 public source offer (candidate, release on hold)

This document is the published source offer location for the R-445 Linux x86_64
source-built FFmpeg candidate:

https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/docs/FFMPEG-SOURCE-OFFER.md

The default installer stays on the legacy R-438 held binary. Flipping the
default installer switch and publishing a public release artifact remain open
for Andy's product decision; this page records candidate distribution evidence
and is not legal certification.

## Pinned sources and published URLs

| Component | Upstream repository | Pinned commit / tree | Licence | Source archive |
| --- | --- | --- | --- | --- |
| FFmpeg n7.1.6 | https://github.com/FFmpeg/FFmpeg | `bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee`, tree `1b7a172a670a09e280ab1e5f34b2c79ad02386c9` | GPL-2.0-or-later in this build | `ffmpeg.tar.gz` SHA-256 `b0e353fb37e6db6a0eca2a57444015af10185077fed09129316e2ba81026da61` |
| x264 | https://code.videolan.org/videolan/x264 | `31e19f92f00c7003fa115047ce50978bc98c3a0d`, tree `898c5c5b3851a8736e44fcb69ccd2b29fd84a48f` | GPL-2.0-or-later | `x264.tar.gz` SHA-256 `531d3ce76e81f14fd0fe6077cb6e8459debd6f4c9afdaac0d025d4a47dcd7c94` |

Exact pages and licence texts:

- FFmpeg repository: https://github.com/FFmpeg/FFmpeg
- FFmpeg commit: https://github.com/FFmpeg/FFmpeg/commit/bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee
- FFmpeg signed tag: https://github.com/FFmpeg/FFmpeg/releases/tag/n7.1.6
- FFmpeg licence text at the pinned commit: https://raw.githubusercontent.com/FFmpeg/FFmpeg/bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee/COPYING.GPLv2
  (installed as `licenses/ffmpeg.LICENSE`, SHA-256 `8177f97513213526df2cf6184d8ff986c675afb514d4e68a404010521b880643`)
- FFmpeg legal notes: https://ffmpeg.org/legal.html
- x264 repository: https://code.videolan.org/videolan/x264
- x264 commit: https://code.videolan.org/videolan/x264/-/commit/31e19f92f00c7003fa115047ce50978bc98c3a0d
- x264 mirror commit: https://github.com/mirror/x264/commit/31e19f92f00c7003fa115047ce50978bc98c3a0d
- x264 licence text at the pinned commit: https://code.videolan.org/videolan/x264/-/raw/31e19f92f00c7003fa115047ce50978bc98c3a0d/COPYING
  (installed as `licenses/x264.LICENSE`, SHA-256 `32b1062f7da84967e7019d01ab805935caa7ab7321a7ced0e30ebe75e5df1670`)

The build recipe is published at
https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/scripts/build-ffmpeg-candidate.sh
(SHA-256 `48dee1fa6d853f2e0176f8a74c378594a46b08c69f4457663ce805b54f669905`).
The machine-readable pins are at
https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/scripts/ffmpeg-source-manifest.json
and https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/scripts/ffmpeg-source-offer.json.

## Licence and redistribution review

- FFmpeg upstream is LGPL-2.1-or-later by default. This candidate recipe enables
  `--enable-gpl --enable-libx264 --disable-shared --enable-static`, so the built
  FFmpeg executable is GPL-2.0-or-later. It is a standalone executable, not
  linked into the MIT engine.
- x264 is GPL-2.0-or-later. The combined static binary is therefore
  GPL-2.0-or-later, not LGPL-only. Redistribution is permitted under those GPL
  terms when the licence texts and corresponding source offer travel with the
  binary.
- No patches are applied. The corresponding source scope is both pinned
  archives, their licence texts, the frozen build recipe with its exact
  configure flags, and the manifest. System libc, libm and the dynamic loader
  are runtime libraries, not bundled components.
- The candidate logs only metadata and notices; it never uploads source archives
  or binaries to CI artifacts. The public repository publishes the offer,
  retrieval commands and checksums. Public release remains on hold until the
  owner release gate accepts the default installer switch and a release
  artifact.

## Retrieval and build

Use the exact pinned commits and the published recipe; verify the archive and
licence SHA-256 values above before building:

```sh
git clone https://github.com/FFmpeg/FFmpeg.git
git -C FFmpeg checkout bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee
git clone https://code.videolan.org/videolan/x264.git
git -C x264 checkout 31e19f92f00c7003fa115047ce50978bc98c3a0d
git -C FFmpeg archive --format=tar --prefix=ffmpeg/ bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee | gzip -n > ffmpeg.tar.gz
git -C x264 archive --format=tar --prefix=x264/ 31e19f92f00c7003fa115047ce50978bc98c3a0d | gzip -n > x264.tar.gz
# Then run apps/ava-desktop/scripts/build-ffmpeg-candidate.sh with a complete
# verified v1 kit; see docs/FFMPEG-SOURCE-CANDIDATE.md.
```

Staged and installed candidates carry `licenses/ffmpeg-source-manifest.json`,
`licenses/ffmpeg-source-offer.json`, `licenses/ffmpeg-source-offer.md`,
`licenses/ffmpeg.LICENSE` and `licenses/x264.LICENSE`, plus the notice text in
`THIRD_PARTY_NOTICES.md`.

## Runtime coverage and glibc floor

The built binary's ELF dynamic table requires GLIBC_2.38 symbols
(`__isoc23_sscanf`, `__isoc23_strtol`) plus GLIBC_2.35 `hypot` and older
symbols. The recorded GLIBC symbol floor is `2.38`; allowed shared libraries
are only `linux-vdso.so.1`, `libc.so.6`, `libm.so.6`, `libpthread.so.0`,
`libdl.so.2`, `librt.so.1`, `libgcc_s.so.1` and `ld-linux-x86-64.so.2`.
The toolchain record is Ubuntu 24.04 GCC 13.3.0 / GNU ld 2.42; this is a
moving-runner record, not a bit-reproducible toolchain lock.

| Runtime tested | glibc | Result |
| --- | --- | --- |
| Ubuntu 24.04 LTS (noble) | 2.39 | proven: staged build, capability and linkage checks, installed export smoke in clean container |
| Debian 13 (trixie) | 2.41 | proven: runtime probe (version, configure, capabilities, linkage and fixture transcode) |
| Ubuntu 22.04 LTS (jammy) | 2.35 | not supported: loader refuses GLIBC_2.38; recorded as expected failure |
| Debian 12 (bookworm) | 2.36 | not supported: loader refuses GLIBC_2.38; recorded as expected failure |
| Other Linux x86_64 distros | unknown | not run and not claimed |

The overall installer package has a separate legacy glibc target; this table
describes only the R-445 source-built candidate binary.
