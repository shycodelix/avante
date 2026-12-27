/* ---------------------------------------------------------------------------
   Ava browse — her own headless browser, in her worker process.

   Playwright (Apache-2.0) drives a Chromium that belongs to this process.
   Nothing here depends on a desktop app, a window, or a chat being open:
   Ava can browse at 03:00 with everything shut.

   Every call carries a timeout. The page budget stops a run from wandering.
   Payment, sign-in and destructive pages are read-only: Ava reads them and
   reports, she never acts on them (click/type/eval refuse there).

   The page object is injected (`pageLike`), so a test drives the tool with a
   fake page and CI drives it with real Chromium. The real adapter is
   `createPlaywrightBrowser` in the worker; this module holds the policy.
   --------------------------------------------------------------------------- */

import { ocrImage } from "./ocr.js";
import { withTimeout } from "./p-timeout.js";
import { cutTextAt } from "./text-cut.js";

export const BROWSE_DEFAULT_TIMEOUT_MS = 15000;
export const BROWSE_DEFAULT_PAGE_BUDGET = 25;

// Browser operation budgets must fit the runtime timer before any transport starts.
function checkedTimeout(value) {
  const ms = typeof value === "number" || typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(ms) || ms < 1 || ms > 2147483647) {
    throw new RangeError("browser timeout must be between 1 and 2147483647ms");
  }
  return ms;
}

// The injected page may return a plain value or a promise. Keep an existing
// thenable intact so the timeout adapter can still cancel it when supported.
function timedPageCall(operation, ms, label) {
  try {
    const value = operation();
    return withTimeout(typeof value?.then === "function" ? value : Promise.resolve(value), ms, label);
  } catch (error) {
    return Promise.reject(error);
  }
}

/** URLs that look like payment, sign-in, or destructive actions. Read-only. */
const BLOCKED_ACTION = /\b(checkout|pay|payment|billing|sign[-_]?in|log[-_]?in|login|password|reset|delete|destroy|remove|transfer|wire|purchase|buy)\b/i;

/** Text that looks like a payment/sign-in/destructive page even on a benign URL. */
const BLOCKED_TEXT = /\b(credit card|card number|cvv|expiry|sign in to|log in to|confirm (payment|purchase|deletion)|delete (account|permanently)|pay now|place (your )?order)\b/i;

export function isReadOnlyUrl(url) {
  return BLOCKED_ACTION.test(String(url || ""));
}

export function isReadOnlyPage({ url = "", title = "", text = "" } = {}) {
  if (isReadOnlyUrl(url)) return true;
  return BLOCKED_TEXT.test(cutTextAt(`${title} ${text}`, 4000));
}

/**
 * One browser session over one page.
 *
 * `pageLike` is the small surface the tool needs:
 *   goto(url), title(), text(), links(), click(selector), type(selector, text),
 *   screenshot(path), eval(js)
 * A real Playwright page satisfies it through the adapter in the worker.
 */
export function createBrowseTool({ pageLike, timeoutMs = BROWSE_DEFAULT_TIMEOUT_MS, pageBudget = BROWSE_DEFAULT_PAGE_BUDGET, ocr = ocrImage } = {}) {
  if (!pageLike) throw new Error("browse: a pageLike is required");
  let pagesRead = 0;
  let lastReadOnly = true;
  let lastUrl = "";
  let lastUrlKnown = false;
  let classification = 0;
  let pendingNavigations = 0;
  let navigationRevision = 0;

  // A deadline settles the caller, not necessarily the underlying navigation.
  // Track actual settlement independently; a late navigation invalidates any
  // previous page classification, even when its original call has timed out.
  const navigate = (target, ms) => {
    pendingNavigations += 1;
    const settled = () => {
      pendingNavigations -= 1;
      navigationRevision += 1;
      lastReadOnly = true;
      lastUrlKnown = false;
      return navigationRevision;
    };
    let value;
    try {
      value = pageLike.goto(target);
    } catch (error) {
      settled();
      return Promise.reject(error);
    }
    const tracked = Promise.resolve(value).then(
      () => settled(),
      error => { settled(); throw error; },
    );
    // Preserve existing best-effort cancellation without treating a cancel
    // request as evidence that the underlying operation actually stopped.
    tracked.cancel = () => value?.cancel?.();
    return withTimeout(tracked, ms, `browse open ${target}`);
  };
  const currentClassification = (pending, revision) =>
    pending === classification && pendingNavigations === 0 && revision === navigationRevision;

  const budgetExceeded = () => pagesRead >= pageBudget;
  const classify = (url, urlKnown, title, text) =>
    !urlKnown || typeof title !== "string" || typeof text !== "string" || isReadOnlyPage({ url, title, text });
  const refuse = (verb) => {
    throw new Error(`browse: ${verb} refused on a payment, sign-in or destructive page — read-only there (Ava reads and reports, never acts)`);
  };

  return {
    get pagesRead() { return pagesRead; },
    get readOnly() { return lastReadOnly; },

    async open(url, { timeout = timeoutMs } = {}) {
      const target = String(url || "").trim();
      if (!target) throw new Error("browse open: a url is required");
      if (budgetExceeded()) throw new Error(`browse: page budget of ${pageBudget} reached — stop and report what was read`);
      const ms = checkedTimeout(timeout);
      const pending = ++classification;
      lastReadOnly = true;
      lastUrlKnown = false;
      const revision = await navigate(target, ms);
      pagesRead += 1;
      const actualUrl = pageLike.url ? pageLike.url() : null;
      const urlKnown = typeof actualUrl === "string" && actualUrl.trim().length > 0;
      const resolvedUrl = urlKnown ? actualUrl : target;
      const text = await timedPageCall(() => pageLike.text(), ms, "browse open text").catch(() => null);
      const title = await timedPageCall(() => pageLike.title(), ms, "browse open title").catch(() => null);
      const current = currentClassification(pending, revision);
      if (current) {
        lastUrl = resolvedUrl;
        lastUrlKnown = urlKnown;
        lastReadOnly = classify(resolvedUrl, urlKnown, title, text);
      }
      return { url: resolvedUrl, title: title ?? "", readOnly: !current || lastReadOnly, pagesRead };
    },

    async read({ timeout = timeoutMs } = {}) {
      const ms = checkedTimeout(timeout);
      const pending = ++classification;
      const revision = navigationRevision;
      const startedStable = pendingNavigations === 0;
      lastReadOnly = true;
      const url = lastUrl;
      const urlKnown = lastUrlKnown;
      const [title, text, links] = await Promise.all([
        timedPageCall(() => pageLike.title(), ms, "browse read title"),
        timedPageCall(() => pageLike.text(), ms, "browse read text"),
        timedPageCall(() => pageLike.links(), ms, "browse read links"),
      ]);
      const current = startedStable && currentClassification(pending, revision);
      if (current) lastReadOnly = classify(url, urlKnown, title, text);
      return { url, title, text: cutTextAt(String(text || ""), 20000), links: Array.isArray(links) ? links : [], readOnly: !current || lastReadOnly };
    },

    async click(selector, { timeout = timeoutMs } = {}) {
      if (lastReadOnly) refuse("click");
      if (!selector) throw new Error("browse click: a selector is required");
      const ms = checkedTimeout(timeout);
      await timedPageCall(() => pageLike.click(selector), ms, `browse click ${selector}`);
      return { clicked: selector };
    },

    async type(selector, text, { timeout = timeoutMs } = {}) {
      if (lastReadOnly) refuse("type");
      if (!selector) throw new Error("browse type: a selector is required");
      const ms = checkedTimeout(timeout);
      await timedPageCall(() => pageLike.type(selector, String(text ?? "")), ms, `browse type ${selector}`);
      return { typed: selector };
    },

    async screenshot(path, { timeout = timeoutMs } = {}) {
      if (!path) throw new Error("browse screenshot: a path is required");
      const ms = checkedTimeout(timeout);
      await timedPageCall(() => pageLike.screenshot(path), ms, "browse screenshot");
      return { file: path };
    },

    /** Local OCR of a saved screenshot or image artifact; no network, no resize. */
    async ocr(path, opts = {}) {
      if (!path) throw new Error("browse ocr: a path is required");
      const ms = checkedTimeout(timeoutMs);
      const answer = await withTimeout(Promise.resolve(ocr({ ...opts, path })), ms, "browse ocr");
      if (!answer.ok) return { file: path, ok: false, line: answer.line };
      return { file: path, ok: true, text: answer.text };
    },

    /** Read-only page state. `js` runs in the page; mutations are refused by policy text. */
    async eval(js, { timeout = timeoutMs } = {}) {
      if (lastReadOnly) refuse("eval");
      const code = String(js || "");
      if (/\.(click|submit|remove|delete)\s*\(|innerHTML\s*=|document\.write|location\s*=/.test(code)) {
        throw new Error("browse eval is read-only page state: no clicks, submits, writes or navigation");
      }
      if (!code.trim()) throw new Error("browse eval: js is required");
      const ms = checkedTimeout(timeout);
      const value = await timedPageCall(() => pageLike.eval(code), ms, "browse eval");
      return { value };
    },
  };
}

/** The absorb half: what a read page taught, as one knowledge note. */
export function knowledgeNote({ url = "", title = "", text = "", read = null, date = "" } = {}) {
  const source = String(url || read?.url || "");
  if (!source) throw new Error("knowledgeNote: a source url is required");
  const body = cutTextAt(String(text || read?.text || "").replace(/\s+/g, " ").trim(), 4000);
  return {
    kind: "knowledge-note",
    source,
    title: String(title || read?.title || ""),
    date: String(date || new Date().toISOString().slice(0, 10)),
    text: body,
    readOnly: Boolean(read?.readOnly),
  };
}
