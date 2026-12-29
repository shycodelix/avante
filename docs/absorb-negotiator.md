# Absorb MIT negotiator for deterministic Accept header negotiation (R-616)

## Verdict

Absorbed the whole `jshttp/negotiator` MIT repository at tag `v1.1.0`, commit
`14b0a7b88e7e7bb1cae38681195951bff29ca2fd`, into `vendor/negotiator`, with its
nested `content-type` runtime dependency under
`vendor/negotiator/node_modules/content-type/`. The published
`negotiator@1.1.0` npm tarball has the same 9 runtime/package files with
identical hashes to the pinned repository files; the whole repo has 28 files.
No speed target applies to this row.

At pin time:

- negotiator `LICENSE` sha256
  `553d4d20029a24e315b428a1a54a9e109eaa340f2e958a4f50a92362c2c4070b`;
- package name `negotiator`, version `1.1.0`, `license: MIT`, CommonJS entry
  `index.js`, Node engine `>=18`;
- `dependencies`: `content-type ^2.1.0`; no `peerDependencies`, no
  `optionalDependencies`; no preinstall/install/postinstall/prepare hook;
- nested `content-type 2.1.0` at commit
  `8c2fedda8b40bd519c3ca49cc2a80aebaa1446e3`, MIT, `LICENSE` sha256
  `257aed98914108e91a337912727b6a802eef218248507f74b76faffaff517a38`,
  zero runtime deps/peers, CommonJS main `./dist/index.js`; the upstream repo
  omits `dist/` because prepack builds it, so the 3 published
  `content-type@2.1.0` `dist/` files are kept unchanged and its other 3
  published files match upstream hashes; upstream has a `prepare` build script
  but no install hook is run when vendoring;
- `vendor/negotiator` has 46 files and 155849 bytes including provenance and
  the nested tree; `.git` is absent.

No upstream file was edited.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/negotiator.js` is the separate Node-only
adapter. It loads `vendor/negotiator/index.js` through `createRequire`,
re-exports the `Negotiator` class and provenance metadata. The negotiator and
content-type runtime source files use no Node API, `process`, `Buffer` or
`fetch`, but the vendor package is CommonJS. The adapter uses
`node:module`, so no native browser ESM safety claim is made. The embedded
mirror includes the adapter and reachable CommonJS vendor/nested files.

## Call-site evaluation

No hand-written Accept header negotiation exists in production JavaScript
scripts or SDK source: no code parses `Accept`, `Accept-Charset`,
`Accept-Language`, `Accept-Encoding`, quality values or media ranges.
Existing code sends fixed `accept` headers, reads response `contentType`
strings, or compares fixed media types (for example `feeds.js` screenshot
classification); none negotiates available representations. The Rust desktop
client sets fixed `accept` headers and is outside the JavaScript adapter path.
Therefore **0 existing production call sites were changed**, no code was
deleted, and no negotiation logic is duplicated that can be safely replaced.
Nothing can be safely halved.

## Invariants and proof

1. **Whole pinned part and nested tree:** every vendored file matches the
   registry manifest, licence hashes match, provenance and notices name
   negotiator and content-type, and the nested content-type repo plus 3
   published dist files are present. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, exact dependency edge to content-type
   2.1.0, zero peers/optional deps, no negotiator install hooks, and only the
   recorded upstream content-type `prepare` build script. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter constructor and methods equal the raw vendored
   CommonJS exports on fixed and seeded inputs. Proved by fixed and seeded
   parity tests.
4. **Negotiation invariants:** every returned entry is in the available list;
   results have no duplicates; each singular `mediaType`/`charset`/`language`/
   `encoding` equals the first plural result or `undefined`; a higher q-value
   wins; wildcard and missing headers keep upstream behavior; unsupported
   values return `[]` or `undefined`; repeated calls do not mutate the input
   list. Proved by fixed cases and 300 seeded candidates.
5. **Node-only boundary and clean runtime source:** adapter uses
   `node:module`, vendor runtime source has no Node API, and docs make no
   browser-safety claim. Proved by the source-boundary test and docs.
6. **No-copy and separate wiring:** vendor files stay under
   `vendor/negotiator`, no production source imports the adapter or negotiates
   headers, and `check-absorb` passes. Proved by the call-site test and
   `check-absorb`.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor/nested CommonJS files and answers from a temporary directory outside
   the repository. Proved by the embedded test.
