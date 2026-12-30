# Absorb MIT is-extglob for deterministic extglob pattern detection in config report inputs (R-672)

## Verdict

Absorbed the whole `micromatch/is-extglob` MIT repository at tag `2.1.1`,
branch `master`, commit
`39ca9f3b937a86f70bd7a00cc30ee6d3a7ddbbb9`, into `vendor/is-extglob`. The
legacy `jonschlinkert/is-extglob` GitHub URL redirects to the canonical
`micromatch/is-extglob` repository; provenance and registry use the canonical
URL. This is the newest published version fitting the allowed licence list.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a`, MIT,
  copyright 2014-2016 Jon Schlinkert;
- package name `is-extglob`, version `2.1.1`, `license: MIT`, CommonJS
  `index.js`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`;
- the whole repository has 12 files; with provenance the vendor tree has 13
  files, 16981 bytes;
- all 4 published package files (`LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-extglob.js` is the separate browser-safe
ESM adapter. It exports the default and named `isExtglob` function and
provenance metadata from `vendor/is-extglob/index.js`. The adapter is plain
ESM; the vendor runtime is pure CommonJS JavaScript with no Node API and no
browser dependency. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config readers and report filters do not share a pure extglob
predicate. **0 existing production call sites were changed**, no code was
deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-extglob`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isExtglob` equals the raw vendor export on fixed and
   400 seeded inputs. Proved by fixed and seeded tests.
4. **Extglob invariants:** the result is always a boolean; non-string inputs
   and the empty string return `false`; plain globs such as `*.js` return
   `false`; balanced `@()`, `?()`, `+()`, `*()` and `!()` forms return `true`
   at the start or inside text; unclosed openers `@(a`, `+(a|b` return
   `false`; escaped openers `\(foo)` and `\@(foo)` return `false`; any
   `true` result contains an unescaped `@(`, `?`, `+(`, `*()` or `!()` opener
   with a closing parenthesis; the input is never mutated. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-extglob`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the vendor index nor the adapter uses `node:` imports,
   `process`, `Buffer` or `__dirname`; docs state browser safety is
   source-level plus Node import with no browser run. Proved by the boundary
   test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and detects extglobs from a temporary directory outside the
   repository under Node. Proved by the embedded test.
