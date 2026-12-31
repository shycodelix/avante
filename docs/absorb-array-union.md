# Absorb MIT array-union 3.0.1 for array union with Set dedupe (R-763)

## Verdict

Absorbed the whole `sindresorhus/array-union` MIT repository at tag `v3.0.1`,
branch `main`, commit
`c9e401d946d70eb46149ad67973c911c6ad2a335`, into `vendor/array-union`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `array-union`, version `3.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  6008 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-union.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayUnion` and provenance metadata from `vendor/array-union/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it flattens each argument array by one level and removes duplicates with Set.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an array union helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-union`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array-union invariants:** the helper flattens each argument array by one level, skips holes in those arrays, keeps non-array arguments as values, and removes duplicates with Set SameValueZero semantics so `NaN` appears once, negative zero becomes positive zero, and first-seen order is kept. Proved by fixed fixtures and 400 seeded argument lists against raw vendor and an explicit one-level flatten and SameValueZero dedupe model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-union`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks array union and dedupe from a temporary directory outside
   the repository under Node. Proved by the embedded test.
