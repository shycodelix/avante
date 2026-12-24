#!/usr/bin/env bash
# Installed local composer proof, distinct from journal-only smoke. Explicit fixture mount, never part of installer.
set -euo pipefail
OUT="${OUT:-/out}"
test "$(ls /sys/class/net)" = lo || { echo "R-448: isolated loopback namespace required"; exit 1; }
test ! -e /home/tester/local-real-smoke
test ! -L /home/tester/local-real-smoke
before="$(find /home/tester -mindepth 1 | sort)"
before_hash="$(find /home/tester -type f -print0 | sort -z | xargs -0 -r sha256sum)"
bin=/usr/lib/ava-desktop/resources/bin/llama-server
test -x "$bin"
if command -v llama-server >/dev/null; then echo "R-448: system runner unexpectedly present"; exit 1; fi
if find /usr/lib/ava-desktop/resources -iname '*.gguf' -print -quit | grep -q .; then echo "R-448: package unexpectedly contains model weights"; exit 1; fi
sha256sum /artifact/ava-desktop-linux.deb "$bin"
su -s /bin/bash tester -c 'cd /home/tester && env -u AVA_RESOURCE_DIR ava-desktop --help' >"$OUT/real-local-help.txt"
grep -Fq -- '--smoke-local-real' "$OUT/real-local-help.txt" || { echo "R-448 RED: installed local composer smoke entrypoint missing"; exit 1; }
# Diagnostic rejects the missing guard before creating its data directory.
set +e
su -s /bin/bash tester -c 'cd /home/tester && env -u AVA_RESOURCE_DIR -u AVANTE_RULES_FILE -u AVA_SMOKE_LOCAL_REAL AVA_OFFLINE=1 AVA_DATA_DIR=/home/tester/local-real-smoke ava-desktop --smoke-local-real' >"$OUT/real-local-guard.log" 2>&1
guard_status=$?
set -e
test "$guard_status" -eq 2 && test ! -e /home/tester/local-real-smoke || { cat "$OUT/real-local-guard.log"; echo "R-448: diagnostic did not refuse missing opt-in"; exit 1; }
su -s /bin/bash tester -c 'cd /home/tester && env -u AVA_RESOURCE_DIR -u AVANTE_RULES_FILE AVA_OFFLINE=1 AVA_SMOKE_LOCAL_REAL=1 AVA_DATA_DIR=/home/tester/local-real-smoke ava-desktop --smoke-local-real' >"$OUT/local-real.log" 2>&1 || { cat "$OUT/local-real.log"; exit 1; }
cat "$OUT/local-real.log"
grep -Fxq 'R-448: actual installed offline GGUF composer passed (test fixture only)' "$OUT/local-real.log"
after="$(find /home/tester -mindepth 1 | sort)"
outside="$(comm -13 <(printf '%s\n' "$before") <(printf '%s\n' "$after") | grep -vE '^/home/tester/local-real-smoke(/|$)' || true)"
removed="$(comm -23 <(printf '%s\n' "$before") <(printf '%s\n' "$after"))"
test -z "$outside" && test -z "$removed" || { echo "R-448: unexpected new or removed home paths"; exit 1; }
after_hash="$(find /home/tester -path /home/tester/local-real-smoke -prune -o -type f -print0 | sort -z | xargs -0 -r sha256sum)"
test "$before_hash" = "$after_hash" || { echo "R-448: existing home files changed"; exit 1; }
test "$(grep -c '^R-448 actual protected runner: slot=' "$OUT/local-real.log")" = 1
echo "bda484992f9655d22504b14e57985257fa6a86937c61f957cf99c10a3bcae169  /r448-model/model.gguf" | sha256sum -c -
echo "R-448: outside-home-scope writes=0; packaged model weights=0; network=loopback only"
