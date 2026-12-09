# The `avante` command line

The executable half of the engine's command and schema layer. Every command
prints one JSON document on stdout; `--help` is prose. Nothing reads the
network, the clock or a file, so the answers are reproducible everywhere.

| id | usage | what it answers |
| --- | --- | --- |
| `engine.caps` | `avante caps` | This table, as JSON: every command with its parameters, kinds and defaults. |
| `engine.sens` | `avante sens --from valorant --to cs2 --sens 0.382 [--dpi 1600]` | The same turn in the target game's units, with the cm/360°, the eDPI and the look gain it implies. |
| `engine.device` | `avante device --cores 8 --memory 8 --refresh 240 --gpu-tier 2 [--dpr 2] [--reduced] [--mobile]` | The scaling profile the signals imply: tier, target FPS, scale, shadows, bloom, draw, workers. |
| `engine.sector` | `avante sector --seed 24301 --x 0 --z -1 [--lod 0]` | One deterministic sector plan: biome, climate, terrain bounds, landmark and prop counts, digest. |
| `engine.yaw` | `avante yaw [--game valorant]` | The yaw table — degrees of camera rotation per mouse count — as every row, or the one a `--game` names. |
| `engine.look` | `avante look --game valorant --sens 0.382 [--dpi 1600]` | The look multiplier the sensitivity implies, where `1.0` is the 21.38 cm reference feel, and the cm/360° it came from. |

## Parameters

Flags are `--name value`, or `--name=value`; `--reduced` and `--mobile` are
switches and mean true. A value that cannot be the declared kind is refused
with the flag's name — `--sens potato` fails in the CLI and in the SDK's
validator alike, because the two hold one registry.

| command | defaults |
| --- | --- |
| `engine.sens` | from `valorant`, to `cs2`, dpi `1600` |
| `engine.device` | cores `4`, memory `4`, refresh `60`, dpr `1`, gpu-tier `1`, reduced `false`, mobile `false` |
| `engine.sector` | seed `24301`, x `0`, z `0`, lod `0` |
| `engine.yaw` | game unset (the whole table) |
| `engine.look` | game `valorant`, dpi `1600` |

## For an LLM or an agent

Read `engine.caps` first, then validate the argument set with the SDK's
`validateArgs(id, args)` (`@avante/ai-cli`) — the same registry, in a browser,
with no process — and only then run the command. The two halves cannot drift:
`scripts/test-ai-cli.mjs` asserts every id in this file appears in the SDK's
registry and every usage string in its help is a copy of the usage here.