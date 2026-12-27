# Absorb rgb-hex 4.1.0 (pass 72, R-546)

- Repo: https://github.com/sindresorhus/rgb-hex
- Branch and pinned commit: `main` at commit `49e46afac871cf2adde9b27bce4a6958deffffbd`
- Version and licence: `4.1.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/rgb-hex/` (15 files, 7812 bytes, including `AVANTE-PROVENANCE.md`), no runtime dependencies, no install/postinstall script, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `rgb-hex`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 110 repos (98 whole-tree, 12 component-scoped); licences and notices are 159 entries.

## Call site

`packages/avante-engine-sdk/src/rgb-hex.js` is the adapter. It imports the vendored `rgb-hex`, clamps and rounds the three 0..1 channels, and returns the packed `0xRRGGBB` integer with the same shape as the old helper.

`packages/avante-engine/src/night-street.js` had a hand-written `toHex` that clamped and packed the three channels with bit shifts. The old function is deleted. `nightStreetHaze` now imports and calls the adapter for its deterministic fog colour. The seeded haze output is unchanged: colour `3881810`, rgb `[0.23040691051888817, 0.22955636808725843, 0.32]`, phase `1.0021535153003607`, gain `0.8496`. No speed target.

## Tests

`scripts/test-rgb-hex.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter equals the old packing on 600 seeded RGB arrays, out-of-range and non-number edge values; checks the raw library call; and checks the call site has no old bitwise helper and keeps the deterministic haze colour. `scripts/test-night-street.mjs` still passes. Invariants: vendor tree stays whole and unmodified; valid RGB triples pack to the same integer as before; the haze colour does not move; no vendor file is copied into MIT source; notices and licence entry match the registry.
