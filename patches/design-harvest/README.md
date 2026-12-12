# Patches: the design harvest, site half

One site commit, cut from `shycodelix-site` `origin/main` as it was when this
pass started.

- Repo: `shycodelix/shycodelix-site`
- Base: `871b67d` — `build(export): rebuild out/ for the creator room`
- Head: `f74f0eb64ff2a87639cfdadab4fd8cf87eb732f7`

## Apply

```sh
git checkout 871b67d
git am --3way patches/design-harvest/0001-*.patch
```

## What it does

- Vendors `packages/avante-engine/src/design/` from avante: `tokens.js`,
  `motion.js`, `lint.js`. Same files, same rules, one owner.
- Adds `scripts/design-lint.mjs` and `npm run design:lint` (`app` and
  `components`). It reports by default; `--strict` exits 1 on a finding.
- No visual change: nothing imports the tokens yet, and no stylesheet was edited.

## First run

```
design-lint: 381 finding(s) in 28 of 209 files
```

The largest groups are `off-grid-spacing` in the open-world HUD sheets and
`no-pure-black-white` in the 3D renderer. Fixing them is the next pass, one rule
at a time, with captures.

## Note on the base

The room-fix batch and the skills mirror are separate patch sets with their own
bases. This one touches `package.json` and adds new files only, so it applies on
`871b67d` without them. If the other two land first, `git am --3way` resolves the
`package.json` hunk.
