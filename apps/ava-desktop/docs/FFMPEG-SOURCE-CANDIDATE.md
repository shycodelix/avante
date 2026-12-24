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
  `scripts/prove-ffmpeg-candidate.sh`; apt/system toolchain exact installed package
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
