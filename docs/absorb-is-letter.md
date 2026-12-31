# Absorb MIT is-letter for deterministic single-letter checks in config and report inputs (R-716)

## Verdict

Absorbed the whole `piecioshka/is-letter` MIT repository at tag `v2.0.0`,
branch `main`, commit
`4132ad0381fbb22aa07ec69b43369ff5f950e790`, into `vendor/is-letter`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `033be93f3155997694e041edd391f2d7b50cb27e886460176bb4d2f5f6a4ec6e`,
  MIT, copyright Piotr Kowalski;
- package name `is-letter`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test and coverage scripts;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  79631 bytes;
- all 7 published files (`LICENSE`, `README.md`, `package.json`,
  `src/index.d.mts`, `src/index.d.ts`, `src/index.js`, `src/index.mjs`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-letter.js` is the separate browser-safe ESM
adapter. It exports default and named `isLetter` and provenance metadata from
`vendor/is-letter/src/index.js`. The vendored `src/index.js` and
`src/index.mjs` are pure JavaScript with no Node API; the CJS entry is used
by the adapter, and the predicate normalizes NFC and tests `/^\p{L}$/u`.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a single-letter check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-letter`, no `.git` travelled, and all 7 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test and coverage scripts. Proved by
   the upstream-pin test.
3. **Adapter parity:** `isLetter` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Letter predicate invariants:** single Unicode letters such as `a`, `A`,
   `é`, `ß` and `Ω`, including NFC-composed forms like `e` plus a combining
   acute and `a` plus a combining ogonek, return `true`; multiple letters,
   the empty string, digits, whitespace, emoji, combining marks alone and
   non-string values return `false`; results are boolean and repeatable;
   inputs are not mutated. Proved by fixed fixtures and 400 seeded parity
   inputs against raw vendor and an explicit tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-letter`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither it nor `src/index.mjs` uses `node:` imports, `require`,
   `process`, `Buffer` or `__dirname`; docs state browser safety is
   source-level plus Node import with no browser run. Proved by the boundary
   test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
