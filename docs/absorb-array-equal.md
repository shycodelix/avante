# undefined (R-757)

## Verdict

Absorbed the whole `sindresorhus/array-equal` MIT repository at tag `v2.0.0`,
branch `main`, commit
`78dc254249db512fee04c32b733cffd3bf768164`, into `vendor/array-equal`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `e6dde063cd9b9be71024a4e304edf09256b6b846a9c3bc10adc710eff45fcec9`,
  MIT, copyright MIT License Copyright (c) Jonathan Ong <me@jongleberry.com> and Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `array-equal`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  5414 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-equal.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayEqual` and provenance metadata from `vendor/array-equal/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it compares two arrays by length and strict element equality.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an array equality helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-equal`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array equality invariants:** the helper returns `true` for the same array reference, compares lengths first, then compares each index with strict equality, treats sparse holes as `undefined`, treats `NaN` as not equal, ignores extra non-index properties, and throws `TypeError` when a non-identical second value has no readable length. Proved by fixed fixtures and 400 seeded array pairs, including same-reference, copy, changed, longer and shorter variants, against raw vendor and an explicit strict-element model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-equal`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks array equality checks from a temporary directory outside
   the repository under Node. Proved by the embedded test.
