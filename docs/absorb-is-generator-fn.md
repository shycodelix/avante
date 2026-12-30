# Absorb MIT is-generator-fn for deterministic generator-function checks in config and report inputs (R-713)

## Verdict

Absorbed the whole `sindresorhus/is-generator-fn` MIT repository at tag
`v3.0.0`, branch `main`, commit
`a0ca3f924419cc804e55fee55d9dcc95744bb8fe`, into `vendor/is-generator-fn`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright Sindre Sorhus;
- package name `is-generator-fn`, version `3.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  5126 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`,
  `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-generator-fn.js` is the separate
browser-safe ESM adapter. It exports default and named `isGeneratorFunction`
and provenance metadata from `vendor/is-generator-fn/index.js`. The vendor
source is pure ESM JavaScript with no Node API. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config and report code does not share a generator-function check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-generator-fn`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isGeneratorFunction` equals the raw vendor export on
   fixed and 400 seeded values. Proved by fixed and seeded tests.
4. **Generator predicate invariants:** generator functions return `true`;
   normal functions, arrows, async functions, async generator functions,
   classes, bound normal functions, the GeneratorFunction constructor and
   all non-functions return `false`;
   results are boolean and repeatable; inputs are not mutated. Proved by
   fixed fixtures and 400 seeded parity inputs against raw vendor and an
   explicit constructor-name/tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-generator-fn`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
