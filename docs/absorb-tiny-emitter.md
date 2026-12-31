# Absorb MIT tiny-emitter for deterministic in-process events in config and report code (R-725)

## Verdict

Absorbed the whole `scottcorgan/tiny-emitter` MIT repository at tag
`2.1.0`, branch `master`, commit
`a6026cc94da5d2d164104dd30586eee6bb4fb29c`, into `vendor/tiny-emitter`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `aada4c7da6a5be46beadf9d4f40d7dba9e222e57180d46289b2bb9112e65daae`,
  MIT, copyright Scott Corgan;
- package name `tiny-emitter`, version `2.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are the dev test, bundle, minify, build and
  size scripts only;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  77940 bytes;
- all 10 published files (`LICENSE`, `README.md`, `dist/tinyemitter.js`,
  `dist/tinyemitter.min.js`, `index.d.ts`, `index.js`, `instance.js`,
  `package.json`, `test/index.js`, `yarn.lock`) match the pinned repository
  hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/tiny-emitter.js` is the separate browser-safe
ESM adapter. It exports default and named `TinyEmitter` and provenance
metadata from `vendor/tiny-emitter/index.js`. That CommonJS `index.js` is
pure JavaScript with no Node API. The included `dist/tinyemitter.js`,
`dist/tinyemitter.min.js`, `instance.js`, tests and lock file are part of the
whole vendored repository but are not imported by the adapter. Browser
safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an event emitter.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `tiny-emitter`, no `.git` travelled, and all 10 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test/build scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `TinyEmitter` is the raw vendor constructor and the
   default export on fixed and 400 seeded operations. Proved by fixed and
   seeded tests.
4. **Emitter invariants:** `on`, `once`, `emit` and `off` return the emitter
   for chaining; listeners run in registration order with their given
   `this` context and all emitted arguments; `once` listeners run at most
   once; `off(event, callback)` removes both `on` and `once` registrations
   for that callback; an emit iterates a snapshot so listeners added or
   removed during an emit do not change the current emit. Proved by fixed
   fixtures and 400 seeded listener/once/off operations with a model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/tiny-emitter`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks events from a temporary directory outside the
   repository under Node. Proved by the embedded test.
