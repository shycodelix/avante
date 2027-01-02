# R445 Linux FFmpeg source candidate (private proof, not a release)

The existing R438 binary has unresolved corresponding source. Its receipt, exit-3
publication hold, normal stage.sh, ordinary installer, and R384 installed export
smoke remain unchanged. This experiment builds a **separate temporary TEST .deb**
from an existing installer, removes its legacy FFmpeg archive metadata, and
recomputes its manifest only for the isolated candidate. It is neither a release
artifact nor a replacement approved for ordinary distribution.

Inputs:
- FFmpeg 7.1.6 signed upstream tag n7.1.6, commit
  bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee, tree 1b7a172a670a09e280ab1e5f34b2c79ad02386c9.
  [Official downloads](https://ffmpeg.org/download.html);
  [tag](https://github.com/FFmpeg/FFmpeg/releases/tag/n7.1.6).
- x264 at VideoLAN commit 31e19f92f00c7003fa115047ce50978bc98c3a0d,
  tree 898c5c5b3851a8736e44fcb69ccd2b29fd84a48f; Debian's published
  [source package](https://packages.debian.org/source/stable/x264) references
  the same 31e19f9 revision, and the [mirror](https://github.com/mirror/x264/commit/31e19f92f00c7003fa115047ce50978bc98c3a0d)
  independently identifies the exact Git object. Fetch from VideoLAN itself.
- No source patches. Commit/tree verified before creating gzip -n source
  archives, then actually build from those archives; archive hashes and
  included source COPYING files recorded. The configure recipe is in
  `scripts/build-ffmpeg-candidate.sh`; apt/system toolchain exact installed package
  versions are recorded, but ubuntu-24.04 is a moving runner image, not yet a
  bit-reproducible toolchain pin or a supported older-glibc proof.

Runtime capability matrix for the desktop Rust cut worker only:
MOV/MP4 demux H264/AAC, file input only, seek/trim, crop/setsar, scale/format
and audio resampling as needed for format negotiation, libx264 static video
encoder, native AAC, MP4 mux +faststart, null mux with wrapped frames/PCM for
independent track traversal. Network and external autodetection disabled;
no general codec bundle or FFprobe. Dynamic system libraries are audited;
FFmpeg/x264 shared libraries are forbidden. The test-only lavfi color/drawbox/
anullsrc, rawvideo RGB and raw PCM fixture checks run on the **prior exact
installed binary**, independent of candidate encoding. The frozen legacy
R384 fixture digest must match 07c071fa8c40c396c3696539e3bc911195abad0c085b19fb020fcbe0bc9b9d52.
The actual installed candidate runs the same Ava controller/worker twice
(cancel then complete); prior binary decodes its output for 55 blue frames
at 360x640 and silent samples in the accepted duration window. Candidate
and input SHA are verified and no test audio/video is saved to CI artifacts.
No cross-encoder byte-identical MP4 assertion. Engine Whisper's separate
JS FFmpeg converter and other FCC/platform uses are **not** released or
certified by this narrow proof.

The named same-repository proof PR alone invokes this script, after existing
legacy installed R384 and R438 gates. Source archives and test package remain
ephemeral; only hashes, exact build configuration, toolchain, dynamic
dependencies, license text, manifest, and actual measurement logs are retained
as CI evidence. This is a positive candidate provenance experiment, not legal
compliance certification. The public installer remains held until a reviewed
durable corresponding-source package/access directions, complete dependency/
license/toolchain review, supported distro capability coverage, and actual
replacement package smoke have been accepted. Never change R438 metadata or
status to imply that its legacy binary has matching sources.

## Retaining and rebuilding the private v1 source kit

This opt-in local tool keeps the **actual** two archives, both notices, the
reviewed build recipe as inert text, a historical toolchain record from
[the installed proof job](https://api.github.com/repos/shycodelix/avante/actions/jobs/159374671019),
and a SHA-256 receipt. The verifier compares every byte against pins in the
reviewed Engine checkout, **not** against hashes supplied by the kit. No
downloads, extraction, subprocesses or builds occur during creation or verification.

Prepare a new private directory outside Git and CI artifact directories.
Using local clones of the two canonical upstreams above, verify the commit
and tree IDs first. These commands reproduce the exact archives and notices
(not GitHub-generated source downloads). Use a shell with `set -eo pipefail`:

```sh
umask 077
inputs=$(mktemp -d)
ff=bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee
x=31e19f92f00c7003fa115047ce50978bc98c3a0d
test "$(git -C "$FFMPEG_CLONE" rev-parse "$ff^{tree}")" = 1b7a172a670a09e280ab1e5f34b2c79ad02386c9
test "$(git -C "$X264_CLONE" rev-parse "$x^{tree}")" = 898c5c5b3851a8736e44fcb69ccd2b29fd84a48f
git -C "$FFMPEG_CLONE" archive --format=tar --prefix=ffmpeg/ "$ff" | gzip -n > "$inputs/ffmpeg.tar.gz"
git -C "$X264_CLONE" archive --format=tar --prefix=x264/ "$x" | gzip -n > "$inputs/x264.tar.gz"
git -C "$FFMPEG_CLONE" show "${ff}:COPYING.GPLv2" > "$inputs/ffmpeg.COPYING.GPLv2"
git -C "$X264_CLONE" show "${x}:COPYING" > "$inputs/x264.COPYING"
```

Expected SHA-256: FFmpeg archive
`b0e353fb37e6db6a0eca2a57444015af10185077fed09129316e2ba81026da61`;
x264 archive `531d3ce76e81f14fd0fe6077cb6e8459debd6f4c9afdaac0d025d4a47dcd7c94`.
A mismatch stops the build. Never regenerate accepted pins from the inputs.

```sh
# scripts is the absolute path to apps/ava-desktop/scripts in the trusted checkout.
# kit_parent is an existing, nonsynced owner-only (0700) directory outside Git.
kit="$kit_parent/r445-v1"  # must not already exist
python3 -B "$scripts/ffmpeg_source_kit.py" create "$inputs" "$kit"
python3 -B "$scripts/ffmpeg_source_kit.py" verify "$kit"
# Optional: install normal x86_64 Linux build prerequisites separately, not from the kit.
work=$(mktemp -d)
R445_BUILD_INPUTS=private-kit unshare -Urn bash "$scripts/build-ffmpeg-candidate.sh" "$kit" "$work"
sha256sum "$work/build/ffmpeg/ffmpeg"
```

The private build rechecks the **entire seven-file kit** before creating build
outputs or extracting either archive. A successful earlier `verify` does not
authorize a later build of changed inputs. Missing, changed or extra files stop
the build; there is no fallback to raw archives. Only the separate one-off
GitHub Actions proof above selects `ci-archives` for its freshly generated
archives, not for retained kits. Leave that mode unset for local builds.

Creation refuses CI, existing destinations, symlinks, traversal and repository/
artifact output. The build uses the reviewed checkout script, never a script
from the kit. Keep the private directories on trusted storage; do not store,
publish or upload kit bytes, binaries or packages to CI artifacts. Local
retention does not establish public access, identical binaries, an immutable
toolchain, or installer compatibility. All publication gates above still apply.

## Opt-in stage entry (R-445)

`stage.sh` keeps the legacy default binary and the R-438 publication hold. When
`AVA_FFMPEG_SOURCE_KIT` names a complete verified v1 kit, the Linux stage calls
`scripts/stage-ffmpeg-source.sh`. That helper checks
`scripts/ffmpeg-source-manifest.json` against the frozen recipe digest, verifies
all seven kit members before any output, builds with the reviewed recipe, checks
the binary's version, configure flags, required encoders/demuxers/muxers/filters
and allowed shared libraries, and installs `bin/ffmpeg`, the two GPL texts, the
manifest and `licenses/ffmpeg-source-receipt.json` (`public_release_ready` stays
false). The stage also verifies and installs the published source offer as
`licenses/ffmpeg-source-offer.json` and `licenses/ffmpeg-source-offer.md`, and
records the binary's required GLIBC symbol floor (`2.38` for the current
Ubuntu 24.04 build; see [FFMPEG-SOURCE-OFFER.md](FFMPEG-SOURCE-OFFER.md) for
pinned URLs, licence terms, retrieval commands and the exact tested distro
table). The stage does not accept raw archives as a fallback. The default
installer switch, public release artifact and owner distribution gate remain
open.
