# consumer-pin — move the three consumers to avante `9400a3c`

The engine head moved from `4c5a59aaec75b771d7d5344f330c88e2db33e9b3` to
`9400a3c6027bea3acc282c9dc7d815636fb727f6` (`origin/master`). Each consumer pins
that commit its own way, so each one gets its own patch.

These repositories cannot be pushed from the avante workspace, so their commits
are published here as patches. Apply each folder in its own checkout.

| Repository | Base | Head | Patch |
| --- | --- | --- | --- |
| `avanteesports` | `8d523c399582e806e3f11a0193c54ddd4c8860c7` | `132538ffcc43819fc55de06b9ed342f753fb6ae6` | `0001-skills-mirror-the-eight-agent-skills-from-avante.patch` |
| `clipfarm` | `bcb398c74f788d92440fb90460b5d2c752ef216e` | `6ebcb80e51b0ec2d2f89a8de7aad254c0384063d` | `0001-skills-mirror-the-eight-agent-skills-from-avante.patch` |
| `shycodelix-site` | `e30801308d10c8bfac63ffd33261edd572229950` | `c93f657c48b0965987bca7937da51669b55a3033` | `0001-chore-engine-pin-avante-at-9400a3c.patch` |

## What each patch does

- **avanteesports** — one commit: the eight agent skills mirror, plus
  `engine.lock.json` moved to `9400a3c`.
- **clipfarm** — one commit: the eight agent skills mirror, plus the
  `avante-engine` git rev in `Cargo.toml`, the resolved revision in
  `Cargo.lock` (both the `rev=` field and the `#…` tail of `source`), and
  `avante.manifest.json`.
- **shycodelix-site** — one commit: `engine.lock.json` and
  `public/avante/build.json` moved to `9400a3c`. The skills mirror for this
  repository is going out from the site chat, not from here.

## Apply

```sh
git am patches/consumer-pin/<repo>/*.patch
```

Then check the pin from the avante workspace:

```sh
node scripts/sync-avante.mjs --check --root <dir with the three checkouts>
```

## How the move was made

```sh
node scripts/sync-avante.mjs --force --build --at 9400a3c6027bea3acc282c9dc7d815636fb727f6 --root .consumers
```

`--force` is new: without it, a pin that ships the same engine reads as "in
sync" and never moves. `--build` restamps the site's `public/avante/build.json`,
which only that repository's own wasm build can write.
