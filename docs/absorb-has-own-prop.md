# undefined (R-751)

## Verdict

Absorbed the whole `sindresorhus/has-own-prop` MIT repository at tag `v3.1.0`,
branch `main`, commit
`b71c34da65e95fdab6ca1e1d9399fbdd11cc2a63`, into `vendor/has-own-prop`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `has-own-prop`, version `3.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  4854 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/has-own-prop.js` is the separate browser-safe
ESM adapter. It exports default and named `hasOwnProperty` and provenance metadata from `vendor/has-own-prop/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it checks an object and key with the saved `Object.prototype.hasOwnProperty` helper.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an own-property check for config and report objects.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `has-own-prop`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Own-property invariants:** the helper returns `true` only for own properties, ignores inherited properties, works on objects that override `hasOwnProperty`, works on null-prototype objects, treats array indexes and `length` and string indexes and `length` as own properties, keeps `undefined` values present, and throws `TypeError` for `null` or `undefined` targets. Proved by fixed fixtures and 400 seeded object, inherited, null-prototype, array and string probes against raw vendor and an explicit `Object.prototype.hasOwnProperty.call` model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/has-own-prop`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks own-property checks from a temporary directory outside
   the repository under Node. Proved by the embedded test.
