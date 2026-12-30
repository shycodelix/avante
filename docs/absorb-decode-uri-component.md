# Absorb MIT decode-uri-component for deterministic URL percent decoding in config inputs (R-670)

## Verdict

Absorbed the whole `SamVerschueren/decode-uri-component` MIT repository at tag
`v0.5.1`, commit `58ed85f5adc7cfaee5e49e4d52b067f172d0bcb6`, into
`vendor/decode-uri-component`. This is the newest published version fitting
the allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `ed7a9a0f74e43951b2520efe1a4349cb9ed5f3dff0b0f268e2e51a4d38df7ea4`, MIT,
  copyright 2017 Sam Verschueren;
- package name `decode-uri-component`, version `0.5.1`, `license: MIT`,
  `type: module`, exports `index.js` with types, engines node `>=14.16`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test` and
  `coveralls`;
- the whole repository has 14 files; with provenance the vendor tree has 15
  files, 18699 bytes;
- all 5 published package files (`index.d.ts`, `index.js`, `license`,
  `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/decode-uri-component.js` is the separate
browser-safe ESM adapter. It exports the default and named
`decodeUriComponent` function and provenance metadata from
`vendor/decode-uri-component/index.js`. The adapter and vendor runtime are
plain ESM, have no Node API and no browser dependency. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config readers already have their own URL handling and do not share
a forgiving percent decoder. **0 existing production call sites were changed**,
no code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `decode-uri-component`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test/coveralls scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `decodeUriComponent` equals the raw vendor export on
   fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Decoding invariants:** valid percent escapes decode as UTF-8; plus signs
   stay plus signs; malformed escapes stay literal or become replacement
   characters exactly as the vendor does; decoded output is never rescanned, so
   `%2520` becomes `%20`; non-string input throws `TypeError`; every result is
   a string and equals raw vendor output for every seeded case. Proved by
   fixed fixtures and 400 seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/decode-uri-component`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither file uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and decodes from a temporary directory outside the repository
   under Node. Proved by the embedded test.
