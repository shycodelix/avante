# Absorb MIT in-range 3.0.0 for inclusive range checks (R-767)

## Verdict

Absorbed the whole `sindresorhus/in-range` MIT repository at tag `v3.0.0`,
branch `main`, commit
`babef63474651323161b92ffae35166dcb3d204c`, into `vendor/in-range`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `in-range`, version `3.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  6274 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/in-range.js` is the separate browser-safe
ESM adapter. It exports default and named `inRange` and provenance metadata from `vendor/in-range/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it checks inclusive range membership for numbers and BigInts.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an inclusive range check for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `in-range`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Inclusive-range check invariants:** the helper returns true when the number lies between the smaller and larger bounds inclusive, swaps reversed bounds, treats an omitted or undefined start as 0, accepts number and BigInt operands including mixed pairs, returns false when any operand is NaN, and throws TypeError when number, start or end is not a number or BigInt. Proved by fixed fixtures and 400 seeded valid, reversed, BigInt, NaN, infinity and invalid-type cases against raw vendor and an explicit interval model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/in-range`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks inclusive range checks from a temporary directory outside
   the repository under Node. Proved by the embedded test.
