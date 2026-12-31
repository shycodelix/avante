# Absorb MIT titleize 4.0.0 for title casing (R-766)

## Verdict

Absorbed the whole `sindresorhus/titleize` MIT repository at tag `v4.0.0`,
branch `main`, commit
`2b0e933d7cda2e1938baa973a04b8398bd9ce9e2`, into `vendor/titleize`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `titleize`, version `4.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 13 files; with provenance the vendor tree has 14 files,
  4870 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/titleize.js` is the separate browser-safe
ESM adapter. It exports default and named `titleize` and provenance metadata from `vendor/titleize/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it lowercases a string and uppercases word-start characters around spaces and hyphens.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a title-casing helper for config and report strings.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `titleize`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Title-casing invariants:** the helper lowercases the input, then uppercases the first non-whitespace character at index 0 or the two-character match at a whitespace or hyphen delimiter followed by a non-whitespace character, using non-overlapping global matches; this keeps `-foo` as `-foo`, turns `foo-bar` into `Foo-Bar`, and turns `--foo` into `--Foo`. It throws `TypeError` for non-string inputs. Proved by fixed fixtures and 400 seeded mixed-case, whitespace, hyphen, underscore and digit strings against raw vendor and an explicit lower-and-match model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/titleize`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks title casing from a temporary directory outside
   the repository under Node. Proved by the embedded test.
