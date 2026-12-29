# Absorb MIT etag for deterministic ETag generation (R-627)

## Verdict

Absorbed the whole `jshttp/etag` MIT repository at tag `v2.0.0`, commit
`ea49ad3e60e0642954d277f88d9db018038717bc`, into `vendor/etag`, including its
3 published `dist/` files that are absent from git. No speed target applies to
this row.

At pin time:

- `LICENSE` sha256
  `a7996721249a136fbcfc1c201bcb5f414f38a701d4a24f28abe65e16cfcce813`, MIT,
  copyright 2014-2016 Douglas Christopher Wilson;
- package name `etag`, version `2.0.0`, `license: MIT`, `type: module`,
  exports `./dist/index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; upstream `prepare` build
  hook (`ts-scripts install && npm run build`) recorded, with no install hook;
- the published dist uses Node built-ins `node:buffer` and `node:crypto`, so
  this part is Node-only and is not browser-safe;
- published `etag@2.0.0` npm tarball has 6 files: LICENSE, README and
  package.json match the pinned repository hashes, and `dist/index.js`,
  `dist/index.d.ts` and `dist/index.js.map` are published build outputs absent
  from git and kept with upstream tarball hashes; whole repo 14 files plus 3
  dist files plus provenance = 18 files, 156032 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node boundary

`packages/avante-engine-sdk/src/etag.js` is the separate Node-only ESM adapter.
It imports `vendor/etag/dist/index.js` and exports `etag` plus provenance
metadata. The adapter and vendored dist import `node:buffer` and `node:crypto`,
so browser safety is not claimed and no browser build or run was made.

## Call-site evaluation

No production JavaScript generates an `ETag` response header. There is no
equivalent helper to replace, so **0 existing production call sites were
changed**, no code was deleted, and nothing can be safely halved. No bug fix
is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `etag`, no `.git` travelled, and published files including dist match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install hook, upstream prepare build hook recorded. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter output equals the raw vendored dist entry on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **ETag invariants:** `etag("")` is the fixed strong empty tag; strings and
   ArrayBuffer views give strong tags `"<size in base32>~<sha256 base64url>"`;
   the one-shot path is used up to and including 102400 bytes and the
   streaming path above it; file-like stats give weak tags `"<size
   base32>~<mtime ms base32>"` by default; `{weak:true}`/`{weak:false}`
   override the default for both bodies and stats; numeric and bigint stats
   agree when safe. Proved by fixed cases, boundary lengths 0, 1, 102400 and
   102401 and 250 seeded inputs against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under `vendor/etag`, no
   production source imports the adapter or generates ETags, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Node boundary:** adapter, dist runtime and docs state Node-only imports
   `node:buffer` and `node:crypto`, with no browser-safe claim and no browser
   run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor dist files and generates an ETag from a temporary directory outside
   the repository. Proved by the embedded test.
