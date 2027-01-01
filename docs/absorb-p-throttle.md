# Absorb MIT p-throttle 8.1.1 for bounded agent call rates (R-789)

## Verdict

Absorbed the whole `sindresorhus/p-throttle` MIT repository at tag `v8.1.1`,
branch `main`, commit
`09f6e9503dd590b9a3c9e33711ff65a23cf1032b`, into `vendor/p-throttle`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `p-throttle`, version `8.1.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; scripts are dev/test
  only (`test` and `test-gc`), no install, prepare, prepack or prepublish hook;
- whole repository has 15 files; with provenance the vendor tree has 16 files,
  88161 bytes;
- all 5 published files (`index.js`, `index.d.ts`, `license`, `package.json`,
  `readme.md`) match the npm tarball and the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed;
- counts after absorb: 280 repos / 267 whole-tree / 13 component-scoped / 341 licences.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/p-throttle.js` is the separate browser-safe
ESM adapter. It exports default and named `pThrottle` and provenance metadata
from `vendor/p-throttle/index.js`. The vendor source is pure ESM JavaScript
with no Node API; it limits how many async tool or model calls start in an
interval window and supports `strict`, `signal`, `onDelay` and `weight`.
Browser safety is source-level plus Node import. **No browser run was made**,
and no browser build was made. Proved by Node import, including from the
embedded mirror outside the repository.

## Call-site evaluation

Existing Telegram and agent loops already have local limiters or guards, so no
single shared call site needs this adapter yet. **0 existing production call
sites were changed**, no code was deleted, and nothing can be safely halved.
No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `p-throttle`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by `scripts/test-p-throttle.mjs` and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, dev-only scripts. Proved by the upstream-pin
   test.
3. **Fail-before/pass-after rate limit:** an unthrottled fan-out of 6 calls
   starts every call inside the same 40ms window and violates the 2-per-40ms
   limit; `pThrottle({limit: 2, interval: 40})` spaces calls so no 2-call
   window exceeds the limit, preserves order and returns all results. Proved
   by the named fail-before/pass-after test.
4. **Seeded property:** 12 seeded rounds with limit 1–3 and interval 30ms
   never exceed the configured limit in any interval window (allowing 10ms
   Node timer jitter) and preserve call order and results. Proved by the
   seeded test.
5. **Validation:** non-finite limit/interval, negative limit/interval,
   non-function weight and weight with interval 0 throw explicit `TypeError`.
   Proved by the validation test.
6. **No-copy and separate wiring:** vendor files stay under
   `vendor/p-throttle`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the vendor test and `check-absorb`.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and throttles calls from a temporary directory outside the
   repository under Node. Proved by the embedded test.
