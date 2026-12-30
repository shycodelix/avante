# Absorb MIT is-positive for deterministic positive number checks in config and report inputs (R-707)

## Verdict

Absorbed the whole `kevva/is-positive` MIT repository at tag `3.1.0`,
branch `master`, commit
`c9b30e71d704cd30fa71f2edd1ecc7dcc4985493`, into `vendor/is-positive`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f`,
  MIT, copyright Kevin Martensson;
- package name `is-positive`, version `3.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  3738 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-positive.js` is the separate browser-safe
ESM adapter. It exports default and named `isPositive` and provenance
metadata from `vendor/is-positive/index.js`. The vendor source is pure
CommonJS JavaScript with no Node API. Browser safety is source-level plus
Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a positive number check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-positive`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isPositive` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Positive number invariants:** positive numbers, positive fractions,
   `Infinity`, `Number.MAX_VALUE` and boxed positive numbers return `true`;
   `0`, `-0`, negative numbers, `NaN`, numeric strings, booleans, `null`,
   `undefined`, objects, arrays, functions, bigints and symbols return
   `false`; results are boolean and repeatable; inputs are not mutated.
   Proved by fixed fixtures and 400 seeded parity inputs against raw vendor
   and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-positive`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
