# 0001 — `buffy.yml` never parsed, so every push opened a failed run with no jobs

Base: `shycodelix-site` `main` = `b8699a1874fb24e9a0238451b4c1849b31ddad94`.
Head after applying this patch locally: `7aa04c7` (your commit gets your committer and date).

- Base SHA: `b8699a1874fb24e9a0238451b4c1849b31ddad94`
- Head SHA: `7aa04c71ffb1bc283b0da21eb1c2b59c116006ac`
- Files: `.github/workflows/buffy.yml` (1 file)
- Insertions 6, deletions 1

```sh
cd shycodelix-site
git apply patches/buffy-workflow/0001/0001-ci-buffy-the-read-only-summary-line-is-a-block-scalar-so.patch
```

## The cause

The last step's `run` value was a plain YAML scalar with `": "` inside it:

```yaml
run: echo "read-only session: the tree was verified, nothing was written" >> "$GITHUB_STEP_SUMMARY"
```

A plain scalar ends at a colon followed by a space, so line 90 became a mapping
inside a mapping. The whole file is invalid YAML. GitHub cannot parse it, so it
never ran it: every push to `main` opened a run with **0 jobs** and the
conclusion *failure*, and the run is named after the file path instead of
`Buffy worker` — the fallback name GitHub uses for a workflow it could not read.

Evidence, run `48674272978`, event `push`, head `3470a082`:

- `GET /actions/runs/48674272978` → `conclusion: failure`, `name: .github/workflows/buffy.yml`
- `GET /actions/runs/48674272978/jobs` → `{"total_count": 0, "jobs": []}`

Six runs in a row, every push since the file landed at 08:33 (`48505757385`,
`48511449067`, `48537531429`, `48577668305`, `48613989801`, `48674272978`).

`actionlint 1.7.12` on the file at `main`:

```
buffy_main.yml:90:36: could not parse as YAML: mapping values are not allowed in this context [syntax-check]
```

## The fix

The step uses a block scalar, so the sentence is data and the file parses:

```yaml
      - name: Read-only sessions report a clean tree
        if: env.PATCH_B64 == ''
        # A block scalar, because a plain one cannot hold ": ": ...
        run: |
          echo "read-only session: the tree was verified, nothing was written" >> "$GITHUB_STEP_SUMMARY"
```

No trigger, job or step changed: `repository_dispatch: [buffy]` and
`workflow_dispatch` stay as they are.

## Gate

Proved in a clean clone at `b8699a1`:

- `git apply --check` → ok
- `actionlint .github/workflows/buffy.yml` → exit 0, no findings (it was exit 1 with the parse error before)
- `npm run check:llm` → 46 tests, 46 pass, 0 fail

## Not covered

- No green run to point at yet: this repository is read-only for me, so the
  first run after you push is the proof. Push any commit to `main` and
  `Buffy worker` must either appear with jobs or not appear at all.
- The workflow itself was never executed, so its steps are untested. In
  particular `PATCH_B64`, the rebase and the land step have run zero times.
