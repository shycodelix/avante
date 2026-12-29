# Absorb MIT indent-string for deterministic line indentation (R-633)

## Verdict

Absorbed the whole `sindresorhus/indent-string` MIT repository at tag `v6.0.0`,
commit `4d37be9198352c1ff458e377d60a88797f0cd666`, into
`vendor/indent-string`. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `indent-string`, version `6.0.0`, `license: MIT`, `type: module`,
  exports `./index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `indent-string@6.0.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 12 files; with provenance the
  vendor tree has 13 files, 12405 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/indent-string.js` is the separate browser-safe
ESM adapter. It imports `vendor/indent-string/index.js` and exports
`indentString` plus provenance metadata. The module is plain ESM with no Node
API and uses the Unicode `v` regular-expression flag (`engines.node >=22`), so
browser safety is proved by source inspection and Node import. No browser
build or browser run was made here.

## Call-site evaluation

No production JavaScript indents multiline strings with these semantics.
There is no equivalent helper to replace, so **0 existing production call
sites were changed**, no code was deleted, and nothing can be safely halved.
No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `indent-string`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** the adapter equals the raw vendored default export on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Indentation invariants:** default indent is one space and repeats
   `count` times; `count = 0` returns the input unchanged; default mode leaves
   whitespace-only and empty lines unindented; `includeEmptyLines: true`
   indents them and keeps CRLF intact; leading whitespace is kept and added
   to; `\n`, `\r`, `\r\n`, U+2028 and U+2029 line boundaries are honoured;
   custom indents repeat literally except that `$` sequences behave as
   `String#replace` replacement patterns (`$&` and `$$`, matching published
   behavior); invalid input, count or indent types throw the exact TypeError
   and negative count throws RangeError. Proved by fixed cases and 400 seeded
   inputs against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/indent-string`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and indents text from a temporary directory outside the
   repository. Proved by the embedded test.
