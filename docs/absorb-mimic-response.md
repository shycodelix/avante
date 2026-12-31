# Absorb MIT mimic-response for deterministic response property copying in config and report inputs (R-736)

## Verdict

Absorbed the whole `sindresorhus/mimic-response` MIT repository at tag `v4.0.0`,
branch `main`, commit
`2cb991bc4801a88e0cff37768d41379fabaa8eef`, into `vendor/mimic-response`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `mimic-response`, version `4.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  11962 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/mimic-response.js` is the separate browser-safe
ESM adapter. It exports default and named `mimicResponse` and provenance metadata from `vendor/mimic-response/index.js`. The vendor source is pure ESM JavaScript
with no Node API; it copies response properties and close and abort events from one stream object to another.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a response property copy helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `mimic-response`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `mimicResponse` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Response mimic invariants:** the helper throws when the destination stream has `autoDestroy` set, copies each own source property and known response property that the destination does not already have, binds copied functions to the source, keeps existing destination properties, forwards property assignments back to the source, emits `aborted` and destroys the destination on abort, emits `close` immediately for incomplete or non-readable streams, and defers `close` to the destination `end` event for a readable complete stream. Proved by fixed fixtures and 400 seeded stream cases against raw vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/mimic-response`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks response property mimicry from a temporary directory outside
   the repository under Node. Proved by the embedded test.
