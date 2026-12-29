# Absorb MIT decamelize for deterministic camelCase-to-text conversion (R-629)

## Verdict

Absorbed the whole `sindresorhus/decamelize` MIT repository at tag `v7.0.0`,
commit `48866469ca1793e1f163a964fc77e839f5038a3f`, into `vendor/decamelize`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `decamelize`, version `7.0.0`, `license: MIT`, `type: module`,
  exports `./index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `decamelize@7.0.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 13 files; with provenance the
  vendor tree has 14 files, 38239 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/decamelize.js` is the separate browser-safe ESM
adapter. It imports `vendor/decamelize/index.js` and exports `decamelize` plus
provenance metadata. The module is plain ESM with no Node API and uses the
Unicode `v` regular-expression flag (`engines.node >=22`), so browser safety
is proved by source inspection and Node import. No browser build or browser
run was made here.

## Call-site evaluation

Production code has case validators such as `snake_case` and `kebab-case` ID
patterns, but no camelCase-to-text conversion helper and no code that should
become `decamelize`. Those validators reject input; they are not the same
operation, so **0 existing production call sites were changed**, no code was
deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `decamelize`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** the adapter equals the raw vendored default export on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Conversion invariants:** default separator is `_` and a custom separator
   is inserted literally (even `$&` or `$1`); default mode lowercases words
   and splits at case boundaries and acronym ends; plural acronyms at a word
   end stay together (`userIDs` -> `user_ids`); `preserveConsecutiveUppercase`
   keeps runs like `GUI` and lowercases single capitals; combining marks stay
   attached to the preceding letter; empty, single-character and
   combining-only inputs return unchanged or lowercased; non-string `text` or
   `separator` throws TypeError. Proved by fixed cases and 400 seeded inputs
   against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/decamelize`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and converts a name from a temporary directory outside the
   repository. Proved by the embedded test.
