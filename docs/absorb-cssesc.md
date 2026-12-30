# Absorb MIT cssesc for deterministic CSS identifier escaping in config and report inputs (R-681)

## Verdict

Absorbed the whole `mathiasbynens/cssesc` MIT repository at tag `v3.0.0`,
branch `master`, commit
`cb894eb42f27c8d3cd793f16afe35b3ab38000a1`, into `vendor/cssesc`. No speed
target applies to this row.

At pin time:

- `LICENSE-MIT.txt` sha256
  `483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a`,
  MIT, copyright Mathias Bynens;
- package name `cssesc`, version `3.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev `build`, `test` and `cover`;
- whole repository has 20 files; with provenance the vendor tree has 21
  files, 96658 bytes;
- all 6 published files (`LICENSE-MIT.txt`, `README.md`, `bin/cssesc`,
  `cssesc.js`, `man/cssesc.1`, `package.json`) match the pinned repository
  hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/cssesc.js` is the separate browser-safe ESM
adapter. It exports default and named `cssesc` and provenance metadata from
`vendor/cssesc/cssesc.js`. The vendor source is pure CommonJS JavaScript with
no Node API. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report writers do not escape CSS identifiers. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `cssesc`, no `.git` travelled, and all 6 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev build/test/cover scripts. Proved by
   the upstream-pin test.
3. **Adapter parity:** `cssesc` equals the raw vendor export on fixed and 400
   seeded string and option inputs. Proved by fixed and seeded tests.
4. **CSS escape invariants:** the function returns a string; empty input gives
   empty output when wrap is off and a quoted empty string when wrap is on;
   printable safe identifiers stay unchanged unless `isIdentifier` requires
   escaping; control and non-ASCII characters escape to CSS escapes;
   `escapeEverything: true` emits only ASCII; options objects and input
   strings are not mutated; default options remain `escapeEverything: false`,
   `isIdentifier: false`, `quotes: "single"`, `wrap: false`. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under `vendor/cssesc`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks strings from a temporary directory outside the
   repository under Node. Proved by the embedded test.
