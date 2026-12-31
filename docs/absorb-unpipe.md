# Absorb MIT unpipe for deterministic stream-detach helpers in config and report inputs (R-731)

## Verdict

Absorbed the whole `stream-utils/unpipe` MIT repository at tag `v1.0.0`,
branch `master`, commit
`d2df901c06487430e78dca62b6edb8bb2fc5e99d`, into `vendor/unpipe`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `1a526fbe8d8577f5a4b1c2821842b55b7c0e18862531c62ae4ce69c9b19b74b6`,
  MIT, copyright Douglas Christopher Wilson;
- package name `unpipe`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are dev test scripts only;
- whole repository has 8 files; with provenance the vendor tree has 9 files,
  9670 bytes;
- all 5 published files (`HISTORY.md`, `LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/unpipe.js` is the separate browser-safe ESM
adapter. It exports default and named `unpipe` and provenance metadata from
`vendor/unpipe/index.js`. The vendor source is pure CommonJS JavaScript with
no Node API; it uses only method calls on the supplied stream object. Browser
safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a stream-detach helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `unpipe`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, dev test scripts only. Proved by the
   upstream-pin test.
3. **Adapter parity:** `unpipe` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Stream detach invariants:** a falsy stream throws `TypeError` with
   message `argument stream is required`; a stream with an `unpipe` method
   gets one `stream.unpipe()` call with no arguments; otherwise, old-style
   streams return without effect when no `data` listener is named `ondata`,
   and when one exists, each `close` listener named `cleanup` or `onclose`
   runs with `this` set to the stream while other listeners do not run;
   returns `undefined`; listener arrays and stream properties are not
   mutated. Proved by fixed fixtures and 400 seeded new-style, falsy and
   old-style stream cases against raw vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/unpipe`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks detach behavior from a temporary directory
   outside the repository under Node. Proved by the embedded test.
