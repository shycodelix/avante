#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-browse-proof — Part H, end to end, headless.

   Ava is woken by a schedule (this run stands in for the cron trigger; the
   workflow that calls it is ava-browse.yml on a schedule). She opens a real
   site in her own Chromium, reads it, saves what she read into her knowledge
   files with source + date, tries one planted raw-internal import and one
   planted duplicate package against the consumer gate (Part C proof rides
   here too), and posts a two-line summary to Telegram when a token is wired.

   No window, no chat, no desktop app: this process is the whole surface.
   Playwright is free and open source (Apache-2.0); see THIRD_PARTY_NOTICES.md.
   --------------------------------------------------------------------------- */

import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createBrowseTool, knowledgeNote } from "../packages/avante-engine-sdk/src/ava-browse.js";
import { cutTextAt } from "../packages/avante-engine-sdk/src/text-cut.js";
import { assertConsumerImports, publicEntries } from "./consumer-import-gate.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)); // scripts/
const ROOT = join(HERE, "..");
const KNOWLEDGE = join(ROOT, "knowledge");
const TARGET = process.env.BROWSE_TARGET || "https://example.com";
const lines = [];
const say = (line) => { lines.push(line); console.log(line); };

async function playwrightPage() {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  return {
    browser,
    pageLike: {
      goto: (url) => page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 }),
      title: () => page.title(),
      text: () => page.evaluate(() => document.body?.innerText || ""),
      links: () => page.evaluate(() => [...document.querySelectorAll("a[href]")].slice(0, 20).map((a) => ({ text: a.textContent.trim().slice(0, 80), href: a.href }))),
      click: (selector) => page.click(selector, { timeout: 10000 }),
      type: async (selector, text) => { await page.fill(selector, text, { timeout: 10000 }); },
      screenshot: (path) => page.screenshot({ path, timeout: 30000 }),
      eval: (js) => page.evaluate(js),
      url: () => page.url(),
    },
  };
}

/**
 * Save what was read as a knowledge note: source, date and the text.
 *
 * The scheduled run and the test call this same function, so a write path
 * that works in one works in the other. The run 49069310264 failure was a
 * callback-form `fs.mkdir` awaited with no callback, and no log line named it.
 */
export function saveNote({ read, dir = KNOWLEDGE, date = new Date().toISOString().slice(0, 10) }) {
  const note = knowledgeNote({ read, date });
  mkdirSync(dir, { recursive: true });
  const slug = new URL(note.source).hostname.replace(/[^a-z0-9]+/gi, "-");
  const file = join(dir, `${slug}.md`);
  writeFileSync(file, `# ${note.title || note.source}\n\n- Source: ${note.source}\n- Read: ${note.date}\n\n${cutTextAt(note.text, 2000)}\n`);
  return { note, slug, file };
}

async function main() {
const started = Date.now();
say(`ava-browse: woken by schedule, target ${TARGET}`);

const { browser, pageLike } = await playwrightPage();
try {
  const tool = createBrowseTool({ pageLike });
  const opened = await tool.open(TARGET);
  say(`ava-browse: opened ${opened.url} — "${opened.title}" (read-only: ${opened.readOnly})`);
  const read = await tool.read();
  say(`ava-browse: read ${read.text.length} chars, ${read.links.length} links`);

  const saved = saveNote({ read });
  say(`ava-browse: knowledge saved — knowledge/${saved.slug}.md (${existsSync(saved.file) ? "exists" : "MISSING"})`);

  const shot = join(KNOWLEDGE, `${saved.slug}.png`);
  await tool.screenshot(shot);
  say(`ava-browse: screenshot saved — knowledge/${saved.slug}.png`);
} finally {
  await browser.close();
}

// Part C proof: the consumer gate must fail on a planted raw-internal import
// and on a planted duplicate package, then pass clean. Plants are removed.
// The gate needs the package manifests to know which subpaths are public:
// without `entries` both plants slipped through (run 49135212327 printed
// "gate PASSED (bad)"), because an unknown scope looked like an unknown
// package rather than a deep path past a known one.
const ENTRIES = publicEntries(ROOT);
const plants = assertConsumerImports([
  { file: "planted-raw.ts", source: `import { thing } from "@avante/engine-sdk/src/policy.js";` },
], { entries: ENTRIES, root: ROOT, label: "planted raw-internal" });
say(`ava-browse: planted raw-internal import — gate ${plants.rawInternal ? "FAILED as planted (good)" : "PASSED (bad)"}`);
const dup = assertConsumerImports([
  { file: "a.ts", source: `import x from "@shy/avante-engine-sdk";` },
  { file: "b.ts", source: `import y from "@avante/engine-sdk";` },
], { entries: ENTRIES, root: ROOT, label: "planted duplicate" });
say(`ava-browse: planted duplicate package — gate ${dup.duplicate ? "FAILED as planted (good)" : "PASSED (bad)"}`);

const summary = `ava browsed ${TARGET} headless in ${((Date.now() - started) / 1000).toFixed(1)}s and saved a knowledge note. plants caught: raw-internal=${plants.rawInternal} duplicate=${dup.duplicate}.`;
const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
const chatId = (process.env.AVA_TELEGRAM_CHAT_ID || process.env.TELEGRAM_ALLOWED_CHAT_IDS || "").split(",")[0].trim();
if (token && chatId) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: summary }),
  });
  say(`ava-browse: telegram ${res.ok ? "posted" : `failed HTTP ${res.status}`}`);
} else {
  say("ava-browse: telegram not wired (TELEGRAM_BOT_TOKEN / AVA_TELEGRAM_CHAT_ID unset) — summary stays in the log");
}

const ok = plants.rawInternal && dup.duplicate;
say(`ava-browse: ${ok ? "ok" : "FAILED"} — ${lines.length} lines`);
return ok;
}

const invoked = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invoked) process.exit((await main()) ? 0 : 1);
