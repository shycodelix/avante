# Absorb MIT fecha 4.2.1 for date formatting and parsing (R-775)

## Verdict

Absorbed the whole `taylorhakes/fecha` MIT repository at tag `4.2.1`,
branch `master`, commit
`b0f5695f4ec48d79e381c056fc6f4dda29025b43`, into `vendor/fecha`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `382372d4059c129f65cc19770c463bf3820701e2ff3f8b88666d806cdc803b1c`,
  MIT, copyright Taylor Hakes;
- package name `fecha`, version `4.2.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test, build, format and test-only;
- whole repository has 26 files; with provenance the vendor tree has 27 files,
  372657 bytes;
- all 12 published files (`CHANGELOG.md`, `LICENSE`, `README.md`, `dist/fecha.min.js`, `dist/fecha.min.js.map`, `lib/fecha.d.ts`, `lib/fecha.js`, `lib/fecha.js.map`, `lib/fecha.umd.js`, `lib/fecha.umd.js.map`, `package.json`, `src/fecha.ts`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/fecha.js` is the separate browser-safe
ESM adapter. It exports default and named `fecha` and provenance metadata from `vendor/fecha/lib/fecha.umd.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it formats dates with mask tokens and named day and month names and parses matching date strings with range validation.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 28 (R-784) wired one existing production call site:
`packages/avante-engine-sdk/src/reminders.js` `manilaStamp` and
`manilaMinute` (imports `./fecha.js`). Before, the Manila wall clock was
formatted by hand with `manilaFields` and `padStart`. After, a shifted
instant exposes its UTC fields as local fields to fecha, which formats
`YYYY-MM-DDTHH:mm:ss` and `YYYY-MM-DDTHH:mm` plus `+08:00`. Years below 1000
now pad to four digits (`0999-12-31T23:00:00+08:00` instead of
`999-12-31T23:00:00+08:00`) and an invalid Date throws from fecha. The old
`padStart` import left this call site.
Pass 29 (R-785) wired the second call site:
`packages/avante-engine-sdk/src/night-runner.js` `manilaStamp` (imports
`./fecha.js`). Before, a hand-written `manilaParts` plus `padStart` built the
Manila date string. After, a shifted instant exposes its UTC fields as local
fields to fecha, which formats `YYYY-MM-DD`; four-digit years pad
(`0999-12-31` instead of `999-12-31`) and an invalid Date throws from fecha.
The hand-written `padStart` stamp expression was deleted.
**2 existing production call sites were changed** in total: pass 28 changed
`reminders.js` (5 lines removed, 10 added), and pass 29 changed
`night-runner.js` (2 lines removed, 8 added); nothing can be safely halved
further. Proved by the pass 28 and pass 29 fail-before/pass-after property
tests.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `fecha`, no `.git` travelled, and all 12 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test, build, format and test-only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Date formatting and parsing invariants:** the helper formats local date components with year, month, day, weekday, month-name, 12-hour, 24-hour, minute, second, millisecond and AM/PM tokens, expands English day and month names, parses matching strings into local dates, rejects invalid calendar dates and malformed strings as null, and throws for invalid Date values passed to format. Proved by fixed fixtures and 400 seeded dates and masks against raw vendor and explicit formatting and parsing models.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/fecha`, the adapter is imported only by the recorded call sites in
   `packages/avante-engine-sdk/src/reminders.js` and
   `packages/avante-engine-sdk/src/night-runner.js`, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks date formatting and parsing from a temporary directory outside
   the repository under Node. Proved by the embedded test.
