#!/usr/bin/env bash
# R-445 runtime path probe. Runs inside a distro container or chroot.
set -Eeuo pipefail
bin="${1:?ffmpeg binary path}"
fixture="${2:-}"
expected_sha="${3:-}"
. /etc/os-release
glibc="$(ldd --version 2>&1 | sed -n '1p')"
echo "R-445 runtime probe start: distro=${ID:-unknown} ${VERSION_ID:-unknown} pid=$$ glibc=$glibc"
[ "$(uname -s)-$(uname -m)" = "Linux-x86_64" ] || { echo "R-445 probe: Linux x86_64 only" >&2; exit 1; }
[ -x "$bin" ] || { echo "R-445 probe: binary missing" >&2; exit 1; }
if [ -n "$expected_sha" ]; then
  got="$(sha256sum "$bin" | awk '{print $1}')"
  [ "$got" = "$expected_sha" ] || { echo "R-445 probe: binary sha mismatch $got" >&2; exit 1; }
fi

version="$("$bin" -version)"
printf '%s\n' "$version" | sed -n '1p' | grep -Fq 'ffmpeg version 7.1.6' || { echo "R-445 probe: wrong version: $(printf '%s\n' "$version" | sed -n '1p')" >&2; exit 1; }
config="$("$bin" -hide_banner -buildconf)"
for flag in --enable-gpl --enable-libx264 --disable-autodetect --disable-network --disable-x86asm --disable-shared --enable-static; do
  printf '%s\n' "$config" | tr ' ' '\n' | grep -Fxq -- "$flag" || { echo "R-445 probe: missing configure flag $flag" >&2; exit 1; }
done

check_list() {
  local args="$1"; shift
  local out
  out="$("$bin" -hide_banner $args)"
  local name
  for name in "$@"; do
    printf '%s\n' "$out" | tr ', ' '\n' | grep -Fxq "$name" || { echo "R-445 probe: missing $name from $args" >&2; exit 1; }
  done
}
check_list -encoders libx264 aac wrapped_avframe pcm_s16le
check_list -demuxers mov
check_list -muxers mp4 null
check_list -filters crop setsar scale format aformat aresample buffer buffersink abuffer abuffersink

lddout="$(ldd "$bin")"
if printf '%s\n' "$lddout" | grep -Fq 'not found'; then
  echo "R-445 probe: unresolved shared library" >&2
  printf '%s\n' "$lddout" >&2
  exit 1
fi
if printf '%s\n' "$lddout" | grep -Eq 'libav|libx264|libsw'; then
  echo "R-445 probe: forbidden codec shared library" >&2
  exit 1
fi
unexpected="$(printf '%s\n' "$lddout" | awk '
  BEGIN { split("linux-vdso.so.1 libc.so.6 libm.so.6 libpthread.so.0 libdl.so.2 librt.so.1 libgcc_s.so.1 ld-linux-x86-64.so.2", a); for (i in a) allowed[a[i]]=1 }
  { if ($1 ~ /^lib/ && $2 == "=>") name=$3;
    else if ($1 ~ /^lib/) name=$1;
    else if ($1 ~ /ld-linux/) name=$1;
    else next;
    sub(/.*\//, "", name); if (!(name in allowed)) print name }' | sort -u)"
if [ -n "$unexpected" ]; then
  echo "R-445 probe: unexpected shared library: $unexpected" >&2
  exit 1
fi

if [ -n "$fixture" ]; then
  [ -r "$fixture" ] || { echo "R-445 probe: fixture missing" >&2; exit 1; }
  work="$(mktemp -d)"
  trap 'rm -rf "$work"' EXIT
  "$bin" -v error -xerror -nostdin -protocol_whitelist file -i "$fixture" \
    -t 0.4 -vf crop=360:640 -c:v libx264 -preset ultrafast -pix_fmt yuv420p \
    -c:a aac -movflags +faststart -n "$work/out.mp4"
  test -s "$work/out.mp4"
  "$bin" -v error -xerror -nostdin -protocol_whitelist file -i "$work/out.mp4" \
    -f null -
  echo "R-445 runtime probe transcode: ok bytes=$(stat -c %s "$work/out.mp4")"
fi
echo "R-445 runtime probe PASS: distro=${ID:-unknown} ${VERSION_ID:-unknown} glibc=$glibc"
