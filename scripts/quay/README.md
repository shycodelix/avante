# R-161 · Kanda quay baseline

From the Avante root run `node scripts/quay/bench.mjs /path/to/shycodelix-site > result.json`.
The reference checkout is Shy `74021526dab061dc6e347133f881882a7df89143` with
its locked npm tree and Chromium installed. Set CHROME_PATH for a local browser.
No code ships to the game. The harness bundles the real scene, runtime and Three
from that checkout with its existing esbuild and Playwright. It serves the site's
assets on loopback. No Next.js shell, hosted network, or physical phone is measured.

## What is held fixed

- Each GLB must match the Avante CC0 ledger in path, bytes and SHA-256.
  In a separate empty browser context, four parallel no-store requests measure
  cold browser transfer only. Durations overlap. Resource Timing transferSize
  includes Chromium's HTTP overhead estimate. No parsing or GPU upload is timed here.
- After the avatar and background loads finish, require one visible direct clone
  per vehicle with meshes, the authored yaw, ground height, centre and scale.
  The terrace ToyCar, dressing, contact shadow batch and all collision boxes stay.
- The first-person lounge pose looks down toward the quay from the window.
  The foyer uses the game's entry chase view. A neutral step must leave each
  position unchanged. The room clock, daylight and camera stay fixed within a
  series. Read pixels once per state outside timing to distinguish submission
  from visible contribution. Pixel counts apply to the four models together.
- Both viewport profiles request DPR 2. Let the real adaptive renderer settle.
  Abort on a changed camera, lighting, context, canvas or GL buffer, dropped
  context, hidden page or unstable counters. Read renderer.info after each draw.
- Alternate pair order twice (on/off, off/on, on/off, off/on). Warm six frames
  per leg. Pool 30 requestAnimationFrame intervals per leg, 120 per state.
  Report the middle-pair median and nearest-rank p95 in ms. FRAMES and WARM can
  shorten a diagnostic run. These are browser frame intervals, not GPU timestamps.
- Replay 480 identical 60 Hz inputs with a visibility flip every 60 ticks
  against a fresh unmounted simulation. Compare player, bodies and boxes every
  tick. The web controls and engine source remain unchanged.

Run `node scripts/test-parts.mjs quay` to check failure cases and recompute
the recorded statistics from `benches/quay.json`. No speed target. No graphics change.

## Recorded run

Chromium headless, Mesa llvmpipe software WebGL. Every cell lists **off → on**.
The mobile-sized viewport is an emulation. Do not extrapolate to handset GPUs.

| View and GL buffer | Median ms | p95 ms | Calls | Triangles | Changed pixels |
|---|---|---|---|---|---|
| Lounge 265×573 | 69.15 → 137.75 | 89.1 → 157.5 | 50 → 89 | 60,772 → 100,335 | 2,510 |
| Foyer 265×573 | 106.5 → 153.1 | 132.8 → 180.6 | 100 → 152 | 121,741 → 179,158 | 0 |
| Lounge 979×612 | 119.35 → 218 | 150.6 → 281.4 | 56 → 111 | 74,936 → 132,785 | 3,801 |
| Foyer 979×612 | 247.5 → 289.9 | 303.7 → 341.3 | 175 → 260 | 146,061 → 225,663 | 0 |

CityCar, sedan, box and ambulance had 21, 18, 18 and 24 meshes respectively.
The GLB bodies total 5,129,268 bytes. Cold transfer was 5,130,468 browser-reported
bytes over 38.4 ms on loopback. The foyer still submits geometry despite zero
changed pixels. This is a candidate for later visibility work.
