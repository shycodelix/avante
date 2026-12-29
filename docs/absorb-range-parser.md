# Absorb MIT range-parser for deterministic Range header parsing (R-625)

## Verdict

Absorbed the whole `jshttp/range-parser` MIT repository at tag `v2.0.0`, commit
`a493aad9561a69c44e90051fa4d75d4ad48aed7c`, into `vendor/range-parser`,
including its 3 published `dist/` files that are absent from git. No speed
target applies to this row.

At pin time:

- `LICENSE` sha256
  `f655e6291356ec0de7a8f0e69f294961a2cea86678ec94588be1e6a492e278ab`, MIT,
  copyright 2012-2014 TJ Holowaychuk and 2015-2016 Douglas Christopher Wilson;
- package name `range-parser`, version `2.0.0`, `license: MIT`, `type: module`,
  exports `./dist/index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; upstream `prepare` build
  hook (`ts-scripts install && npm run build`) recorded, with no install hook;
- published `range-parser@2.0.0` npm tarball has 6 files: LICENSE, README and
  package.json match the pinned repository hashes, and `dist/index.js`,
  `dist/index.d.ts` and `dist/index.js.map` are published build outputs absent
  from git and kept with upstream tarball hashes; whole repo 16 files plus 3
  dist files plus provenance = 20 files, 175359 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/range-parser.js` is the separate browser-safe
ESM adapter. It imports `vendor/range-parser/dist/index.js` and exports
`parse`, `format`, `combineRanges` plus provenance metadata. The published
dist entry is plain ESM with no Node API, so browser safety is proved by
source inspection and Node import. No browser build or browser run was made
here.

## Call-site evaluation

`packages/avante-engine-sdk/src/artifacts.js` has a local `parseRange` for
spreadsheet A1 ranges (`A1:B2` into column/row indexes). It is not an HTTP
`Range` header parser. No production JavaScript parses HTTP Range headers, so
**0 existing production call sites were changed**, no code was deleted, and no
HTTP Range logic is duplicated that can be safely replaced. Nothing can be
safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `range-parser`, no `.git` travelled, and published files including
   dist match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install hook, upstream prepare build hook recorded. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter functions equal the raw vendored dist entry on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Range invariants:** `parse` keeps exact `code` (0 satisfiable, 1
   malformed/unsatisfiable, 2 bad range), normalized inclusive start/end,
   clamping to file size, suffix ranges, open-ended ranges and empty file
   behavior; invalid size throws exact `TypeError`; `format` validates range
   type, non-empty range list, safe non-negative integers and start <= end;
   `combineRanges` merges overlapping/adjacent ranges and keeps original
   order; seeded inputs match raw vendor output. Proved by fixed cases and
   300 seeded inputs.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/range-parser`, no production source imports the adapter or parses
   HTTP Range headers, and `check-absorb` passes. Proved by the call-site test
   and `check-absorb`.
6. **Browser boundary:** adapter, dist runtime and docs state plain ESM with
   no Node API, source-level proof plus Node import, no browser run. Proved by
   the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor dist files and parses ranges from a temporary directory outside the
   repository. Proved by the embedded test.
