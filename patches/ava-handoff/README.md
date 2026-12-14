# ava-handoff

Part 12 of the Ava port: handoff, a brief for an agent that knows nothing.

Base: `988c0e5` (watchers rule 4). Code: `b0aad37`. Ledger row: R-077.

```
git am 0001/0001-handoff.patch
```

`git apply --check` passes on a clean `988c0e5`.

- `packages/avante-engine-sdk/src/handoff.js` — the builder, the plan, the checker
  and the scrub.
- `packages/avante-engine-sdk/src/chats.js` — the append-only chat store.
- `scripts/ava-handoff.mjs` — `--make`, `--plan`, `--approve`, `--check`,
  `--list`, `--prune`, and `/handoff` as bare text.
- `scripts/ava-chat.mjs` — `--rename`, `--archive`, `--restore`, `--list`.
- `docs/ava-handoff.md` — the design and the real limits.
