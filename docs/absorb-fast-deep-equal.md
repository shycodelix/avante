# Absorb MIT fast-deep-equal for deterministic deep equality (R-652)

## Verdict

Absorbed the whole `epoberezkin/fast-deep-equal` MIT repository at tag
`v3.1.5`, commit `3317885ecadeddb501c373187b6591f00778cc41`, into
`vendor/fast-deep-equal`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `7bf9b2de73a6b356761c948d0e9eeb4be6c1270bd04c79cd489c1e400ffdfc1a`, MIT,
  copyright Evgeny Poberezkin;
- package name `fast-deep-equal`, version `3.1.5`, `license: MIT`, CommonJS
  `main: index.js`, no `type`, no `exports`, engines not set;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies for
  tests, lint and build;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublishOnly` hook. The tag has `build` and `prepublish` scripts
  (`node build`), and does not track the generated runtime files. No build
  hook was run. The four generated runtime files (`index.js`, `react.js`,
  `es6/index.js`, `es6/react.js`) were copied byte-for-byte from the
  published `fast-deep-equal@3.1.5` npm tarball, so all 11 published package
  files are present in the vendor tree with their upstream hashes;
- the tag repository has 25 files; with the 4 generated published files and
  provenance the vendor tree has 30 files, 47680 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only boundary

`packages/avante-engine-sdk/src/fast-deep-equal.js` is the separate adapter.
It exports the default and named `equal` function and provenance metadata
from `vendor/fast-deep-equal/index.js`. The vendored package is CommonJS with
no ESM export, no browser field, no browser build and no `type: module`. The
adapter therefore relies on Node's CommonJS interop for ESM callers and is
**Node-only**. Browser safety is not claimed and no browser build or browser
run was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing modules compare values locally; no shared helper has this exact
recursive constructor-sensitive semantics. **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved. No bug
fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `fast-deep-equal`, no `.git` travelled, and all 11 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook; documented dev-only `build` and `prepublish`
   scripts were not run. Proved by the upstream-pin test.
3. **Adapter parity:** `equal` equals the raw vendored export on fixed and
   400 seeded input pairs. Proved by fixed and seeded tests.
4. **Deep equality invariants:** strict equal primitives are equal; two NaN
   values are equal; values with different constructors are unequal; arrays
   compare by length and elements; RegExp compares source and flags; Date and
   boxed values compare by valueOf/toString; other objects compare own
   enumerable keys recursively and key order does not matter; equality is
   reflexive and symmetric; an independent equal copy compares true; a value
   changed by a new key, an appended array item or a different primitive
   compares false. Proved by fixed fixtures and 400 seeded parity inputs
   against raw vendor output plus reflexivity, symmetry and mutation checks.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/fast-deep-equal`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter and vendor runtime are CommonJS interop
   only, with no ESM export in the vendor package, no browser field or build,
   and docs state Node-only and no browser run. Proved by the boundary test
   and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and compares values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
