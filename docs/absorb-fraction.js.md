# Absorb MIT fraction.js 5.2.2 for exact rational arithmetic (R-776)

## Verdict

Absorbed the whole `rawify/Fraction.js` MIT repository at tag `v5.2.2`,
branch `main`, commit
`859b36ee3de85172343b1cee23f3fb5d018ed091`, into `vendor/fraction.js`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `ea6916b674c353de0e9b84b9c91e3b3f8c620a1000d6a65662961b8a67840f19`,
  MIT, copyright Robert Eisele;
- package name `fraction.js`, version `5.2.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test and build;
- whole repository has 21 files; with provenance the vendor tree has 22 files,
  146496 bytes;
- all 20 published files (`CHANGELOG.md`, `LICENSE`, `README.md`, `dist/fraction.js`, `dist/fraction.min.js`, `dist/fraction.mjs`, `examples/angles.js`, `examples/approx.js`, `examples/egyptian.js`, `examples/hesse-convergence.js`, `examples/integrate.js`, `examples/ratio-chain.js`, `examples/rational-pow.js`, `examples/tape-measure.js`, `examples/toFraction.js`, `examples/valueOfPi.js`, `fraction.d.ts`, `package.json`, `src/fraction.js`, `tests/fraction.test.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/fraction.js.js` is the separate browser-safe
ESM adapter. It exports default and named `Fraction` and provenance metadata from `vendor/fraction.js/dist/fraction.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it parses integers, decimals, strings and repeating decimals into reduced exact fractions and performs rational arithmetic and comparison.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share exact rational arithmetic for config, measurements and report maths.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `fraction.js`, no `.git` travelled, and all 20 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test and build. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Exact rational arithmetic invariants:** the constructor normalizes signs and reduces fractions by greatest common divisor, exposes positive numerator and denominator with a sign flag, converts to fraction and decimal text, preserves exact results for add, subtract, multiply, divide, compare, equals, less-than and greater-than, and rejects zero denominators and invalid arguments. Proved by fixed fixtures and 400 seeded fraction pairs against raw vendor and an explicit BigInt rational arithmetic model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/fraction.js`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks exact rational arithmetic from a temporary directory outside
   the repository under Node. Proved by the embedded test.
