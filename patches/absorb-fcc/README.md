# absorb-fcc

Part 10 of the Ava port: absorb Free Claude Code as a separate AGPL local model
router, with a fallback order, a picker and local-model discovery.

Base: `658b3f4` (master after Part 9). Code: `a42598d`. Ledger row: R-090 in
`92c1031`.

```
git am --binary 0001/0001-absorb-fcc.patch
```

`git apply --check` passes on a clean `658b3f4`.

- `vendor/free-claude-code/` — the whole FCC tree at `9f0697d`, `.git` removed,
  LICENSE and headers intact. AGPL-3.0-only. Our only addition is
  `avante_voice_worker.py`, also AGPL.
- `registry/fcc.json` — service port, four endpoint shapes, route order, hints,
  limits, local servers and secret provider names. No key.
- `packages/avante-engine-sdk/src/fcc.js` — the MIT HTTP-only client.
- `scripts/ava-fcc.mjs` plus `scripts/lib/fcc-*.mjs` — status, start, stop,
  picker, test, turn, key store and read-only voice helper.
- `scripts/test-fcc.mjs` — 23 property tests.
- `docs/absorb-fcc.md` — what FCC is, the AGPL notice, the one-command start,
  and what waits.
- `licenses.json` and `scripts/check-licences.mjs` — the separate-process AGPL
  exception for `vendor/free-claude-code/` only.

The router needs `uv` and Python 3.14.10. On a machine without them, `start`
gives one plain line and engine turns continue.
