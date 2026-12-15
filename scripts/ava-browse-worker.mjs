#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-browse-worker — the browser, in its own process.

   It owns one Chromium with a persistent profile at `~/.avante/browser`, so a
   cookie set today is read tomorrow. It listens on 127.0.0.1 for newline-delimited
   JSON, one request a line, one reply a line:

     {"op":"open","url":"https://example.com"}
     {"op":"snapshot"}
     {"op":"click","selector":"a.more"}
     {"op":"type","selector":"#q","text":"hello"}
     {"op":"shot","path":"/tmp/p.png"}
     {"op":"authCheck"}
     {"op":"close"}

   Each reply is `{"ok":true,...}` or `{"ok":false,"error":"…"}`. Nothing about a
   page is held by the parent: the page lives here, and it keeps living when the
   app, the chat or the CLI that started it is gone.

   A page with a password field is a page Ava does not type in. `type` refuses
   there and says why; the record of the sign-in is the parent's job.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

import { COMMAND_CAP_MS, PROFILE_REL, WORKER_REL, profileDir, siteOf } from "../packages/avante-engine-sdk/src/browse-session.js";
import { cardInText, clickNeedsYes, screenText } from "../packages/avante-engine-sdk/src/safety.js";

const HOME = process.env.HOME || homedir();
const PROFILE = profileDir(HOME);
const PORT_FILE = join(HOME, WORKER_REL);
const CAP = Math.max(5000, Number(process.env.AVA_BROWSE_CAP_MS) || COMMAND_CAP_MS);

mkdirSync(PROFILE, { recursive: true });
mkdirSync(join(HOME, ".avante"), { recursive: true });

/** Playwright, from the repo or from a prefix a run installed it in. */
async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch (error) {
    const extra = process.env.AVA_PLAYWRIGHT_PATH;
    if (extra) {
      const mod = join(extra, "node_modules", "playwright", "index.mjs");
      if (existsSync(mod)) return import(mod);
    }
    throw new Error(`playwright is not installed (${error.code || error.message}); run npm install --no-save playwright and npx playwright install chromium`);
  }
}

/**
 * A browser that cannot start says so in one line and exits.
 *
 * The uncaught form printed a stack whose last line was `Node.js v24.22.1`, so
 * the parent could not name the reason. This is the line the parent reports.
 */
async function launch() {
  const loaded = await loadPlaywright().catch((error) => {
    console.log(`ava-browse-worker: no Playwright: ${String(error.message || error).split("\n")[0].slice(0, 200)}`);
    process.exit(3);
  });
  const { chromium } = loaded;
  try {
    const context = await chromium.launchPersistentContext(PROFILE, {
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
      viewport: { width: 1280, height: 900 },
    });
    return context;
  } catch (error) {
    const first = String(error.message || error).split("\n").find((line) => line.trim()) || "unknown error";
    const detail = (error.log || []).map(String).find((line) => /error while loading|No such file|not found/i.test(line)) || "";
    console.log(`ava-browse-worker: cannot start Chromium: ${first.slice(0, 160)}${detail ? ` (${detail.slice(0, 160)})` : ""}`);
    process.exit(3);
  }
}

const context = await launch();
const page = context.pages()[0] || (await context.newPage());
page.setDefaultTimeout(20000);

/** What the page shows: a sign-in, a code, a captcha, or nothing. */
async function pageState() {
  const has = async (selector) => {
    try {
      return (await page.locator(selector).count()) > 0;
    } catch {
      return false;
    }
  };
  const [hasPassword, hasOtp, hasCaptcha, title] = await Promise.all([
    has("input[type=password]"),
    has("input[autocomplete=one-time-code]"),
    has("iframe[src*=recaptcha], iframe[src*=hcaptcha], .g-recaptcha, .h-captcha"),
    page.title().catch(() => ""),
  ]);
  return { url: page.url(), title, hasPassword, hasOtp, hasCaptcha };
}

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

/** Read the shop selectors from a store config: every price stays page text. */
async function extractProducts(selectors = {}, store = "", max = 8) {
  return await page.evaluate(({ selectors: sel, store: storeName, max: limit }) => {
    const text = (el) => (el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : "");
    const pick = (root, selector) => (selector ? root.querySelector(selector) : null);
    const rows = sel.item ? [...document.querySelectorAll(sel.item)].slice(0, limit) : [];
    return rows.map((row) => {
      const nameEl = pick(row, sel.name);
      const priceEl = pick(row, sel.price);
      const linkEl = sel.link ? pick(row, sel.link) : row.querySelector("a[href]");
      const url = linkEl ? linkEl.href || linkEl.getAttribute("href") || "" : "";
      const currency = (priceEl && priceEl.getAttribute("data-currency")) || row.getAttribute("data-currency") || sel.currency || "";
      return { name: text(nameEl), price: text(priceEl), currency, url, store: storeName };
    }).filter((product) => product.name && product.price);
  }, { selectors, store, max });
}

async function extractCart(selectors = {}, store = "") {
  return await page.evaluate(({ selectors: sel, store: storeName }) => {
    const text = (el) => (el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : "");
    const feeConfig = sel.fees && typeof sel.fees === "object" ? sel.fees : null;
    const feeRows = feeConfig?.row ? [...document.querySelectorAll(feeConfig.row)] : [];
    const fees = feeRows.map((row) => ({
      label: text(feeConfig.label ? row.querySelector(feeConfig.label) : row),
      amount: text(feeConfig.amount ? row.querySelector(feeConfig.amount) : row),
    })).filter((fee) => fee.label || fee.amount);
    const totalEl = sel.total ? document.querySelector(sel.total) : null;
    const total = text(totalEl);
    const currency = (totalEl && totalEl.getAttribute("data-currency")) || sel.currency || "";
    const body = document.body?.innerText || "";
    const hasPaymentForm = Boolean(
      document.querySelector('input[autocomplete="cc-number"], input[name*="card" i], input[id*="card" i], input[name*="cvv" i], input[name*="cvc" i]') ||
      /\b(payment|credit card|card number)\b/i.test(body),
    );
    return { fees, total: total || null, currency, hasPaymentForm, url: location.href, title: document.title || "", store: storeName };
  }, { selectors, store });
}

async function pageAskAuth() {
  const state = await pageState();
  if (state.hasPassword || state.hasOtp || state.hasCaptcha) {
    const error = new Error("this store asks for a sign-in; stopped");
    error.code = "needs-auth";
    throw error;
  }
  return state;
}

const ops = {
  async open({ url }) {
    if (!url) throw new Error("open needs a url");
    await page.goto(String(url), { waitUntil: "domcontentloaded", timeout: CAP });
    const state = await pageState();
    const heading = await page.evaluate(() => document.querySelector("h1")?.innerText?.trim() || "").catch(() => "");
    return { ...state, heading, site: siteOf(state.url) };
  },
  async snapshot() {
    const state = await pageState();
    const text = await page.evaluate(() => document.body?.innerText || "").catch(() => "");
    const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].slice(0, 40).map((a) => ({ text: a.textContent.trim().slice(0, 80), href: a.href }))).catch(() => []);
    const screened = screenText({ title: state.title, text: String(text).slice(0, 20000), links });
    return { ...state, text: String(text).slice(0, 20000), links, untrusted: true, injection: screened.injection, notices: screened.notices };
  },
  async click({ selector, approved = false }) {
    if (!selector) throw new Error("click needs a selector");
    const label = await page.evaluate((sel) => {
      try { return String(document.querySelector(sel)?.innerText || "").slice(0, 120); } catch { return ""; }
    }, String(selector)).catch(() => "");
    const outward = clickNeedsYes({ selector: String(selector), label });
    if (outward.needsYes && !approved) {
      const error = new Error(`needs your yes before clicking "${label || selector}" — that can act outward (${outward.term}); run --click "${selector}" --approved to confirm`);
      error.code = "needs_yes";
      throw error;
    }
    await page.click(String(selector), { timeout: CAP });
    return await pageState();
  },
  async type({ selector, text }) {
    if (!selector) throw new Error("type needs a selector");
    const card = cardInText(text);
    if (card.refused) throw new Error(card.message);
    const state = await pageState();
    // The gate: a password field on the page, or a selector that is one.
    if (state.hasPassword || /password|passwd|passcode|otp|one-time|token/i.test(String(selector))) {
      const error = new Error("refused: this page asks for a password or a code, so Ava does not type here; the person signs in");
      error.code = "needs-auth";
      throw error;
    }
    await page.fill(String(selector), String(text ?? ""), { timeout: CAP });
    return await pageState();
  },
  async shot({ path }) {
    if (!path) throw new Error("shot needs a path");
    mkdirSync(join(path, ".."), { recursive: true });
    await page.screenshot({ path: String(path), timeout: CAP, fullPage: false });
    return { file: String(path) };
  },
  async authCheck() {
    return await pageState();
  },
  async shopSearch({ url, selectors, store = "", max = 8 }) {
    if (!url) throw new Error("shopSearch needs a url");
    await page.goto(String(url), { waitUntil: "domcontentloaded", timeout: CAP });
    const state = await pageAskAuth();
    const products = await extractProducts(selectors || {}, store, Math.min(8, Number(max) || 8));
    return { ...state, products };
  },
  async shopAdd({ productUrl, addSelector, cartUrl, selectors, store = "" }) {
    if (!productUrl) throw new Error("shopAdd needs a product url");
    if (!addSelector) throw new Error("this store has no add control configured");
    await page.goto(String(productUrl), { waitUntil: "domcontentloaded", timeout: CAP });
    await pageAskAuth();
    await page.click(String(addSelector), { timeout: CAP });
    if (cartUrl) await page.goto(String(cartUrl), { waitUntil: "domcontentloaded", timeout: CAP });
    await pageAskAuth();
    return await extractCart(selectors || {}, store);
  },
  async shopCheckout({ cartUrl, checkoutSelector, checkoutUrl, address, addressSelector, continueSelector, selectors, store = "" }) {
    if (cartUrl) await page.goto(String(cartUrl), { waitUntil: "domcontentloaded", timeout: CAP });
    await pageAskAuth();
    if (checkoutSelector) {
      await page.click(String(checkoutSelector), { timeout: CAP });
      await page.waitForLoadState("domcontentloaded", { timeout: CAP }).catch(() => {});
    }
    if (checkoutUrl) await page.goto(String(checkoutUrl), { waitUntil: "domcontentloaded", timeout: CAP });
    await pageAskAuth();
    if (address && addressSelector) await page.fill(String(addressSelector), String(address), { timeout: CAP });
    if (continueSelector) {
      await page.click(String(continueSelector), { timeout: CAP });
      await page.waitForLoadState("domcontentloaded", { timeout: CAP }).catch(() => {});
    }
    await pageAskAuth();
    return await extractCart(selectors || {}, store);
  },
  async shopPlace({ placeUrl, placeSelector }) {
    if (!placeSelector) throw new Error("this store has no place control configured");
    if (placeUrl) await page.goto(String(placeUrl), { waitUntil: "domcontentloaded", timeout: CAP });
    await pageAskAuth();
    await page.click(String(placeSelector), { timeout: CAP });
    await page.waitForLoadState("domcontentloaded", { timeout: CAP }).catch(() => {});
    return { url: page.url(), title: await page.title().catch(() => "") };
  },
  async close() {
    await context.close();
    return { closed: true };
  },
};

let closing = false;
const server = createServer((socket) => {
  let buffer = "";
  socket.setEncoding("utf8");
  socket.on("data", async (chunk) => {
    buffer += chunk;
    let at;
    while ((at = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, at);
      buffer = buffer.slice(at + 1);
      if (!line.trim()) continue;
      let request;
      try {
        request = JSON.parse(line);
      } catch {
        socket.write(`${JSON.stringify({ ok: false, error: "a request is not JSON" })}\n`);
        continue;
      }
      const run = ops[request.op];
      if (!run) {
        socket.write(`${JSON.stringify({ ok: false, error: `no op ${request.op}` })}\n`);
        continue;
      }
      try {
        const result = await run(request);
        socket.write(`${JSON.stringify({ ok: true, ...result })}\n`);
        if (request.op === "close") {
          closing = true;
          server.close();
          setTimeout(() => process.exit(0), 50);
        }
      } catch (error) {
        socket.write(`${JSON.stringify({ ok: false, error: String(error.message || error), code: error.code || "" })}\n`);
      }
    }
  });
  socket.on("error", () => {});
});

server.listen(0, "127.0.0.1", () => {
  const { port } = server.address();
  writeFileSync(PORT_FILE, `${JSON.stringify({ pid: process.pid, port, profile: PROFILE, started: new Date().toISOString() })}\n`);
  console.log(`ava-browse-worker: listening on 127.0.0.1:${port}, profile ${PROFILE}`);
});

process.on("SIGTERM", () => {
  closing = true;
  context.close().finally(() => process.exit(0));
});
process.on("exit", () => {
  try {
    if (!closing) writeFileSync(PORT_FILE, "");
  } catch {
    /* the file is a hint, not the truth */
  }
});
