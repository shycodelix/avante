---
name: motion-design
description: Timing, easing, choreography and Disney principles for UI and product motion.
source: https://github.com/LottieFiles/motion-design-skill
commit: d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb
licence: MIT
---
# Motion design

Use when a motion decision needs a reason: duration, easing, stagger, sequence or feel.

- Start from the feeling and the job: enter, feedback, transition, ambient or exit.
- Pick a duration from purpose, not taste: press feedback is fast, page transitions are slower, ambient motion loops slowly.
- Use one easing vocabulary: ease-out for entrances and feedback, ease-in for exits, spring only when overshoot is meaningful.
- Choreograph in groups: one lead, a short stagger, no two competing focal points.
- Apply Disney principles where they help: anticipation, follow-through, overlap, squash and stretch, staging.
- Motion stays on. Never add a reduced-motion branch.
- Reuse the engine's motion tokens (`packages/avante-motion`, `--dur-*`, `--ease-*`); do not invent a one-off curve.
- Check the result: hierarchy clear, duration fits, no layout shift, transform/opacity only.

Adapted from LottieFiles/motion-design-skill (MIT) at commit d77a9fc8; summary and rules only.
