# The browser, and the sign-ins in it

Ava opens a real page in her own Chromium, keeps a sign-in between runs, and stops
for Andy when a site asks for him. The browser is not a part of the app, the chat
or the terminal: it lives in its own process and stays up when all of them close.

## The worker

`scripts/ava-browse-worker.mjs` is the browser. It holds one Chromium with a
persistent profile at `~/.avante/browser` and one page. It listens on 127.0.0.1
and answers newline-delimited JSON:

```
{"op":"open","url":"https://example.com"}
{"op":"snapshot"}  {"op":"click","selector":"a.more"}
{"op":"type","selector":"#q","text":"hello"}
{"op":"shot","path":"/tmp/p.png"}  {"op":"authCheck"}  {"op":"close"}
```

`scripts/ava-browse.mjs` is the parent. It starts the worker when none runs,
writes `~/.avante/browser.json` (`pid`, `port`, `profile`) so the next command
finds the same one, and sends one request per connection.

- **One page.** A second `--open` reuses the open page; it does not make a second.
- **Five minutes a command.** The same cap a watcher command has. A worker that
  does not answer inside it is a failure with the cap named.
- **A dead worker is a failure, not a hang.** The run reports the worker's last
  line from `~/.avante/browser.log`. A worker that exits while the parent waits
  is caught at once, not after 30 seconds.
- **No Chromium is not a hang.** The worker prints `cannot start Chromium: …` and
  exits 3, and the parent prints that line.

## The profile

`~/.avante/browser` is outside the repo and ignored by git (`.avante/` is in
`.gitignore`). Cookies and sign-ins survive a worker restart, an app restart and a
reboot. A test signs in to a local page that sets a cookie, restarts the worker and
reads the cookie back; where Chromium cannot start, it **skips with one line**
that names the reason and what it would have proved (a real Chromium starts and
the sign-in gate stops before typing), so it never reads as a pass.

## The sign-in gate

A page with a password field is not a page Ava types in. On `--open`, `--click`,
`--snapshot` and `--type` she looks at what the page shows:

| what the page shows | reason |
|---|---|
| `input[type=password]` | `sign_in` |
| `input[autocomplete=one-time-code]` | `2fa` |
| a reCAPTCHA / hCaptcha frame | `captcha` |
| "Sign in" / "Log in" / "verification code" in the title or the url | the same three |

Then she writes one line to `memory/auth.jsonl` — `kind`, `id`, `site`, `url`,
`reason`, `at` — and replies with one line: **`sign in to <site> to continue`**.
The same record builds the guided sign-in card (`authCard(record)` in
`browse-session.js` → `signInCard()` in `cards.js`): kind `signin`, the site,
the address with query and hash stripped, the reason (`sign_in`, `2fa` or
`captcha`), `asksForPassword: false` and `asksForCode: false`. `/browse` puts
that card on the reply when the page stops at the gate. A surface shows the
card with a link to open the site; the person signs in on the persistent
profile, and the browser cookies stay in `~/.avante/browser`, never in the
card, the thread, a log or `memory/`.
She never types a password or a code, and never asks for one in the message.

- `--needs-auth <url> --reason 2fa` records a sign-in by hand, for a site she
  found before the form.
- `--auth-done [id]` asks the worker whether the page is still on the form. A
  password field still there means the sign-in is **not** done, and the record
  stays open. Off the form, a `done` line closes it.
- `--pending` prints the open ones. A record older than **15 minutes** is stale:
  it prints "the sign-in to … is stale: it is older than 15 minutes, so open … again"
  and it is never reported as pending.

`memory/auth.jsonl` is append-only, like the other stores. A `done` is a line, not
a rewrite.

## What never reaches memory

The record holds a site, a url, a reason and a time. No cookie, no token, no
password, no page text. `ava-browse --check` fails when `memory/auth.jsonl` or
`memory/projects.jsonl` holds a secret-shaped value (a cookie, a password, a
token), and a test fails when any file under a browser profile is in git.

## Install Chromium on Linux

Chromium in CI fails with `libglib-2.0.so.0: cannot open shared object file` when
the GTK/GLib libraries are missing. One command fixes it on a Linux box:

```
npm run browser:setup
```

That runs `scripts/browser-setup.mjs`, which does three things:

1. `npm install --no-save playwright@1.65.1` (the lockfile stays untouched).
2. `npx playwright install-deps chromium` with root or passwordless sudo, so
   Playwright picks the right package names for the distro; if that fails and
   `apt-get` exists, it installs the explicit list below.
3. `npx playwright install chromium`.

Exact manual steps on Ubuntu 22.04 or Debian 12:

```
sudo apt-get update
sudo apt-get install -y libglib2.0-0 libnss3 libnspr4 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 libx11-6 libxcb1 libxext6 libxshmfence1
npm install --no-save playwright@1.65.1
npx playwright install chromium
```

On Ubuntu 24.04 or Debian 13, use the `t64` package names for the renamed ones:
`libglib2.0-0t64 libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libasound2t64
libpango-1.0-0t64` (keep the other packages above). `npx playwright install-deps
chromium` chooses these automatically. `libglib-2.0.so.0` comes from
`libglib2.0-0` or `libglib2.0-0t64`.

In the browser test, when Chromium cannot start, the test is **skipped** with one
line that names the reason and what it would have proved: a real Chromium starts,
opens a page, and the sign-in gate stops before typing.

## Local OCR

`node scripts/ava-browse.mjs --ocr <image>` asks the running worker to read text
inside a saved screenshot or image artifact with a local `tesseract` binary
(Apache-2.0, `tesseract-ocr/tesseract`, pin `fd17c671c51d6f752f5497345b8cd789297042a6`).
The lane is local only: it spawns the binary with the source path unchanged, so
no image is resized or uploaded and no network or paid API is called. When
`tesseract` is not installed the reply is one line: `OCR is off: no local
tesseract binary was found.` Set `AVA_TESSERACT` to another binary path when
needed. The same path is exposed as the worker op `{"op":"ocr","path":"..."}`
and as `createBrowseTool().ocr(path)`.

## The commands

```
node scripts/ava-browse.mjs --open <url>          --snapshot
node scripts/ava-browse.mjs --click <sel>         --type <sel> <text>
node scripts/ava-browse.mjs --shot <path>         --ocr <path>         --close
node scripts/ava-browse.mjs --needs-auth <url>    --auth-done [id]   --pending
node scripts/ava-browse.mjs --check
node scripts/ava-browse.mjs "/browse https://example.com"
```

`/browse <url>` opens the page and replies with one line: the title and the first
heading, or the one sign-in line.

`node scripts/ava-browse.mjs --check` is `guards-browse` in the guards chain.

## Numbers

**The 100× rule is not met.** A command on a running worker takes **74.1 ms**
against **164.7 ms** to start a worker for it — **2.2×**. The wall time is the
`node` process that runs the CLI (about 60 ms of it), not the browser, so the ratio
cannot grow much. The gap that matters for a real browser — a Chromium start is
around a second, and reusing the worker costs one connection — is **not measured
here**: Chromium cannot start in this container (libglib is missing), so the
number above is the stub's floor, not the real gap.

## The real limits

- **One page, one worker.** A second page needs the first one closed. Two chats
  share the page, so a command in one moves what the other sees.
- **The worker is not supervised.** If it dies while nobody is asking, nothing
  restarts it; the next command does. Its port file can name a dead worker until
  then, and `--open` then fails once and succeeds on the retry.
- **The profile is a secret store with no encryption.** It is outside the repo and
  ignored by git, but anyone with the home directory can read the cookies.
- **The gate is a shape check.** A page that asks for a password with an image, or
  a site that only reveals the form after a click, is not caught until the field
  exists. `--needs-auth` is the manual answer.
- **`--check` reads shapes, not meanings.** A secret written as a sentence ("the
  password is hunter") is caught only because the word is next to the value; a
  secret spelled out in other words is not.
- **The 15 minutes are wall-clock.** A machine that sleeps through a sign-in makes
  it stale early; there is no way back except to open the site again.
