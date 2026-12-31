# Absorb MIT merge-descriptors for deterministic property descriptor merging in config and report inputs (R-735)

## Verdict

Absorbed the whole `sindresorhus/merge-descriptors` MIT repository at tag `v2.0.0`,
branch `main`, commit
`b497f611ec85031e00c2f3cdbb327a550028a7bf`, into `vendor/merge-descriptors`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `70b126abc64d7ea06e1243349073935caa16fa47a41a571773ccf0b350b1d574`,
  MIT, copyright MIT License Copyright (c) Jonathan Ong <me@jongleberry.com> Copyright (c) Douglas Christopher Wilson <doug@somethingdoug.com>;
- package name `merge-descriptors`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  8446 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/merge-descriptors.js` is the separate browser-safe
ESM adapter. It exports default and named `mergeDescriptors` and provenance metadata from `vendor/merge-descriptors/index.js`. The vendor source is pure CommonJS JavaScript
with no Node API; it copies own property descriptors from one object to another.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a property descriptor merge helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `merge-descriptors`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `mergeDescriptors` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Descriptor merge invariants:** when both arguments are truthy, copies each own non-symbol string property descriptor from the source onto the destination, keeps writable, enumerable, configurable, value, getter and setter attributes, overwrites existing properties unless `overwrite` is false, skips inherited names and symbols, leaves the source unchanged, and returns the destination; missing arguments throw `TypeError`. Proved by fixed fixtures and 400 seeded descriptor merges against raw vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/merge-descriptors`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks property descriptor merging from a temporary directory outside
   the repository under Node. Proved by the embedded test.
