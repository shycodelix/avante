# Absorb MIT is-buffer for deterministic Buffer-like value checks in config and report inputs (R-684)

## Verdict

Absorbed the whole `Feross/is-buffer` MIT repository at commit
`ec4bf3415108e8971375e6717ad63dde752faebf` (no git tag), branch `master`,
into `vendor/is-buffer`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `c7cc929b57080f4b9d0c6cf57669f0463fc5b39906344dfc8d3bc43426b30eac`,
  MIT, copyright Feross Aboukhadijeh;
- package name `is-buffer`, version `2.0.5`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev test scripts;
- whole repository has 10 files; with provenance the vendor tree has 11
  files, 7126 bytes;
- all 5 published files (`LICENSE`, `README.md`, `index.d.ts`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-buffer.js` is the separate browser-safe
ESM adapter. It exports default and named `isBuffer` and provenance metadata
from `vendor/is-buffer/index.js`. The vendor source is pure CommonJS
JavaScript that checks `constructor.isBuffer`; it uses no Node API, no
`require`, no `process` and no global `Buffer` constructor. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config and report code does not share a Buffer-like predicate.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-buffer`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isBuffer` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Buffer-like invariants:** `null`, `undefined`, plain objects, arrays,
   strings and objects with no constructor return `false`; `Buffer.from`
   values in Node return `true`; objects whose constructor has an
   `isBuffer` function return that predicate result; boolean-returning
   predicates yield boolean results; repeated calls agree; inputs are not
   mutated. Proved by fixed fixtures and 400 seeded parity inputs against
   raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-buffer`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `__dirname` or
   the global `Buffer` constructor; docs state browser safety is source-level
   plus Node import with no browser run. Proved by the boundary test and
   docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
