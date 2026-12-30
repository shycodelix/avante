# Absorb MIT longest for deterministic longest-item layout in report inputs (R-678)

## Verdict

Absorbed the whole `jonschlinkert/longest` MIT repository at tag `2.0.1`,
branch `master`, commit
`ac972ba4b20a4eb44ef119b8bc88cf20fa1aef22`, into `vendor/longest`. This is
the newest published version fitting the allowed licence list. No speed
target applies to this row.

At pin time:

- `LICENSE` sha256
  `f4a48aa8354a257785aa534bab2ac5ff2c2a98cd59cdf4a637bb68ee185683f7`, MIT,
  copyright 2014-2017 Jon Schlinkert;
- package name `longest`, version `2.0.1`, `license: MIT`, CommonJS
  `index.js`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`;
- the whole repository has 12 files; with provenance the vendor tree has 13
  files, 12695 bytes;
- all 4 published package files (`LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/longest.js` is the separate browser-safe ESM
adapter. It exports the default and named `longest` function and provenance
metadata from `vendor/longest/index.js`. The adapter is plain ESM; the vendor
runtime is pure CommonJS JavaScript with no Node API and no browser
dependency. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node import, including
from the embedded mirror outside the repository.

## Call-site evaluation

Existing report table layout measures item lengths with local loops and does
not share a pure longest-item helper. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `longest`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `longest` equals the raw vendor export on fixed and
   400 seeded inputs. Proved by fixed and seeded tests.
4. **Longest-item invariants:** a non-array input throws `TypeError` with
   message `expected an array`; an empty array returns `undefined`; for a
   non-empty array with a string or number first item, the result is a string
   measured by `.length`; number items are converted with `String(number)`;
   `null` and `undefined` entries after the first are skipped; the first item
   wins ties because only strictly longer items replace it; the result length
   is the maximum measured length; the input array is not mutated. Proved by
   fixed fixtures and 400 seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under `vendor/longest`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the vendor index nor the adapter uses `node:` imports,
   `require`, `process`, `Buffer` or `__dirname`; docs state browser safety
   is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and picks the longest item from a temporary directory outside
   the repository under Node. Proved by the embedded test.
