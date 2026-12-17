---
name: game-studio
description: Run the game loop (design, build, playtest, capture) with local high scores and a next game.
source: https://github.com/openai/plugins
commit: b81fd9eb0c96f5cfa06cab4479560bdec4c52592
licence: MIT
---
# Game studio

Use when a small game or playable scene needs to go from idea to shipped clip.

For any screen or UI inside the game, read `docs/design-taste-tobi.md` before you build.
Tobi check: name the four default looks, pick one signature move, run the swap test, watch the overcorrection. Ship code plus the prompt that rebuilds it.

- Loop order: design → build → playtest → capture. Do not skip a stage.
- Design: one sentence for the player's goal, one for the twist, controls and win/lose state.
- Build: playable in the browser first; use `packages/avante-engine-sdk/src/game-studio.js` for the loop state.
- Playtest: write the evidence (what was tried, score, bug or fix). Playtest cannot close without evidence.
- Capture: one clear clip or screenshot plus the evidence note. Capture cannot close without evidence.
- High scores stay local, sorted high-to-low, top ten; no backend.
- Next game starts only after capture, carrying the previous game id.

Adapted from openai/plugins game-studio (plugin manifest MIT at commit b81fd9eb; no root LICENSE); loop rules only.
