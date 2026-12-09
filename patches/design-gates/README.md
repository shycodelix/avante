# Patches: the design gates, site half

Four site commits, cut from `shycodelix-site` `origin/main` as it was when this
pass started.

- Repo: `shycodelix/shycodelix-site`
- Base: `57b6232` — `build(export): rebuild out/ with the room fixes and the licences walk`
- Head: `e30801308d10c8bfac63ffd33261edd572229950`

## Apply

```sh
git checkout 57b6232
git am --3way patches/design-gates/0001-*.patch patches/design-gates/0002-*.patch \
              patches/design-gates/0003-*.patch patches/design-gates/0004-*.patch
```

## Order with the earlier batches

`patches/design-harvest/` and `patches/room-fixes/` are **still unapplied** as of
this batch. `origin/main` moved to `57b6232` and already carries the room fixes
and the licences walk, but not the design harvest.

- `patches/room-fixes/` (base `871b67d`) — already in `57b6232`; do not apply it
  again.
- `patches/design-harvest/` (base `871b67d`) — not applied. Its site half is
  **included here as `0001`**, so applying this batch alone is enough. If you
  apply the harvest first, skip `0001` and apply `0002` to `0004`.
- `patches/design-gates/` (this batch, base `57b6232`) — apply last.

## What each commit does

1. **design: vendor the engine's design module and lint.** `tokens.js`,
   `motion.js`, `lint.js` from avante, plus `scripts/design-lint.mjs` and
   `npm run design:lint`. No visual change.
2. **fix(world): the vignette uses the token's paper white, not pure white.**
   `render3d.js` started the frame's vignette at `#ffffff`; it now starts at
   `PRIMITIVES.neutral[50]`, the token layer's warm paper white.
3. **fix(world): the mobile HUD sits on the 4 px grid.** Six spacings in
   `MobileHud.module.css`: 6px and 9px padding, 5px and 6px gaps, a 6px bottom
   pad, a 7px side pad. Now 8px, 4px and 8px.
4. **build(export): rebuild out/ and add the gate captures.**

## Captures

`qa-reports/design-gates/` — `world-before-390.png`, `world-after-390.png`,
`world-before-1440.png`, `world-after-1440.png`. All at DPR 2, native size.

## Design-lint

- Before: 391 findings in 28 of 212 files.
- After: 384 findings in 28 of 212 files.
- Fixed: 1 pure white, 6 off-grid spacings.
- Left, by rule: `no-pure-black-white` 167, `off-grid-spacing` 119,
  `raw-duration` 95, `idle-animation` 2, `no-emoji-label` 1.

## Tests

`node scripts/test.mjs` → 437 pass, 0 fail.
