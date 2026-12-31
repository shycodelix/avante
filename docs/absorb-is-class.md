# Absorb MIT is-class for deterministic class-function checks in config and report inputs (R-714)

## Verdict

Absorbed the whole `miguelmota/is-class` MIT repository at no release tag;
pinned master commit
`d38ee85cba43bc9f14838a05c24d6d7a3f52ce26`, branch `master`, into
`vendor/is-class`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `c7d7fd924636995d6460aa11341f8055de124ff8931c14073ddd3a2474ad5ebe`,
  MIT, copyright Miguel Mota;
- package name `is-class`, version `0.0.9`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test and lint scripts;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  8669 bytes;
- all 12 published files (`.editorconfig`, `.gitattributes`, `CHANGELOG.md`,
  `LICENSE`, `README.md`, `example/index.html`, `index.d.ts`, `is-class.js`,
  `package.json`, `scripts/gen_babel.js`, `test/babel-class.js`,
  `test/is-class.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-class.js` is the separate browser-safe ESM
adapter. It exports default and named `isClass` and provenance metadata from
`vendor/is-class/is-class.js`. The vendor main is pure UMD JavaScript with
no Node API; the included `scripts/gen_babel.js` helper is not imported by
the adapter. Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a class-function check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-class`, no `.git` travelled, and all 12 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test and lint scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isClass` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Class predicate invariants:** class declarations, class expressions and
   subclasses, plus functions carrying the Babel `classCallCheck(` or
   `TypeError("Cannot call a class as a function")` markers, return `true`;
   normal, arrow, async, generator, bound functions and non-functions such
   as strings, numbers, booleans, `null`, `undefined`, objects, arrays,
   dates, regexps and symbols return `false`; results are boolean and
   repeatable; inputs are not mutated. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and an explicit tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-class`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure main
   `is-class.js`; neither uses `node:` imports, `require`, `process`,
   `Buffer` or `__dirname`; docs state browser safety is source-level plus
   Node import with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
