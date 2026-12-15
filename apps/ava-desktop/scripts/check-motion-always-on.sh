#!/usr/bin/env bash
# Gate: motion stays on everywhere. The desktop app has no reduced-motion
# branch; a file that introduces one fails this check.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BAD="$(grep -RInE 'prefers-reduced-motion|reduced_motion|reduce_motion|disable_animation|ReducedMotion' \
  "$ROOT/crates" "$ROOT/packaging" --include='*.rs' --include='*.py' --include='*.nsi' --include='*.desktop' || true)"
if [ -n "$BAD" ]; then
  echo "motion gate FAILED: reduced-motion branch or switch found:" >&2
  echo "$BAD" >&2
  exit 1
fi
# The motion vocabulary exists and is used.
grep -q 'animate_bool_with_time' "$ROOT/crates/ava-desktop/src/app.rs" || { echo "motion gate FAILED: no motion token use in the UI" >&2; exit 1; }
grep -q 'DUR_BASE' "$ROOT/crates/ava-core/src/theme.rs" || { echo "motion gate FAILED: DUR_BASE missing" >&2; exit 1; }
echo "motion gate ok: motion stays on everywhere, no reduced-motion branch in crates/ or packaging/"
