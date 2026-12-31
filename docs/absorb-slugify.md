# Absorb MIT slugify 1.6.9 for URL and file slugs (R-785/R-648 call-site record)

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
fail-before/pass-after property test. There were then 2 production call sites
for the adapter: `night-runner.js` and `workspots.js`.

Pass 30 (R-648 batch) wired three more existing production call sites that
repeated the same hand-written slug rule: `self-improve.js` `slugify` (docs
note path and landing branch), `game-studio.js` default game id, and
`authority.js` `ruleForGap` gap id. Before, accented letters were dropped:
`Añadir café` became `a-adir-caf`, and a `café` gap became `gap-caf-` with a
trailing hyphen. After, the adapter transliterates through the vendor map and
returns `anadir-cafe` and `gap-cafe`; the eight-word cap and `improvement`
fallback stay in `self-improve.js`, `game` stays the `game-studio.js`
fallback, and the `gap-` prefix stays in `authority.js`. The hand-written slug
expressions were deleted. **3 existing production call sites were changed**:
`self-improve.js` 1 line removed and 2 added, `game-studio.js` 1 removed and
2 added, `authority.js` 1 removed and 2 added (11 added, 8 removed total with
`cards.js` below); nothing can be safely halved further. There are now 5
production call sites for the adapter: `night-runner.js`, `workspots.js`,
`self-improve.js`, `game-studio.js` and `authority.js`. Proved by the pass 30
fail-before/pass-after property tests in `scripts/test-call-sites-pass30.mjs`.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `slugify`, no `.git` travelled. Proved by
   `scripts/test-slugify.mjs` and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers. Proved by
   `scripts/test-slugify.mjs`.
3. **Adapter parity:** `slugifySlug` equals the vendored `slugify` on fixed
   inputs. Proved by `scripts/test-slugify.mjs`.
4. **Slug invariants:** every `slugifyTask`, `planSlug`, self-improve docs
   path, game id and authority gap id result is a bounded ASCII slug with at
   most the configured number of words and the expected fallback; accented
   letters transliterate instead of disappearing. Proved by fixed fixtures and
   400 seeded inputs in `scripts/test-slugify.mjs`,
   `scripts/test-call-sites-pass29.mjs` and `scripts/test-call-sites-pass30.mjs`.
5. **No-copy and separate wiring:** vendor files stay under `vendor/slugify`,
   the adapter is imported only by the recorded call sites in `night-runner.js`,
   `workspots.js`, `self-improve.js`, `game-studio.js` and `authority.js`, and
   `check-absorb` passes. Proved by `scripts/test-slugify.mjs` and
   `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks slug transliteration outside the repository under
   Node. Proved by the embedded test.
