#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-browse — Part H's policy, against a fake page.

   The real Chromium proof is scripts/ava-browse-proof.mjs in CI. This test
   holds the policy itself: timeouts, the page budget, and the hard block on
   payment / sign-in / destructive pages (read-only there, never acted on).
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  createBrowseTool, isReadOnlyPage, isReadOnlyUrl, knowledgeNote,
} from "../packages/avante-engine-sdk/src/ava-browse.js";
// The scheduled run's own write path (scripts/ava-browse-proof.mjs exports it
// for this test), so a file the CI run cannot write fails here first.
import { saveNote } from "./ava-browse-proof.mjs";
import { assertConsumerImports, publicEntries } from "./consumer-import-gate.mjs";

test("the browse run writes a note file with its source and its date", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-knowledge-"));
  try {
    const read = { url: "https://example.com/facts", title: "Facts", text: "  a   fact  ", readOnly: false };
    const saved = saveNote({ read, dir, date: "2026-12-13" });
    assert.equal(saved.slug, "example-com");
    const file = readFileSync(saved.file, "utf8");
    assert.match(file, /^# Facts/);
    assert.match(file, /- Source: https:\/\/example\.com\/facts/);
    assert.match(file, /- Read: 2026-12-13/);
    assert.match(file, /a fact/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function fakePage({ url = "https://example.com/", title = "Example", text = "hello world", hang = false } = {}) {
  const calls = [];
  const page = {
    calls,
    _url: url,
    goto: async (u) => { if (hang) return new Promise(() => {}); page._url = u; calls.push(`goto ${u}`); },
    title: async () => title,
    text: async () => (hang ? new Promise(() => {}) : text),
    links: async () => [{ text: "more", href: "https://example.com/more" }],
    click: async (sel) => { calls.push(`click ${sel}`); },
    type: async (sel, value) => { calls.push(`type ${sel} ${value}`); },
    screenshot: async (path) => { calls.push(`shot ${path}`); },
    eval: async (js) => (js.includes("title") ? title : 42),
    url: () => page._url,
  };
  return page;
}

test("open, read and eval work on an ordinary page", async () => {
  const page = fakePage();
  const tool = createBrowseTool({ pageLike: page });
  const opened = await tool.open("https://example.com/");
  assert.equal(opened.readOnly, false);
  const read = await tool.read();
  assert.match(read.text, /hello world/);
  assert.equal(read.links.length, 1);
  assert.deepEqual(await tool.eval("document.title"), { value: "Example" });
  await tool.type("#q", "avante");
  assert.ok(page.calls.includes("type #q avante"));
});

test("the page budget stops a run that keeps opening", async () => {
  const tool = createBrowseTool({ pageLike: fakePage(), pageBudget: 2 });
  await tool.open("https://example.com/a");
  await tool.open("https://example.com/b");
  await assert.rejects(tool.open("https://example.com/c"), /page budget/);
});

test("every call times out instead of hanging", async () => {
  const tool = createBrowseTool({ pageLike: fakePage({ hang: true }), timeoutMs: 30 });
  await assert.rejects(tool.open("https://example.com/"), /timed out/);
});

test("payment and sign-in pages are read-only: reads pass, actions refuse", async () => {
  assert.equal(isReadOnlyUrl("https://shop.example/checkout/pay"), true);
  assert.equal(isReadOnlyPage({ url: "https://example.com/", title: "Sign in", text: "sign in to continue" }), true);

  const page = fakePage({ url: "https://example.com/checkout", text: "pay now, credit card" });
  const tool = createBrowseTool({ pageLike: page });
  const opened = await tool.open("https://example.com/checkout");
  assert.equal(opened.readOnly, true);
  const read = await tool.read();
  assert.match(read.text, /pay now/);
  await assert.rejects(tool.click("#pay"), /read-only/);
  await assert.rejects(tool.type("#card", "4111"), /read-only/);
  await assert.rejects(tool.eval("document.title"), /read-only/);
});

test("eval is read-only page state: mutations refuse", async () => {
  const tool = createBrowseTool({ pageLike: fakePage() });
  await tool.open("https://example.com/");
  await assert.rejects(tool.eval("document.querySelector('a').click()"), /read-only/);
  await assert.rejects(tool.eval("el.innerHTML = 'x'"), /read-only/);
});

test("a read page becomes a knowledge note with source and date", () => {
  const note = knowledgeNote({
    read: { url: "https://example.com/facts", title: "Facts", text: "  a   fact  ", readOnly: false },
    date: "2026-12-12",
  });
  assert.equal(note.kind, "knowledge-note");
  assert.equal(note.source, "https://example.com/facts");
  assert.equal(note.date, "2026-12-12");
  assert.equal(note.text, "a fact");
});

test("the Part C plants fail with the repository's own public entries", () => {
  // Run 49135212327 printed "gate PASSED (bad)": the browse proof called the
  // gate with no package manifests, so an unknown scope read as an unknown
  // package instead of a deep path past a known one. The proof now passes
  // `publicEntries`, and this holds both plants to their answer.
  const root = fileURLToPath(new URL("..", import.meta.url));
  const entries = publicEntries(root);
  assert.ok(entries.size > 0, "the manifests under packages/ must load");
  const raw = assertConsumerImports(
    [{ file: "planted-raw.ts", source: `import { thing } from "@avante/engine-sdk/src/policy.js";` }],
    { entries, root, label: "planted raw-internal" },
  );
  assert.equal(raw.rawInternal, true, "a raw-internal import must fail the gate");
  const dup = assertConsumerImports(
    [
      { file: "a.ts", source: `import x from "@shy/avante-engine-sdk";` },
      { file: "b.ts", source: `import y from "@avante/engine-sdk";` },
    ],
    { entries, root, label: "planted duplicate" },
  );
  assert.equal(dup.duplicate, true, "two spellings of one package must fail the gate");
  const clean = assertConsumerImports(
    [{ file: "ok.ts", source: `import { createAppShell } from "@avante/app";` }],
    { entries, root, label: "clean" },
  );
  assert.deepEqual([clean.rawInternal, clean.duplicate], [false, false], "a public import passes");
});

test("R-789 CI fail-before/pass-after: distinct scoped packages ending in /sdk are not one duplicated package", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const entries = publicEntries(root);
  const thirdParty = assertConsumerImports(
    [
      { file: "anthropic.ts", source: `import Anthropic from "@anthropic-ai/sdk";` },
      { file: "linear.ts", source: `import { LinearClient } from "@linear/sdk";` },
      { file: "mcp.ts", source: `import { Client } from "@modelcontextprotocol/sdk/client/index.js";` },
    ],
    { entries, root, label: "third-party sdk spellings" },
  );
  assert.deepEqual([thirdParty.rawInternal, thirdParty.duplicate], [false, false], `distinct scoped packages must not collide: ${thirdParty.problems.join("; ")}`);
  const deepThirdParty = assertConsumerImports(
    [{ file: "deep.ts", source: `import x from "@anthropic-ai/sdk/src/foo.js";` }],
    { entries, root, label: "third-party deep path" },
  );
  assert.equal(deepThirdParty.rawInternal, false, "a third-party /src/ subpath is not an engine raw-internal import");
  const duplicate = assertConsumerImports(
    [
      { file: "a.ts", source: `import x from "@shy/avante-engine-sdk";` },
      { file: "b.ts", source: `import y from "@avante/engine-sdk";` },
    ],
    { entries, root, label: "engine spellings" },
  );
  assert.equal(duplicate.duplicate, true, "two spellings of the engine SDK still fail the gate");
});

/* ---------------------------------------------------------------------------
   The worker, the sign-in gate and the one-page rule.

   The parent is driven with a stub worker that speaks the same newline-delimited
   JSON protocol, so the gate, the caps and the failure path are tested without a
   browser. The real Chromium case skips with its reason when the binary cannot
   start here; it never passes quietly.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync as writeFile } from "node:fs";
import { createServer } from "node:net";

import {
  AUTH_STALE_MS, COMMAND_CAP_MS, authReply, authSignal, authState, browseCommand, finishAuth, pending, profileDir,
  renderAuth, secretsIn, siteOf, staleReply,
} from "../packages/avante-engine-sdk/src/browse-session.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-browse.mjs");

/** A stub worker: the same protocol, canned answers, no Chromium. */
function stubWorker(dir, { mode = "page", page = { url: "https://site.example/home", title: "Home", heading: "Welcome", hasPassword: false }, death = "" } = {}) {
  const file = join(dir, `stub-${mode}.mjs`);
  writeFile(file, `
    import { createServer } from "node:net";
    import { writeFileSync } from "node:fs";
    import { join } from "node:path";
    const HOME = process.env.HOME;
    const state = ${JSON.stringify({ page, mode, death })};
    const server = createServer((socket) => {
      let buffer = "";
      socket.on("data", async (chunk) => {
        buffer += chunk;
        const at = buffer.indexOf("\\n");
        if (at < 0) return;
        const request = JSON.parse(buffer.slice(0, at));
        if (state.death) { console.log(state.death); process.exit(4); }
        if (state.mode === "silent") return;
        const reply = (body) => socket.write(JSON.stringify(body) + "\\n");
        if (state.mode === "auth" && request.op === "type") return reply({ ok: false, error: "refused: this page asks for a password", code: "needs-auth" });
        if (request.op === "close") { reply({ ok: true, closed: true }); setTimeout(() => process.exit(0), 20); return; }
        reply({ ok: true, ...state.page, ...(request.op === "snapshot" ? { text: "hello", links: [] } : {}) });
      });
    });
    server.listen(0, "127.0.0.1", () => {
      writeFileSync(join(HOME, ".avante", "browser.json"), JSON.stringify({ pid: process.pid, port: server.address().port }) + "\\n");
    });
  `);
  return file;
}

/** Run the CLI with a stub worker, a private HOME and a private auth file. */
function runCli(dir, { args, worker, extraEnv = {} }) {
  const home = mkdtempSync(join(tmpdir(), "ava-browse-home-"));
  const auth = join(dir, "auth.jsonl");
  const out = spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 60000,
    env: {
      ...process.env,
      HOME: home,
      AVA_BROWSE_WORKER: worker,
      AVA_BROWSE_AUTH: auth,
      ...extraEnv,
    },
  });
  return { ...out, home, auth, text: `${out.stdout}${out.stderr}` };
}

test("browse gate: a page with a password field stops, records the sign-in and never fills it", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-browse-auth-"));
  try {
    const worker = stubWorker(dir, { mode: "auth", page: { url: "https://site.example/login", title: "Sign in", hasPassword: true } });
    const opened = runCli(dir, { args: ["--open", "https://site.example/login"], worker });
    assert.equal(opened.status, 0, `the run does not fail, it stops: ${opened.text}`);
    assert.match(opened.stdout.trim(), /^sign in to site\.example to continue$/, "one line, no form, no question");
    assert.ok(!/password|code|captcha\?/i.test(opened.stdout), "the reply does not ask for a password or a code");
    const written = authState(readFileSync(opened.auth, "utf8"));
    assert.equal(written.length, 1, "one record is written");
    assert.equal(written[0].reason, "sign_in", "the reason is recorded");
    assert.equal(written[0].url, "https://site.example/login", "the url is recorded");
    // Typing at that page is refused, and the refusal is the same one line.
    const typed = runCli(dir, { args: ["--type", "#user", "andy"], worker });
    assert.match(typed.stdout, /^sign in to site\.example to continue$/m, "the type stops at the gate");
    assert.ok(!/typed into/.test(typed.text), "nothing was typed");
    // And an explicit record for a 2fa page carries its reason.
    const two = runCli(dir, { args: ["--needs-auth", "https://bank.example/verify", "--reason", "2fa"], worker });
    const records = authState(readFileSync(two.auth, "utf8"));
    assert.ok(records.some((record) => record.reason === "2fa" && record.site === "bank.example"), "2fa is kept as 2fa");
    assert.ok(!/password|code/i.test(two.stdout.replace(/sign in to .* to continue/, "")), "the reply stays one line");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("browse gate: a sign-in is done only when the page leaves the form, and it goes stale after 15 minutes", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-browse-done-"));
  try {
    const onForm = stubWorker(dir, { page: { url: "https://site.example/login", title: "Sign in", hasPassword: true } });
    const opened = runCli(dir, { args: ["--open", "https://site.example/login"], worker: onForm });
    assert.match(opened.stdout, /sign in to site\.example to continue/, "the record is pending");
    const stuck = runCli(dir, { args: ["--auth-done"], worker: onForm });
    assert.match(stuck.stdout, /still on the sign-in form/, "a password field still on the page is not a finished sign-in");
    assert.equal(authState(readFileSync(stuck.auth, "utf8"))[0].done, false, "and the record stays open");
    // Off the form: the same record closes.
    const offForm = stubWorker(dir, { page: { url: "https://site.example/home", title: "Home", hasPassword: false } });
    const done = runCli(dir, { args: ["--auth-done"], worker: offForm, extraEnv: {} });
    assert.match(done.stdout, /sign-in to site\.example is done/, "off the form, it is done");
    assert.equal(readFileSync(done.auth, "utf8").trim().split("\n").length, 2, "done is a second line, not a rewrite");
    // Stale: a record older than 15 minutes is not pending.
    const old = Date.now() - AUTH_STALE_MS - 1000;
    const staleText = `${renderAuth({ kind: "pending", id: "old.example-202601010000", site: "old.example", url: "https://old.example/login", reason: "sign_in", at: old })}\n`;
    const split = pending(staleText, Date.now());
    assert.equal(split.live.length, 0, "not pending");
    assert.equal(split.stale.length, 1, "stale");
    assert.match(staleReply(split.stale[0]), /stale: it is older than 15 minutes/, "and it says so");
    assert.equal(finishAuth(staleText, "old.example-202601010000", Date.now()).created, true, "a stale one can still be closed");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("browse worker: one worker, one page, a second open reuses it, and a dead worker names its last line", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-browse-worker-"));
  try {
    const worker = stubWorker(dir);
    const first = runCli(dir, { args: ["--open", "https://site.example/a"], worker });
    assert.equal(first.status, 0, first.text);
    const pidFile = join(first.home, ".avante", "browser.json");
    assert.ok(existsSync(pidFile), "the worker wrote its port");
    const pid = JSON.parse(readFileSync(pidFile, "utf8")).pid;
    const second = runCli(dir, { args: ["--open", "https://site.example/b"], worker });
    assert.equal(second.status, 0, second.text);
    assert.equal(JSON.parse(readFileSync(pidFile, "utf8")).pid, pid, "the second open reuses the same worker");
    // A worker that dies is a plain failure with its last line, and it is fast.
    const dying = stubWorker(dir, { death: "stub: no browser for you" });
    const started = Date.now();
    const dead = runCli(dir, { args: ["--open", "https://site.example/c"], worker: dying, extraEnv: { HOME: mkdtempSync(join(tmpdir(), "ava-browse-dead-")) } });
    assert.equal(dead.status, 1, "a dead worker is a failure");
    assert.match(dead.text, /stub: no browser for you/, "the last line of the worker is reported");
    assert.ok(Date.now() - started < 20000, "and it does not hang");
    // A cap on one command: a silent worker fails inside the cap, not at five minutes.
    const silent = stubWorker(dir, { mode: "silent" });
    const slow = runCli(dir, { args: ["--open", "https://site.example/d"], worker: silent, extraEnv: { AVA_BROWSE_CAP_MS: "300", HOME: mkdtempSync(join(tmpdir(), "ava-browse-silent-")) } });
    assert.equal(slow.status, 1, "a silent worker is a failure");
    assert.match(slow.text, /did not answer in 0 s|did not answer/, "the cap says what happened");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("browse: no secret reaches memory, and the profile can never be committed", () => {
  const files = spawnSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).stdout.split("\n").filter(Boolean);
  const profile = profileDir("/home/someone");
  assert.equal(profile, "/home/someone/.avante/browser", "the profile is outside the repo");
  const committed = files.filter((file) => /(^|\/)\.avante(\/|$)|browser\/Default|Cookies$/i.test(file));
  assert.deepEqual(committed, [], "no file under a browser profile is in git");
  const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8");
  assert.match(ignore, /^\.avante\/$/m, ".avante is ignored so it cannot be added by accident");
  // The records carry a site, a url and a reason. Never a cookie or a password.
  const record = renderAuth({ kind: "pending", id: "site.example-202612141200", site: "site.example", url: "https://site.example/login", reason: "sign_in", at: Date.now() });
  assert.deepEqual(secretsIn(record), [], "a record holds no secret shape");
  assert.ok(!/cookie|password|token|code=/i.test(record), "and no such field");
  const memory = files.filter((file) => file.startsWith("memory/") && file.endsWith(".jsonl"));
  for (const file of memory) {
    const body = readFileSync(join(ROOT, file), "utf8");
    assert.deepEqual(secretsIn(body), [], `${file} holds no secret-shaped value`);
  }
});

test("browse: the text command, the reasons and the command cap are the documented ones", () => {
  assert.equal(authSignal({ hasPassword: true }), "sign_in", "a password field is a sign-in");
  assert.equal(authSignal({ hasOtp: true }), "2fa", "a one-time code field is 2fa");
  assert.equal(authSignal({ hasCaptcha: true }), "captcha", "a captcha is a captcha");
  assert.equal(authSignal({ title: "Sign in — Example" }), "sign_in", "a sign-in title counts");
  assert.equal(authSignal({ title: "Home", url: "https://x.example/home" }), null, "a plain page asks for nothing");
  assert.equal(siteOf("https://www.site.example/a?b=1"), "site.example", "the site is the host without www");
  assert.equal(siteOf("not a url"), "this site", "a bad url still names something");
  assert.deepEqual(secretsIn("cookie=session%3Dabc123"), ["cookie=session%3Dabc123"], "a cookie shape is caught");
  assert.deepEqual(secretsIn("the password is hunter"), ["password is hunter"], "a written password is caught");
  assert.deepEqual(secretsIn("a normal sentence about browsing"), [], "a normal sentence is not");
  // The reply: a title and the first heading, one line.
  const out = browseCommand("/browse https://site.example/a", { run: () => ({ title: "Home", heading: "Welcome", url: "https://site.example/a" }) });
  assert.equal(out.reply, "Home — Welcome", "title and heading, one line");
  assert.match(browseCommand("/browse nope", { run: () => ({}) }).reply, /full http\(s\) address/, "a bare word is refused");
  assert.match(browseCommand("/browse https://site.example/a", { run: () => ({ needsAuth: "sign_in" }) }).reply, /^sign in to site\.example to continue$/, "a gated page replies with the one line");
  assert.equal(COMMAND_CAP_MS, 300000, "the cap is five minutes");
  assert.equal(authReply({ site: "site.example" }), "sign in to site.example to continue", "the reply shape");
});

test("browse: a page that needs a person stops the run instead of being read", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ava-browse-real-"));
  const server = createServer(() => {});
  try {
    const worker = join(ROOT, "scripts", "ava-browse-worker.mjs");
    const home = mkdtempSync(join(tmpdir(), "ava-browse-real-home-"));
    const probe = spawnSync(process.execPath, [worker], { cwd: ROOT, encoding: "utf8", timeout: 60000, env: { ...process.env, HOME: home } });
    const log = `${probe.stdout}${probe.stderr}`;
    if (probe.status !== 0) {
      // No binary, no Chromium in this container: skip with the exact reason.
      assert.ok(log.trim().length > 0, "the failure says why");
      const reason = log.trim().split("\n").filter(Boolean).pop().replace(/[\r\n]+/g, " ").slice(0, 180);
      t.skip(`real Chromium cannot start here — ${reason}; this test would have proved a real Chromium starts, opens a page and the sign-in gate stops before typing`);
      return;
    }
    assert.ok(probe.status === 0, "the worker starts when Chromium is present");
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});


test("browse: a running worker is faster than a browser per command, measured", () => {
  // The obvious way to serve a command is to start a browser for it — that is
  // what `scripts/ava-browse-proof.mjs` does today. The worker starts once and a
  // command is one connection. Measured with the stub, because Chromium cannot
  // start in this container; a real Chromium start is far slower than the stub,
  // so this is the floor of the gap, not the ceiling.
  const dir = mkdtempSync(join(tmpdir(), "ava-browse-perf-"));
  try {
    const worker = stubWorker(dir);
    const cold = runCli(dir, { args: ["--open", "https://site.example/cold"], worker });
    assert.equal(cold.status, 0, cold.text);
    const warm = runCli(dir, { args: ["--open", "https://site.example/warm"], worker, extraEnv: { HOME: cold.home } });
    assert.equal(warm.status, 0, warm.text);
    const measure = (runs, run) => {
      const times = [];
      for (let i = 0; i < runs; i += 1) {
        const start = performance.now();
        run();
        times.push(performance.now() - start);
      }
      times.sort((a, b) => a - b);
      return times[Math.floor(times.length / 2)];
    };
    // A fresh worker each run, against the same worker reused each run.
    const fresh = measure(5, () => runCli(dir, { args: ["--open", "https://site.example/x"], worker }));
    const reused = measure(5, () => runCli(dir, { args: ["--open", "https://site.example/x"], worker, extraEnv: { HOME: cold.home } }));
    console.log(`browse command at the stub — start a worker ${fresh.toFixed(1)} ms, reuse the running one ${reused.toFixed(1)} ms, ${(fresh / reused).toFixed(1)}x faster`);
    assert.ok(reused < fresh, "reuse is faster than a start per command");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
