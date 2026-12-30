# Absorb ISC is-var-name for deterministic variable-name checks in config and report inputs (R-711)

## Verdict

Absorbed the whole `shinnn/is-var-name` ISC repository at tag `v2.0.0`,
branch `master`, commit
`f84d226305ae3c0653b7d6b78b7059ccc901cb46`, into `vendor/is-var-name`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `cf6736fe27dabec2eb1d2abfe94c30fbf56e8a590af74ba3c352b94bdeb0ae83`,
  ISC, copyright Shinnosuke Watanabe;
- package name `is-var-name`, version `2.0.0`, `license: ISC`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only build and test scripts;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  83794 bytes;
- all 5 published files (`LICENSE`, `README.md`, `index.js`, `index.mjs`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; ISC was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-var-name.js` is the separate
browser-safe ESM adapter. It exports default and named `isVarName` and
provenance metadata from `vendor/is-var-name/index.js`. The vendor CJS and
ESM sources are pure JavaScript with no Node API. The predicate uses
`new Function` to test whether a trimmed string parses as a variable
declaration. Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a variable-name check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `is-var-name`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install or prepare hook, only build and test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isVarName` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Variable-name predicate invariants:** non-strings return `false`;
   strings with leading or trailing whitespace return `false`; the empty
   string returns `false`; strings that parse as `new Function(str,
   "var " + str)` return `true` (for example `a`, `foo`, `_x`, `$x`, `a1`,
   `foo_bar`, `a,b`); reserved or invalid forms return `false` (for example
   `1a`, `if`, `var`, `class`, `a b`, `a-b`, `a.b`); results are boolean and
   repeatable; inputs are not mutated. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and an explicit parse predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-var-name`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the adapter nor both vendor entry sources use `node:`
   imports, `require`, `process`, `Buffer` or `__dirname`; docs state browser
   safety is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
