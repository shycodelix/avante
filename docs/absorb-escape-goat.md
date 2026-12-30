# Absorb MIT escape-goat for deterministic HTML escaping in reports (R-659)

## Verdict

Absorbed the whole `sindresorhus/escape-goat` MIT repository at tag `v5.0.0`,
commit `4a65718c16a75d2ec92a1275f6c637ed7908ecd4`, into
`vendor/escape-goat`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `escape-goat`, version `5.0.0`, `license: MIT`,
  `type: module`, exports `index.js` with types, engines node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependency `xo`;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublishOnly` hook; only script is `test`;
- all 5 published package files match the pinned repository hashes. The
  whole repository has 13 files (including `logo.jpg`); with provenance the
  vendor tree has 14 files, 1798658 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/escape-goat.js` is the separate browser-safe
ESM adapter. It exports `htmlEscape`, `htmlUnescape` and provenance metadata
from `vendor/escape-goat/index.js`. The adapter and vendor runtime are plain
ESM, have no Node API and no browser dependency. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing report emitters build their own small replacements; no shared
helper exports this exact string-and-template HTML escape pair with the same
entity choices. **0 existing production call sites were changed**, no code
was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `escape-goat`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook. Proved by the upstream-pin test.
3. **Adapter parity:** `htmlEscape` and `htmlUnescape` equal the raw vendor
   exports on fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Escape and unescape invariants:** direct `htmlEscape` output contains
   no raw `<`, `>`, `"` or `'`, and `htmlUnescape(htmlEscape(input))` equals
   `input`; template-literal calls escape only the interpolated values and
   keep literal parts, matching the raw vendor output; a value of a type
   other than string or template literal throws `TypeError`; unescape decodes
   only the documented entities and leaves other text unchanged. Proved by
   fixed fixtures and 400 seeded parity inputs against raw vendor output plus
   round-trip, forbidden-character, template and error checks.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/escape-goat`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither file uses `node:` imports, `require`, `process`, `Buffer`
   or `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and escapes a string from a temporary directory outside the
   repository under Node. Proved by the embedded test.
