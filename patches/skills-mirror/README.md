# Patches: the eight agent skills, mirrored

One commit per consumer, each cut from that repo's own `main` as it was when this
batch started. None of these repos can be pushed from here, so they travel as
patches.

| Repo | Patch | Base | Head |
|---|---|---|---|
| shycodelix-site | `0001-skills-mirror-the-eight-agent-skills-from-avante.patch` | `07e7473` | `2185531` |
| avanteesports | `0010-skills-mirror-the-eight-agent-skills-from-avante.patch` | `8d523c3` | `669ac86` |
| clipfarm | `0020-skills-mirror-the-eight-agent-skills-from-avante.patch` | `bcb398c` | `bbe6d72` |

## Apply

```sh
# in shycodelix-site
git checkout 07e7473 && git am --3way patches/skills-mirror/0001-*.patch

# in avanteesports
git checkout 8d523c3 && git am --3way patches/skills-mirror/0010-*.patch

# in clipfarm
git checkout bcb398c && git am --3way patches/skills-mirror/0020-*.patch
```

## What each one does

- Copies the eight skills from `avante/.agents/skills` into `.claude/skills/` and
  `.codex/skills/`, with `SKILLS.json` in each folder as the pin (a digest of
  avante's `LOCK.json`).
- Adds a "Agent skills" section to `AGENTS.md`: what each skill is for, when to
  use it, and one rule.
- In `shycodelix-site` only: `.gitignore` gains `!.claude/skills/`, because that
  repo ignores `.claude/` as local config and the shared mirror is not local.

## Checks run in avante

- `node scripts/check-licences.mjs` → 20 entries, every licence allowed.
- `node scripts/sync-skills.mjs --check` → 8 skills, 3 consumers, every mirror at
  `181f2ee29bddc209`.
- `node scripts/notices.mjs --check` → the markdown matches `licenses.json`.
