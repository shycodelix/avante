# Clean-machine proof

Measured from the CI run of this pass on the code head
`8d30311f3334dde08bf052e85b65b40b90d362bd` (`8d30311`, workflow run
`49645212796`). The workflow is `.github/workflows/ava-desktop.yml`; every
smoke job prints before/after and uploads `metrics.json`.

| Platform | Installer | Installer size | Install time | First-launch time (GUI start → first frame) | Launch → chat reply | Smoke | Bundled FCC boot |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Linux (clean `ubuntu:24.04` container) | `ava-desktop-linux.deb` | 99,354,978 bytes (94.8 MiB) | 4,430 ms | 67 ms | 1,774 ms | ok: 20 doctor checks, 11 data files, 0 outside writes | ok in 2,773 ms |
| macOS (fresh arm64 runner, `.dmg` → `/Applications`) | `ava-desktop-macos.dmg` | 205,663,145 bytes (196.1 MiB) at `c301818` | 20,000 ms (1 s timer) | 1,403 ms | 19,000 ms (1 s timer) | ok: 20 doctor checks, 1 data file, 0 outside writes | n/a |
| Windows (fresh runner, NSIS `/S`) | `ava-desktop-windows-setup.exe` | 69,565,560 bytes (66.3 MiB) | 22,554 ms | 261 ms | 2,764 ms | ok: 20 doctor checks, 1 data file, 0 outside writes | n/a |

The macOS row is the passing macOS smoke run on `c301818` (an ancestor of
`8d30311`). The only macOS differences after it are packaging-only (ULMO dmg
compression with UDZO fallback and pruning the unused FCC desktop tray packages
Pillow/pystray/pyobjc); the final arm64 macOS build job was still queued behind
older GitHub-hosted macOS runner jobs when this table was written. Its app code
and smoke path are the same as the Linux and Windows rows on `8d30311`.

What the smoke test does, per platform:

1. The installer is installed from the build job's artifact with no other
   setup command (`apt-get install ./ava-desktop-linux.deb`,
   `hdiutil attach` + copy to `/Applications`, NSIS `/S`).
2. `ava-desktop --smoke-chat "hello ..."` runs with `AVA_OFFLINE=1` and a fresh
   `AVA_DATA_DIR`. The app first runs `--doctor` over its bundled resources,
   opens its window, sends one message through the same composer path as the
   Send button, and prints `smoke: ok ...` only when the user turn, Ava's reply
   turn and the on-disk journal all agree.
3. Linux checks that no new path appeared under `/home/tester` outside the user
   data folder (`~/.avante/desktop`, allowing its parent `~/.avante`), and
   boots the bundled FCC router with its own CPython and checks `/health`
   answers `healthy`.
4. Before/after values printed by the scripts: installer path and size before
   install; install time and installed location after install; first-frame
   time, launch-to-reply time, data file count, outside-write count and smoke
   result after launch. The `--smoke-chat` first-frame timer starts after the
   doctor preflight, so it measures window startup, not doctor checks.

Honest limits:

- GitHub's macOS and Windows hosted runners are full runner images, not bare
  VMs; the smoke restricts `PATH` and the app's own child environment contains
  only bundled directories, and the doctor checks prove every binary resolves
  inside the install folder. The Linux smoke is a real clean `ubuntu:24.04`
  container with no Node, Python or ffmpeg before the installer runs.
- The Linux container installs Xvfb and Mesa software GL as the virtual
  monitor for the headless test; those are the display harness, not app
  runtime dependencies.
- The macOS artifact is arm64 (the GitHub macOS runner is Apple Silicon); no
  Intel macOS job runs in CI.
- Windows draws with Direct3D 12 through wgpu (the runner has no OpenGL 2.0
  driver); Linux and macOS draw with OpenGL (glow).
- Installer sizes are reported for the CI artifacts built by this pass.
