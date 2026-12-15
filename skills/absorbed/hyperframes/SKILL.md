---
name: hyperframes
description: Build HTML video compositions with deterministic timelines, media and a render contract.
source: https://github.com/heygen-com/hyperframes
commit: b07954d2dac349ef13dd17a6084c40c128396a3d
licence: Apache-2.0
---
# HyperFrames

Use when a video piece should be authored as HTML/CSS/JS and rendered frame by frame.

- Read the render contract first: canvas size, frame rate, duration and aspect ratio.
- Structure a composition as timed scenes with one timeline; use the project's GSAP/motion tokens, not a new runtime.
- Keep media local (images, video, audio) and record each asset's source and licence.
- Make the timeline deterministic: seek to any time and get the same frame; avoid wall-clock timers.
- Handle fonts, loading and safe margins before animating detail.
- Render a short preview, inspect key frames, then render the full composition.
- Do not vendor Remotion or any source-available runtime; HyperFrames itself is Apache-2.0.

Adapted from heygen-com/hyperframes (Apache-2.0) at commit b07954d2; contract and workflow rules only.
