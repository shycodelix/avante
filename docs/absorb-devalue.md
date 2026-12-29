# Absorb MIT devalue for safe transferable state serialization (R-606)

## Verdict

Absorbed the whole `Rich-Harris/devalue` MIT repository at tag `v6.0.4`, commit
`924d7fbc28232196468c80b67a741bfcf79915d4` (2026-11-23), into `vendor/devalue`.
No speed target applies to this row.

At claim time the pinned tree had:

- `LICENSE` sha256 `e399db7e952e45cae84f1b53d72ba8dbad2daaa7ab8cd1f0ab72fea5ab73b225`;
- zero runtime `dependencies`, no `peerDependencies`, ESM (`"type": "module"`);
- only `devDependencies` (test/type/build tools), and no `preinstall`, `install`,
  `postinstall` or `prepare` hook (`prepublishOnly` only);
- 46 upstream files, plus `AVANTE-PROVENANCE.md`, for 47 files and 351774 bytes
  in the registry manifest; `.git` is absent.

The package URL redirects to `sveltejs/devalue`, while the pinned source repo
used here is `https://github.com/Rich-Harris/devalue`, as named by the row. The
pair of names is the same repository; the manifest keeps the row's repo URL.

## Separate adapter and call site

`packages/avante-engine-sdk/src/devalue.js` is the separate adapter. It imports
the pinned ESM source from `vendor/devalue/src/index.js`, exports provenance
metadata, `stringifyState`/`parseState` for transferable state (Map, Set, Date,
cycles, typed arrays, RegExp, BigInt, `undefined`, `NaN`, `-0`), and
`cloneJsonState`.

`packages/avante-engine-sdk/src/edl.js` `clonePlan()` now calls
`cloneJsonState` instead of its inline `JSON.parse(JSON.stringify(value))`.
That was the one hand-written state transfer path evaluated: EDL snapshot
history and state restore. It had to keep exact old JSON output, not gain new
non-JSON semantics.

Raw devalue is **not** a drop-in replacement for the old JSON clone. Named
counterexamples, covered in `scripts/test-devalue.mjs`:

| Input | Old JSON clone | Raw devalue |
| --- | --- | --- |
| `-0` | `0` | `-0` |
| `NaN` / `Infinity` | `null` | preserved |
| `1n` | throws `TypeError` | preserved BigInt |
| `new Date(0)` | ISO string | `Date` object |
| object with `__proto__` key | data key kept | throws |
| shared reference | duplicated | aliased |
| cycle | throws | preserved |
| `undefined` keys/items | dropped / `null` | preserved |

Therefore the adapter only sends strict JSON trees (plain objects, dense arrays,
finite non-negative-zero numbers, strings, booleans, `null`, unique objects) to
devalue. Every other case falls back to the old JSON path and keeps its exact
output or error: `-0`, `NaN`, `Infinity`, `undefined` keys/items, holes, Date,
BigInt, cycles, shared references, accessors, extra array properties, null
prototypes and `__proto__` keys. This is why the EDL path is exactly equivalent
and stable JSON/EDL behavior stays unchanged. Stable plan hashing remains on the
separate `fast-json-stable-stringify` adapter.

## Invariants and proof

1. **Whole pinned part:** the vendor folder matches the registry file manifest
   and MIT licence hash; provenance and notices list devalue. Proved by the
   vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean upstream shape:** ESM, no runtime deps/peers, no install hooks. Proved
   by the upstream-pin test.
3. **Transferable state works:** `stringifyState`/`parseState` round-trip Map,
   Set, Date, cycles/aliases, typed arrays, RegExp, BigInt, `undefined`, `NaN`,
   `Infinity`, `-0`; malformed input throws. Proved by the adapter test.
4. **Exact EDL clone equivalence:** over 1000 seeded JSON plans and every named
   counterexample, `cloneJsonState` is deeply equal to the old clone, with the
   same JSON text, and throws the same `BigInt`/cycle errors. Proved by the
   property and counterexample tests.
5. **Stable JSON/EDL output:** `edl.js` imports the adapter, no longer calls
   `JSON.parse(JSON.stringify(value))`, and existing diff/history/fingerprint
   tests plus `scripts/test-edl.mjs` and `scripts/test-edl-hash.mjs` pass,
   including restricted browser-style SDK and embedded graphs. Proved by the
   wiring test and existing suites.
6. **Browser-safe vendor graph:** the devalue ESM source has no Node-only import;
   the R-605 browser-style graph permits only the pinned `vendor/devalue/src`
   ESM files and still runs in a context without `process`, `require` or
   `fetch`. Proved by the four R-605 SDK/embedded cases.

## Deletions and lines

One existing production line (`return JSON.parse(JSON.stringify(value));`) was
replaced by one adapter call; no code was deleted elsewhere. Net production
lines added are the separate adapter (about 70 lines), plus vendor, test, docs
and generated mirror. Nothing was safely halved in this row: the guard and
fallback are required for exact equivalence, and the vendored tree stays whole.

## Scope and exclusions

No bug fix was made, so no fail-before/pass-after bug test is claimed; the new
property test fails before this absorb because the adapter/vendor do not exist
and passes after. No paid tools, new authority, consumer pin dispatch, Kanda
row, protected row or PR was touched. No existing EDL saved format was changed.
