# Absorb MIT vary for deterministic Vary header handling (R-626)

## Verdict

Absorbed the whole `jshttp/vary` MIT repository at tag `v2.0.0`, commit
`d31197cae861dccf2f635a805cc91a4aaf745eb5`, into `vendor/vary`, including its
3 published `dist/` files that are absent from git. No speed target applies to
this row.

At pin time:

- `LICENSE` sha256
  `bd47ce7b88c7759630d1e2b9fcfa170a0f1fde522be09e13fb1581a79d090400`, MIT,
  copyright 2014-2017 Douglas Christopher Wilson;
- package name `vary`, version `2.0.0`, `license: MIT`, `type: module`,
  exports `./dist/index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; upstream `prepare` build
  hook (`ts-scripts install && npm run build`) recorded, with no install hook;
- published `vary@2.0.0` npm tarball has 6 files: LICENSE, README and
  package.json match the pinned repository hashes, and `dist/index.js`,
  `dist/index.d.ts` and `dist/index.js.map` are published build outputs absent
  from git and kept with upstream tarball hashes; whole repo 13 files plus 3
  dist files plus provenance = 17 files, 161136 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/vary.js` is the separate browser-safe ESM
adapter. It imports `vendor/vary/dist/index.js` and exports `append`, `format`,
`parse`, `vary` plus provenance metadata. The published dist entry is plain
ESM with no Node API, so browser safety is proved by source inspection and Node
import. No browser build or browser run was made here.

## Call-site evaluation

No production JavaScript reads or writes a `Vary` response header. There is no
equivalent helper to replace, so **0 existing production call sites were
changed**, no code was deleted, and no Vary header handling is duplicated that
can be safely replaced. Nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `vary`, no `.git` travelled, and published files including dist match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install hook, upstream prepare build hook recorded. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter functions equal the raw vendored dist entry on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Vary invariants:** `parse` trims spaces/tabs at member edges and skips
   empty members; `append` lowercases for duplicate checks, preserves original
   field spelling, becomes `*` on wildcard and rejects invalid token
   characters; `format` validates field tokens and returns `""` for an empty
   list; `vary(res, field)` joins array headers, sets the header only when
   non-empty and never writes `Vary` for empty fields; seeded headers match raw
   vendor output. Proved by fixed cases and 300 seeded inputs.
5. **No-copy and separate wiring:** vendor files stay under `vendor/vary`, no
   production source imports the adapter or handles Vary, and `check-absorb`
   passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, dist runtime and docs state plain ESM with
   no Node API, source-level proof plus Node import, no browser run. Proved by
   the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor dist files and handles a Vary header from a temporary directory
   outside the repository. Proved by the embedded test.
