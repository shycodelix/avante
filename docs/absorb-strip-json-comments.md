# Absorb MIT strip-json-comments for deterministic JSONC config input (R-657)

## Verdict

Absorbed the whole `sindresorhus/strip-json-comments` MIT repository at tag
`v5.1.0`, commit `fb80504e71684a1e61eafc619edd8ba357c05470`, into
`vendor/strip-json-comments`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `strip-json-comments`, version `5.1.0`, `license: MIT`,
  `type: module`, `exports` default `./index.js` with types `./index.d.ts`,
  engines node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies
  (`xo`) for the test script;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublishOnly` hook; scripts are only `test` and `bench`;
- all 5 published package files match the pinned repository hashes. The
  whole repository has 15 files; with provenance the vendor tree has 16
  files, 779552 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/strip-json-comments.js` is the separate
browser-safe ESM adapter. It exports the named and default
`stripJsonComments` function and provenance metadata from
`vendor/strip-json-comments/index.js`. The adapter and vendor runtime are
plain ESM, have no Node API and no browser dependency. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config readers strip comments locally; no shared helper has this
exact offset-preserving and trailing-comma behavior. **0 existing production
call sites were changed**, no code was deleted, and nothing can be safely
halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `strip-json-comments`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook. Proved by the upstream-pin test.
3. **Adapter parity:** `stripJsonComments` equals the raw vendored export on
   fixed and 400 seeded inputs and options. Proved by fixed and seeded tests.
4. **JSONC stripping invariants:** comments outside strings are removed while
   comment markers inside strings stay untouched; `whitespace: true` keeps
   the output length equal to the input length by replacing removed comment
   characters with spaces, tabs and line endings; `whitespace: false` never
   makes the output longer; stripping is idempotent; valid JSON without
   comments is returned unchanged; `trailingCommas: true` removes trailing
   commas so the result parses, and `trailingCommas: false` leaves them;
   non-string input throws `TypeError`. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor output plus the length,
   idempotence and valid-JSON checks.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/strip-json-comments`, no production source imports the adapter,
   and `check-absorb` passes. Proved by the call-site test and
   `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither file uses `node:` imports, `require`, `process`, `Buffer`
   or `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and strips JSONC from a temporary directory outside the
   repository under Node. Proved by the embedded test.
