# Absorb MIT normalize-url 10.0.0 for URL normalization (R-782)

## Verdict

Absorbed the whole `sindresorhus/normalize-url` MIT repository at tag `v10.0.0`,
branch `main`, commit
`5d0151dd3a702f96becc90241331259d5642b735`, into `vendor/normalize-url`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `normalize-url`, version `10.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  273372 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/normalize-url.js` is the separate browser-safe
ESM adapter. It exports the vendor default URL normalizer as `normalizeUrl` plus the default export. The vendor source is the pure ESM `index.js` module
and has no Node API; URL normalization handles scheme, host, path, query, hash, data URLs and options.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 30 (R-648 batch) wired one existing production call site:
`packages/avante-engine-sdk/src/cards.js` `pageCard` (imports
`./normalize-url.js`). Before, a hand-written `new URL` cleanup removed query
and hash but kept credentials, so `https://user:pass@example.com/a?x=1#h`
returned `https://user:pass@example.com/a`. After, `normalizeUrl` strips
credentials, query and hash and returns `https://example.com/a`, while the
http(s)-only check and ordinary host/path/trailing-slash output are kept; a
bare host is now canonical without a trailing slash (`http://example.com`).
The hand-written cleanup was deleted. **1 existing production
call site was changed**: 5 lines removed and 4 added in `cards.js`; nothing can
be safely halved further. This is a security fix for credentials in page cards,
proved by the pass 30 fail-before/pass-after property test.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `normalize-url`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test. Proved by the upstream-pin
   test.
3. **Adapter parity:** `normalizeUrl` equals the raw vendor export on fixed inputs
   and 400 seeded values. Proved by fixed and seeded tests.
4. **URL normalization model:** normalized URLs match raw vendor output and the explicit scheme/host/path/query/hash model
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/normalize-url`, only `cards.js` imports the adapter in production,
   and `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks URL normalization and query handling from a temporary directory outside
   the repository under Node. Proved by the embedded test.
