# Absorb MIT is-obj for deterministic object checks (R-635)

## Verdict

Absorbed the whole `sindresorhus/is-obj` MIT repository at tag `v3.0.0`,
commit `ff6a675e0f51f7e200374b22c3558cb60dbe302a`, into `vendor/is-obj`.
It stays separate from the existing `vendor/is-plain-obj` helper and is not
merged into one helper. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `is-obj`, version `3.0.0`, `license: MIT`, `type: module`,
  exports `./index.js`, engines Node `>=12`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `is-obj@3.0.0` npm tarball has 5 files (index.js, index.d.ts,
  license, package.json, readme.md); all 5 match the pinned repository hashes.
  The whole repository has 14 files; with provenance the vendor tree has 15
  files, 5679 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/is-obj.js` is the separate browser-safe ESM
adapter. It imports `vendor/is-obj/index.js` and exports `isObject` plus
provenance metadata. The vendor module is a function, not a plain-object
predicate; it returns true for arrays, Date, RegExp, Map, Set and functions.
By contrast `isPlainObject` from `is-plain-obj` returns false for arrays and
functions. For example, `isObject([])` is `true` while
`isPlainObject([])` is `false`, and `isObject(() => {})` is `true` while
`isPlainObject(() => {})` is `false`. The module is plain ESM with no Node
API, so browser safety is proved by source inspection and Node import. No
browser build or browser run was made here.

## Call-site evaluation

Production code imports `isPlainObject` for plugin manifest validation. That
call site needs plain objects only and is not equivalent to `is-obj`:
`isPlainObject([])` and `isPlainObject(() => {})` return false where `is-obj`
returns true. Moving those call sites would change behavior, so **0 existing
production call sites were changed**, no code was deleted, and nothing can be
safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-obj`, no `.git` travelled, and all 5 published files match upstream
   hashes. Proved by the vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Separation from is-plain-obj:** both helpers coexist, `isObject` is
   imported from its own adapter, and counterexamples (`[]`, `() => {}`,
   `new Date()`, `new Map()`) show the different behavior. Proved by the
   separation test and `docs/absorb-is-obj.md`.
4. **Object-check invariants:** `isObject` returns true only for non-null
   objects and functions; it returns false for `null`, `undefined`, booleans,
   numbers (`NaN` included), strings and symbols; it returns true for plain
   objects, null-prototype objects, arrays, Date, RegExp, Map, Set and arrow
   functions. Proved by fixed cases and 400 seeded values against raw vendor
   output.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-obj`,
   no production source imports this adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository. Proved by the embedded test.
