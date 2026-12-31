# Absorb MIT emoji-regex for deterministic emoji matching in config and report inputs (R-741)

## Verdict

Absorbed the whole `mathiasbynens/emoji-regex` MIT repository at tag `v11.0.0`,
branch `main`, commit
`28a10d9e23663582faed522853d2ddae38868ca9`, into `vendor/emoji-regex`.
No speed target applies to this row.

At pin time:

- `LICENSE-MIT.txt` sha256
  `483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a`,
  MIT, copyright Copyright Mathias Bynens <https://mathiasbynens.be/>;
- package name `emoji-regex`, version `11.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are build, format, test and test:watch;
- whole repository has 17 files; with provenance the vendor tree has 18 files,
  27431 bytes;
- all 5 published files (`LICENSE-MIT.txt`, `README.md`, `index.d.ts`, `index.mjs`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/emoji-regex.js` is the separate browser-safe
ESM adapter. It exports default and named `emojiRegex` and provenance metadata from `vendor/emoji-regex/index.mjs`. The vendor source is pure ESM JavaScript
and has no Node API; it builds a fresh global regular expression that matches emoji symbols and sequences.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic emoji matcher.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `emoji-regex`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, build, format, test and test:watch. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Emoji matching invariants:** each call returns a fresh global `RegExp` that matches simple emoji, variation-selector emoji, skin-tone emoji and ZWJ family sequences as whole tokens, matches adjacent emoji separately, and returns no match for plain text. Proved by fixed fixtures and 400 seeded token strings against raw vendor and an explicit token model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/emoji-regex`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks emoji matching from a temporary directory outside
   the repository under Node. Proved by the embedded test.
