---
name: motion-skills
description: Motion-graphics checklist for kinetic type, data-viz, lower thirds, explainers and easing.
source: https://github.com/iart-ai/motion-skills
commit: eaa73411fc299ef205c89ada88f0d74f018378d1
licence: MIT
---
# Motion skills

Use when a motion-graphic piece needs a shot plan: kinetic type, chart, lower third, explainer or launch clip.

- State the beat: what changes, what moves the eye, what lands.
- Prefer a small set of primitives: fade/slide, mask reveal, count-up, scale pop, camera push.
- Kinetic type: one line per beat, keep text on screen long enough to read twice, align to a baseline grid.
- Data-viz: animate the change, label the final value, keep axes stable and avoid false motion.
- Lower thirds: name and role readable in under two seconds; safe margins for 16:9, 9:16 and 1:1.
- Easing: ease-out to settle, ease-in-out for loops, no linear motion except continuous drift.
- Storyboard before code: frame, duration, text, motion, sound cue.
- Reuse the shared renderer and motion tokens; do not vendor a separate runtime.

Adapted from iart-ai/motion-skills (MIT) at commit eaa73411; condensed checklist, no scripts copied.
