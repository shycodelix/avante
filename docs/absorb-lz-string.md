# Absorb MIT lz-string 1.5.0 for browser-safe text compression (R-777)

## Verdict

Absorbed the whole `pieroxy/lz-string` MIT repository at tag `1.5.0`,
branch `master`, commit
`4a94308c1e684fb98866f7ba1288f3db6d9f8801`, into `vendor/lz-string`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `433fc9dfe659dbfb1e91eed8351f13651e97bfa3ac6d03394c3d63f61d4bbc80`,
  MIT, copyright pieroxy;
- package name `lz-string`, version `1.5.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are none;
- whole repository has 16 files; with provenance the vendor tree has 17 files,
  176473 bytes;
- all 16 published files (`LICENSE`, `README.md`, `bin/bin.js`, `bower.json`, `libs/base64-string.js`, `libs/lz-string.js`, `libs/lz-string.min.js`, `package.json`, `reference/lz-string-1.0.2.js`, `tests/SpecRunner.html`, `tests/lib/jasmine-1.3.1/MIT.LICENSE`, `tests/lib/jasmine-1.3.1/jasmine-html.js`, `tests/lib/jasmine-1.3.1/jasmine.css`, `tests/lib/jasmine-1.3.1/jasmine.js`, `tests/lz-string-spec.js`, `typings/lz-string.d.ts`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/lz-string.js` is the separate browser-safe
ESM adapter. It exports default and named `LZString` and provenance metadata from `vendor/lz-string/libs/lz-string.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it compresses text to LZ strings in plain, base64, URI-safe, UTF16 and byte forms and decompresses each form losslessly.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 28 (R-784) wired one existing production call site:
`packages/avante-engine-sdk/src/ai-cli.js` agent session `save()` and `load()`
(imports `./lz-string.js`). Before, the session JSON was stored uncompressed.
After, `save()` stores `compressToBase64(JSON.stringify(...))` and `load()`
decompresses compressed rows while still reading legacy plain JSON rows. A
long repeated journal stores as base64 LZ text and round-trips losslessly;
legacy rows from the old path still load. **1 existing production call site was changed**: 2 lines removed and 6 lines
added in `ai-cli.js`; nothing can be safely halved further. Proved by the
pass 28 fail-before/pass-after property test.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `lz-string`, no `.git` travelled, and all 16 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, none. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Lossless compression invariants:** the helper compresses and decompresses strings losslessly in plain LZ, base64, URI-safe, UTF16 and big-endian byte forms, yields deterministic compressed output matching the vendor, returns empty output for null input, returns null when decompressing an empty or malformed string, and preserves empty strings through a compress-decompress round trip. Proved by fixed fixtures and 400 seeded ASCII, control, accented, CJK and emoji texts against raw vendor compressed outputs and an identity round-trip model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/lz-string`, the adapter is imported only by the recorded call site
   in `packages/avante-engine-sdk/src/ai-cli.js`, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks lossless text compression from a temporary directory outside
   the repository under Node. Proved by the embedded test.
