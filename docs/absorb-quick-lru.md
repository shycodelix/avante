# Absorb quick-lru 8.0.0 (pass 66, R-536)

- Repo: https://github.com/sindresorhus/quick-lru
- Branch and pinned commit: `main` at tag `v8.0.0`, commit `651b51f02e3bae95918c51d8f4fd4fb5d8effda2`
- Version and licence: `8.0.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/quick-lru/` (13 upstream files plus `AVANTE-PROVENANCE.md`, 14 files, 131806 bytes), no runtime dependencies, no postinstall scripts, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `quick-lru`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`.

## Call site

`packages/avante-engine-sdk/src/quick-lru.js` is the small adapter. It imports the vendored `QuickLRU` and exposes `createBoundedCache(maxSize)`.

`packages/avante-engine-sdk/src/reminders.js` `cronSets` had a hand-written bounded cache:

```js
const CRON_SETS = new Map();
...
if (CRON_SETS.size > 500) CRON_SETS.clear();
CRON_SETS.set(key, sets);
```

It now uses `const CRON_SETS = createBoundedCache(500);` and keeps `CRON_SETS.has(key)` / `CRON_SETS.get(key)` / `CRON_SETS.set(key, sets)`. The hand-written `new Map()` cache and the clear-all cap line are deleted. The reported `.size` stays at most 500 and a new entry now evicts the least recently used one instead of clearing all 500. Upstream quick-lru documents that it can store up to `2 × maxSize - 1` items for speed, so the cache holds at most 999 parsed cron lines and memory stays bounded. The parsed sets for every cron line are unchanged. No speed target.

## Tests

`scripts/test-quick-lru.mjs` checks the whole tree and licence/provenance hashes, proves the adapter matches a direct vendored `QuickLRU` instance over 1200 seeded operations, calls `cronSets` on 620 distinct valid cron lines so the 500-entry cache turns over, and checks every returned set is correct and the call site stays untouched. The R-538 invariant test inserts 2000 keys and proves reported `.size` stays at or below 500, stored entries stay at or below 999, and the newest key stays present (pass 67). Invariants: reported `.size` never exceeds `maxSize` and stored keys never exceed upstream's `2 × maxSize - 1`; a cached `null` value (invalid cron line) still reports `has(key) === true` and returns `null`; a read key survives the oldest writes while unread old keys are evicted; cron results are the same after cache turnover; the call site has no hand-written `CRON_SETS` Map or clear-all cap. No clipfarm push.
