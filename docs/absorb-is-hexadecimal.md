# Absorb MIT is-hexadecimal for deterministic hexadecimal character checks in config and report inputs (R-686)

## Verdict

Absorbed the whole `wooorm/is-hexadecimal` MIT repository at tag `1.0.4`,
branch `main`, commit
`32211606f81b71f134830764d5079a45536cc8fd`, into `vendor/is-hexadecimal`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d`,
  MIT, copyright 2016 Titus Wormer;
- package name `is-hexadecimal`, version `1.0.4`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev format, build and test scripts;
- whole repository has 11 files; with provenance the vendor tree has 12
  files, 7545 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-hexadecimal.js` is the separate
browser-safe ESM adapter. It exports default and named `isHexadecimal` and
provenance metadata from `vendor/is-hexadecimal/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a hexadecimal character
predicate. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-hexadecimal`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev format/build/test scripts. Proved by
   the upstream-pin test.
3. **Adapter parity:** `isHexadecimal` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Hexadecimal invariants:** strings `0`-`9`, `a`-`f` and `A`-`F` return
   `true`; `g`, `G`, punctuation, empty string, `null`, `undefined` and `NaN`
   return `false`; numeric codes 48-57, 65-70 and 97-102 return `true`;
   adjacent out-of-range codes return `false`; only the first character of a
   multi-character string is tested; result is boolean and repeatable; inputs
   are not mutated. Proved by fixed fixtures and 400 seeded parity inputs
   against raw vendor and an explicit code-range predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-hexadecimal`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks characters from a temporary directory outside the
   repository under Node. Proved by the embedded test.
