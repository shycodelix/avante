# undefined (R-746)

## Verdict

Absorbed the whole `jonschlinkert/arr-flatten` MIT repository at tag `1.1.0`,
branch `master`, commit
`2f47651a69aa1603b70a3895084952a95791fa7b`, into `vendor/arr-flatten`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2014-2017, Jon Schlinkert.;
- package name `arr-flatten`, version `1.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 32 files; with provenance the vendor tree has 33 files,
  19140 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/arr-flatten.js` is the separate browser-safe
ESM adapter. It exports default and named `flatten` and provenance metadata from `vendor/arr-flatten/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it recursively flattens nested arrays into a new dense array without mutating the input.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic nested array flattener.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `arr-flatten`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array flatten invariants:** the helper recursively removes every nested array level, keeps non-array values in order, removes empty nested arrays, turns sparse holes and `undefined` values into explicit `undefined` entries, leaves the input unchanged, returns a new array, and throws `TypeError` for `null`. Proved by fixed fixtures and 400 seeded nested arrays against raw vendor and an explicit recursive flatten model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/arr-flatten`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks nested array flattening from a temporary directory outside
   the repository under Node. Proved by the embedded test.
