# Absorb ISC wrappy for deterministic callback wrapping in config and report inputs (R-728)

## Verdict

Absorbed the whole `npm/wrappy` ISC repository at tag `v1.0.2`, branch
`main`, commit `71d91b6dc5bdeac37e218c2cf03f9ab55b60d214`, into
`vendor/wrappy`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b`,
  ISC, copyright Isaac Z. Schlueter and Contributors;
- package name `wrappy`, version `1.0.2`, `license: ISC`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 7 files; with provenance the vendor tree has 8 files,
  4903 bytes;
- all 4 published files (`LICENSE`, `README.md`, `package.json`, `wrappy.js`)
  match the pinned repository hashes;
- allowed licence list unchanged; ISC was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/wrappy.js` is the separate browser-safe ESM
adapter. It exports default and named `wrappy` and provenance metadata from
`vendor/wrappy/wrappy.js`. The vendor source is pure CommonJS JavaScript
with no Node API; it wraps callbacks and copies callback own properties.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a callback wrapper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `wrappy`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install or prepare hook, test script only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `wrappy` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Callback wrapping invariants:** the wrapper forwards `this` and all
   arguments in order to the wrapped function; returns its result; when the
   result is a function different from the trailing callback, copies the
   callback's own enumerable string keys onto it; does not copy when the
   result is the same callback or not a function; leaves callback properties
   unchanged; and is reusable. Proved by fixed fixtures and 400 seeded
   function/callback/return cases against raw vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under `vendor/wrappy`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks wrapping from a temporary directory outside the
   repository under Node. Proved by the embedded test.
