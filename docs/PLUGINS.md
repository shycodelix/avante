# The runtime plugins

Master brief section 23. Seven plugins, one host, and each one can be switched
off on its own.

| id | what it does |
| --- | --- |
| `reasoning-effort-router` | minimal / low / medium / high thinking budget by task; a manual pick wins |
| `rea` | bounded, structured reasoning traces from each lane's own fields (MIT, `morluto/rea`) |
| `context-compressor` | at 65% of the window, old turns become a checkpoint plus the memory and ledger deltas |
| `system-prompt-rewriter` | the prompt per model family and surface: Telegram, Terminal, CI |
| `tool-call-leak-guard` | raw tool calls, unparsed JSON args, CoT delimiters and secret markers never reach a screen |
| `degeneration-guard` | token loops, stalls, cut replies and a patch that failed twice; hands off to GPT 6 Luna |
| `dsh-awake` | `caffeinate -i -w` (macOS), `systemd-inhibit` (Linux), `SetThreadExecutionState` (Windows), `navigator.wakeLock` (a tab) |

## The host

```js
import { createPluginHost } from "@avante/engine/plugins";

const host = createPluginHost({ disabled: ["dsh-awake"] });
host.run("effort", { task: "code" }); // [{ plugin: "reasoning-effort-router", value: { effort: "low" } }]
host.disable("rea");                  // off, and it does not run
```

A plugin that is off does not run at all. `disable`, `enable` and `toggle` are
the same three functions behind `/plugins`, the settings switch and the test.

## `/plugins` and `/awake`

`/plugins` lists every plugin, its state and its hooks.
`/plugins <id>` switches one. `/awake on|off|status` drives `dsh-awake`.

## Manifests

Each runtime plugin has a manifest at `plugins/<id>/.codex-plugin/plugin.json`
in the openai/plugins folder shape (`name`, `version`, `description`, `author`,
`license`, `keywords`, `commands`, `interface`). `plugin-manifest.js` validates
them, and `scripts/check-absorb.mjs` checks that every manifest's id and licence
match the runtime descriptor above. CLI, the Ava bot and CI read this shape.

## Where they run

The host is in `packages/avante-engine-sdk/src/plugins/`, and every surface that
runs the engine loads the same folder: the `avante` CLI and `ava.yml`, the
Telegram webhook, the site's Desktop OS `Terminal.app`, clipfarm's desk, and CI.
`packages/avante-embedded/` carries the folder into each consumer, so the list
is the same list with no network.
