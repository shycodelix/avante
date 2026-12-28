#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-telegram-bot — the @avanteenginebot loop.

     TELEGRAM_BOT_TOKEN=... node scripts/ava-telegram-bot.mjs [--once] [--json]

   The transport and turn surface live in
   `packages/avante-engine-sdk/src/telegram-bot.js`; this file only supplies the
   real FCC model, the tools and the Full Access gate. No token is printed, no
   token is written to a file, and a missing token exits with one plain line.

   Credit: NousResearch/hermes-agent (Nous Research, MIT) and
   ada682/hermes-telegram-userbot (MIT) for the turn surface patterns.
   --------------------------------------------------------------------------- */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  createTelegramBotTransport,
  handleConfirmCallback,
  handleTelegramMessage,
} from "../packages/avante-engine-sdk/src/telegram-bot.js";
import { parseModelToolCalls } from "../packages/avante-engine-sdk/src/ava-agent.js";
import { createChatSecrets } from "../packages/avante-engine-sdk/src/ava-secrets.js";
import { createFullAccessGate, fullAccessFromEnv } from "../packages/avante-engine-sdk/src/full-access.js";
import { createPythonBrowserTool } from "../packages/avante-engine-sdk/src/ava-python-browser.js";
import { createFccClient, validateFccConfig } from "../packages/avante-engine-sdk/src/fcc.js";
import { createFccSecretStore, fccSecretStorePath } from "./lib/fcc-secret-store.mjs";
import { chatSecretStorePath, createChatSecretFileStore } from "./lib/ava-chat-secrets.mjs";
import { runBrowserCode } from "./ava-python-browser.mjs";
import { NIGHT_DEFAULTS, applyNightCommand, parseNightCommand } from "../packages/avante-engine-sdk/src/night-runner.js";
import { runSelfCheckCommand } from "../packages/avante-engine-sdk/src/self-check-command.js";
import { createNightStore, replayLines } from "./lib/night-store.mjs";
import { readEntryContext, readLessonBlock, runApprovalEntry, runLessonEntry, runRulesEntry } from "./lib/ava-entry.mjs";
import { parseFeedCommand } from "../packages/avante-engine-sdk/src/feeds.js";
import { runFeedEntry } from "./ava-feed.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TELEGRAM_TRACKER_LINE = "Shared work tracker: read ROADMAP_LEDGER.md and docs/WORK-TRACKER.md before work. Your tool name is avantev2bot. Claim one [ ] row as [~] avantev2bot <run> <UTC time> and push before work; skip [x] and [~] rows; mark [x] <sha> <UTC time> avantev2bot only with proof that ran; append follow-ups to Next Queue.";

/** The Telegram system prompt for one turn; reads the rules file every time. */
export function telegramSystemPrompt({ root = ROOT, trackerLine = TELEGRAM_TRACKER_LINE, task = "", secrets = [] } = {}) {
  const entry = readEntryContext(root, "telegram");
  return [
    "You are Ava. Use the tools when needed. To call a tool, answer with exactly one <tool name=\"read_file\">{\"path\":\"...\"}</tool> tag and nothing else; wait for the result before writing prose.",
    "Tools: read_file {path}, list_dir {path}, write_file {path,text}, run {command}, browser {code} (Python with goto, click, fill, js, screenshot, state).",
    "The four stops stay: no malware, no attacks on systems the person does not own, no weapons, no spending.",
    entry.rulesBlock,
    readLessonBlock(root, task, { secrets }),
    trackerLine,
  ].filter(Boolean).join("\n\n");
}

/** `/lesson`, `/teach` and `/lessons` on Telegram; null for every other line. */
export function lessonCommandReply({ text = "", root = ROOT, surface = "telegram", secrets = [], day = "" } = {}) {
  const out = runLessonEntry({ root, surface, text, secrets, day: day || new Date().toISOString().slice(0, 10) });
  return out.handled ? out : null;
}

/** `/approve`, `/reject` and `yes <id>` on Telegram; null for every other line. */
export function approvalCommandReply({ text = "", root = ROOT, day = "", who = "andy" } = {}) {
  const out = runApprovalEntry({ root, text, day: day || new Date().toISOString().slice(0, 10), who });
  return out.handled ? out : null;
}

/** `/rules` and `/remember` on Telegram; null for every other line. */
export function rulesCommandReply({ text = "", root = ROOT, surface = "telegram", secrets = [], day = "" } = {}) {
  const out = runRulesEntry({ root, surface, text, secrets, day: day || new Date().toISOString().slice(0, 10) });
  return out.handled ? out : null;
}

/** `/feed`, `/learn` and `/note` on Telegram; null for every other line, so plain prose stays with the model. */
export function feedCommandReply({ text = "", root = ROOT, secrets = [], day = "" } = {}) {
  if (!parseFeedCommand(text)) return null;
  const out = runFeedEntry({ root, surface: "telegram", text, secrets, day: day || new Date().toISOString().slice(0, 10) });
  return out.handled ? out : null;
}

function loadModel() {
  const config = validateFccConfig(JSON.parse(readFileSync(join(ROOT, "registry/fcc.json"), "utf8")));
  let secrets = {};
  try {
    secrets = createFccSecretStore({ file: fccSecretStorePath(process.env), root: ROOT }).all();
  } catch { secrets = {}; }
  for (const provider of config.secrets.providers) {
    const value = process.env[provider.env];
    if (value && !secrets[provider.id]) secrets[provider.id] = [value];
  }
  return createFccClient({ config, secrets, env: process.env });
}

function toolsFor({ gate, browser, secrets }) {
  return {
    read_file: async ({ path }) => readFileSync(String(path || ""), "utf8").slice(0, 20000),
    list_dir: async ({ path = "." }) => readdirSync(String(path || ".")).slice(0, 200).join("\n"),
    write_file: async ({ path, text = "" }) => {
      const review = gate.review(`write to ${path}`);
      if (!review.allowed) return { ok: false, output: review.line || "refused" };
      mkdirSync(dirname(String(path)), { recursive: true });
      writeFileSync(String(path), String(text), "utf8");
      gate.recordRun(`write to ${path}`, { ok: true, output: `wrote ${path}` });
      return { ok: true, output: `wrote ${path}` };
    },
    run: async ({ command }) => {
      const line = String(command || "");
      const review = gate.review(line);
      if (!review.allowed) return { ok: false, output: review.prompt || review.line || "refused" };
      const out = spawnSync(line, { shell: true, cwd: process.cwd(), encoding: "utf8", timeout: 60000 });
      const result = { ok: out.status === 0, output: `${out.stdout || ""}${out.stderr || ""}`.slice(0, 12000) };
      gate.recordRun(line, result);
      return result;
    },
    browser: async ({ code }) => {
      const review = gate.review("browser script");
      if (!review.allowed) return { ok: false, output: review.line || "refused" };
      return browser.run(code);
    },
  };
}

/** /selfcheck <manifest.json> [--out <dir>] on Telegram. Returns null for other text. */
export async function selfCheckCommandReply({ text = "", root = ROOT } = {}) {
  const result = await runSelfCheckCommand({ text, root, surface: "telegram" });
  return result ? result.reply : null;
}

/** /pin, /night, /report and /replay on Telegram. Returns null for other text. */
export async function nightCommandReply({ text = "", env = process.env, home = env.HOME || homedir(), now = Date.now(), startNight = null } = {}) {
  const parsed = parseNightCommand(text);
  if (!parsed) return null;
  const cfg = { ...NIGHT_DEFAULTS, ...(env.AVA_NIGHT_OUT ? { out: env.AVA_NIGHT_OUT } : {}) };
  const store = createNightStore({ out: cfg.out, home });
  if (parsed.command === "pin") {
    const queueFile = join(store.root, "queue.md");
    const queue = existsSync(queueFile) ? readFileSync(queueFile, "utf8") : "";
    const out = applyNightCommand({ queue, text, now, wake: cfg.wake });
    if (out.ok) {
      mkdirSync(store.root, { recursive: true });
      writeFileSync(queueFile, out.queue, "utf8");
    }
    return out.reply;
  }
  if (parsed.command === "night") {
    const out = applyNightCommand({ text, now, wake: cfg.wake });
    if (typeof startNight === "function") await startNight();
    return out.reply;
  }
  if (parsed.command === "report") return store.latestReport() || "no night report yet";
  if (parsed.command === "replay") {
    const lines = replayLines(store.latestEvents());
    return lines.length ? lines.join("\n") : "no night events yet";
  }
  return null;
}

export async function runTelegramBot({
  env = process.env,
  transport = null,
  client = null,
  once = false,
  root = ROOT,
  stdout = console.log,
  stderr = console.error,
} = {}) {
  const token = String(env.TELEGRAM_BOT_TOKEN || "").trim();
  if (!token) {
    stderr("ava-telegram-bot: set TELEGRAM_BOT_TOKEN to the @avanteenginebot token");
    return 2;
  }
  const bot = transport || createTelegramBotTransport({ token });
  const fcc = client || loadModel();
  const store = createChatSecretFileStore({ file: chatSecretStorePath(env), root: ROOT });
  const chatSecrets = createChatSecrets({ store });
  const gate = createFullAccessGate({ projectRoot: process.cwd(), enabled: fullAccessFromEnv(env) });
  const browser = createPythonBrowserTool({
    worker: { run: async (code) => runBrowserCode({ code }) },
    secrets: Object.values(store.list()),
  });
  const tools = toolsFor({ gate, browser, secrets: Object.values(store.list()) });
  const complete = async ({ model, messages, system: sys }) => {
    const turns = messages.map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: message.role === "tool" ? `tool result (${message.tool || "tool"}): ${message.text}` : message.text,
    }));
    const result = await fcc.turn({
      prompt: turns[turns.length - 1]?.content || "",
      messages: turns,
      system: sys,
      endpoint: "chat",
      model: model && model !== "default" ? model : null,
      maxTokens: 1500,
      task: "default",
    });
    if (!result.ok) return { ok: false, status: 0, error: result.line || result.code };
    const parsed = parseModelToolCalls(result.text);
    return { ok: true, text: parsed.text, toolCalls: parsed.toolCalls, status: 200 };
  };

  let offset = 0;
  for (;;) {
    const updates = await bot.getUpdates({ offset, timeout: once ? 0 : 25 });
    for (const update of Array.isArray(updates) ? updates : []) {
      offset = Math.max(offset, Number(update.update_id || 0) + 1);
      if (update.callback_query) {
        const reply = handleConfirmCallback({ callbackQuery: update.callback_query, gate });
        await bot.answerCallbackQuery({ callbackQueryId: update.callback_query.id, text: reply.reply });
        if (reply.ok && reply.command) {
          await bot.sendMessage({ chatId: update.callback_query.message?.chat?.id, text: `Confirmed: ${reply.command}`, silent: false });
        }
        continue;
      }
      const message = update.message;
      if (!message) continue;
      const text = message.text === undefined ? "" : String(message.text);
      const selfCheckReply = await selfCheckCommandReply({ text, root: ROOT });
      if (selfCheckReply !== null) {
        await bot.sendMessage({ chatId: message.chat?.id ?? message.chatId, text: chatSecrets.scrub(selfCheckReply), silent: false });
        continue;
      }
      const approvalReply = approvalCommandReply({ text, root: ROOT, day: new Date().toISOString().slice(0, 10) });
      if (approvalReply) {
        await bot.sendMessage({ chatId: message.chat?.id ?? message.chatId, text: chatSecrets.scrub(approvalReply.reply), silent: false });
        continue;
      }
      const lessonReply = lessonCommandReply({
        text,
        root: ROOT,
        secrets: Object.values(store.list()),
      });
      if (lessonReply) {
        await bot.sendMessage({ chatId: message.chat?.id ?? message.chatId, text: chatSecrets.scrub(lessonReply.reply), silent: false });
        continue;
      }
      const rulesReply = rulesCommandReply({
        text,
        root: ROOT,
        secrets: Object.values(store.list()),
      });
      if (rulesReply) {
        await bot.sendMessage({ chatId: message.chat?.id ?? message.chatId, text: chatSecrets.scrub(rulesReply.reply), silent: false });
        continue;
      }
      const nightReply = await nightCommandReply({
        text: message.text === undefined ? "" : String(message.text),
        env,
        startNight: async () => {
          const child = spawn(process.execPath, [join(ROOT, "scripts", "ava-night.mjs"), "run"], { detached: true, stdio: "ignore", env: { ...env } });
          child.unref();
        },
      });
      if (nightReply !== null) {
        await bot.sendMessage({ chatId: message.chat?.id ?? message.chatId, text: nightReply, silent: false });
        continue;
      }
      const feedReply = feedCommandReply({
        text,
        root,
        secrets: Object.values(store.list()),
      });
      if (feedReply) {
        await bot.sendMessage({ chatId: message.chat?.id ?? message.chatId, text: chatSecrets.scrub(feedReply.reply), silent: false });
        continue;
      }
      const result = await handleTelegramMessage({
        message,
        transport: bot,
        complete,
        tools,
        system: telegramSystemPrompt({ root: ROOT, task: text, secrets: Object.values(store.list()) }),
        config: { turnCap: env.AVANTE_TURN_CAP },
        env,
        secrets: Object.values(store.list()),
      });
      if (result.summary) stdout(chatSecrets.scrub(result.summary));
    }
    if (once) return 0;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runTelegramBot({ once: process.argv.includes("--once") })
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(`ava-telegram-bot: ${error?.message || error}`);
      process.exit(1);
    });
}
