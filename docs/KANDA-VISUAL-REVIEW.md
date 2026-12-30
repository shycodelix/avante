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

## R-477 apartment lighting comparison

[Shy candidate baf5e7b](https://github.com/shycodelix/shycodelix-site/commit/baf5e7b6d52afc0d016284f7d17305dc1540865e) follows [5c050aa](https://github.com/shycodelix/shycodelix-site/commit/5c050aacc8897c018062fe6e4667e4a8c5a35983). This is local evidence. [PR 119](https://github.com/shycodelix/shycodelix-site/pull/119) has not cleared release.

Use the original room sources at the base revision, Blender 4.3.2 and the script in Shy’s `scripts/asset-authoring/skyhouse_shade.py`. Never feed a shaded file back into the bake. Keep the self-lit atlas tile and alpha untouched. Run `node --test scripts/test-skyhouse-shading.mjs scripts/test-bedside-light.mjs` in Shy. For live lamps compare the same pillow with the lamp off, on and off again. Test the unloaded bed separately.

Look for readable cushion sides and a clean duvet hem. The first lighting attempt merged seats with distant surfaces after baking. The portrait bath view went from 24 draws and 31,578 triangles to 25 and 46,712. Keeping the lighting calculations separate until material conversion and restoring the original culling groups brought both counters back. Always check a neighboring room as well as the changed object.

Capture the original avatar in first person with seed 571, night lights unchanged, DPR 1 and the same camera and step. Compare foyer, kitchen, lounge, bath, bedroom, studio and desk. All 21 pairs matched pose, displayed simulation step, render buffer, draw count and triangle count. Six desktop views needed a repeat to align the HUD readout. GPU resource counters varied as assets loaded. Navigation omitted offscreen test draws between photo stops. Measure frame pacing separately with all draws enabled.

The table gives p50 / p95 milliseconds between render submissions at the stationary foyer spawn (0.7, 0, 6.35). Each run discarded ten frames and measured 30 consecutive intervals. The order was base, candidate, candidate, base on Chromium SwiftShader. There is no speed target or physical phone result.

| Buffer | Draws / triangles | Base run 1 | Candidate 1 | Candidate 2 | Base run 2 |
| --- | --- | --- | --- | --- | --- |
| 390 × 740 | 55 / 74,916 | 96.4 / 185.9 | 100.1 / 144.8 | 108.0 / 274.7 | 98.9 / 254.2 |
| 1440 × 780 | 80 / 91,780 | 463.0 / 630.4 | 531.8 / 870.4 | 567.1 / 764.7 | 657.6 / 943.8 |

Both portrait candidate medians were higher. The tail and desktop results varied too much to infer a device-level cost. Check on target hardware before claiming parity.

## R-477 running basin benchmark

The previous bath probe timed Playwright callback arrivals while a test clock drove animation. Long gaps alternated with near-simultaneous deliveries. That probe cannot separate a game regression from driver scheduling. Keep its observations separate from this series.

Use [the benchmark at 64682f7](https://github.com/shycodelix/shycodelix-site/blob/64682f7de92ddcb2419ff64f2b5748644e3a95b4/scripts/skyhouse-basin-bench.mjs) against two local Shy exports. In each checkout run `npm run build:export` and serve its `out` directory with `PORT=3061 node scripts/serve-static.mjs out` for [096184d](https://github.com/shycodelix/shycodelix-site/commit/096184d8d74320d82b3e0ae13f083a3403cc250b) and port 3062 for [bf35a57](https://github.com/shycodelix/shycodelix-site/commit/bf35a575abb6f4b80b7386b18e0c405bf93d3f65). From the benchmark checkout run one Chromium instance at a time.

```sh
for port in 3061 3062 3062 3061; do
  node scripts/skyhouse-basin-bench.mjs "http://127.0.0.1:$port" 1440
done
```

Use 390 for touch emulation. Set `CHROMIUM_PATH` to use an existing Chromium. Keep the same browser and GPU backend. The approach uses scripted 80 ms steps, normal controls, seed 571 and full drawing. It opens the bath door and starts the tap. The sampler then uses native animation frames and the game's own timestamps after renderer submission. Discard 10 warm-up events, collect 51 consecutive submissions and measure 50 intervals. The median averages the middle pair and p95 uses rank 48. Reject drift in pose, backing size, calls or triangles within the sample. Compare the same pose and buffer across revisions. First person requires a hidden rig, while third person and portrait still require a visible rig.

Chromium 156.0.8078.79, SwiftShader, DPR 1. Both revisions reached (5.95, 0, −0.34), yaw 3.14, pitch −0.612. Desktop submitted 30 draws and 52,732 → 53,052 triangles. Portrait submitted 21 → 20 draws and 45,172 → 45,436 triangles. Portrait ran candidate first while geometry tests were active. The desktop approach overlapped local checks on the first pair. The second pair ran in reverse order. Values below are p50 / p95 milliseconds per submission interval.

| Buffer | Baseline 1 | Candidate 1 | Candidate 2 | Baseline 2 |
| --- | --- | --- | --- | --- |
| 1440 × 780 | 717.4 / 932.9 | 780.1 / 948.2 | 770.3 / 934.6 | 881.3 / 1062.6 |
| 390 × 740 | 207.4 / 282.8 | 198.2 / 245.2 | — | — |

The desktop p95 difference changed sign on reversal (+15.3 ms, −128.0 ms). This did not reproduce a consistent slowdown or establish parity on hardware. Software-rendered submission intervals include browser scheduling. They do not establish GPU execution time, hardware performance or a speed gain.
