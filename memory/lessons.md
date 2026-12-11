# What broke, and why

Each line is a fault that cost real time. Read this before touching the same area.

- **The bot printed the model's thinking.** `replyFrom` read `message.reasoning`, `reasoning_content` and `data.reasoning` as answers. Fixed: a lane that sends only reasoning is an empty reply, and `stripThinking()` removes planning lines before the length cap. `db6f5cd`.
- **The bot saw an empty message.** The prompt was right in the tree, so the fault is in the live shell path or the update parse, not the prompt. Reproduce through `api/shell` with a fake update before guessing.
- **A green build read as red.** The rebuild commit lost a race on `master` and `git push` was refused as non-fast-forward. Fixed: rebase and retry three times, then fail with the reason.
- **A workflow file cannot be pushed by a workflow.** `GITHUB_TOKEN` is refused. Buffy lands those with the GitHub app.
- **`buffy.yml` was invalid YAML**: a plain scalar with `": "` in it. Quote such strings.
- **A patch set outside the repo is empty.** Registries and specs must be committed, or a pass reads nothing.
- **The lane pool fell to the slowest lane.** All five lanes answered a health probe, but the router counted zero ready, so every reply fell through to Pollinations. Readiness must come from the probe result, not a flag nobody sets.
- **A keyword matched inside a word.** `ui` matched inside "build", so a Rust change picked a design skill. Keywords match whole words; non-ASCII keywords stay substrings.
- **Two skills of the same kind ran together.** `frontend-design` and `impeccable` both fired. Rows carry a `group`; only the better one runs.
- **A test asserted the bug.** An old test said a reasoning-only reply "did answer". When a fix contradicts a test, the test may be the bug: change it and say why in the comment.
- **The decision was not alone on stdout.** `plan` printed the skip list first, so the workflow's `if [[ "$OUT" == take\ R-* ]]` never matched, and the beat took nothing for hours while every step looked healthy. Fixed: stdout carries exactly one decision (`take R-019`, `wait`, `waiting-on-andy R-015 needs account;`), and every note goes to stderr.
- **A state word nobody sets.** `/api/health` counted `state === "ready"`, and the router has no such state, so `ready: 0` before and after every successful hop. Derive a count from what happened, never from a word.
- **A silent `catch` hid a missing import.** `reportFailure` called `writeFileSync` that was never imported, and a bare `catch {}` swallowed the ReferenceError, so the failure file was never written and the log stayed empty. A catch that says nothing is a bug with a lid on it.
- **A pass can lose a push race.** `engine.yml` commits a rebuild on nearly every push, so a pass that gates for a minute then pushes is sometimes one commit behind. Fixed: one helper, `scripts/lib/git-push.mjs`, fetches, aborts a half-done rebase, rebases and retries three times, then throws git's own refusal text.
- **A cut log is not a blind spot.** The job log ends before the error, but `GET /repos/{owner}/{repo}/check-runs/{id}/annotations` returns every `::error::` line. Read that before guessing at a cause.
- **A secret was asked for when the environment already had one.** The pass read only `GH_PAT` and `GH_DISPATCH_TOKEN` and threw "no token", while `GITHUB_TOKEN` sat in the job. One reader, `scripts/lib/git-token.mjs`, tries all three.
- **`git reset --soft origin/master` after a commit throws the commit away.** I ran it to "rebase onto remote" and the branch pointer went back, leaving the work only in the reflog. To sit on top of remote: `git fetch` then `git rebase origin/master`, or `git merge origin/master`. Never reset a branch to a ref after committing to it.
- **A local `origin/master` can be stale, and a `reset --hard` on it looks like lost work.** `git fetch -q origin master:refs/remotes/origin/master --force` first; then reset. One fetch showed 485 files where the real head had 486 and the ledger — nothing was lost, the ref was old.
- **A pass cannot push a consumer repo.** Its `GITHUB_TOKEN` belongs to `avante`; `shycodelix-site` answers `403 ... denied to github-actions[bot]` (run 48704459589). Consumer passes publish a patch set into this repo and prove `git apply --check` against the consumer's head. `scripts/lib/publish-patch.mjs` is the only implementation.
