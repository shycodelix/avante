# bot-answer-shape/0001 — the bot stops printing the model's thinking

Base: `shycodelix-site` at `555fa1b`.

## What this changes

- `lib/llm/router.js` — `replyFrom` no longer reads `message.reasoning`,
  `message.reasoning_content` or `data.reasoning` as an answer. A lane that sends
  only reasoning is an "empty reply" and is dropped, so the next lane answers.
- `lib/llm/router.js` — new `stripThinking(text)`: planning lines ("I should…",
  "let me…", "we need to…", "the honest answer:") are removed from the answer
  before the length cap. A reply that is only planning becomes empty.
- `scripts/test-llm.mjs` — the old test asserted the reasoning fallback; it now
  asserts the opposite, and the new test names the bug.

## Why

Two replies to `@avanteenginebot` on 2026-12-11 printed "I should consider the
hierarchy…", "The honest answer: …" and "we ball." as the answer. That text is
the model's private planning, not a reply.

## Checked here

- `node --test scripts/test-llm.mjs` — 42/42.
- `npm test` — 471/471.

Not checked: the empty-prompt symptom. The built prompt for `go next` in this
tree is `{"bot":"freemilk","prompt":"go next",...}`, and with facts present the
user message is `"go next"` (len 7). The prompt was not empty here, so that
symptom is not reproduced yet.
