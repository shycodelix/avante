# Clean-machine proof

Filled in from the CI run of this pass. The workflow is
`.github/workflows/ava-desktop.yml`; every smoke job prints before/after and
uploads `metrics.json`, and the numbers below are copied from the run that
built these installers.

| Platform | Installer | Installer size | Install time | First-launch time (main → first frame) | Launch → chat reply | Smoke | Bundled FCC boot |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Linux (clean `ubuntu:24.04` container) | `ava-desktop-linux.deb` | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ |
| macOS (fresh runner, `.dmg` → `/Applications`) | `ava-desktop-macos.dmg` | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ | n/a |
| Windows (fresh runner, NSIS `/S`) | `ava-desktop-windows-setup.exe` | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ | _pending CI_ | n/a |

What the smoke test does, per platform:

1. The installer is downloaded from the build job's artifact.
2. It is installed with no other setup command (`apt-get install ./ava-desktop-linux.deb`,
   `hdiutil attach` + copy to `/Applications`, NSIS `/S`).
3. `ava-desktop --smoke-chat "hello ..."` is run with `AVA_OFFLINE=1`, a fresh
   `AVA_DATA_DIR` and (where the platform allows) a restricted `PATH` with no
   Node/Python/ffmpeg reachable. The app first runs `--doctor` over its bundled
   resources, opens its window, sends one message through the same composer
   path as the Send button, and prints `smoke: ok ...` only when the user turn,
   Ava's reply turn and the on-disk journal all agree.
4. Linux checks that no new file appeared under `/home/tester` outside the
   user data folder, and boots the bundled FCC router with its own CPython to
   check `/health` returns `healthy`.
5. Before/after values printed by the script: installer path and size before
   install; install time and installed location after install; first-launch
   time, launch-to-reply time, data file count, outside-write count and smoke
   result after launch.

Honest limits:

- GitHub's macOS and Windows hosted runners are full runner images, not bare
  VMs; the smoke restricts `PATH` and the app's own child environment contains
  only bundled directories, and the doctor checks prove every binary resolves
  inside the install folder. The Linux smoke is a real clean container.
- The Linux container installs Xvfb and Mesa software GL as the virtual
  monitor for the headless test; those are the display harness, not app
  runtime dependencies. The clean container has no Node, Python, ffmpeg or
  WebView before the installer runs.
- Installer sizes are reported for the CI artifacts built by this pass.
