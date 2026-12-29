# Absorb MIT trim-newlines for deterministic newline trimming (R-632)

## Verdict

Absorbed the whole `sindresorhus/trim-newlines` MIT repository at tag `v5.0.0`,
commit `6980540ee683a660fd82cb1bda37bf1ebd989179`, into
`vendor/trim-newlines`. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `trim-newlines`, version `5.0.0`, `license: MIT`, `type: module`,
  exports `./index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `trim-newlines@5.0.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 14 files; with provenance the
  vendor tree has 15 files, 9483 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/trim-newlines.js` is the separate browser-safe
ESM adapter. It imports `vendor/trim-newlines/index.js` and exports
`trimNewlines`, `trimNewlinesStart`, `trimNewlinesEnd` plus provenance
metadata. The module is plain ESM with no Node API, so browser safety is proved
by source inspection and Node import. No browser build or browser run was made
here.

## Call-site evaluation

No production JavaScript trims leading or trailing newlines with these
semantics. There is no equivalent helper to replace, so **0 existing
production call sites were changed**, no code was deleted, and nothing can be
safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `trim-newlines`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** the three adapter functions equal the raw vendored
   exports on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Trimming invariants:** only CR (`\r`) and LF (`\n`) are removed, in any
   mix, from the selected ends; spaces and tabs stay; an all-newline string
   becomes `''`; `trimNewlinesStart` only removes the start and
   `trimNewlinesEnd` only removes the end; interior newlines stay; unchanged
   input returns the same value; empty input returns `''`; large inputs stay
   linear (upstream test shape). Proved by fixed cases and 400 seeded inputs
   against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/trim-newlines`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and trims a value from a temporary directory outside the
   repository. Proved by the embedded test.
