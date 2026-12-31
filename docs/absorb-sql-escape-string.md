# Absorb MIT sql-escape-string 1.1.0 for SQL string escaping (R-779)

## Verdict

Absorbed the whole `thlorenz/sql-escape-string` MIT repository at tag `v1.1.0`,
branch `master`, commit
`496768a2c9d00662e24afb8500140a70e8c31a2f`, into `vendor/sql-escape-string`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `a2e19265f99903753f8b0cbc3327b8ea09bc912905755601d5e1e8124025bcbc`,
  MIT, copyright Thorsten Lorenz;
- package name `sql-escape-string`, version `1.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test;
- whole repository has 8 files; with provenance the vendor tree has 9 files,
  9909 bytes;
- all 4 published files (`LICENSE`, `README.md`, `package.json`, `sql-escape-string.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/sql-escape-string.js` is the separate browser-safe
ESM adapter. It exports default and named `escapeString` and provenance metadata from `vendor/sql-escape-string/sql-escape-string.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it wraps strings in single quotes, doubles single quotes by default and escapes control characters, quotes and backslashes when backslash mode is enabled.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share safe SQL string literal escaping for config and report data.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `sql-escape-string`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **SQL string escaping invariants:** the helper throws for null or undefined input and non-string values, wraps strings in single quotes, doubles every single quote in default mode without touching backslashes or double quotes, and in backslash mode escapes NUL, backspace, tab, newline, carriage return, control-Z, double quote, single quote and backslash with their SQL escape sequences. Proved by fixed fixtures and 400 seeded strings and option values against raw vendor and an explicit escaping model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/sql-escape-string`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks SQL string literal escaping from a temporary directory outside
   the repository under Node. Proved by the embedded test.
