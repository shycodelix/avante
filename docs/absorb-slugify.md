# Absorb MIT slugify 1.6.9 for URL and file slugs (R-785 call-site record)

## Verdict

Absorbed the whole `simov/slugify` MIT repository at version `1.6.9`,
branch `master`, commit
`78c6ee658d61d81a3a33bc1f558b50013be9ccf6`, into `vendor/slugify`.
The whole tree has 15 files including provenance and its upstream tests.
`LICENSE` sha256 is
`8df3c23e3dfffa0d3d41c59fae5741ea3e2c50eb19c52a5d8912a68fdba554c2`.
No runtime dependencies or peers are declared. No speed target applies to this
row.

`packages/avante-engine-sdk/src/slugify.js` is the browser-safe ESM adapter:
`slugifySlug(value, options)` wraps the vendored `slugify`. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser build
was made.

## Call-site evaluation

The earlier call site is `packages/avante-engine-sdk/src/night-runner.js`
`slugifyTask` (imports `./slugify.js`).

Pass 29 (R-785) wired one more existing production call site:
`packages/avante-engine-sdk/src/workspots.js` `planSlug` (imports
`./slugify.js`). Before, a hand-written lower-case regex kept only ASCII
letters and digits, so `Łódź Việt` became `d-vi-t` and `Añadir café` became
`a-adir-caf`. After, the adapter transliterates through the vendor map and
returns `lodz-viet` and `anadir-cafe`; the six-word cap and the `handoff`
fallback are kept. The hand-written slug expression was deleted.
**1 existing production call site was changed**: 1 line removed and 2 lines
added in `workspots.js`; nothing can be safely halved further. This is a
capability fix for accented letters, proved by the pass 29
fail-before/pass-after property test. There are now 2 production call sites
for the adapter: `night-runner.js` and `workspots.js`.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `slugify`, no `.git` travelled. Proved by
   `scripts/test-slugify.mjs` and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers. Proved by
   `scripts/test-slugify.mjs`.
3. **Adapter parity:** `slugifySlug` equals the vendored `slugify` on fixed
   inputs. Proved by `scripts/test-slugify.mjs`.
4. **Slug invariants:** every `slugifyTask` and `planSlug` result is a bounded
   ASCII slug with at most the configured number of words and the expected
   fallback; accented letters transliterate instead of disappearing. Proved by
   fixed fixtures and 400 seeded inputs in `scripts/test-slugify.mjs` and
   `scripts/test-call-sites-pass29.mjs`.
5. **No-copy and separate wiring:** vendor files stay under `vendor/slugify`,
   the adapter is imported only by the recorded call sites in `night-runner.js`
   and `workspots.js`, and `check-absorb` passes. Proved by
   `scripts/test-slugify.mjs` and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks slug transliteration outside the repository under
   Node. Proved by the embedded test.
