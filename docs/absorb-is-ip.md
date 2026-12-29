# Absorb MIT is-ip for deterministic IP literal and type checks (R-615)

## Verdict

Absorbed the whole `sindresorhus/is-ip` MIT repository at tag `v5.0.1`, commit
`b8bc7acdf905168195d9e6892f9abbd65763fabd`, into `vendor/is-ip`, with its
seven nested runtime dependency trees under `vendor/is-ip/node_modules/`. The
published `is-ip@5.0.1` npm tarball has the same 5 runtime/package files with
identical hashes to the pinned repository files; the whole repo adds 8 files.
All nested packages are MIT, published files match their pinned trees, and no
package has install hooks. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`;
- package name `is-ip`, version `5.0.1`, `license: MIT`, `type: module`;
- `dependencies`: `ip-regex ^5.0.0`, `super-regex ^0.2.0`; no
  `peerDependencies`, no `optionalDependencies`;
- nested runtime pins: `ip-regex 5.0.0` (`a2a44dfa7f776528158c2a5ff9d8a1be435ec1b9`),
  `super-regex 0.2.0` (`2ec23494aa3628d434cdcb6492afdcb0ba1a4062`) with
  `time-span ^5.1.0`, `clone-regexp ^3.0.0`, `function-timeout ^0.1.0`;
  `time-span 5.1.0` (`fc966bb582ac895c4764ef922c896a5db9ebeccf`) with
  `convert-hrtime ^5.0.0`; `clone-regexp 3.0.0`
  (`96bab953404c2eb27bf848ff694d370124597ad1`) with `is-regexp ^3.0.0`;
  `function-timeout 0.1.0` (`8ee023af773e121d970da212224fe21a3376a1ea`);
  `convert-hrtime 5.0.0` (`d5e2dd5f3d092f5d1d44efaa7dc2c3dca694863b`);
  `is-regexp 3.1.0` (`e38696a04645a94a0c1db00ecf8a28822a33b5f6`);
- every nested package has zero runtime dependencies beyond those edges and
  the same MIT `license` hash above;
- `vendor/is-ip` has 103 files and 67632 bytes including provenance; `.git` is
  absent.

No upstream file was edited.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/is-ip.js` is the separate Node-only adapter. It
re-exports `isIP`, `isIPv4`, `isIPv6`, `ipVersion` and provenance metadata. No
vendor file is copied into MIT source.

Browser safety is **not** proved and is not claimed. Nested `time-span` reads
`process.hrtime.bigint()` and `function-timeout` imports `node:vm`; the
published `is-ip` uses `super-regex.isMatch` with a 400 ms timeout on every
check. The adapter is for Node local network paths only. Embedded packaging
copies the adapter and reachable vendor modules for Node use.

## Call-site evaluation

No hand-written IPv4/IPv6 literal parser exists in production scripts or SDK
source. `node:net` is used only for local socket connect/listen, not `isIP`
validation. The only IP-like list is the exact loopback host set in
`packages/avante-engine-sdk/src/fcc.js`
(`127.0.0.1`, `localhost`, `::1`, `[::1]`); it is a host allowlist, not an IP
literal parser: `localhost` is not an IP and bracketed `[::1]` is not an IP
literal, so replacing it with `is-ip` would change the guard. Therefore **0
existing production call sites were changed**, no code was deleted, and no IP
validation is duplicated that can be safely replaced. Nothing can be safely
halved.

## Invariants and proof

1. **Whole pinned part and nested trees:** every vendored file matches the
   registry manifest, licence hashes match, provenance and notices name all
   eight packages, and all nested upstream trees are present. Proved by the
   vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, exact dependency edges above, zero
   peers/optional deps, no preinstall/install/postinstall/prepare hooks.
   Proved by the upstream-pin test.
3. **Adapter parity:** adapter functions equal raw vendored exports on fixed
   and seeded inputs. Proved by fixed and seeded parity tests.
4. **Literal/type invariants:** for every input, `isIP(s)` equals
   `isIPv4(s) || isIPv6(s)`; `ipVersion(s)` is 6 for IPv6, 4 for IPv4 and
   `undefined` otherwise; type checks return booleans; leading-zero IPv4,
   out-of-range octets, short/long IPv6 and malformed strings are rejected.
   Proved by fixed cases and 300 seeded candidates with raw parity.
5. **Node-only boundary:** nested `function-timeout` imports `node:vm` and
   `time-span` uses `process.hrtime.bigint`; no browser-safety claim is made.
   Proved by the source-boundary test and Node-only docs.
6. **No-copy and separate wiring:** vendor files stay under `vendor/is-ip`, no
   production source imports the adapter or a duplicate IP parser, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor/nested modules and answers from a temporary directory outside the
   repository. Proved by the embedded test.
