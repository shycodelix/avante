# Absorb MIT fast-safe-stringify for deterministic safe JSON-like stringification in report and config inputs (R-680)

## Verdict

Absorbed the whole `davidmarkclements/fast-safe-stringify` MIT repository at
tag `v2.1.1`, branch `master`, commit
`98076ea2d8719e0c95c5d056ffd61f16ca53dbae`, into
`vendor/fast-safe-stringify`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `f0ffe1359ba08038bb99f194c80fbb4f2aae216e749e97b2cd6b006d1861e27b`, MIT,
  copyright 2016-2018 David Mark Clements, Matteo Collina and Ruben
  Bridgewater;
- package name `fast-safe-stringify`, version `2.1.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev `test` and `benchmark`;
- whole repository has 11 files; with provenance the vendor tree has 12
  files, 40456 bytes;
- all 10 published files (`.travis.yml`, `CHANGELOG.md`, `LICENSE`,
  `benchmark.js`, `index.d.ts`, `index.js`, `package.json`, `readme.md`,
  `test-stable.js`, `test.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/fast-safe-stringify.js` is the separate
browser-safe ESM adapter. It exports `stringify`, `stableStringify`, default
`stringify` and provenance metadata from
`vendor/fast-safe-stringify/index.js`. The vendor source is pure CommonJS
JavaScript with no Node API. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report writers use `JSON.stringify` locally and do not
share a circular-safe serializer. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `fast-safe-stringify`, no `.git` travelled, and all published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test/benchmark scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `stringify` equals the raw vendor export on fixed and
   400 seeded values; `stableStringify` equals `stringify.stable`. Proved by
   fixed and seeded tests.
4. **Safe JSON invariants:** acyclic JSON-safe values produce the same text as
   `JSON.stringify` (or `undefined` for `undefined`); circular objects and
   arrays use `[Circular]` and restore the input graph after the call;
   stable mode sorts object keys; unsupported BigInt input returns the vendor
   fallback string; inputs are not mutated. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and `JSON.stringify`.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/fast-safe-stringify`, no production source imports the adapter,
   and `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
