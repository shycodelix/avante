#!/usr/bin/env bash
# R445 deliberately invoked CI proof only. Never called by stage.sh or release.
set -Eeuo pipefail
trap 's=$?; echo "R-445 failure at line $LINENO (exit $s)" >&2; exit "$s"' ERR
image="$1"
legacy_deb="$(readlink -f "$2")"
out="$(readlink -f "$3")"
scripts="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/proof"
proof="$work/proof"
ff_rev=bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee
x_rev=31e19f92f00c7003fa115047ce50978bc98c3a0d
test "$(uname -m)" = x86_64
. /etc/os-release
test "$ID:$VERSION_ID" = ubuntu:24.04 || { echo "R-445 requires Ubuntu 24.04 toolchain, got $ID:$VERSION_ID" >&2; exit 1; }
# Immutable source commits; fail if the fetched object does not match.
checkout() {
  git init -q "$1"
  git -C "$1" remote add origin "$2"
  git -C "$1" -c protocol.version=2 fetch --depth 1 origin "$3"
  git -C "$1" checkout -q --detach FETCH_HEAD
  test "$(git -C "$1" rev-parse HEAD)" = "$3"
  git -C "$1" fsck --no-dangling
  git -C "$1" archive --format=tar --prefix="$(basename "$1")/" HEAD | gzip -n >"$proof/$(basename "$1").tar.gz"
}
checkout "$work/ffmpeg" https://github.com/FFmpeg/FFmpeg.git "$ff_rev"
checkout "$work/x264" https://code.videolan.org/videolan/x264.git "$x_rev"
test "$(git -C "$work/ffmpeg" rev-parse HEAD^{tree})" = 1b7a172a670a09e280ab1e5f34b2c79ad02386c9
test "$(git -C "$work/x264" rev-parse HEAD^{tree})" = 898c5c5b3851a8736e44fcb69ccd2b29fd84a48f
# No patches, no vendored alternate dependency. Pin build inputs by recording
# immutable source trees, actual source archive digests, license and exact
# toolchain package versions. This runner is not an immutable image contract.
{
  printf 'FFmpeg n7.1.6 commit=%s tree=' "$ff_rev"
  git -C "$work/ffmpeg" rev-parse HEAD^{tree}
  printf 'x264 commit=%s tree=' "$x_rev"
  git -C "$work/x264" rev-parse HEAD^{tree}
  gcc --version | head -1
  ld --version | head -1
  make --version | head -1
  pkg-config --version
  dpkg-query -W gcc gcc-13 binutils make pkg-config libc6 libc6-dev
} >"$proof/toolchain.txt"
(cd "$proof" && sha256sum ffmpeg.tar.gz x264.tar.gz > source.sha256)
cat "$proof/toolchain.txt" "$proof/source.sha256"
cp "$proof/toolchain.txt" "$proof/source.sha256" "$out/"
cp "$work/ffmpeg/COPYING.GPLv2" "$proof/ffmpeg.COPYING.GPLv2"
cp "$work/x264/COPYING" "$proof/x264.COPYING"
# Build directly from the hashed source archives rather than mutable checkouts.
mkdir "$work/build"
tar -xzf "$proof/ffmpeg.tar.gz" -C "$work/build"
tar -xzf "$proof/x264.tar.gz" -C "$work/build"
# Static codec libraries; only standard system runtime libraries may remain
# dynamic. No asm or native CPU tuning for this compatibility proof.
(
  cd "$work/build/x264"
  ./configure --prefix="$work/prefix" --enable-static --enable-pic --disable-cli --disable-asm
  make -j4
  make install
) >"$proof/x264-build.log" 2>&1 || { tail -100 "$proof/x264-build.log"; exit 1; }
(
  cd "$work/build/ffmpeg"
  export PKG_CONFIG_LIBDIR="$work/prefix/lib/pkgconfig"
  ./configure --prefix="$work/prefix" --disable-autodetect --disable-network \
    --disable-x86asm --enable-gpl --enable-libx264 --disable-shared --enable-static \
    --disable-doc --disable-debug --disable-programs --enable-ffmpeg --disable-everything \
    --enable-avcodec --enable-avformat --enable-avfilter --enable-swscale --enable-swresample \
    --enable-protocol=file,pipe --enable-demuxer=mov --enable-muxer=mp4,null \
    --enable-decoder=h264,aac --enable-parser=h264,aac \
    --enable-encoder=libx264,aac,wrapped_avframe,pcm_s16le \
    --enable-filter=crop,setsar,scale,format,aformat,aresample,buffer,buffersink,abuffer,abuffersink
  make -j4 ffmpeg
) >"$proof/ffmpeg-build.log" 2>&1 || { tail -100 "$proof/ffmpeg-build.log"; exit 1; }
candidate="$work/build/ffmpeg/ffmpeg"
test -x "$candidate"
"$candidate" -version >"$proof/version.txt"
"$candidate" -buildconf >"$proof/configure.txt" 2>&1
ldd "$candidate" >"$proof/ldd.txt"
cat "$proof/version.txt" "$proof/configure.txt" "$proof/ldd.txt"
cp "$proof/ldd.txt" "$proof/version.txt" "$proof/configure.txt" "$out/"
# Refuse accidental dynamic codec deps or unresolved shared libs.
if grep -E 'not found|libav|libx264|libsw' "$proof/ldd.txt"; then exit 1; fi
# Strict system-dependency allowlist; no hidden shipped codec library.
awk '/=>/ && $1 != "libc.so.6" && $1 != "libm.so.6" && $1 != "libpthread.so.0" && $1 != "libdl.so.2" && $1 != "librt.so.1" && $1 != "libgcc_s.so.1" {print "R-445 unexpected dependency: " $1; bad=1} END {exit bad+0}' "$proof/ldd.txt"
# Repack only a temporary TEST .deb; no replacement of stage.sh's package.
dpkg-deb -R "$legacy_deb" "$work/package"
res="$work/package/usr/lib/ava-desktop/resources"
legacy="$res/bin/ffmpeg"
test "$(sha256sum "$legacy" | awk '{print $1}')" = e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99
cp "$legacy" "$proof/legacy-ffmpeg"
cp "$candidate" "$legacy"
chmod 755 "$legacy"
rm "$res/licenses/ffmpeg-linux-x64.README" "$res/licenses/ffmpeg-linux-x64.LICENSE"
cp "$proof/ffmpeg.COPYING.GPLv2" "$res/licenses/ffmpeg.LICENSE"
cp "$proof/x264.COPYING" "$res/licenses/x264.LICENSE"
cat >"$res/licenses/ffmpeg-CANDIDATE.txt" <<EOF
R445 PRIVATE TEST CANDIDATE ONLY. Not a release.
FFmpeg n7.1.6 $ff_rev; https://github.com/FFmpeg/FFmpeg
x264 $x_rev; https://code.videolan.org/videolan/x264.git
GPL software. Source/build evidence reviewed separately before any publication.
EOF
cat "$res/licenses/ffmpeg-CANDIDATE.txt" >>"$res/THIRD_PARTY_NOTICES.md"
cat "$res/licenses/ffmpeg-CANDIDATE.txt" >>"$work/package/usr/share/doc/ava-desktop/THIRD_PARTY_NOTICES.md"
python3 "$scripts/write_manifest.py" "$res" linux
dpkg-deb --build --root-owner-group "$work/package" "$proof/candidate.deb" >/dev/null
sha256sum "$candidate" "$proof/candidate.deb" >"$proof/binary.sha256"
cat "$proof/binary.sha256"
sha256sum "$res/bundle.manifest.json" >"$proof/manifest.sha256"
cp "$res/bundle.manifest.json" "$proof/candidate-manifest.json"
# Freeze the exact prior binary's known original silent/color fixture before
# installing the candidate; this input never sees the candidate encoder.
docker run --rm --network none -v "$proof:/proof" "$image" \
  /proof/legacy-ffmpeg -v error -xerror -nostdin \
  -f lavfi -i "color=red:s=640x640:r=25:d=12,drawbox=color=blue:t=fill:enable='gte(t,3.4)*lt(t,5.6)'" \
  -f lavfi -i 'anullsrc=r=48000:cl=mono' -t 12 -c:v libx264 -pix_fmt yuv420p -c:a aac -n /proof/fixture.mp4
sha256sum "$proof/fixture.mp4"
test "$(sha256sum "$proof/fixture.mp4" | awk '{print $1}')" = 07c071fa8c40c396c3696539e3bc911195abad0c085b19fb020fcbe0bc9b9d52
chmod 755 "$proof"
docker run --rm --network none -v "$proof:/proof:ro" -v "$scripts:/scripts:ro" "$image" bash /scripts/smoke-ffmpeg-candidate.sh | tee "$out/r445-actual-proof.log"
# Only metadata/logs travel in ordinary CI artifacts, not binaries, packages,
# source archives, test media, or a claimed source-ready receipt.
for name in source.sha256 binary.sha256 manifest.sha256 toolchain.txt version.txt configure.txt ldd.txt ffmpeg.COPYING.GPLv2 x264.COPYING candidate-manifest.json; do
  cp "$proof/$name" "$out/r445-$name"
done
echo 'R-445 candidate private test completed; legacy public release hold unchanged'
