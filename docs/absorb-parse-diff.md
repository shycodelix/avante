# Absorb MIT parse-diff 0.15.0 for unified diff parsing (R-781)

## Verdict

Absorbed the whole `sergeyt/parse-diff` MIT repository at tag `0.15.0`,
branch `master`, commit
`c10205db32333b87fb0d8eba00a3b0fe9a2a223e`, into `vendor/parse-diff`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `9faef03817b1db602f1d31db7c6bd87598e485565b2a82aa975c5ce5d1efa001`,
  MIT, copyright Sergey Todyshev;
- package name `parse-diff`, version `0.15.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are build, build:js, build:types, ci, lint, lint:fix, pretest, test, typecheck;
- whole repository has 16 files; with provenance the vendor tree has 17 files,
  103040 bytes;
- all 14 published files (`.github/workflows/ci.yml`, `.nvmrc`, `.prettierrc.yaml`, `.release-it.json`, `LICENSE`, `README.md`, `__tests__/parse.spec.ts`, `biome.json`, `index.d.ts`, `index.js`, `index.ts`, `package.json`, `tsconfig.build.json`, `tsconfig.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/parse-diff.js` is the separate browser-safe
ESM adapter. It exports the vendor unified diff parser as `parseDiff` plus the default export. The vendor source is the built CommonJS `index.js` source
and has no Node API; unified diff parsing returns files, hunks, changes and line counts.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share unified diff parsing helpers.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `parse-diff`, no `.git` travelled, and all 14 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, build, build:js, build:types, ci, lint, lint:fix, pretest, test, typecheck. Proved by the upstream-pin
   test.
3. **Adapter parity:** `parseDiff` equals the raw vendor export on fixed inputs
   and 400 seeded values. Proved by fixed and seeded tests.
4. **unified diff file and hunk model:** parsed files, hunks, changes, line numbers and addition/deletion counts match the explicit model and raw parser
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/parse-diff`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks unified diff parsing and statistics from a temporary directory outside
   the repository under Node. Proved by the embedded test.
