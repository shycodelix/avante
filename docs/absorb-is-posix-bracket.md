# Absorb MIT is-posix-bracket for deterministic POSIX bracket detection in config path inputs (R-677)

## Verdict

Absorbed the whole `jonschlinkert/is-posix-bracket` MIT repository at branch
`master`, commit
`0de773f0d2dbc37f8a71667025809225f9a8e38c`, into
`vendor/is-posix-bracket`. The repository has no git tag; npm version is
`0.1.1` and its published files match this commit. This is the newest
published version fitting the allowed licence list. No speed target applies
to this row.

At pin time:

- `LICENSE` sha256
  `7c780ed6eea810915c06e5db8718d6fa770c251824ea2578562f68b7becfc528`, MIT,
  copyright 2015-2016 Jon Schlinkert;
- package name `is-posix-bracket`, version `0.1.1`, `license: MIT`,
  CommonJS `index.js`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`;
- the whole repository has 11 files; with provenance the vendor tree has 12
  files, 17602 bytes;
- all 4 published package files (`LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-posix-bracket.js` is the separate
browser-safe ESM adapter. It exports the default and named `isPosixBracket`
function and provenance metadata from `vendor/is-posix-bracket/index.js`.
The adapter is plain ESM; the vendor runtime is pure CommonJS JavaScript
with no Node API and no browser dependency. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config path and glob readers do not share a pure POSIX bracket
predicate. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-posix-bracket`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isPosixBracket` equals the raw vendor export on fixed
   and 400 seeded inputs. Proved by fixed and seeded tests.
4. **POSIX bracket invariants:** the result is always a boolean; non-string
   inputs and the empty string return `false`; plain bracket classes such as
   `[a-z]` and `[]` return `false`; a bracket expression with matching
   opening and closing delimiter `:`, `.`, `=`, or `+` and zero or more
   non-bracket body characters returns `true` (`[::]`, `[..]` and `[==]`
   return `true` with an empty body); mismatched delimiters such as `[.a=]`
   and `[=a.]` return `false`; an embedded expression such as
   `x[[:digit:]]y` returns `true`;
   the predicate equals the explicit regular expression
   `/\[([:.=+])(?:[^\[\]]|)+\1\]/` and the input is not mutated. Proved by
   fixed fixtures, 400 seeded parity inputs against raw vendor and the
   explicit predicate check.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-posix-bracket`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the vendor index nor the adapter uses `node:` imports,
   `require`, `process`, `Buffer` or `__dirname`; docs state browser safety
   is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and detects POSIX brackets from a temporary directory outside
   the repository under Node. Proved by the embedded test.
