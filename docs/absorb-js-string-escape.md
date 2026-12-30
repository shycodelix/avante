# Absorb MIT js-string-escape for deterministic string escaping in report and config inputs (R-676)

## Verdict

Absorbed the whole `joliss/js-string-escape` MIT repository at tag `v1.0.1`,
branch `master`, commit
`66d3aff579a45fae65c3d9f8740e44009cdbda26`, into
`vendor/js-string-escape`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `a883e20a0f4f5d3d5fc883ac9b725b05db26c3ea527a0a494770a92201b6b6ae`, MIT,
  copyright 2013 Jo Liss;
- package name `js-string-escape`, version `1.0.1`, `license: MIT`,
  CommonJS `index.js`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`;
- the whole repository has 8 files; with provenance the vendor tree has 9
  files, 6023 bytes;
- all 5 published package files (`CHANGELOG.md`, `LICENSE`, `README.md`,
  `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/js-string-escape.js` is the separate
browser-safe ESM adapter. It exports the default and named `jsStringEscape`
function and provenance metadata from `vendor/js-string-escape/index.js`.
The adapter is plain ESM; the vendor runtime is pure CommonJS JavaScript
with no Node API and no browser dependency. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing report and config writers escape strings with local inline
replacements and do not share a pure JavaScript-string escaper. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `js-string-escape`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `jsStringEscape` equals the raw vendor export on fixed
   and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Escaping invariants:** input is coerced with string concatenation
   (`null` becomes `"null"`, numbers become their decimal text, objects use
   their string form); only `"`, `'`, `\`, newline, carriage return, U+2028
   and U+2029 are escaped; tab, NUL, other controls and Unicode letters stay
   unchanged; every result is a string with no raw newline, carriage return,
   U+2028 or U+2029; repeated calls return the same text; input values are
   not mutated. Proved by fixed fixtures and 400 seeded parity inputs
   against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/js-string-escape`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the vendor index nor the adapter uses `node:` imports,
   `require`, `process`, `Buffer` or `__dirname`; docs state browser safety
   is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and escapes strings from a temporary directory outside the
   repository under Node. Proved by the embedded test.
