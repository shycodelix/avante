# Absorb MIT is-numeric for deterministic numeric-string checks in config and report inputs (R-719)

## Verdict

Absorbed the whole `miguelmota/is-numeric` MIT repository at no release tag;
pinned master commit
`0e4d69bd2f1a05d5cfd3d0920be7a370beae6313`, branch `master`, into
`vendor/is-numeric`. No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `defeef50f92084933084afb33482f105809ed9f282c89bdd0e28022679e2b11d`,
  MIT, copyright Miguel Mota;
- package name `is-numeric`, version `0.0.9`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  11927 bytes;
- all 5 published files (`CHANGELOG.md`, `LICENSE.md`, `README.md`,
  `is-numeric.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-numeric.js` is the separate browser-safe
ESM adapter. It exports default and named `isNumeric` and provenance
metadata from `vendor/is-numeric/is-numeric.js`. The vendor main is pure UMD
JavaScript with no Node API; with `{trim: false}`, an empty string returns
`true` as in the upstream source. Browser safety is source-level plus Node
import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a numeric-string check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-numeric`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isNumeric` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Numeric predicate invariants:** numbers except `NaN` (including
   infinities) return `true`; numeric strings and whitespace-padded numeric
   strings return `true` by default; empty and whitespace-only strings,
   non-numeric strings, booleans, `null`, `undefined` and plain objects
   return `false`; `{trim: false}` rejects strings with whitespace and
   returns `true` for an empty string; results are boolean and repeatable;
   inputs and options are not mutated. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and an explicit tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-numeric`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure UMD vendor
   main; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
