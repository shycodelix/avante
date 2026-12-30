# Absorb MIT is-defined for deterministic defined-identifier predicate text in config and report inputs (R-710)

## Verdict

Absorbed the whole `bendrucker/is-defined` MIT repository at tag `v1.0.0`,
branch `master`, commit
`a3ade5699a985aee44aa6583e3677ab26ada3147`, into `vendor/is-defined`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `f057f36739d53d228a746de4440c1e0c644ecde06d6beab45337d39c9d12a393`,
  MIT, copyright Ben Drucker;
- package name `is-defined`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  3348 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-defined.js` is the separate browser-safe
ESM adapter. It exports default and named `isDefined` and provenance
metadata from `vendor/is-defined/index.js`. The vendor source is pure
CommonJS JavaScript with no Node API. It returns the predicate text
`typeof <identifier> !== "undefined"` and does not evaluate the identifier.
Browser safety is source-level plus Node import. **No browser run was made**,
and no browser build was made. Proved by Node import, including from the
embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a defined-identifier
predicate-text helper. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-defined`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only the dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isDefined` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Predicate-text invariants:** the result is always a string of the exact
   form `typeof ` + identifier + ` !== "undefined"`; the identifier text is
   preserved without validation or evaluation; string and non-string inputs
   are not mutated; the result is repeatable. Proved by fixed fixtures and
   400 seeded parity inputs against raw vendor and an explicit formula.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-defined`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
