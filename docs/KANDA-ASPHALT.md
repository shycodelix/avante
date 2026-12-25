# Lantern Lane wet asphalt roughness streaks

Use this recipe when a wet road under a vending light looks uniformly polished. First check that the light already strikes the road at a grazing angle. A roughness mask redistributes its highlight. It cannot create a reflection of the vending artwork.

## Material

The original R-186 generator lives in `packages/avante-engine/src/wet-asphalt.js`. Mirror that one file beside the existing room-session module in Shy. No downloaded textures, external references or new dependencies. The three independent fields use the existing slot seed for the film, fine ripples and grit. Periodic interpolation keeps wet patches continuous across tile edges. Changing puddle count or decoration order cannot advance a shared random stream.

In Shy’s `lib/penthouse/rain-scene.js`, leave the color and bump grain alone. Build one linear 128 × 128 RG8 DataTexture, with roughness in green for Three’s MeshStandardMaterial. Repeat it 6 × 12 on the 7.2 × 16.2 metre road. Use linear magnification and trilinear minification to limit shimmer. Keep the material scalar at 0.65. The CPU texels occupy 32,768 bytes. The ideal eight-level RG8 chain occupies 43,690 bytes before driver padding. No extra image transfer or shader sample. The scene’s texture disposal traversal owns this map.

## Repeatable check

Use a Shy checkout with Three and Playwright installed. From Engine, set SHY_SITE to its absolute path and CHROME_PATH to Chromium. Run these commands consecutively without another GPU workload.

```sh
KANDA_SITE="$SHY_SITE" node --test scripts/test-rain-block.mjs
SOFTWARE=1 node scripts/lantern-asphalt-qa.mjs /tmp/lane --capture
SOFTWARE=1 node scripts/lantern-asphalt-qa.mjs /tmp/lane
node scripts/lantern-mobile-fallback.mjs "$ORIGIN"
node "$SHY_SITE/scripts/rain-block-browser.mjs" "$ORIGIN"
```

The QA harness reads the pre-change renderer from Shy git at 4b8e72e718039484699ded100f5ab533f8225af5. All other modules and bench bytes come from the same checkout. Use BASE to select another known shared-grain baseline. At spawn, look down 0.17 radians and stop after 120 completed 60 Hz ticks. Verify matching camera matrices, lights, bench state, draw calls, triangles and actual WebGL sizes. Phone and desktop use full-stage canvases at 390 × 844 and 1440 × 900 CSS pixels, DPR 2 capped by the renderer at 1.5. The in-game HUD takes space in normal play.

Use native buffer crops in x, y, width, height order. On mobile compare road (140,772,305,317) and vending control (248,392,88,178). On desktop compare road (874,823,412,338) and control (1015,418,130,190). Expect visible irregular broken glints and pixel-identical controls. Reject broad liquid stripes, altered geometry and shifted lights.

Time four A/B pairs in AB BA BA AB order. Exclude startup, capture and readback. After twelve warm frames record 32 animation frame intervals per run. Compare median run p50 and nearest-rank p95 plus their ranges. Investigate changes over 10% before shipping. This is a software WebGL comparison when SOFTWARE=1. Physical mobile play still needs device testing.

## R-186 observations

Chromium SwiftShader, Three r187. Each cell shows the median of four runs in milliseconds with the range in parentheses. Each run has 32 intervals. No speed target or physical phone result.

| Buffer | Version | p50 | p95 | Draws | Triangles |
| --- | --- | --- | --- | --- | --- |
| 585 × 1266 | Grain | 191.6 (175.0–199.9) | 350.0 (199.9–400.0) | 65 | 16,934 |
| 585 × 1266 | Separate | 183.3 (166.7–183.3) | 341.7 (316.6–366.6) | 65 | 16,934 |
| 2160 × 1350 | Grain | 974.9 (925.0–975.0) | 2008.3 (1766.6–2299.9) | 80 | 33,218 |
| 2160 × 1350 | Separate | 941.7 (916.6–983.3) | 1958.2 (1816.6–2033.3) | 80 | 33,218 |

The blue channel’s mean absolute vertical difference divided by its horizontal difference rose from 1.76 to 3.48 on mobile and 1.65 to 2.97 on desktop. This supports the visible transverse streaks. Controls differed by 0 of 15,664 and 0 of 24,700 pixels. The first mobile p95 pair worsened by 150.2 ms. Variation across repeats prevents a speed claim.
