# Absorb MIT is-retry-allowed for deterministic request retry classification in report inputs (R-671)

## Verdict

Absorbed the whole `sindresorhus/is-retry-allowed` MIT repository at tag
`v3.0.0`, branch `main`, commit
`6f5ef8c4b28d9d333f9a796d31ec68377a0c826e`, into `vendor/is-retry-allowed`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row. The earlier R-671 proposal for
`path-is-absolute` was corrected because `path-is-absolute` 2.0.0 is already
vendored from pass 79; this row does not touch that existing vendor tree.

At pin time:

- `license` sha256
  `f1a592365975e533851daadd56db86e5739764b713a3afba65dd660415832243`, MIT,
  copyright Vsevolod Strukchinsky and Sindre Sorhus;
- package name `is-retry-allowed`, version `3.0.0`, `license: MIT`,
  `type: module`, exports `index.js`, engines node `>=12`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`;
- the whole repository has 14 files; with provenance the vendor tree has 15
  files, 8567 bytes;
- all 5 published package files (`index.d.ts`, `index.js`, `license`,
  `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-retry-allowed.js` is the separate
browser-safe ESM adapter. It exports the default and named
`isRetryAllowed` function and provenance metadata from
`vendor/is-retry-allowed/index.js`. The adapter and vendor runtime are plain
ESM, have no Node API and no browser dependency. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing report and config error handling does not share a pure
retry-classification list. **0 existing production call sites were changed**,
no code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-retry-allowed`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isRetryAllowed` equals the raw vendor export on fixed
   and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Classification invariants:** the result is always a boolean; missing,
   null or primitive error inputs return `true`; only the 30 documented
   denied `error.code` values return `false`, including `ENOTFOUND`,
   `ENETUNREACH` and the listed TLS certificate codes; all other codes return
   `true`; the input is never mutated and the function never throws. Proved
   by fixed fixtures, 400 seeded parity cases versus raw vendor, and an
   explicit deny-list counterexample set.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-retry-allowed`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither file uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and classifies errors from a temporary directory outside the
   repository under Node. Proved by the embedded test.
