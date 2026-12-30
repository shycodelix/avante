# Absorb MIT is-typedarray for deterministic typed array checks in config and report inputs (R-700)

## Verdict

Absorbed the whole `hughsk/is-typedarray` MIT repository at tag `v1.0.0`,
branch `master`, commit
`0617cfa871686cf541af62b144f130488f44f6fe`, into `vendor/is-typedarray`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b`,
  MIT, author Hugh Kennedy; the licence file has no copyright line;
- package name `is-typedarray`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 5 files; with provenance the vendor tree has 6 files,
  5064 bytes;
- all 5 published files (`LICENSE.md`, `README.md`, `index.js`,
  `package.json`, `test.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-typedarray.js` is the separate
browser-safe ESM adapter. It exports default and named `isTypedArray` and
provenance metadata from `vendor/is-typedarray/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a typed array check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-typedarray`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isTypedArray` equals the raw vendor export on fixed
   and 400 seeded values; `.strict` and `.loose` stay attached and equal raw
   vendor helpers. Proved by fixed and seeded tests.
4. **Typed-array invariants:** all nine strict typed array constructors
   return truthy from the main check; plain arrays, `DataView`, strings,
   numbers, booleans, plain objects, functions, `null` and `undefined` return
   falsy; strict and loose helpers match the raw vendor export on every
   seeded value; results are repeatable and inputs are not mutated. Non
   typed values return the raw vendor's `undefined`; the test compares raw
   parity and falsiness, not a boolean. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-typedarray`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks arrays from a temporary directory outside the
   repository under Node. Proved by the embedded test.
