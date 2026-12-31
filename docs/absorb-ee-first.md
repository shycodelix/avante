# Absorb MIT ee-first for deterministic first-event listener helpers in config and report inputs (R-733)

## Verdict

Absorbed the whole `jonathanong/ee-first` MIT repository at tag `1.1.1`,
branch `master`, commit
`512e0ce4cc3643f603708f965a97b61b1a9c0441`, into `vendor/ee-first`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `965ef284f7f4c176842ec2e87fa13e79feed777d56d7a21a5a3b38f1bb6dc288`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2014 Jonathan Ong me@jongleberry.com;
- package name `ee-first`, version `1.1.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test and coverage scripts only;
- whole repository has 7 files; with provenance the vendor tree has 8 files,
  10087 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/ee-first.js` is the separate browser-safe
ESM adapter. It exports default and named `eeFirst` and provenance metadata from `vendor/ee-first/index.js`. The vendor source is pure CommonJS JavaScript
with no Node API; it listens for the first event across event emitters and removes every paired listener.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a first-event listener helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `ee-first`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test and coverage scripts only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `eeFirst` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **First-event listener invariants:** the helper attaches one listener per emitter-event pair, returns a thunk that can receive the callback later or cancel cleanup, calls the callback exactly once with the first event arguments, and removes every listener on all emitters after the call or after `cancel()`. It throws clear `TypeError`s for a non-array input and for a member that is not an `[emitter, ...events]` array. Proved by fixed fixtures and 400 seeded emitter cases against raw vendor and an explicit listener model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/ee-first`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks first-event handling from a temporary directory outside
   the repository under Node. Proved by the embedded test.
