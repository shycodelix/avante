# Absorb sindresorhus/p-map 7.1.2 (pass 85, R-568)

- Repo: https://github.com/sindresorhus/p-map
- Branch and pinned commit: `main` at commit `0efc93a561d6b6953153eca1b610d3cf3488a95d`
- Version and licence: `7.1.2`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/p-map/` (17 upstream files plus `AVANTE-PROVENANCE.md`, 18 files, 381,736 bytes; no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `p-map`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 119 repos (107 whole-tree, 12 component-scoped); licences and notices are 168 entries.

## Call site

`packages/avante-engine-sdk/src/p-map.js` is the adapter: `mapPool(items, limit, worker)` coerces the iterable, rejects a non-finite or below-1 limit with `RangeError("limit must be at least 1")`, returns `[]` for an empty input without calling the worker, and calls the whole vendored default `pMap` with `concurrency: Math.max(1, Math.floor(limit))`.

`packages/avante-engine-sdk/src/media-compute.js` had a hand-written `mapPool()` helper that allocated lane arrays and looped over `Promise.all(lanes)`. The exported `mapPool` and `MediaCompute.mapPool` API now imports from the adapter and the helper loop is deleted. The adapter keeps order, bounded in-flight work, the old fractional-limit flooring, sync-iterable input, empty-input behavior and worker error propagation. No vendor file is copied into MIT source.

## Tests

`scripts/test-p-map.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves seeded adapter results match raw vendor `pMap` while preserving order and using the bounded lanes; covers bad limits, empty inputs, generators and worker rejection; and checks the SDK and embedded call sites import the adapter and delete the hand-written pool. `scripts/test-media-compute.mjs` keeps the existing `mapPool` concurrency/order/limit test.

## Limits

This absorb does not halve the changed area: the vendor tree, provenance, registry, licence, notices, generated files and tests add far more lines than the one hand-written helper removed. It replaces that helper with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
