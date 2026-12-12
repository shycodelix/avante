# 0001 — The light, as numbers a capture can be tied to

Consumer: `shycodelix/shycodelix-site` at **`169833f`**. Patch: `the-light-as-numbers.patch`.
Files: `components/openworld/render3d.js`, `scripts/check-lighting.mjs`.

`stats().lighting` now reports the phase, the exposure, the tone mapping,
the fog colour and density, whether the environment is the HDRI or the
synthetic fallback, the one sun (intensity, colour, height, map size, radius)
and the hemisphere fill.

No value changed. This is the measurement the tuning needs, and a gate that
keeps the four rules true: ACES set once, one `DirectionalLight`, one
`FogExp2`, and fog, exposure and sun all read from the phase palette.

Gate: esbuild parses the renderer; `node --test scripts/check-lighting.mjs`
5/5.

**Not viewed:** whether it reads right is a picture. Capture `/os` (the world,
default hour) at 390 and 1440 wide, devicePixelRatio 2, and send me
`stats().lighting` with it — the numbers say what the capture was taken
under.

## How this was checked

- `git apply --check` on a clean tree of `169833f` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
