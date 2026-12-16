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

## The agent layer

The same module carries the half a terminal needs to *talk* to the engine, and
it is pure for the same reason the command registry is: the answers are fixed
by the arguments, so they can be tested without a browser or a process.

| export | what it decides |
| --- | --- |
| `MODEL_POOL`, `EDGE_MODEL` | The open-weight catalog (fast / balanced / code / reason) and the local profile a visitor with no key gets. |
| `pickModel({ task, keyed, health, prefer })` | One model per turn: the tier the task asks for, `ok` over unknown at the same tier, `down` never, a pin first, the edge profile when nothing is healthy or no key is set. |
| `PERMISSION_MODES`, `cyclePermission` | Ask Before Edits → Auto-Accept Edits → Bypass Permissions, and an unknown mode reads as the safe one. |
| `traceStep`, `formatElapsed` | The `Read app/room/page.js` badges and `Worked for 1m 04s`. |
| `consolidate(tasks)`, `renderPlan(plan)` | The Buffy consolidator: dedupe by repo + normalised title, group by repo, order by dependency, and name a cycle instead of ordering it. |
| `SPONSORS`, `sponsorFor(turn)`, `adsEnabled` | The one sponsored card a finished turn may show, rotated deterministically, always carrying `SPONSOR_DISCLOSURE`. |
| `createAgentSession({ store })` | Scrollback (capped), chosen model, permission mode, the ad switch and the turn counter, persisted to any `getItem`/`setItem` pair and tolerant of a truncated row. |
| `parseSlash(input)` | `/model`, `/ava` (and `/buffy`, kept as an alias), `/plan`, `/permissions`, `/prompt`, `/ads`, `/allowance`, `/sessions`, `/clear` — and `null` for a sentence, which is a different thing from an unknown command. |

`scripts/test-ai-cli.mjs` drives every branch of the table above: the router's
five answers, the pill's cycle, the plan's ordering and its cycle report, the
card's rotation and disclosure, and a session reloaded from a corrupt store.

## Profiles, structured answers and the ensemble

| export | what it decides |
| --- | --- |
| `PROMPT_PROFILES`, `profileById` | The four developer presets a composer can pick (concise diff-only, deep systems architect, direct technical, multi-pass verifier), and the first one for an unknown id. |
| `SAFETY` | The one safety line every profile inherits, stated once: a refusal on malware, exploits, CBRNE, weapons or abuse is correct behaviour. |
| `parseStructured(text)` | A model's answer as the three things a surface renders separately — the reasoning block, the first fenced patch with its language, and the prose left over. Nothing is `undefined`. |
| `planEnsemble(prompt, { lanes, width })` | The fan-out plan for a critical turn: one candidate per lane, the judge that will pick, and `SAFETY` carried with it. A plan, not a request. |
| `judgeCandidates(candidates)` | The pick: verified syntax and a complete patch outrank a cleaner sentence, a candidate's own TODOs cost it, and no verifiable candidate is an honest "none". |


## Lanes, the free tier, jobs and the rail

| export | what it decides |
| --- | --- |
| `MODEL_LANES`, `LANE_BY_MODEL`, `laneOf` | Four lanes — `uncensored-code`, `fast-scout`, `deep-synth`, `local/byok` — and which one each pool model belongs to. |
| `DATA_HANDLING`, `handlingOf`, `describeLane` | What a provider says it does with a prompt. Two pool entries are deliberately `may-train`; the edge profile is `local`. |
| `modelsForLane(lane, { refuseTraining, keyed })` | The selector's list, filtered by the same rule the router uses. |
| `FREE_TIER`, `createAllowance` | 40 turns a day, a cost per lane (the local profile free), a refusal when the next turn does not fit, and a reset on a new day. |
| `planJobs`, `startJob`, `finishJob`, `jobNote` | Buffy's plan as jobs in four states — queued, running, done, and `gap` for a step that stopped — and the "n of m verified · 1 gap" strip a composer prints. |
| `SESSION_VIEWS`, `RAIL_GROUPS`, `railGroups`, `relativeAge` | The desktop rail: five views, four groups (pinned, projects, active, sessions), each row in exactly one group, with a coarse age. |


## The Telegram surface and the absorption gate

| export | what it decides |
| --- | --- |
| `TELEGRAM_COMMANDS`, `parseTelegramCommand` | `@avanteenginebot`'s five commands — `/start`, `/ava <task>` (and `/buffy <task>`, the old name, still answered), `/model <lane>`, `/status`, `/clear` — and `null` for a sentence, which is a prompt, not an error. |
| `TELEGRAM_LIMIT`, `chunkReply` | The 4,000-character ceiling, split on the boundaries a reader would break on: a blank line, then a line, then hard, and nothing is ever dropped. |
| `TELEGRAM_ALLOWLIST_ENV`, `allowlistFromEnv`, `chatAllowed` | `TELEGRAM_ALLOWED_CHAT_IDS` as a fail-closed list: an unset allowlist allows nobody. |
| `sameSecret` | The pure reference for the webhook's `X-Telegram-Bot-Api-Secret-Token` check; Node's `timingSafeEqual` is the authoritative one on a Node host. |
| `telegramSessionKey`, `telegramStatus` | `tg:<chatId>` — the key the desktop rail's `telegram` group mirrors — and the `/status` answer: sessions, jobs and the repo sync SHAs. |
| `ABSORB_STAGES`, `absorbPlan`, `ABSORB_TARGETS` | The four-stage flow (`inspect → license → distill → verify`) for a `repo`, an `agent` or an `app`. |
| `PERMISSIVE_LICENSES`, `licenseAccepted`, `absorbRecord`, `noticeEntry` | Only MIT, Apache-2.0, BSD, ISC and CC0 are absorbed; anything else is a refusal. A record carries source, kind, licence, upstream URL and a full 40-character commit, and its line lands in `THIRD_PARTY_NOTICES.md`. |
| `verifyBeforeClose` | Buffy's gate: goldens, the Rust compile, the declarations, and two counts that must be zero — primitive-block fallbacks and downscaled assets. |

`crates/avante-engine/src/telegram.rs` mirrors the bridge's pure half in std
Rust (`verify_secret`, `chunk_reply`, `parse_command`, the allowlist) so the
two transports cannot drift; the transports themselves — `teloxide` long-polling
and the site's webhook — read it rather than reimplementing it.

The shared work tracker is `ROADMAP_LEDGER.md` (`docs/WORK-TRACKER.md`). Both
the Telegram bot (`avantev2bot`) and Ava (`ava`) read it before work and claim
one `[ ]` row as `[~] <tool> <run> <UTC time>` before starting.

## Video editing (`ava-video`)

Ava's video-editing skill has its own CLI over the vendored clipfarm workspace
(`vendor/clipfarm`) and FFmpeg:

```sh
node scripts/ava-video.mjs edit <file or url> [instruction]
node scripts/ava-video.mjs clip <file or url> <what you want>
node scripts/ava-video.mjs captions <file or link>
node scripts/ava-video.mjs reframe <file or link>
node scripts/ava-video.mjs status [job-id]
node scripts/ava-video.mjs cancel [job-id]
node scripts/ava-video.mjs --text "edit this video" --attach /path/clip.mp4
```

It calls the same `handleVideoRequest` job path as Telegram, the Desktop OS
chat and the API (`@avante/engine-sdk/video-edit`): same request parser, same
job id, same status line, progress and logs, same result. A finished edit
prints the output file followed by one line of what was done; a request with
no file prints one line asking for one. Jobs and outputs live under
`~/.avante/video` (`AVANTE_VIDEO_HOME` overrides), and `CLIPFARM_BIN` /
`CLIPFARM_FFMPEG` select the binaries.