# Absorb MIT fresh for deterministic conditional-request freshness checks (R-628)

## Verdict

Absorbed the whole `jshttp/fresh` MIT repository at tag `v3.0.0`, commit
`388c73ea2bfd40a5d4a9c367f37445b9885e92a6`, into `vendor/fresh`, including its
3 published `dist/` files that are absent from git. No speed target applies to
this row.

At pin time:

- `LICENSE` sha256
  `a0ec0dab16b3666f24950f86d257930ac2ad475557b4bfe245620e0817d8a45d`, MIT,
  copyright 2012 TJ Holowaychuk and 2016-2017 Douglas Christopher Wilson;
- package name `fresh`, version `3.0.0`, `license: MIT`, `type: module`,
  exports `./dist/index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; upstream `prepare` build
  hook (`ts-scripts install && npm run build`) recorded, with no install hook;
- published `fresh@3.0.0` npm tarball has 6 files: LICENSE, README and
  package.json match the pinned repository hashes, and `dist/index.js`,
  `dist/index.d.ts` and `dist/index.js.map` are published build outputs absent
  from git and kept with upstream tarball hashes; whole repo 14 files plus 3
  dist files plus provenance = 18 files, 212763 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/fresh.js` is the separate browser-safe ESM
adapter. It imports `vendor/fresh/dist/index.js` and exports `fresh`,
`preconditionFailed`, `allowsRange` plus provenance metadata. The published
dist entry is plain ESM with no Node API, so browser safety is proved by source
inspection and Node import. No browser build or browser run was made here.

## Call-site evaluation

No production JavaScript evaluates `If-None-Match`, `If-Modified-Since`,
`If-Match`, `If-Unmodified-Since` or `If-Range`. There is no equivalent helper
to replace, so **0 existing production call sites were changed**, no code was
deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `fresh`, no `.git` travelled, and published files including dist match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install hook, upstream prepare build hook recorded. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter functions equal the raw vendored dist entry on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Freshness invariants:** `If-None-Match` takes precedence over
   `If-Modified-Since`; `*` matches; tags compare weakly in both directions;
   invalid lists and empty values do not match; absent validators return
   false; `If-Modified-Since` is fresh when `Last-Modified` is at or before it.
   `If-Match` uses strong comparison and takes precedence over
   `If-Unmodified-Since`; a precondition fails only when a condition is present
   and does not pass. `allowsRange` returns true when `If-Range` is absent,
   requires a single strong ETag match or, only with `lastModifiedIsStrong`,
   an exact HTTP-date match. IMF-fixdate, asctime and RFC850 dates parse in
   order, including leap-second and invalid-date handling; RFC850 short years
   resolve against the current UTC year window. Proved by fixed cases and 300
   seeded inputs against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under `vendor/fresh`, no
   production source imports the adapter or checks conditional headers, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, dist runtime and docs state plain ESM with
   no Node API, source-level proof plus Node import, no browser run. Proved by
   the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor dist files and checks a request from a temporary directory outside
   the repository. Proved by the embedded test.
