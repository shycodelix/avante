# Absorb parse-ms 5.0.0 (pass 97, R-530)

- Repo: https://github.com/sindresorhus/parse-ms
- Branch and pinned commit: `main` at `c065907a36031d0ec5eadd99d93d5a4caf48c376`
- Version and licence: `5.0.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/parse-ms/` (13 upstream files plus `AVANTE-PROVENANCE.md`, 14 files, 14828 bytes), no runtime dependencies, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `parse-ms`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`.

## Call site

`packages/avante-engine-sdk/src/parse-ms.js` is the small adapter. It imports the vendored `parseMilliseconds` and formats the tool-call timer. `packages/avante-engine-sdk/src/panel.js` imports and re-exports `formatTimer`; the old hand-written minute/rest decomposition is deleted from `panel.js`.

The old code printed `1m 60s` at `119999` ms because it rounded the seconds remainder to 60 without carrying into minutes. The adapter carries 60 rounded seconds into the next minute and prints `2m 00s`.

## Tests

`scripts/test-parse-ms.mjs` (4 tests) checks the whole tree and licence hashes, compares the new adapter with the old reference on 1200 seeded inputs, proves the carry bug before and after, and checks the call site has no old decomposition. Invariants: valid old outputs are unchanged; a timer never reports `60s` in the minute field; negative, NaN and Infinity inputs still map to `0ms`. No speed target. No clipfarm push.
