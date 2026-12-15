# The model policy

Master brief section 22, as code. `registry/models.json` is the table;
`packages/avante-engine-sdk/src/policy.js` answers from it.

## Modes (Andy's names)

| mode | section 22.2 name | what runs |
| --- | --- | --- |
| `Auto (Opus Ensemble)` | Powerful | plan, draft, check, revise; escalate only when a check disagrees twice or a gate fails twice |
| `Auto (Budget / Free-Only)` | Balanced (default) | plan, draft, check on free lanes; no escalation |
| `Manual <model_id>` | — | the pinned lane answers; a lane that is cooling or paid is refused with a reason, never swapped |

The old names `powerful`, `balanced` and `cheap` still parse and resolve to
these three. They are never shown.

## Effort

`Auto`, `Low`, `Balanced`, `High`. Effort is separate from the mode.

| effort | steps |
| --- | --- |
| `Low` | draft |
| `Balanced` | plan, draft, check |
| `High` | plan, draft, check, revise |
| `Auto` | the router picks from the task |

## Lane jobs

| lane | job | never for |
| --- | --- | --- |
| `z-ai/glm-5.4` | code lead | long prose |
| `deepseek/deepseek-v4.1-flash-1214` | text and commands | multi-file code |
| `deepseek/deepseek-v4.1-flash-1017` | text and commands (fallback after 1214) | multi-file code |
| `gpt-6-luna` | rescue after two failures | first choice |
| `kimi-k3.1-pro` | deep read | cheap churn |
| `claude-opus-5.5` | escalation only | routine work |
| `meta/muse-ember-1.1:free` | last resort, short text only | multi-file code, anything a user waits on |

Muse Ember reaches more only when Andy pins it by hand. GLM is the free lead;
`z-ai/glm-5.3-flash` is a paid lane and stays behind the balance gate. A silent
swap of the free lead is a quality change, so it does not happen.

DeepSeek V4.1 Flash 1214 took the quick slot from 1017 on 2026-12-16; its id
`deepseek/deepseek-v4.1-flash-1214` was found in OpenRouter's `/api/v1/models`
list (prompt $0.15/M, completion $0.60/M) and 1017 stays as the fallback.
APINEX's public catalogue lists `free/deepseek-v4.1-flash` as 1017 and has no
1214 entry, so no guessed APINEX id was added.

## The line every reply carries

```
model: glm-5.4 → check: deepseek-v4.1-flash-1214 (Auto (Opus Ensemble), effort Balanced)
```

`/status` reports the **resolved** lane and the mode, never the requested one.
