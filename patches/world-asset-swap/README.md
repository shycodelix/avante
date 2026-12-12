# World asset swap — patches for `shycodelix/shycodelix-site`

The sandbox that made this work could not push to `shycodelix/shycodelix-site`.
These patches hold the four commits, so they can be applied from any machine.

## Where they go

- Repo: `shycodelix/shycodelix-site`
- Base commit: `378077307d049c6b6e14b3f537eef989d9fefb3a`
  (`build(engine): rebuild the artifact against 4c5a59aaec75b771d7d5344f330c88e2db33e9b3`)
- Head commit after apply: `5cb3c4d5bf8ad60be7c1d1f96b3e72a09c78cc9d`
  (a copy of the author's tree; the hash of the copy can differ — the content does not)

## Apply

From the root of the `shycodelix-site` checkout, on the base commit:

```sh
git checkout 378077307d049c6b6e14b3f537eef989d9fefb3a
git am --3way patches/world-asset-swap/*.patch
npm ci
npm run build:export
```

`git am --3way` puts the four commits on the branch, one per patch.
`npm run build:export` rebuilds `out/`. The patches do not carry `out/`:
it is build output and it would duplicate every binary.

## The four commits

1. `fix(world): contain-glb strips only the textures that are actually missing`
2. `feat(world): ship the asset pack at the resolution it was scanned at`
3. `feat(world): a night interior that has light on its ceiling`
4. `docs(world): the before and after frames this pass is judged on`

## Checks that passed on the author's tree

- `node scripts/test.mjs` — 407 pass (the new `test-contain-glb` cases are in it).
- `node scripts/verify-3d-assets.mjs` — 40 assets, sha256 and embedded images match.
- `npm run build:export` — clean.

## Not in these patches

- The 390-wide after frame. The sandbox's software renderer stalls at 2k textures
  at 390 × 844 with DPR 2, so that frame is missing. The 1440-wide before and
  after frames are in patch 4, under `qa-reports/world-pass/`.
