# 0001 — the fastest lane that answers wins, and no reply sends anyone away

Base: `shycodelix-site` `main` = `0158f42`. Head after applying locally: `b016561`.
Files: 6. Insertions 391, deletions 50.

```sh
cd shycodelix-site
git apply patches/lane-order/0001/0001-lane.patch
```
(`0001-lane.patch` is this folder's patch file.)

## The four faults from Andy's probe

| # | Fault | Fix |
|---|-------|-----|
| a | `openai:gpt-4o-mini` answered 401 first and burned 2.2 s on every request | A 401 or 403 now puts the lane out for **6 hours** (`BAD_KEY_MS`), so it is skipped, not retried. It is tried once, then not again. |
| b | `~recursive/flint-latest` answered 404 | The dead alias is **removed from the model table**, and any 404 puts a lane out for **24 hours** (`DEAD_MS`). `GET /api/llm/health` reports it as `dead`. |
| c | The winner was the last attempt, chosen by list order | The rule, written in `runChat`: **the first lane that answers wins.** Lanes are ordered by measured latency (a moving average per lane, persisted in the circuit), not by list order, and a second lane starts 1.2 s later without waiting for the first. Fastest answer wins the race. |
| d | The reply ended "…is not on the system. Try shycodelix@gmail.com…" | The licence to say that is gone from both prompts. `lib/llm/policy.js` is a hard rule: any reply sentence that names an address, the word email/gmail/inbox, says "not on the system", or tells the reader to ask a person is **cut out**; a reply that is only that becomes a fall-through to the responder. |

Where the banned text lived: `lib/llm/prompts.js` (the freemilk rule), `lib/llm/bots.js`
(`FACTS[4]`, the contact answer, the offline line), and a second copy of all three in
`sites-static/serve.js` (`FACTS`, `SYSTEM`, `offlineAnswer`). All of them changed.

`grep` over the chat path for `shycodelix@`, `not on the system`, `not in my system`,
`email`, `ask a human`: the only hits left are comments that say the line is banned,
and the UI's own `sudo hire-me` text (a button, not a bot reply).

## Local proof (not live — see below)

Same probe shape, the live latencies seeded into the circuit, fake transport:

```
route: openrouter:z-ai/glm-5.4 | hops: 1 | ms: 2142 | fallback: false
 - openrouter:z-ai/glm-5.4 200 2138ms
reply: "Cebu, Philippines. Producer and editor, esports ops, open to work."
banned in reply: []
second request order: openrouter:z-ai/glm-5.4:200
```

The 401 lane is not first any more, and it is not tried at all in that run: a lane with
a measured 2.1 s beats one nobody has timed. The trailing sentence Andy saw is gone from
the reply, and `bannedRules(reply)` is empty.

## Gate

`npm run check:llm` in a clone at `0158f42` with the patch applied: **52 tests, 52 pass,
0 fail**.

New tests:

- a 401 lane is not asked again, and health calls it `bad-key`;
- a 404 lane is not asked again, and health calls it `dead`; the dead alias is not in the pool;
- with the live latencies (3022 ms and 2102 ms) the slower lane is not first;
- a slow first lane is hedged and the faster answer still returns a reply;
- every persona's offline answer and every prompt is free of the banned rules;
- a model reply that is only the banned line falls through to the responder.

## Not covered

- **The live site still runs the old code.** This patch has to be applied and deployed
  before Andy sees the new order. The 10404 ms probe was the old build.
- The hedge adds one abandoned request when two lanes are up. That is a quota cost, not
  a correctness cost; it is capped at two lanes at once.
