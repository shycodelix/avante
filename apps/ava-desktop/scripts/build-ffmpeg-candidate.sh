#!/usr/bin/env bash
# Reviewed private Linux candidate recipe, not a release entry point.
set -Eeuo pipefail
proof="$1"
work="$2"
# The caller supplies its own new, private working directory. Do not replace outputs.
python3 "$(dirname "$0")/ffmpeg_source_kit.py" prebuild "$proof" "$work"
set -C  # never overwrite existing build logs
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
) >"$work/x264-build.log" 2>&1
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
) >"$work/ffmpeg-build.log" 2>&1
