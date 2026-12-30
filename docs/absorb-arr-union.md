# Absorb MIT arr-union for deterministic strict-equality array union in config and report inputs (R-693)

## Verdict

Absorbed the whole `jonschlinkert/arr-union` MIT repository at tag `3.1.0`,
branch `master`, commit
`ede857f5d5082467534e372fd3da45ce5e782e93`, into `vendor/arr-union`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `3672fb6ef1c214578dfee689643516c2685f61ab08d130517ca8ea24f383a840`,
  MIT, copyright 2014-2016, Jon Schlinkert;
- package name `arr-union`, version `3.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 35 files; with provenance the vendor tree has 36
  files, 20232 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/arr-union.js` is the separate browser-safe
ESM adapter. It exports default and named `arrUnion` and provenance metadata
from `vendor/arr-union/index.js`. The vendor source is pure CommonJS
JavaScript with no Node API. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a strict-equality array union
helper. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `arr-union`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `arrUnion` equals the raw vendor export on fixed and
   400 seeded inputs, including error cases. Proved by fixed and seeded
   tests.
4. **Union invariants:** the first argument is mutated and returned; strict
   equality (`indexOf`) decides duplicates; falsy extra arguments are
   skipped; truthy non-array extra arguments are appended as one element;
   duplicates already in the first array are preserved; `NaN` does not equal
   `NaN`; objects compare by reference; a non-array first argument throws
   `TypeError`; inputs are repeated with the same result. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor and an explicit
   reference union.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/arr-union`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks unions from a temporary directory outside the
   repository under Node. Proved by the embedded test.
