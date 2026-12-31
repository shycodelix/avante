# undefined (R-748)

## Verdict

Absorbed the whole `sindresorhus/html-tags` MIT repository at tag `v5.1.0`,
branch `main`, commit
`fb6a7256553d25b9daa7db4e4adcbaa819720fee`, into `vendor/html-tags`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `html-tags`, version `5.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are build and test;
- whole repository has 18 files; with provenance the vendor tree has 19 files,
  10420 bytes;
- all 9 published files (`html-tags-void.d.ts`, `html-tags-void.json`, `html-tags.d.ts`, `html-tags.json`, `index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/html-tags.js` is the separate browser-safe
ESM adapter. It exports default `htmlTags`, named `htmlTags` and `voidHtmlTags`, and provenance metadata from `vendor/html-tags/index.js`, which imports the vendored `html-tags.json` and `html-tags-void.json` data files. The vendor source is pure ESM JavaScript importing the vendored `html-tags.json` and `html-tags-void.json` data files
and has no Node API; it exposes the sorted lowercase HTML tag list and the void HTML tag list from vendored JSON data.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic HTML tag lookup table.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `html-tags`, no `.git` travelled, and all 9 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, build and test. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **HTML tag table invariants:** the default and named `htmlTags` export is the 115-entry sorted unique lowercase HTML tag list, `voidHtmlTags` is the 13-entry explicit void tag list, every void tag is present in the full list, and known standard tags are present while invalid and uppercase forms are absent. Proved by fixed fixtures and 400 seeded tag and void lookups against raw vendor and explicit sorted and void lists.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/html-tags`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks HTML tag lookup from a temporary directory outside
   the repository under Node. Proved by the embedded test.
