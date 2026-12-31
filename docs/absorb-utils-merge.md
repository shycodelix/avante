# Absorb MIT utils-merge for deterministic object merging in config and report inputs (R-730)

## Verdict

Absorbed the whole `jaredhanson/utils-merge` MIT repository at tag
`v1.0.1`, branch `master`, commit
`680a65305312a990751fd32b83bd2c12d67809d4`, into `vendor/utils-merge`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `6e7d699cdd1e4fa837ba7718ea49841aa67201b449ea8b3f9cf274be15974a64`,
  MIT, copyright Jared Hanson;
- package name `utils-merge`, version `1.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  7487 bytes;
- all 5 published files (`.npmignore`, `LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/utils-merge.js` is the separate browser-safe
ESM adapter. It exports default and named `merge` and provenance metadata from
`vendor/utils-merge/index.js`. The vendor source is pure CommonJS JavaScript
with no Node API; it merges enumerable properties of one object into another.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an object merge helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `utils-merge`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test script only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `merge` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Object merge invariants:** when both inputs are truthy, copies each own
   and inherited enumerable string key from the second object onto the first
   in `for...in` order, overwrites existing keys, leaves the second object
   unchanged, and returns the first object itself; when either input is
   falsy, changes nothing and returns the first input; non-enumerable keys
   are not copied. Proved by fixed fixtures and 400 seeded object pairs
   against raw vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/utils-merge`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks merging from a temporary directory outside the
   repository under Node. Proved by the embedded test.
