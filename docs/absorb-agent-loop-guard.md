# Absorb MIT agent-loop-guard 0.2.0 for repeated-output protection (R-788)

## Verdict

Absorbed the whole `nextbridgehq/agent-loop-guard` MIT repository at version
`0.2.0`, branch `main`, commit
`354d233e85fd3f0a079af8857c7255e782b54ca6`, into
`vendor/agent-loop-guard`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `012941f19e34a5feb966d47a274dc381f64822928e432c8e3a018a893c340df0`,
  MIT, copyright Nextbridge;
- package name `agent-loop-guard`, version `0.2.0`, `license: MIT`,
  `type: module`, `engines.node >=18`;
- zero runtime, peer, optional or bundled dependencies; the only
  devDependency is `typescript ^7.0.2`; scripts are test, typecheck, check
  and prepublishOnly; there is no install, prepare, prepack or prepublish hook;
- repository has 16 files; with provenance the vendor tree has 17 files,
  157522 bytes;
- published files (7): `LICENSE`, `README.md`, `package.json`,
  `src/index.js`, `src/loop-guard.js`, `src/signature.js`,
  `src/index.d.ts`; all 7 are present in the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Candidate record

- Repo: https://github.com/nextbridgehq/agent-loop-guard
- SPDX licence: MIT. It allows free use and modification, including
  commercial use, provided the copyright and permission notice travel with
  the files.
- Dependencies: 0 runtime, 0 peer, 0 optional; 1 devDependency
  (`typescript ^7.0.2`).
- Why it beats the current code: `runAgentTurn` only had a model turn cap.
  It had no repeated tool-call guard, no repeated call+result stagnation
  guard, no multi-step cycle detection and no per-run tool-call budget.
  `LoopGuard` adds deterministic stable call signatures, repeat,
  stagnation and cycle decisions, a hard call budget, and one `run()`
  wrapper that keeps before/after bookkeeping together, with zero runtime
  dependencies. The old loop would spend the whole turn cap on the same
  failing tool call; the new call site stops with `stopReason: "loop"`.

## Separate adapter and Node boundary

`packages/avante-engine-sdk/src/agent-loop-guard.js` is the separate
adapter. It re-exports `LoopGuard` from the vendor package; no vendor file
is copied into Avante's MIT source tree. The vendor signature module uses
`node:crypto` and `node:util`, so this adapter is Node-only ESM (Node >=18)
and is not claimed as browser-safe. No browser run was made. Proved by
Node import, including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 37 wired one existing production call site:
`packages/avante-engine-sdk/src/ava-agent.js` `runAgentTurn`. Before, the
loop did its own tool lookup, try/catch and result formatting with no loop
guard; a repeated tool call ran until the model turn cap or completion.
After, `guard.run(name, args, executor)` wraps the same own-descriptor tool
lookup and execution, with `maxCalls: cap * 4`, `repeatThreshold: 3`,
`stagnationThreshold: 2`, `maxCycleLength: 8` and `cycleThreshold: 2`.
A blocked call emits `loop` and finishes with `stopReason: "loop"` and a
plain stop summary; thrown tool failures keep `tool could not complete`,
unregistered tools keep `tool is not registered`, and stack traces stay out
of model context. The cap and fallback behaviour stay in place.
**1 existing production call site was changed**: 15 lines removed and 36
lines added in `ava-agent.js`; test fixtures in `test-ava-hermes.mjs`
changed 9 lines removed / 9 added so cap tests use distinct calls. Nothing can be safely halved further. This is a correctness fix, proved by the
fail-before/pass-after test: before wiring, 6 of 7 new guard tests failed
because repeated calls ended at `cap`; after wiring, all 7 pass.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `agent-loop-guard`, no `.git` travelled, and the vendor manifest is
   complete. Proved by the vendor test, `test-vendor-provenance.mjs` and
   `check-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime/peer/optional deps, no
   install or prepare hook, only TypeScript as a dev dependency. Proved by
   the upstream-pin test.
3. **Adapter parity and guard behaviour:** the adapter exports the exact
   vendor `LoopGuard` class; a repeated call blocks with
   `REPEATED_CALL`, and a repeated call+result blocks with
   `STAGNANT_RESULT`. Proved by the adapter test and guard property tests.
4. **No-copy and separate wiring:** vendor files stay under
   `vendor/agent-loop-guard`, the adapter is imported only by the recorded
   call site in `packages/avante-engine-sdk/src/ava-agent.js`, and the old
   hand-written tool block is gone. Proved by the call-site test and
   `check-absorb`.
5. **Loop stop and error preservation:** repeated identical calls stop
   early with `stopReason: "loop"` and fewer than `cap` iterations and
   tool runs; a two-call cycle stops early; a thrown tool keeps its error
   text and does not leak the exception; unique calls finish `done` across
   80 seeded caps. Proved by the fail-before/pass-after property tests.
6. **Embedded mirror:** the embedded copy includes the adapter, wired
   `ava-agent.js` and reachable vendor files, and checks the loop guard
   from a temporary directory outside the repository under Node. Proved by
   the embedded test and `build-embedded --check`.
