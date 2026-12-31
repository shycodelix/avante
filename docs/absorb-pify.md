# Absorb MIT pify for deterministic promise-wrapped callback helpers in config and report inputs (R-732)

## Verdict

Absorbed the whole `sindresorhus/pify` MIT repository at tag `v6.1.0`,
branch `main`, commit
`749ba6ad3a5bf746dd9a780d914013764515e554`, into `vendor/pify`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `pify`, version `6.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test and optimization test scripts only;
- whole repository has 15 files; with provenance the vendor tree has 16 files,
  31758 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/pify.js` is the separate browser-safe
ESM adapter. It exports default and named `pify` and provenance metadata from `vendor/pify/index.js`. The vendor source is pure ESM JavaScript
with no Node API; it wraps callback-style functions and objects with a promise.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a promise-wrapped callback helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `pify`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test and optimization test scripts only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `pify` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Promise wrapper invariants:** the wrapped function resolves with the first success value, rejects with the callback error, keeps `this` binding, copies a promise wrapper for object methods while leaving default-excluded `Sync` and `Stream` methods alone, and resolves multiple values as an array only when `multiArgs` is set. Proved by fixed fixtures and 400 seeded callback cases against raw vendor and an explicit Promise model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/pify`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks promise wrapping from a temporary directory outside
   the repository under Node. Proved by the embedded test.
