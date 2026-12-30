# Absorb MIT is-whitespace for deterministic all-whitespace string checks in config and report inputs (R-694)

## Verdict

Absorbed the whole `jonschlinkert/is-whitespace` MIT repository at commit
`fd009cc73e8054b15a109bf1347dd76936e88df2`, branch `master`, published
version `0.3.0` (no tag at pin), into `vendor/is-whitespace`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `f3080fc4d4cab42d5fd0b589d87cc7dd35aa5e5b0f83a0bff8970d78540e08a6`,
  MIT, copyright 2014-2015 Jon Schlinkert;
- package name `is-whitespace`, version `0.3.0`, licence object `type: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 16 files; with provenance the vendor tree has 17
  files, 8600 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-whitespace.js` is the separate
browser-safe ESM adapter. It exports default and named `isWhitespace` and
provenance metadata from `vendor/is-whitespace/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share an all-whitespace string
check. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-whitespace`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isWhitespace` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Whitespace invariants:** strings made only of ASCII or listed Unicode
   whitespace return `true`; empty string, letters, mixed text, NUL,
   zero-width space and non-string values return `false`; the check is a
   whole-string match, not a partial match; result is boolean and repeatable;
   inputs are not mutated. Proved by fixed fixtures and 400 seeded parity
   inputs against raw vendor and the explicit listed whitespace regex.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-whitespace`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks strings from a temporary directory outside the
   repository under Node. Proved by the embedded test.
