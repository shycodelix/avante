# Absorb sindresorhus/hex-rgb 5.0.0 (pass 75, R-552)

- Repo: https://github.com/sindresorhus/hex-rgb
- Branch and pinned commit: `main` at commit `4d8758e16dad74874722a98752c13317cfb09b3e`
- Version and licence: `5.0.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/hex-rgb/` (14 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `hex-rgb`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 113 repos (101 whole-tree, 12 component-scoped); licences and notices are 162 entries.

## Call site

`packages/avante-engine-sdk/src/hex-rgb.js` is the adapter and re-exports `hexRgb` from the whole vendored part.

`packages/avante-engine-sdk/src/render.js` had hand-written `parseInt(value.slice(0, 2), 16)` channel parsing in `luminance()`. It now calls `hexRgb(value)` after the same six-digit hex check. `packages/avante-engine-sdk/src/video-brief.js` had its own `parseInt(hex.slice(start, start + 2), 16)` channel parser; it now calls `hexRgb(hex)` and keeps its own WCAG threshold and contrast ratio formula. WCAG contrast answers are unchanged. No speed target and no speed claim; this is a correctness-preserving replacement.

## Tests

`scripts/test-hex-rgb.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter and raw vendor call equal the old channel parser on 600 seeded colours, the short and alpha forms; checks both call sites have no old channel parser; and proves `render.luminance()` equals the old WCAG formula on 600 seeded colours and still returns `null` for invalid forms. Existing video brief and render tests still pass. Invariants: vendor tree stays whole and unmodified; channel values are identical for every six-digit hex colour; render contrast luminance is unchanged; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add more lines than the local channel parsing removed. It removes the hand-written hex parsing from two call sites into one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
