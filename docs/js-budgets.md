# Client JS budgets

`scripts/js-budgets.mjs` gzips every JavaScript file in `.next/static/chunks`
after a build and compares the total and the largest single chunk against
`docs/js-budgets.json`.

```bash
npm run build
node scripts/js-budgets.mjs          # enforce
node scripts/js-budgets.mjs --report # print only
```

It reports the ten largest chunks, so a regression is attributable to a file
rather than to a route nobody can see. The ceilings in `js-budgets.json` are a
deliberately loose first pair, chosen to catch a runaway dependency rather than
to police a route:

| Figure | Ceiling |
| --- | --- |
| Total client JS, gzipped | 2600 kB |
| Largest single chunk | 700 kB |

## Why CI reports before it enforces

CI runs the script with `--report` until one real build has been measured on the
runner: the totals depend on the lockfile and the Next version, and a ceiling
picked from a preview build would fail CI for reasons that are not a regression.
The first green run prints the numbers to record.

To turn enforcement on:

1. Read the `Largest chunks` block and the total from the job log.
2. Set `totalKb` to the measured total plus about 10%, and `largestChunkKb` to
   the largest chunk plus about 10% in `docs/js-budgets.json`, and commit it.
3. Remove `--report` from the CI step so a growth beyond the ceiling fails.

A route-level budget (a figure per page rather than per chunk) needs Next's
per-route output, which is not a stable file format across versions; until then
this measures what a browser is actually sent.
