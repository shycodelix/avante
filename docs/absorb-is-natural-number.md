# Absorb MIT is-natural-number for deterministic natural number checks in config and report inputs (R-691)

## Verdict

Absorbed the whole `shinnn/is-natural-number.js` MIT repository at tag
`v4.0.1`, branch `master`, commit
`a19fa22c16d1f2b9fafafbcf887efc3cbcd1ae81`, into `vendor/is-natural-number`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4ceea53e36c7ff67a946e9905e50b41f350ef7b107c59afec9b91cbe97fbcaea`,
  MIT, copyright 2014 - 2016 Shinnosuke Watanabe;
- package name `is-natural-number`, version `4.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are pretest, test and coverage only;
- whole repository has 12 files; with provenance the vendor tree has 13
  files, 10237 bytes;
- all 5 published files (`LICENSE`, `README.md`, `index.js`,
  `index.jsnext.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-natural-number.js` is the separate
browser-safe ESM adapter. It exports default and named `isNaturalNumber` and
provenance metadata from `vendor/is-natural-number/index.js`. The vendor
source is pure CommonJS JavaScript with no Node API. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config and report code does not share a natural number predicate.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-natural-number`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, scripts are pretest/test/coverage only. Proved
   by the upstream-pin test.
3. **Adapter parity:** `isNaturalNumber` equals the raw vendor export on
   fixed and 400 seeded values, including option objects and error cases.
   Proved by fixed and seeded tests.
4. **Natural-number invariants:** positive safe integers `1`, `2`, `42` and
   `Number.MAX_SAFE_INTEGER` return `true`; `0`, negative numbers, fractions,
   `Infinity`, `NaN`, numeric strings, `null`, `undefined` and objects return
   `false`; `includeZero: true` makes `0` true only; `includeZero: false` and
   an empty option object keep `0` false; a non-object option or non-boolean
   `includeZero` throws `TypeError`; result is boolean and repeatable; inputs
   are not mutated. Proved by fixed fixtures and 400 seeded parity inputs
   against raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-natural-number`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
