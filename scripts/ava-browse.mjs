#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-browse — one page, one worker, keeps going when nothing else is open.

     node scripts/ava-browse.mjs --open https://example.com
     node scripts/ava-browse.mjs --snapshot
     node scripts/ava-browse.mjs --click "a.more"
     node scripts/ava-browse.mjs --type "#q" "hello"
     node scripts/ava-browse.mjs --shot /tmp/page.png
     node scripts/ava-browse.mjs --needs-auth https://site.example/login --reason 2fa
     node scripts/ava-browse.mjs --auth-done
     node scripts/ava-browse.mjs --pending
     node scripts/ava-browse.mjs --close
     node scripts/ava-browse.mjs --check
     node scripts/ava-browse.mjs "/browse https://example.com"

   The page lives in `scripts/ava-browse-worker.mjs`, a separate process. The
   parent sends one newline-delimited JSON request and reads one reply. A second
   `--open` reuses the open page; the worker starts on demand and stays up, so a
   sign-in survives the CLI that made it.

   A page with a password field stops the run: the record goes to
   `memory/auth.jsonl` and the reply is one line. Ava never types a password or
   a code, and never asks for one.
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  AUTH_PATH, AUTH_STALE_MS, COMMAND_CAP_MS, WORKER_REL, authRecord, authReply, authSignal, authState, browseCommand,
  finishAuth, pending, renderAuth, secretsIn, siteOf, staleReply,
} from "../packages/avante-engine-sdk/src/browse-session.js";
import { cardInText } from "../packages/avante-engine-sdk/src/safety.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.HOME || homedir();
const PORT_FILE = join(HOME, WORKER_REL);
// `AVA_BROWSE_WORKER` lets a test drive this parent with a stub that speaks the
// same line protocol; it is a test hook, not a second browser.
const WORKER = process.env.AVA_BROWSE_WORKER || join(ROOT, "scripts", "ava-browse-worker.mjs");
const AUTH_FILE = process.env.AVA_BROWSE_AUTH || join(ROOT, AUTH_PATH);
/** The cap on one command: five minutes, or a smaller number a test asks for. */
const CAP_MS = Math.max(100, Number(process.env.AVA_BROWSE_CAP_MS) || COMMAND_CAP_MS);
/** The worker's own output, so a worker that dies names its last line. */
const WORKER_LOG = join(HOME, ".avante", "browser.log");

export const AUTH_STORE = AUTH_FILE;

const readAuth = () => (existsSync(AUTH_FILE) ? readFileSync(AUTH_FILE, "utf8") : "");
function writeAuth(text) {
  mkdirSync(dirname(AUTH_FILE), { recursive: true });
  writeFileSync(AUTH_FILE, text, "utf8");
}

/** The worker's address, if the file names a live one. */
function workerAddress() {
  if (!existsSync(PORT_FILE)) return null;
  try {
    const info = JSON.parse(readFileSync(PORT_FILE, "utf8"));
    if (!info.port) return null;
    process.kill(info.pid, 0);
    return info;
  } catch {
    return null;
  }
}

/** Start the worker and wait for its port file. */
async function startWorker() {
  mkdirSync(dirname(WORKER_LOG), { recursive: true });
  const log = openSync(WORKER_LOG, "a");
  const child = spawn(process.execPath, [WORKER], {
    detached: true,
    stdio: ["ignore", log, log],
    env: { ...process.env },
  });
  closeSync(log);
  child.unref();
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const info = workerAddress();
    if (info) return info;
    // A worker that exits says why at once; there is nothing to wait 30 s for.
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const tail = existsSync(WORKER_LOG) ? readFileSync(WORKER_LOG, "utf8").trim().split("\n").filter(Boolean).pop() || "" : "";
  const stopped = child.exitCode !== null;
  throw new Error(`the browser worker ${stopped ? `stopped with code ${child.exitCode}` : "did not start in 30 s"}${tail ? `; its last line: ${tail.slice(0, 200)}` : `; log ${WORKER_LOG}`}`);
}

/**
 * One request, one reply.
 *
 * A worker that dies mid-request is a plain failure with its last line, never a
 * hang: the socket closes, the timer fires, or the worker file stops answering.
 */
export function ask(info, request, { timeoutMs = CAP_MS } = {}) {
  return new Promise((resolve, reject) => {
    const socket = connect({ host: "127.0.0.1", port: info.port });
    let buffer = "";
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      fn(value);
    };
    const timer = setTimeout(() => done(reject, new Error(`the browser did not answer in ${Math.round(timeoutMs / 1000)} s`)), timeoutMs);
    socket.setEncoding("utf8");
    socket.on("connect", () => socket.write(`${JSON.stringify(request)}\n`));
    socket.on("data", (chunk) => {
      buffer += chunk;
      const at = buffer.indexOf("\n");
      if (at < 0) return;
      const line = buffer.slice(0, at).trim();
      try {
        done(resolve, JSON.parse(line));
      } catch {
        done(reject, new Error(`the browser sent a line that is not JSON: ${line.slice(0, 120)}`));
      }
    });
    socket.on("error", (error) => done(reject, new Error(`the browser worker is not reachable: ${error.code || error.message}`)));
    socket.on("close", () => {
      if (buffer.trim()) {
        const line = buffer.trim().split("\n").pop();
        done(reject, new Error(`the browser worker stopped: ${line.slice(0, 200)}`));
      } else done(reject, new Error("the browser worker stopped without a reply"));
    });
  });
}

/** The worker's last log line: what a dead worker said before it died. */
function lastLogLine() {
  if (!existsSync(WORKER_LOG)) return "";
  return readFileSync(WORKER_LOG, "utf8").trim().split("\n").filter(Boolean).pop() || "";
}

async function send(request, options) {
  const info = workerAddress() || (await startWorker());
  try {
    return await ask(info, request, options);
  } catch (error) {
    // A worker that dies mid-request is named by its own last line, not by a
    // bare "the socket closed".
    const tail = lastLogLine();
    const said = tail && !String(error.message).includes(tail) ? `${error.message}; its last line: ${tail.slice(0, 200)}` : error.message;
    throw new Error(said);
  }
}

const has = (name) => process.argv.includes(`--${name}`);
function arg(name, fallback = "") {
  const at = process.argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}
function freeArgs() {
  const out = [];
  const takesValue = new Set(["open", "click", "type", "shot", "needs-auth", "reason", "auth-done", "pending"]);
  for (let i = 2; i < process.argv.length; i += 1) {
    const part = process.argv[i];
    if (part.startsWith("--")) {
      if (takesValue.has(part.slice(2))) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
}

/** Record a sign-in and return the one line. Never a password, never a code. */
function recordAuth(url, reason = "sign_in") {
  const record = authRecord({ url, reason });
  const current = readAuth();
  const already = pending(current).live.find((item) => item.site === record.site);
  if (!already) writeAuth(`${current.endsWith("\n") || !current ? current : `${current}\n`}${renderAuth(record)}\n`);
  return already || record;
}

/** The reply for a page that needs a person: the record, then one line. */
function stopForAuth(url, reason, { code = 0 } = {}) {
  const record = recordAuth(url, reason);
  console.log(authReply(record));
  if (record.reason !== reason) console.error(`ava-browse: ${record.site} already needs a ${record.reason}; the record stands`);
  return code;
}

const SECRET = /(?:password|passwd|pwd|otp|code)\s*[=:]\s*\S+/i;

async function main() {
  if (has("check")) {
    const state = authState(readAuth());
    const { live, stale } = pending(readAuth());
    const problems = [];
    for (const file of [AUTH_PATH, "memory/projects.jsonl"]) {
      const path = join(ROOT, file);
      if (!existsSync(path)) continue;
      const found = secretsIn(readFileSync(path, "utf8"));
      if (found.length) problems.push(`${file} holds a secret-shaped value: ${found[0]}`);
    }
    for (const record of authState(readAuth())) {
      if (!record.site) problems.push(`${record.id} has no site`);
    }
    for (const problem of problems) console.error(`ava-browse: ${problem}`);
    if (problems.length) return 1;
    const worker = workerAddress();
    console.log(`ava-browse: ${state.length} sign-in record(s), ${live.length} pending, ${stale.length} stale; the worker is ${worker ? `up on port ${worker.port}` : "not running"}; the profile stays out of the repo`);
    return 0;
  }

  if (has("pending")) {
    const { live, stale } = pending(readAuth());
    for (const record of live) console.log(authReply(record));
    for (const record of stale) console.log(staleReply(record));
    if (!live.length && !stale.length) console.log("no sign-in is pending");
    return 0;
  }

  if (has("needs-auth")) {
    const url = arg("needs-auth");
    const reason = arg("reason", "sign_in");
    if (!["sign_in", "2fa", "captcha"].includes(reason)) {
      console.error("ava-browse: a reason is sign_in, 2fa or captcha");
      return 2;
    }
    return stopForAuth(url, reason, { code: 0 });
  }

  if (has("auth-done")) {
    const id = arg("auth-done");
    const { live } = pending(readAuth());
    const record = id ? live.find((item) => item.id === id) : live[0];
    if (!record) {
      const text = readAuth();
      const stale = pending(text).stale[0];
      if (stale) {
        console.log(staleReply(stale));
        return 0;
      }
      console.log("no sign-in is pending");
      return 0;
    }
    // A sign-in is finished when the page is off the login form: the worker
    // looks, and refuses to mark it while a password field is still there.
    const check = await send({ op: "authCheck" });
    if (check.ok && (check.hasPassword || check.hasOtp)) {
      console.log(`still on the sign-in form at ${siteOf(check.url)}; finish it in the browser, then run --auth-done again`);
      return 0;
    }
    const out = finishAuth(readAuth(), record.id);
    if (!out.created) {
      console.error(`ava-browse: ${out.reason}`);
      return 1;
    }
    writeAuth(out.text);
    console.log(`sign-in to ${record.site} is done`);
    return 0;
  }

  if (has("open")) {
    const url = arg("open");
    const answer = await send({ op: "open", url });
    if (!answer.ok) {
      console.error(`ava-browse: ${answer.error}`);
      return 1;
    }
    const reason = authSignal(answer);
    if (reason) return stopForAuth(answer.url || url, reason);
    console.log(`open ${answer.url} — "${answer.title}"${answer.heading ? ` — ${answer.heading}` : ""} (${siteOf(answer.url)})`);
    return 0;
  }

  if (has("snapshot")) {
    const answer = await send({ op: "snapshot" });
    if (!answer.ok) {
      console.error(`ava-browse: ${answer.error}`);
      return 1;
    }
    const reason = authSignal(answer);
    if (reason) return stopForAuth(answer.url, reason);
    console.log(`${answer.title} <${answer.url}>`);
    console.log(answer.text.trim().split("\n").slice(0, 40).join("\n"));
    console.log(`${answer.links.length} link(s)`);
    if (Array.isArray(answer.notices) && answer.notices.length) console.error(`note: ${answer.notices.join(" ")}`);
    return 0;
  }

  if (has("click")) {
    const selector = arg("click");
    const approved = has("approved") || has("yes");
    const answer = await send({ op: "click", selector, approved });
    if (!answer.ok) {
      console.error(`ava-browse: ${answer.error}`);
      return answer.code === "needs_yes" ? 3 : 1;
    }
    const reason = authSignal(answer);
    if (reason) return stopForAuth(answer.url, reason);
    console.log(`clicked ${selector}; now ${answer.title} <${answer.url}>`);
    return 0;
  }

  if (has("type")) {
    const at = process.argv.indexOf("--type");
    const selector = process.argv[at + 1];
    const text = process.argv[at + 2] || "";
    if (!selector) {
      console.error("ava-browse: --type needs a selector and text");
      return 2;
    }
    if (SECRET.test(`${selector} ${text}`)) {
      console.error("ava-browse: refused: that is a password or a code, and Ava never types one");
      return 2;
    }
    const card = cardInText(text);
    if (card.refused) {
      console.error(`ava-browse: ${card.message}`);
      return 2;
    }
    const answer = await send({ op: "type", selector, text });
    if (!answer.ok) {
      if (answer.code === "needs-auth") {
        const check = await send({ op: "authCheck" });
        return stopForAuth(check.url || "", authSignal(check) || "sign_in");
      }
      console.error(`ava-browse: ${answer.error}`);
      return 1;
    }
    console.log(`typed into ${selector}; now ${answer.title} <${answer.url}>`);
    return 0;
  }

  if (has("shot")) {
    const answer = await send({ op: "shot", path: arg("shot") });
    if (!answer.ok) {
      console.error(`ava-browse: ${answer.error}`);
      return 1;
    }
    console.log(`shot ${answer.file}`);
    return 0;
  }

  if (has("close")) {
    const info = workerAddress();
    if (!info) {
      console.log("no browser is open");
      return 0;
    }
    try {
      await ask(info, { op: "close" }, { timeoutMs: 30000 });
    } catch {
      /* the worker went down while closing: that is what closing means */
    }
    try {
      writeFileSync(PORT_FILE, "");
    } catch {
      /* nothing to clear */
    }
    console.log("browser closed; the profile at ~/.avante/browser is kept");
    return 0;
  }

  const said = freeArgs().join(" ");
  if (said) {
    if (/^\/browse\b/i.test(said)) {
      const url = said.split(/\s+/)[1] || "";
      const opened = url ? await (async () => {
        const answer = await send({ op: "open", url }).catch((error) => ({ ok: false, error: error.message }));
        if (!answer.ok) return { error: answer.error };
        const reason = authSignal(answer);
        if (reason) {
          const record = recordAuth(answer.url || url, reason);
          return { needsAuth: reason, site: record.site };
        }
        return { title: answer.title, heading: answer.heading, url: answer.url };
      })() : null;
      const out = browseCommand(said, { run: () => opened });
      console.log(out.reply);
      return 0;
    }
    const out = browseCommand(said, {});
    console.log(out.reply);
    return 0;
  }

  console.error("usage: ava-browse --open <url> | --snapshot | --click <sel> | --type <sel> <text> | --shot <path> | --needs-auth <url> [--reason 2fa] | --auth-done [id] | --pending | --close | --check | \"/browse <url>\"");
  return 2;
}

main().then((code) => process.exit(code)).catch((error) => {
  console.error(`ava-browse: ${error.message}`);
  process.exit(1);
});
