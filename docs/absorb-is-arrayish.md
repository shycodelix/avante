# Absorb MIT is-arrayish for deterministic array-like value checks in config and report inputs (R-679)

## Verdict

Absorbed the whole `qix-/node-is-arrayish` MIT repository at tag `0.3.4`,
branch `master`, commit
`db809c0ff45fa21ce3e22c3bbf435614aedad21d`, into `vendor/is-arrayish`. This
is the newest published version fitting the allowed licence list. No speed
target applies to this row.

At pin time:

- `LICENSE` sha256
  `92b07a2e5b0e051d37dde85042c736d6d551cfcbc0983f39d7ef903b3986bbc1`, MIT,
  copyright 2015 JD Ballard;
- package name `is-arrayish`, version `0.3.4`, `license: MIT`, CommonJS
  `index.js`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`, `lint`
  and `lint-staged`;
- the whole repository has 10 files; with provenance the vendor tree has 11
  files, 5322 bytes;
- all 4 published package files (`LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-arrayish.js` is the separate browser-safe
ESM adapter. It exports the default and named `isArrayish` function and
provenance metadata from `vendor/is-arrayish/index.js`. The adapter is plain
ESM; the vendor runtime is pure CommonJS JavaScript with no Node API and no
browser dependency. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config readers and report writers use local `Array.isArray` and
length checks and do not share a pure array-like predicate. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-arrayish`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test/lint scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isArrayish` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Array-like invariants:** falsy values, numbers and primitive strings
   return `false`; real arrays and arrays with a nonnegative length return
   `true`; objects with nonnegative `length` and a function `splice` return
   `true`; objects with nonnegative `length` and an own numeric property at
   `length - 1` return `true` unless their constructor name is `String`;
   boxed strings return `false`; sparse array-like objects and plain
   functions return `undefined` from the vendor expression, not `true`;
   results are always `boolean` or `undefined`, never throw for the tested
   object shapes, and inputs are not mutated. Proved by fixed fixtures and
   400 seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-arrayish`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the vendor index nor the adapter uses `node:` imports,
   `require`, `process`, `Buffer` or `__dirname`; docs state browser safety
   is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks array-like values from a temporary directory
   outside the repository under Node. Proved by the embedded test.
