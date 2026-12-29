# Absorb MIT detect-indent for deterministic indentation detection (R-634)

## Verdict

Absorbed the whole `sindresorhus/detect-indent` MIT repository at tag `v8.0.0`,
commit `3391c3a1ef3cde3aa73c853230d7119802fa0d13`, into `vendor/detect-indent`,
including its 12 upstream fixture files. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `detect-indent`, version `8.0.0`, `license: MIT`, `type: module`,
  exports `./index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `detect-indent@8.0.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 24 files (including 12 fixtures);
  with provenance the vendor tree has 25 files, 25780 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/detect-indent.js` is the separate browser-safe
ESM adapter. It imports `vendor/detect-indent/index.js` and exports
`detectIndent` plus provenance metadata. The module is plain ESM with no Node
API and uses the Unicode `v` regular-expression flag (`engines.node >=22`), so
browser safety is proved by source inspection and Node import. No browser
build or browser run was made here.

## Call-site evaluation

No production JavaScript detects indentation with these semantics. There is
no equivalent helper to replace, so **0 existing production call sites were
changed**, no code was deleted, and nothing can be safely halved. No bug fix
is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `detect-indent`, no `.git` travelled, all 12 fixtures are present, and
   all 5 published files match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** the adapter equals the raw vendored default export on
   fixed fixture and seeded inputs. Proved by fixed and seeded tests.
4. **Detection invariants:** result is `{amount, type, indent}` with `type`
   `'space'`, `'tab'` or `undefined`, `amount` 0 with empty indent when no
   indentation is detected; indentation uses spaces or tabs, not both; the
   most used indent wins and equal use breaks by weight; when more than one
   indent kind is seen, single-space indents and single-space changes are
   ignored and the scan repeats; empty lines are ignored; CRLF and LF both
   split lines; tabs count as one unit each; upstream fixtures detect 4 spaces
   for `space.js` and `mixed-space.js`, 1 tab for `tab.js` and `mixed-tab.js`;
   non-string input throws TypeError `Expected a string`. Proved by fixed
   cases, upstream fixtures and 400 seeded inputs against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/detect-indent`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and detects indentation from a temporary directory outside the
   repository. Proved by the embedded test.
