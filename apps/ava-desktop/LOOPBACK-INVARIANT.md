# Local chat loopback invariant (R-381 / R-406 / R-408)

The native composer's protected-loopback path has this invariant:

- The checked-in project rules and the current user ask stay intact in every
  local request.
- Optional notes and newest thread candidates fit the context in whole lines;
  older stored history is never deleted.
- The selected app-owned runner counts the exact templated input through
  `/v1/chat/completions/input_tokens` and reports its slot size through
  `/props`.
- Generation happens only after the protected identity checks and only once,
  with the exact previously counted request body. Unavailable, malformed,
  oversized or smaller-slot responses refuse honestly with no remote fallback.
- Tests use a synthetic protected loopback responder; no model weights or real
  GGUF inference are needed.

At `2c39f1a4a` the old byte-budget guard compared the 5683-byte checked-in
`docs/andrew-rules.md` against a 2800-byte limit and refused a short question
before the loopback. That is the red CI failure on the four
`local_chat_flow::loopback` tests. R-406 replaced that guard with exact
template-aware token counting and added the boundary, trim-context, malformed
count, smaller-slot and offline no-fallback tests.
