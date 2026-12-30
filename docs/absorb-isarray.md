# Absorb MIT isarray for deterministic array checks in config and report inputs (R-683)

## Verdict

Absorbed the whole `juliangruber/isarray` MIT repository at tag `v2.0.5`,
branch `master`, commit
`63ea4ca0a0d6b0574d6a470ebd26880c3026db4a`, into `vendor/isarray`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `68f12f6e2c33688699249c01d8f9623c534da20aa71989c57b061b7bc1676d14`,
  MIT, copyright 2013 Julian Gruber;
- package name `isarray`, version `2.0.5`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev `test`;
- whole repository has 10 files; with provenance the vendor tree has 11
  files, 8793 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/isarray.js` is the separate browser-safe ESM
adapter. It exports default and named `isArray` and provenance metadata from
`vendor/isarray/index.js`. The vendor source is pure CommonJS JavaScript with
no Node API. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code uses `Array.isArray` directly and does not
share a fallback helper. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `isarray`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isArray` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Array-check invariants:** actual arrays, including empty and sparse
   arrays, return `true`; primitives, strings, boxed strings, plain objects,
   functions and array-like objects without `Array.isArray` identity return
   `false`; result is always a boolean; repeated calls agree; inputs are not
   mutated. Proved by fixed fixtures and 400 seeded parity inputs against raw
   vendor and `Array.isArray`.
5. **No-copy and separate wiring:** vendor files stay under `vendor/isarray`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
