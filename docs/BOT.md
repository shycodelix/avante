# The bot

`@avanteenginebot` is the engine's phone surface. It is not a lookup box: it
answers from the run's own files, does a task when it is asked for one, and can
be given a schedule.

## What it reads before it answers

Public `status.json` at the engine's `master` carries only build metadata:
`version`, `engine.head` and `generated` (`scripts/bot-status.mjs --write`,
checked by `--check`). It no longer publishes `.internal/`, memory, thread,
rules, tasks, projects, jobs or queue. Trusted local consumers (CLI, workers,
handoff, tests) call `collect(root)` from `scripts/bot-status.mjs` for those
facts. The live bridge answers status questions from the public metadata and
says plainly that work data and job schedules are not published.

## Shared work tracker

Ava and `@avanteenginebot` read `ROADMAP_LEDGER.md` and `docs/WORK-TRACKER.md`
before any task, and both can update the ledger with their file/run tools. Ava
uses the tool name `ava`; `@avanteenginebot` uses `avantev2bot`. The system
prompt carries the tracker rule on every turn. Claim one `[ ]` row as
`[~] <tool> <run> <UTC time>` and push before starting; skip `[x]` and `[~]`
rows; mark `[x] <sha> <UTC time> <tool>` only with proof that ran; append
follow-ups to Next Queue; take over a lock older than 60 minutes or with no
commit in the last hour with a note. Run `node scripts/check-tracker.mjs`.

## The voice

Short, warm, plain English. An ack first, the answer, one dry bit at the end,
the lane last. A normal reply has no headings and no bold. The bits are in
`BITS` in `ai-cli.js`: "we are so back" for a green run, "we are so not back"
for a red one, and "the pollinations lane woke up and chose violence" when the
weakest lane is the one that answered.

## Memory

`.internal/AGENT_MEMORY.md` holds the durable facts, and `.internal/TASKS/`
holds one short file per task. Both are read at the start of a turn and carried
by local `collect()`, never written to public `status.json`, so a restart does
not lose them and the public feed stays build metadata only.

## Jobs

`/jobs` lists the schedule. `/jobs add <cron> <prompt>`, `/jobs pause <id>`,
`/jobs resume <id>` and `/jobs rm <id>` change it. Every job id is unique in the
schedule; `/jobs add` picks the first unused positive id, so removing a job and
adding another never reuses a live id. The schedule is
`plans/jobs.json`, committed, because a serverless route cannot commit and a CI
job cannot keep a gitignored file. The `Bot jobs` workflow applies a change.

## Orders

A Telegram prompt that asks for work is an order. `scripts/bot-order.mjs`
refuses a prompt from anyone but the owner, one that names a protected path, a
second running order and a fourth order in an hour. The `Buffy worker` workflow
writes the order, works on `bot/<slug>`, runs `npm test`, lands it only when the
gate is green, refreshes `status.json`, and prints the revert line.

## Video editing

`/edit <file or link> [instruction]`, `/clip <url or file> <what you want>`,
`/captions`, `/reframe`, `/status [job-id]`, `/cancel [job-id]` and `/help` are
the bot's video-editing commands (skill `video-editing`). A request with a
message video/document or a URL becomes one queued job through
`handleVideoRequest` — the same job path as the Desktop OS chat, the CLI
(`scripts/ava-video.mjs`) and the API. A request with no file asks for one in
one line; a finished edit returns the file plus a one-line note; `/status`
shows the queue and `/cancel` stops a job before any output file is written.
See `docs/video-editing.md`.
