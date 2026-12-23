# Ava selfcheck CLI verification map

Verification map, not a release claim. One real offline source-checkout CLI
journey, with explicit evidence and cleanup. Existing desktop and Telegram
SDK surface tests are adapters, not end-to-end native or hosted proof.

## Launch and doctor

Use a clean checkout with its existing vendored runtime and supported Node
version (`node --version`; CI uses Node 24). No model, credentials, API or
server is needed. The real CLI is `scripts/bot-task.mjs selfcheck`, which
routes through `runSelfCheckCommand` with the supplied workspace root. Check
that the source checkout and script path are the expected revision before
the drive. Use a new temporary workspace for a smoke test; never point a
synthetic check at a user's project or run an untrusted manifest.

The reproducible drive is:
`node --test scripts/test-ava-selfcheck-entry.mjs`.
It uses the current Node executable, a short timeout and a minimal child
environment without inherited model credentials. The fixture invokes only
local filesystem operations; this is not a network sandbox for arbitrary
commands. No model, provider, Telegram POST, deployment, or extra tool call
is made by the fixture.

## Feature map: actual selfcheck CLI

From the checkout, with an isolated workspace containing a version-1
allowlisted manifest, invoke:
`node scripts/bot-task.mjs selfcheck pass.json --root <workspace> --out reports/pass`.
The test uses this actual CLI process, not an internal setter.

- **Pass:** exit 0, one check really writes a synthetic marker, prints a
  success receipt and produces both `self-check.json` and `self-check.md`.
  The JSON says passed/done, one attempt, and exit 0 for the named check.
- **Fail:** exit 2, a real check writes a different marker once and exits 4.
  The JSON is exhausted/not done after one attempt; the Markdown and CLI
  report a failure. There is no CLI fix callback and no retry.
- **Refuse:** an outside-root manifest path is rejected with exit 2 before
  its check can run; no marker or output directory is created. This proves
  the tested lexical path refusal, not general filesystem sandboxing.
- **Disallow:** a valid manifest that does not allow its command exits 2,
  writes blocked/not-done evidence, and never writes the command's marker.

## Evidence and cleanup

The actual CLI test checks the exit codes, output receipts, markers and JSON
and Markdown report contents before removing only its own temporary tree.
It emits a compact synthetic receipt in the test output after proving cleanup
removed the tree. Retain the CI job log as proof; a passed SDK test or
presence of a command in a menu is not equivalent. No performance target:
this is functionality and evidence integrity, not a benchmark.

## Local knowledge entry

The same focused test copies this checked-in map into an isolated docs folder
and exercises the existing `scripts/ava-ask.mjs ask --fresh --json` local
entry. A relevant question retrieves the map's source; an unrelated
question does not retrieve it. This checks the existing source loader and
retrieval without a model, private journal, live route or new dependency.
The checked-in map is discovered through the normal docs collector.

## Other surfaces and maintenance

- `scripts/test-ava-self-check-surfaces.mjs` checks command advertisement
  and calls the shared SDK with bot, desktop and Telegram surface labels.
  It does not drive an installed desktop UI or hosted Telegram webhook.
  Those surfaces remain unverified by this map.
- After the entrypoint or evidence schema changes, review source readers'
  verification steps, then run the actual CLI drive again. Distinguish documentation
  drift, a harness gap and a product regression; don't weaken the expected
  behavior to make a drive pass. Retain evidence and mark inaccessible
  prerequisites. Keep the maintenance scope to this verification map and
  harness; actual product fixes need their own roadmap claim.

## Provenance

Original adaptation of the MIT-licensed pstack mirror at
https://github.com/backnotprop/pstack/tree/240423f155871c2748a59cab0d15aa5b2914fbda
(Lauren Tan; upstream LICENSE at that pin). See
`skills/create-verification-skill/SKILL.md`,
`skills/maintain-verification-skill/SKILL.md`,
`skills/blast-radius/SKILL.md` and `skills/benchmark-checklist/SKILL.md`.
No pstack plugin, setup, automation, model routing or third-party code installed.
