# Kanda Afterlight visual review

Kanda Afterlight runs on [Shy’s Play page](https://shycodelix.vercel.app/play/). Skyhouse is the first playable interior. Avante owns the fixed-step JavaScript room simulation; Shy owns the Three.js scene, assets, touch controls and deployment. Review changes against the hosted game, not an offline render alone. A Blender render or bake can be authoring evidence, but is not a browser performance test.

## One review loop

1. Write a short shot brief: what the player should notice, room and camera, lighting state, acceptable cost, and a clear stop condition. For interactions include the input, the object's starting state and the expected result. Use original or appropriately licensed assets.
2. Capture the baseline from a named commit or deployment. Record the viewport, rendering backend, camera, room and lighting; for motion or physics also record the input sequence and simulation step. Keep desktop and phone-size evidence separate.
3. Change one thing, then re-run the same capture and input sequence on the candidate. Look for material/lighting regressions, clipping, carry and drop behavior, and input/layout breakage. Deterministic simulation steps are not a promise of bit-identical WebGL images across devices.
4. If a worker is available, give it only the relevant files, expected result, checks and stopping point. An independent reviewer reports observed problems and how to reproduce them; the lead verifies the evidence and owns edits. Never mark unrun checks as passed.
5. Keep the better pass. Stop when the acceptance check passes or the agreed budget is spent. Note test/preview results separately from the production check, including any real-device verification that is still missing.

## Project entry points

- [Shy’s Skyhouse 3D pipeline](https://github.com/shycodelix/shycodelix-site/blob/main/docs/SKYHOUSE-3D-PIPELINE.md): browser capture commands and the hosted game release checks.
- [Ava’s coding playbook](https://github.com/shycodelix/shycodelix-site/blob/main/docs/ava-coding-playbook.md): the same brief, independent review and compare/fix loop for relevant Telegram turns. It does not authorize tools, installs, provider changes or spend.
