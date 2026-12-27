# Absorb sindresorhus/p-timeout 8.1.0 (pass 82, R-564)

- Repo: https://github.com/sindresorhus/p-timeout
- Branch and pinned commit: `main` at commit `4a2445f4e9b7cc5b1902cbc54ef55e210acafd45`
- Version and licence: `8.1.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/p-timeout/` (13 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `p-timeout`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 118 repos (106 whole-tree, 12 component-scoped); licences and notices are 167 entries.

## Call site

`packages/avante-engine-sdk/src/p-timeout.js` is the adapter: `withTimeout(promise, ms, label)` calls the whole vendored `pTimeout` with `milliseconds` and a message of `${label} timed out after ${milliseconds}ms`.

`packages/avante-engine-sdk/src/local-lane.js` had a hand-written `withTimeout()` helper that used `setTimeout` and `Promise.race`. The probe and completion turn now import the adapter and the helper is deleted. The adapter keeps the exact probe and turn timeout messages, resolves and rejects the input promise unchanged, and clears its timer when the promise settles first. No vendor file is copied into MIT source.

## Tests

`scripts/test-p-timeout.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter matches the raw vendor module and preserves exact timeout messages on seeded cases; checks the call site imports the adapter, deletes the hand-written timer race, and keeps the embedded mirror in sync. `scripts/test-local-lane-timeout.mjs` proves the completion turn receives the full turn budget through the default transport and that probe and completion timeouts keep their exact messages and retry bounds.

## Limits

This absorb does not halve the changed area: the vendor tree, provenance, registry, licence and notices add far more lines than the one hand-written helper removed. It replaces that helper with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
