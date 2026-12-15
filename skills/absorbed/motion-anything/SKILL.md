---
name: motion-anything
description: Turn a feeling or intent into a small, restrained motion recipe.
source: https://github.com/nexu-io/motion-anything
commit: 2b780435564058d5bddf2f06e69122a3ac9c0a4c
licence: Apache-2.0
---
# Motion anything

Use when the request describes a feeling ("make it snap", "soft landing", "calm reveal") rather than a curve.

1. Translate the feeling into three words: speed, weight, direction.
2. Pick the closest family: fade, slide, scale, spring, mask, camera or loop.
3. Choose duration, easing and distance from the family; write them as tokens.
4. Keep one focal motion per view and let secondary motion follow.
5. State the accessibility and layout invariants: no layout shift, text stays readable, motion never reduced.
6. Verify the result against the feeling in the browser.

Adapted from nexu-io/motion-anything (Apache-2.0) at commit 2b780435; intent mapping only, no runtime copied.
