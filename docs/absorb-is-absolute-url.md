# Absorb MIT is-absolute-url for deterministic absolute-URL checks (R-622)

## Verdict

Absorbed the whole `sindresorhus/is-absolute-url` MIT repository at tag `v5.0.0`,
commit `76c6aff8bd56c55977f37ec71a5d9562bd55ea64`, into
`vendor/is-absolute-url`. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `is-absolute-url`, version `5.0.0`, `license: MIT`,
  `type: module`, exports default `./index.js`, engines Node `>=20`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies, no install/prepare hook
  (only `test: xo && ava`);
- published `is-absolute-url@5.0.0` npm tarball has 5 runtime/package files and
  all 5 hashes match the pinned repository files; the whole repo has 12 files
  plus provenance = 13 files, 12506 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/is-absolute-url.js` is the separate
browser-safe ESM adapter. It imports only `vendor/is-absolute-url/index.js`
and exports `isAbsoluteUrl` plus provenance metadata. The vendor entry uses
plain regular expressions and no Node API, so this conversion adapter is
browser-safe by source inspection and Node import. No browser build or browser
run was made here.

## Call-site evaluation

No production JavaScript helper checks whether a URL is absolute.
`packages/avante-engine-sdk/src/browse-session.js` calls
`new URL(String(url)).hostname` to extract a hostname and throws on a relative
URL; it is not equivalent to a boolean predicate. No other
`isAbsoluteUrl`-like helper exists. Replacing such code would change throw and
return behavior, so **0 existing production call sites were changed**, no code
was deleted, and no absolute-URL check logic is duplicated that can be safely
replaced. Nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-absolute-url`, no `.git` travelled, and published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install/prepare hooks, no bundled dependencies. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter function equals the raw vendored browser entry
   on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Absolute-URL invariants:** HTTP and HTTPS URLs are absolute by default;
   other schemes are rejected by default and accepted only with
   `httpOnly: false`; protocol-relative URLs, paths and bare hostnames are
   false; Windows drive paths like `C:\x` are false even with
   `httpOnly: false`; non-strings throw `TypeError` with the exact upstream
   message; default options equals `{}` and `{ httpOnly: true }`; outputs are
   stable booleans. Proved by fixed cases and 300 seeded inputs.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-absolute-url`, no production source imports the adapter or
   checks absolute URLs, and `check-absorb` passes. Proved by the call-site
   test and `check-absorb`.
6. **Browser boundary:** adapter, vendor entry and docs state the source-level
   proof and no browser run; source contains no Node API. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks URLs from a temporary directory outside the
   repository. Proved by the embedded test.
