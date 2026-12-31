# Absorb MIT is-observable for deterministic observable checks in config and report inputs (R-717)

## Verdict

Absorbed the whole `sindresorhus/is-observable` MIT repository at tag
`v3.0.0`, branch `main`, commit
`89da41f26c54167652ea766048efd5f01dc9cdc4`, into `vendor/is-observable`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright Sindre Sorhus;
- package name `is-observable`, version `3.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 13 files; with provenance the vendor tree has 14 files,
  5975 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-observable.js` is the separate
browser-safe ESM adapter. It exports default and named `isObservable` and
provenance metadata from `vendor/is-observable/index.js`. The vendor source
is pure ESM JavaScript with no Node API; it checks `Symbol.observable` when
defined and falls back to `'@@observable'`. Browser safety is source-level
plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an observable check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-observable`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isObservable` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Observable predicate invariants:** a truthy object whose
   `Symbol.observable` method returns itself returns `true` when
   `Symbol.observable` is defined, and the symbol branch wins over
   `'@@observable'`; a method returning another value returns `false`;
   without the symbol, a truthy object whose `'@@observable'` method returns
   itself returns `true` and a method returning another value or a
   non-function property returns `false`; falsy values and plain objects
   return `false`; results are boolean and repeatable; inputs are not
   mutated. Proved by fixed fixtures and 400 seeded parity inputs against
   raw vendor and an explicit tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-observable`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
