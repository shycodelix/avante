# Absorb MIT ansi-styles for deterministic ANSI style lookup in config and report inputs (R-738)

## Verdict

Absorbed the whole `chalk/ansi-styles` MIT repository at tag `v7.0.0`,
branch `main`, commit
`c1c3dd4e017a2938807aaff0d361f46d086aeab7`, into `vendor/ansi-styles`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `ansi-styles`, version `7.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are screenshot and test;
- whole repository has 16 files; with provenance the vendor tree has 17 files,
  273881 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/ansi-styles.js` is the separate browser-safe
ESM adapter. It exports default and named `ansiStyles` and provenance metadata from `vendor/ansi-styles/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it maps ANSI style names to open and close SGR escape sequences and converts RGB, hex and 256-color codes.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic ANSI style table.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `ansi-styles`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, screenshot and test. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **ANSI style table invariants:** every modifier, foreground, background and underline style maps to the expected open and close SGR escape sequence, aliases such as `gray` and `blackBright` agree, group objects such as `color` stay non-enumerable, and RGB, hex and 256-color conversions return the documented codes. Proved by fixed fixtures and 400 seeded style lookups against raw vendor and an explicit SGR table.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/ansi-styles`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks ANSI style lookup from a temporary directory outside
   the repository under Node. Proved by the embedded test.
