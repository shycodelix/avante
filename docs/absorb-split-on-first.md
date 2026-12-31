# undefined (R-749)

## Verdict

Absorbed the whole `sindresorhus/split-on-first` MIT repository at tag `v4.0.0`,
branch `main`, commit
`7ef74ece990d3f424bb1128daf44b5a49202b290`, into `vendor/split-on-first`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `split-on-first`, version `4.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 13 files; with provenance the vendor tree has 14 files,
  7377 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/split-on-first.js` is the separate browser-safe
ESM adapter. It exports default and named `splitOnFirst` and provenance metadata from `vendor/split-on-first/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it splits a string at the first string or regular expression separator match.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic first-separator split helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `split-on-first`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **First-separator split invariants:** the helper splits a non-empty string at the first string or RegExp match into a two-element pair, returns an empty array for empty strings, empty string separators or no match, strips the global flag before a RegExp match so the first match wins, and throws clear `TypeError`s for a non-string first argument and a separator that is not a string or `RegExp`. Proved by fixed fixtures and 400 seeded string, string-separator and RegExp-separator cases against raw vendor and an explicit split model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/split-on-first`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks first-separator splitting from a temporary directory outside
   the repository under Node. Proved by the embedded test.
