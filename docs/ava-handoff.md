# Handoff: a brief for an agent that knows nothing

Ava's work lives in `memory/threads/<chat>.jsonl`, a fold and a prompt. A new chat
knows none of it. A handoff is one plain Markdown file a fresh agent can read and
start from.

## The document

`memory/handoffs/<chat>-<stamp>.md`, built from the journal, `ROADMAP_LEDGER.md`
and the trusted local status snapshot from `scripts/bot-status.mjs`'s
`collect(root)` (public `status.json` carries only build metadata). **No model
is asked.** The sections:

- **Goal** — the text you gave, or one line that says no goal was given.
- **What is done** — the newest ledger rows marked `[x]`, each with its commit, time and tool.
- **What is left** — the `[ ]` rows in ledger order, numbered.
- **The files that matter** — the files those rows name, one each.
- **Open question** — only when the local status snapshot has an open task with a `next`.
- **The thread so far** — the last 12 turns, oldest first, each cut to 300
  characters with a trailing `…`.
- **Done looks like** and **Leave alone** — so the new agent knows when to stop
  and what not to touch.

A missing part says so in the file. `--check` is the gate: it fails on a missing
section, an empty list, a missing title or a token-shaped string left in.

## Plan, then yes

```
node scripts/ava-handoff.mjs --plan main --goal "ship part 5"
node scripts/ava-handoff.mjs --approve main-20261214T093607
```

`--plan` writes `<id>.plan.md` with the goal and the ordered list of what is left,
and stops. The full document is only written by `--approve <id>`. A plan alone
leaves no full handoff on disk; a test proves it.

## Secrets

Every line goes through `scrub()` before it is written: GitHub tokens, `sk-` keys,
Slack tokens, JWTs, AWS keys, `NAME=value` secrets and `token: value` pairs become
`[redacted]`, and the count is printed. A bare 40-character hex string is
**kept**, because that is a commit id and a brief without commits is useless.

## The commands

```
node scripts/ava-handoff.mjs --make <chat> [--goal "…"] [--out path]
node scripts/ava-handoff.mjs --check [path]      no path: newest per chat
node scripts/ava-handoff.mjs --list
node scripts/ava-handoff.mjs --prune --keep 5    newest 5 per chat, prints what went
node scripts/ava-handoff.mjs "/handoff <goal>"   the Telegram text
```

`/handoff` writes the document and replies with the path and the first line of the
goal. **No file is sent over Telegram in this pass.**

`node scripts/ava-handoff.mjs --check` is in the guards chain, so a broken handoff
format cannot land.

## The chat store

`memory/chats.jsonl`, append-only, one line per event: `chat`, `rename`, `archive`,
`restore`. No line is rewritten.

```
node scripts/ava-chat.mjs --rename main "the Ava port"
node scripts/ava-chat.mjs --archive main
node scripts/ava-chat.mjs --restore main
node scripts/ava-chat.mjs --list [--all]
```

An archived chat is out of `--list` unless `--all`, and its journal is still on
disk and still readable. Archiving hides a chat; it does not delete a word.

## Handoff between workspots

`packages/avante-engine-sdk/src/workspots.js` is the machine handoff for one
piece of work. The whole plan lives in one plain Markdown file under
`memory/workspots/` and carries the goal, the pieces in order, where each piece
lives (its workspot and path) and the state in each row: `[ ]` todo, `[~]` underway, `[!]` blocked,
and `[x]` done. Legacy todo/done rows still work.
`buildWorkspotPlan()` writes it; `parseWorkspotPlan()` reads it back;
`handoffPiece()` assigns a piece to another workspot and marks it doing without
touching the other rows; `pieceCompletionWake()` marks a finished piece done
and prepares a result message. Failed, stopped or asking pieces are blocked;
missing or unknown outcomes are rejected without rewriting the file. The CLI
`complete <plan> <id> <outcome>` records an explicit result locally. `next`
reports the first unresolved piece as next, underway or blocked: it never
skips an unresolved dependency. `handoff` records an assignment, not a launch
or a push notification; restarting the CLI only reads the saved plan.

If a handed-off piece asks a question, `answerPieceQuestion()` answers from what
is known (`known` can be a map or a list of `{ key, answer, source }`). It asks
the user **only** for their own decisions, by category: money, taste, sign-in
or secrets. An unknown question that is not one of those gets the safe default
(“keep the smallest reversible default and record it”) instead of interrupting
the person. This is the counterpart of the chat handoff above: the Markdown
brief is for a fresh agent to read, the workspot plan is a live checklist that
survives the handoff and prepares the local completion message. No background worker is started.

## Numbers

The thread is read from the end, like the prompt: at 10 000 turns the handoff is
built in **0.044 ms**, against **6.212 ms** to split every line and parse it —
**142.7× faster**. The 100× rule is met for the read a handoff needs.

## The real limits

- **Two handoffs in the same second overwrite each other.** The file name carries
  the Manila minute down to the second, so a second `--make` inside that second
  writes the same path. One handoff a second is the limit; a test does not cover a
  clock that goes backwards.
- **The scrub sees shapes, not meanings.** A secret written as a sentence — "the
  bot password is hunter two" — is not redacted. Nothing in this repo can know
  that. Do not paste a secret into a chat.
- **`--approve` trusts the plan id.** Anyone who can run the CLI can approve any
  plan file; the yes is the command, not a signature.
- **The chat store is one file with one writer.** It is read, one line is added
  and the whole text is written back, so two writers in the same millisecond can
  lose a line. The heartbeat's `concurrency: 1` is the guard.
- **A handoff is only as good as the ledger.** Rows with a vague item or no proof
  give a vague brief; the document never invents the missing words.
