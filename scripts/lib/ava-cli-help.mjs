/* ---------------------------------------------------------------------------
   Shared help text for the Ava watcher and reminder CLIs.

   The test checks both directions: every flag handled by a script is named in
   its help, and every flag named in help is handled by the script. Help exits 0
   and never reads or writes a journal.
   --------------------------------------------------------------------------- */

export const AVA_CLI_HELP = Object.freeze({
  watch: Object.freeze({
    body: `ava-watch — wake Ava from an order, schedule, command, app event or job.

Usage:
  node scripts/ava-watch.mjs --add-order <id> --prompt "<text>" [--label "<text>"] [--once]
  node scripts/ava-watch.mjs --add-schedule "<5-field cron>" --prompt "<text>" [--label "<text>"] [--once]
  node scripts/ava-watch.mjs --add-command "<shell>" --prompt "<text>" [--label "<text>"] [--once]
  node scripts/ava-watch.mjs --add-app <app:event> --prompt "<text>" [--filters '<json>'] [--once]
  node scripts/ava-watch.mjs --add-job <job-id> --prompt "<text>" [--once]
  node scripts/ava-watch.mjs --list [--status active|paused|snoozed|stopped] [--kind order|schedule|command|app|job]
  node scripts/ava-watch.mjs --stop <id> | --pause <id> | --resume <id>
  node scripts/ava-watch.mjs --snooze <id> --until "<Manila time or in 2 hours>"
  node scripts/ava-watch.mjs --tune <id> [--prompt "<text>"] [--filters '<json>'] [--label "<text>"] [--once [true|false]]
  node scripts/ava-watch.mjs --next <id> [--now <ISO time>]
  node scripts/ava-watch.mjs --due [--now <ISO time>]
  node scripts/ava-watch.mjs --finished [<order-id>] [<exit-code>] ["<tail>"] [--job <id>] [--status finished|failed|stopped|asking] [--question "<text>"]
  node scripts/ava-watch.mjs --app-event <app:event> [--id <event-id>] [--detail "<text>"] [--fields '<json>'] [--now <ISO time>]
  node scripts/ava-watch.mjs --run
  node scripts/ava-watch.mjs --check
  node scripts/ava-watch.mjs --help

Commands:
  --add-order <id>       watch an order id and wake when it finishes
  --add-schedule <cron>  watch a five-field Manila cron line
  --add-command <shell>  run a shell command and wake on its result
  --add-app <app:event>  watch an app event, optionally narrowed by --filters
  --add-job <job-id>     watch a job id and wake on its outcome
  --list                 show watchers; filter with --status and/or --kind
  --stop/--pause/--resume/--snooze  change one watcher without rewriting its line
  --tune <id>            change a watcher prompt, filters, label or once flag;
                          --label "" clears the label, --once false repeats again
  --next <id>            print the next fire for one watcher, or none
  --due/--finished/--app-event/--run  process wakes and write fire lines
  --check                verify the journal is well formed
  --file <path>          use another journal file (default memory/watchers.jsonl)
  --now <ISO time>       read the clock at a fixed Manila-aware instant
  -h, --help             print this help, exit 0, and read or write no journal

Examples:
  node scripts/ava-watch.mjs --add-schedule "0 8 * * *" --prompt "say what moved" --once
  node scripts/ava-watch.mjs --list --status snoozed --kind schedule
  node scripts/ava-watch.mjs --snooze w-000001 --until "in 2 hours"
  node scripts/ava-watch.mjs --tune w-000001 --label "tests" --once false
  node scripts/ava-watch.mjs --next w-000001 --now 2026-12-14T09:00:30+08:00
  node scripts/ava-watch.mjs --due --now 2026-12-14T09:00:30+08:00
  node scripts/ava-watch.mjs --check
`,
  }),
  remind: Object.freeze({
    body: `ava-remind — reminders that fire on his clock, in Asia/Manila.

Usage:
  node scripts/ava-remind.mjs --add "<when>" "<text>" [--repeat "<5-field cron>"] [--prompt "<text>"] [--chat <chat>]
  node scripts/ava-remind.mjs --due [--now <ISO time>]
  node scripts/ava-remind.mjs --list [--status active|snoozed|done|cancelled] [--now <ISO time>]
  node scripts/ava-remind.mjs --cancel <id>
  node scripts/ava-remind.mjs --snooze <id> --until "<Manila time or in 10 minutes>"
  node scripts/ava-remind.mjs --edit <id> [--text "<text>"] [--prompt "<text>"] [--at "<when>"] [--repeat "<cron|none>"] [--chat <chat>]
  node scripts/ava-remind.mjs --next <id> [--now <ISO time>]
  node scripts/ava-remind.mjs --check
  node scripts/ava-remind.mjs "/remind 8:00pm standup"
  node scripts/ava-remind.mjs --help

Commands:
  --add "<when>" "<text>"  set one reminder; "<when>" accepts explicit dates, clock times,
                           relative durations, "tomorrow", weekdays and "every <cron>"
  --repeat "<cron>"        repeat the reminder with a five-field Manila cron line
  --prompt "<text>"        save the prompt Ava wakes with
  --chat <chat>            send the reminder to a named chat (default main); --edit retargets it
  --due                    print due reminders as JSON and mark each slot fired
  --list [--status ...]    list reminders in saved order with the next fire; filter by status
  --cancel <id>            stop one reminder; it will not fire again
  --snooze <id> --until    delay one reminder to a future Manila time or duration (not after it fired)
  --edit <id>              change one reminder; at least one of the flags below (not after it fired)
  --text "<text>"           replace the reminder words
  --prompt "<text>"         replace the wake prompt (empty clears it)
  --at "<when>"             reschedule with the same Manila time forms as --add
  --repeat "<cron|none>"    change the five-field cron line, or none for once
  --next <id>              print the next fire for one reminder, or none
  --check                  verify the journal is well formed
  --file <path>            use another journal file (default memory/reminders.jsonl)
  --now <ISO time>         read the clock at a fixed instant; no offset means Manila
  -h, --help               print this help, exit 0, and read or write no journal

Choose one primary operation or one positional reminder command. Repeating or
negating operations, or assigning a value to a standalone boolean switch, is a
usage error before journal access. A standalone -- ends option parsing;
keep the existing --add time and text arguments before that terminator.

Examples:
  node scripts/ava-remind.mjs --add "tomorrow 9am" "water plants"
  node scripts/ava-remind.mjs --add "next friday 8:00pm" "call mum"
  node scripts/ava-remind.mjs --add "every 0 9 * * *" "check the repos"
  node scripts/ava-remind.mjs --snooze r-000001 --until "in 10 minutes"
  node scripts/ava-remind.mjs --edit r-000001 --text "call dad" --at "15:30"
  node scripts/ava-remind.mjs --edit r-000001 --chat work
  node scripts/ava-remind.mjs --list --status snoozed
  node scripts/ava-remind.mjs --due --now 2026-12-14T15:00:30+08:00
  node scripts/ava-remind.mjs "/remind 8:00pm standup"
`,
  }),
});

export function cliHelpText(name) {
  const entry = AVA_CLI_HELP[String(name ?? "")];
  if (!entry) throw new Error(`ava-cli-help: unknown CLI help ${JSON.stringify(String(name ?? ""))}`);
  return entry.body.trimEnd();
}

export function isHelpRequest(argv = []) {
  return Array.isArray(argv) && (argv.includes("--help") || argv.includes("-h"));
}
