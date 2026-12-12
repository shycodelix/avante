# 0001 — `/plugins` and `/awake` on the bot

Consumer: `shycodelix/shycodelix-site` at **`cc70347`**. Patch: `webhook-plugins-and-awake.patch`.
Files: `app/api/telegram/webhook/route.server.js`.

Apply `patches/site-terminal-plugins/0001` first: this set imports the host it
adds. Then `/plugins` lists the seven plugins with `on` or `off`, `/plugins
<id>` switches one, and `/awake on|off|status` answers with the keep-awake
command for this host's platform (`caffeinate`, `systemd-inhibit`,
`SetThreadExecutionState`).

One host per process: a switch lasts for the life of the instance, and a
redeploy puts every plugin back on. That is deliberate — a webhook has no
store to write a switch into, and a silent per-chat switch would be a state
nobody can see.

The gate imports the host in the clone, switches `rea` off, checks the Linux
command, and parses the route with `node --check`.

## How this was checked

- `git apply --check` on a clean tree of `cc70347` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
