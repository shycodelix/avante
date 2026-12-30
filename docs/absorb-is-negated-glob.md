# Absorb MIT is-negated-glob for deterministic negated glob checks in config and report inputs (R-705)

## Verdict

Absorbed the whole `jonschlinkert/is-negated-glob` MIT repository at tag
`1.0.0`, branch `master`, commit
`2de28ca1d482212629b2591ecdf9fa5b0c3a7d07`, into `vendor/is-negated-glob`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `65044263853eb2cdc9a4adc749c552bc22a42b62dd94afad7038e5033400b67b`,
  MIT, copyright 2016 Jon Schlinkert;
- package name `is-negated-glob`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 11 files; with provenance the vendor tree has 12
  files, 13525 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-negated-glob.js` is the separate
browser-safe ESM adapter. It exports default and named `isNegatedGlob` and
provenance metadata from `vendor/is-negated-glob/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a negated glob check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-negated-glob`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isNegatedGlob` deep-equals the raw vendor export on
   fixed and 400 seeded values. Proved by fixed and seeded tests.
4. **Negated glob invariants:** a string starting with `!` but not `!(` sets
   `negated: true` and strips only the first `!` in `pattern`; all other
   strings keep the original pattern with `negated: false`; `original` always
   equals the input; strings such as `'!(a)'` and empty string stay
   non-negated; non-strings throw `TypeError('expected a string')`; each
   call returns a new object and inputs are not mutated. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor and an explicit
   predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-negated-glob`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks patterns from a temporary directory outside the
   repository under Node. Proved by the embedded test.
