# Absorb MIT is-fullwidth-code-point for deterministic wide-character width checks in report and config inputs (R-685)

## Verdict

Absorbed the whole `sindresorhus/is-fullwidth-code-point` MIT repository at
tag `v3.0.0`, branch `main`, commit
`80e5e314d86e5f76bd1b0573aa9d33e615a372db`, into
`vendor/is-fullwidth-code-point`. No speed target applies to this row.

At pin time:

- `license` sha256
  `48da2f39e100d4085767e94966b43f4fa95ff6a0698fba57ed460914e35f94a0`,
  MIT, copyright Sindre Sorhus;
- package name `is-fullwidth-code-point`, version `3.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev `test`;
- whole repository has 12 files; with provenance the vendor tree has 13
  files, 6474 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`,
  `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-fullwidth-code-point.js` is the separate
browser-safe ESM adapter. It exports default and named
`isFullwidthCodePoint` and provenance metadata from
`vendor/is-fullwidth-code-point/index.js`. The vendor source is pure CommonJS
JavaScript with no Node API. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not measure wide code points. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-fullwidth-code-point`, no `.git` travelled, and all 5 published
   files match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isFullwidthCodePoint` equals the raw vendor export on
   fixed and 400 seeded code points. Proved by fixed and seeded tests.
4. **Width invariants:** `NaN`, `Infinity`, negative values and ASCII below
   `0x1100` return `false`; boundaries `0x1100`, `0x115F`, `0x2329`, `0x3000`,
   `0x4E00`, `0xFF01`, `0x1F200` and `0x20000` return `true` at their
   first/last allowed code points; just after each range and excluded `0x303F`
   return `false`; results are boolean and repeatable; numeric inputs are not
   mutated. Proved by fixed fixtures and 400 seeded parity inputs against raw
   vendor and range boundaries.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-fullwidth-code-point`, no production source imports the adapter,
   and `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks code points from a temporary directory outside
   the repository under Node. Proved by the embedded test.
