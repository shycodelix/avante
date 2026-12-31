# Absorb MIT array-shuffle 4.1.0 for seeded array shuffling (R-771)

## Verdict

Absorbed the whole `sindresorhus/array-shuffle` MIT repository at tag `v4.1.0`,
branch `main`, commit
`7a3bd16755529d8b2caebe357a74d71a7e5f022c`, into `vendor/array-shuffle`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `array-shuffle`, version `4.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  11643 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-shuffle.js` is the separate browser-safe
ESM adapter. It exports default `arrayToShuffled`, named `arrayToShuffled` and `arrayShuffle`, and provenance metadata from `vendor/array-shuffle/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it shuffles an array in place or returns a shuffled copy using an injected random number generator, with Math.random as the default.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a seeded array shuffling helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-shuffle`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array-shuffle invariants:** the helper validates an array input, validates options as an object when present, uses `options.randomNumberGenerator` when it is not undefined or `Math.random` otherwise, rejects a non-function generator, removes the original array from mutation in `arrayToShuffled`, mutates and returns the same array in `arrayShuffle`, and produces a permutation using Fisher-Yates swaps from the last index down to one. Proved by fixed fixtures with constant generators and 400 seeded arrays with separately seeded injected generators against raw vendor named exports and an explicit Fisher-Yates model, plus a sorted-key permutation check.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-shuffle`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks seeded array shuffling from a temporary directory outside
   the repository under Node. Proved by the embedded test.
