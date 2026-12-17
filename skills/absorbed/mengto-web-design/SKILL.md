---
name: mengto-web-design
description: Avoid generic AI-looking web layouts; give each page a clear direction and hierarchy.
source: https://github.com/MengTo/Skills
commit: f83641b8d988b3fb63e20365fd3d47d9cb29dbb7
licence: MIT
---
# Web design without the slop

Use when a page reads like a template: purple gradients, glass cards, emoji labels or weak hierarchy.

Read the design checklist at `docs/design-taste-tobi.md` before you build.
Tobi check: name the four default looks, pick one signature move, run the swap test, watch the overcorrection. Ship code plus the prompt that rebuilds it.

- Pick a direction from the product: editorial, industrial, playful, technical or cinematic. Name it.
- Replace decoration with structure: a real grid, strong type scale, plain labels, one accent.
- Design the first screen around one job; remove sections that only fill space.
- Keep spacing on one scale and align every block to it.
- Use real content and real images; no placeholder lorem, no glowing blobs.
- Give interactive elements clear hover, focus and press states.
- Check at 390 and 1440 in the browser: overflow, contrast, line length, hierarchy.
- Motion should support the direction, not announce itself with endless pulses.

Adapted from MengTo/Skills ui/no-ai-design-slop (MIT) at commit f83641b8; rules only.
