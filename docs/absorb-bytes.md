# Absorb MIT bytes for deterministic byte-size parsing and formatting in config and report inputs (R-726)

## Verdict

Absorbed the whole `visionmedia/bytes.js` MIT repository at tag `3.1.2`,
branch `master`, commit
`9ddc13b6c66e0cb293616fba246e05db4b6cef4d`, into `vendor/bytes`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `e3b44af066615de2ea48d18d852d0762f18c0b2efcea714fa48a6f729d405b85`,
  MIT, copyright TJ Holowaychuk and Jed Watson;
- package name `bytes`, version `3.1.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are dev lint and test scripts only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  29717 bytes;
- all 5 published files (`History.md`, `LICENSE`, `Readme.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/bytes.js` is the separate browser-safe ESM
adapter. It exports default and named `bytes` and provenance metadata from
`vendor/bytes/index.js`. The vendor source is pure CommonJS JavaScript with
no Node API; it handles byte parsing and formatting. Browser safety is
source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a byte-size converter.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `bytes`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev lint and test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `bytes` and its `.parse`/`.format` properties are the
   raw vendor export on fixed and 400 seeded values. Proved by fixed and
   seeded tests.
4. **Byte conversion invariants:** parse uses binary multiples of 1024 for
   `kb`/`mb`/`gb`/`tb`/`pb` and floors the result; format selects the unit
   at those thresholds, keeps negative values, strips trailing zeros unless
   `fixedDecimals` is set, honours separators, and returns `null` for
   non-finite or non-string/number values; format then parse stays within
   rounding tolerance; results are repeatable and inputs are not mutated.
   Proved by fixed fixtures and 400 seeded parse/format inputs against raw
   vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under `vendor/bytes`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
