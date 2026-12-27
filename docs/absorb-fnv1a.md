# Absorb @sindresorhus/fnv1a 4.0.0 (pass 74, R-550)

- Repo: https://github.com/sindresorhus/fnv1a
- Branch and pinned commit: `main` at commit `50f1bd936d744524fa912a1ee3dda9c9583e616f`
- Version and licence: `4.0.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/fnv1a/` (12 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `fnv1a`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 112 repos (100 whole-tree, 12 component-scoped); licences and notices are 161 entries.

## Call site

`packages/avante-engine-sdk/src/fnv1a.js` is the adapter. The vendored package returns a BigInt; the adapter calls `fnv1a(bytes, { size: 32 })` and converts the 32-bit result to a Number.

`packages/avante-engine-sdk/src/netcode.js` had a hand-written `fnv1a(bytes)` loop with the FNV offset and prime constants. The old function and its callers are deleted; frame encode and decode now call `fnv1a32(body)` from the adapter. Frame bytes, checksum values and corruption rejection are unchanged. No speed target and no speed claim; the change is a correctness-preserving replacement.

## Tests

`scripts/test-fnv1a.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter and the raw vendor call equal the old checksum on 500 seeded byte arrays, the empty array and all 256 byte values; checks the raw library string hash; and checks the call site has no old hash loop or constants. `scripts/test-absorb-chunk-c.mjs` netcode framing tests still pass. Invariants: vendor tree stays whole and unmodified; 32-bit FNV-1a checksum is identical for every byte array; frame corruption is still rejected; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add more lines than the local hash loop removed. It removes the hand-written checksum algorithm from netcode into a small adapter, not duplicate vendor code. There is no speed target and no speed claim.
