---
name: hatch-pet
description: Stand up a small pet or avatar sprite from an idea, with a compact state set.
source: https://github.com/openai/skills
commit: 49f948faa9258a0c61caceaf225e179651397431
licence: Apache-2.0
---
# Hatch a pet

Use when the Desktop OS, Streamer Room or a page needs a small creature or avatar sprite.

- Write the character in one line: kind, silhouette, one accent colour, one readable feature.
- Keep the state set small: idle, walk, happy, surprised, sleep. Five is enough for a first pet.
- Design at a size that reads on a 390px screen; keep a 1px outline or clear contrast against both themes.
- Use a simple sprite sheet or atlas with named cells and transparent unused cells.
- Store the sprite, a small `pet.json` (name, cell size, states) and the licence/source note together.
- Check the contact sheet before shipping; reject blurry upscales and mismatched baselines.
- Follow the project's native-resolution rule.

Adapted from openai/skills hatch-pet (Apache-2.0) at commit 49f948fa; condensed workflow only.
