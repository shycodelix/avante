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
| `deepseek/deepseek-v4.1-flash-1017` | text and commands | multi-file code |
| `gpt-6-luna` | rescue after two failures | first choice |
| `kimi-k3.1-pro` | deep read | cheap churn |
| `claude-opus-5.5` | escalation only | routine work |
| `meta/muse-ember-1.1:free` | last resort, short text only | multi-file code, anything a user waits on |

Muse Ember reaches more only when Andy pins it by hand. GLM is the free lead;
`z-ai/glm-5.3-flash` is a paid lane and stays behind the balance gate. A silent
swap of the free lead is a quality change, so it does not happen.

## The line every reply carries

```
model: glm-5.4 → check: deepseek-v4.1-flash-1017 (Auto (Opus Ensemble), effort Balanced)
```

`/status` reports the **resolved** lane and the mode, never the requested one.
