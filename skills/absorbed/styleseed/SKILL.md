---
name: styleseed
description: Design-method engine with interaction patterns, token choices and rendered verification.
source: https://github.com/bitjaru/styleseed
commit: 8ecb3027c0bb482083a24a9141e7a74b0b8ae133
licence: MIT
---
# StyleSeed

Use when a page or component needs a project-specific design method instead of a generic template.

Read the design checklist at `docs/design-taste-tobi.md` before you build.
Tobi check: name the four default looks, pick one signature move, run the swap test, watch the overcorrection. Ship code plus the prompt that rebuilds it.

- Read the project's existing tokens, type, spacing, radius and motion first. Keep them unless the task changes them.
- Pick one workflow: setup, layout, tokens, review, rendered verification or update.
- Choose an interaction pattern from the pattern library, then state why it fits the content.
- Prefer a small set of patterns over a pile of effects.
- Verify in the browser at 390 and 1440: hierarchy, overflow, contrast, focus and interaction states.
- Record any token change in the design system; do not leave a one-off value in a component.
- Motion stays on; interactive elements get hover, focus and press states.

Adapted from bitjaru/styleseed (MIT) at commit 8ecb3027; method summary only, no engine code copied.
