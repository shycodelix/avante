# Absorb MIT forwarded for deterministic X-Forwarded-For parsing (R-624)

## Verdict

Absorbed the whole `jshttp/forwarded` MIT repository at tag `v0.2.0`, commit
`93d2f4c185edd14cb023632c0b216a9f08646ff1`, into `vendor/forwarded`. No speed
target applies to this row.

At pin time:

- `LICENSE` sha256
  `bd47ce7b88c7759630d1e2b9fcfa170a0f1fde522be09e13fb1581a79d090400`, MIT,
  copyright 2014-2017 Douglas Christopher Wilson;
- package name `forwarded`, version `0.2.0`, `license: MIT`, CommonJS
  `index.js`, engines Node `>= 0.6`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies, no install/prepare hook;
- published `forwarded@0.2.0` npm tarball has 5 runtime/package files and all
  5 hashes match the pinned repository files; the whole repo has 13 files plus
  provenance = 14 files, 17212 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node boundary

`packages/avante-engine-sdk/src/forwarded.js` is the separate Node-only
adapter. It loads the vendor CommonJS entry through `node:module`
`createRequire` and exports `forwarded` plus provenance metadata. The runtime
source uses no Node API, but CommonJS plus `node:module` means no native
browser ESM safety claim is made. The embedded mirror includes the adapter and
reachable vendor files and is tested in Node.

## Call-site evaluation

No production JavaScript code parses `X-Forwarded-For` or requests a forwarded
address chain. There is no equivalent helper to replace, so **0 existing
production call sites were changed**, no code was deleted, and no
X-Forwarded-For logic is duplicated that can be safely replaced. Nothing can
be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `forwarded`, no `.git` travelled, and published files match upstream
   hashes. Proved by the vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install/prepare hooks, no bundled dependencies. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter function equals the raw vendored CommonJS
   export on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Forwarded-chain invariants:** the socket or connection remote address is
   always first; parsed proxies follow in upstream order (rightmost header
   entry first, then backwards); spaces and empty list elements are
   trimmed/skipped exactly as upstream; missing request throws
   `TypeError('argument req is required')`; absent header returns only the
   socket address; output is a fresh array each call; seeded requests match
   raw vendor output. Proved by fixed cases and 300 seeded inputs.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/forwarded`, no production source imports the adapter or parses
   X-Forwarded-For, and `check-absorb` passes. Proved by the call-site test
   and `check-absorb`.
6. **Node-only boundary:** adapter uses `createRequire`, runtime source uses
   only CommonJS and no Node API, docs make no browser-safety claim. Proved
   by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and parses headers from a temporary directory outside the
   repository. Proved by the embedded test.
