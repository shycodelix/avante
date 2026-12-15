#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-shop — find a thing, keep one cart per store, stop at payment.

     node scripts/ava-shop.mjs --find "<what he said>"
     node scripts/ava-shop.mjs --pick <n>
     node scripts/ava-shop.mjs --cart [--store <name>]
     node scripts/ava-shop.mjs --drop <n> [--store <name>]
     node scripts/ava-shop.mjs --address ["<delivery address>"]
     node scripts/ava-shop.mjs --checkout [--store <name>]
     node scripts/ava-shop.mjs --place [--store <name>] [--total "<page total>"]
     node scripts/ava-shop.mjs --check
     node scripts/ava-shop.mjs "/shop <what>" | "/cart" | "/place"

   The store list is `registry/shops.json` (or AVA_SHOPS_CONFIG). Each search
   opens one store at a time through the browser worker. A load failure prints
   one line and stops: there is no retry loop. A card-shaped number in any
   argument is refused before the store is read or written.
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CARD_REFUSAL, MAX_RESULTS, SHOPS_PATH, addressOf, cardShaped, cartState, checkShops, checkoutRequest, dropFromCart,
  formatCarts, formatSearchResults, latestCart, latestSearch, makeProduct, markOrderPlaced, matchOrderRequest,
  pickIntoCart, recordSearch, resolveStore, saveAddress, shopCommand,
} from "../packages/avante-engine-sdk/src/shops.js";
import { siteOf, COMMAND_CAP_MS } from "../packages/avante-engine-sdk/src/browse-session.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.HOME || homedir();
const PORT_FILE = join(HOME, ".avante", "browser.json");
const WORKER = process.env.AVA_SHOP_WORKER || join(ROOT, "scripts", "ava-browse-worker.mjs");
const STORE_FILE = process.env.AVA_SHOPS_STORE || join(ROOT, SHOPS_PATH);
const CONFIG_FILE = process.env.AVA_SHOPS_CONFIG || join(ROOT, "registry", "shops.json");
const CAP_MS = Math.max(100, Number(process.env.AVA_BROWSE_CAP_MS) || COMMAND_CAP_MS);
const WORKER_LOG = join(HOME, ".avante", "browser.log");

const readShop = () => (existsSync(STORE_FILE) ? readFileSync(STORE_FILE, "utf8") : "");
function saveShop(text) {
  mkdirSync(dirname(STORE_FILE), { recursive: true });
  writeFileSync(STORE_FILE, text, "utf8");
}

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
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const tail = existsSync(WORKER_LOG) ? readFileSync(WORKER_LOG, "utf8").trim().split("\n").filter(Boolean).pop() || "" : "";
  throw new Error(`the browser worker ${child.exitCode !== null ? `stopped with code ${child.exitCode}` : "did not start in 30 s"}${tail ? `; its last line: ${tail.slice(0, 200)}` : ""}`);
}

function ask(info, request, timeoutMs = CAP_MS) {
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
      try {
        done(resolve, JSON.parse(buffer.slice(0, at).trim()));
      } catch {
        done(reject, new Error(`the browser sent a line that is not JSON: ${buffer.slice(0, 120)}`));
      }
    });
    socket.on("error", (error) => done(reject, new Error(`the browser worker is not reachable: ${error.code || error.message}`)));
    socket.on("close", () => {
      if (!settled) done(reject, new Error("the browser worker stopped without a reply"));
    });
  });
}

async function send(request) {
  const info = workerAddress() || (await startWorker());
  const answer = await ask(info, request);
  if (!answer.ok) throw new Error(answer.error || "the browser said no");
  return answer;
}

function loadStores() {
  if (!existsSync(CONFIG_FILE)) return { stores: [], error: `no store config at ${CONFIG_FILE}; see docs/ava-shop.md` };
  try {
    const parsed = JSON.parse(readFileSync(CONFIG_FILE, "utf8"));
    return { stores: Array.isArray(parsed.stores) ? parsed.stores : [], error: null };
  } catch (error) {
    return { stores: [], error: `the store config is not JSON: ${error.message}` };
  }
}

async function findViaWorker(query, { storeName = "" } = {}) {
  const { stores, error } = loadStores();
  if (error) return { error };
  if (cardShaped(query)) return { error: CARD_REFUSAL };
  let candidates = stores;
  if (storeName) {
    const found = resolveStore(stores, storeName);
    if (found.error) return { error: found.error };
    candidates = [found.store];
  }
  if (!candidates.length) return { error: "no store is configured; add one to registry/shops.json" };
  let lastStore = "";
  // One forward pass, one store at a time. A load failure stops; nothing retries.
  for (const store of candidates) {
    const name = String(store.name || "").trim() || siteOf(store.search);
    if (!store.search) return { error: `${name} has no search url configured` };
    const url = String(store.search).replaceAll("{query}", encodeURIComponent(query));
    let answer;
    try {
      answer = await send({ op: "shopSearch", url, selectors: store.selectors || {}, store: name, max: MAX_RESULTS });
    } catch (error) {
      return { error: `${name} failed to load: ${error.message}; stopped` };
    }
    let products;
    try {
      products = (answer.products || []).slice(0, MAX_RESULTS).map((product) => makeProduct({ ...product, store: name }));
    } catch (error) {
      return { error: `${name} returned a product that is not text: ${error.message}; stopped` };
    }
    lastStore = name;
    if (products.length) return { products, store: name };
  }
  return { products: [], store: lastStore };
}

function argsOf(argv) {
  const has = (name) => argv.includes(`--${name}`);
  const arg = (name, fallback = "") => {
    const at = argv.indexOf(`--${name}`);
    if (at < 0) return fallback;
    const next = argv[at + 1];
    return next && !next.startsWith("--") ? next : fallback;
  };
  const VALUE = new Set(["find", "pick", "drop", "store", "address", "config", "total"]);
  const free = [];
  for (let i = 0; i < argv.length; i += 1) {
    const part = argv[i];
    if (part.startsWith("--")) {
      if (VALUE.has(part.slice(2))) i += 1;
      continue;
    }
    free.push(part);
  }
  return { has, arg, free };
}

async function placeMatch(match, text, now = Date.now()) {
  const { stores, error } = loadStores();
  if (error) return { ok: false, message: error };
  const found = resolveStore(stores, match.store);
  if (found.error) return { ok: false, message: found.error };
  const store = found.store;
  let answer;
  try {
    answer = await send({ op: "shopPlace", placeUrl: store.checkoutUrl || store.cart || "", placeSelector: store.place || "", store: store.name });
  } catch (error) {
    return { ok: false, message: `${match.store} could not place the order: ${error.message}; stopped` };
  }
  const done = markOrderPlaced(text, match.request, now);
  saveShop(done.text);
  const items = match.request.items.map((item) => `${item.name} (${item.price}${item.currency ? ` ${item.currency}` : ""})`).join(", ");
  return {
    ok: true,
    text: done.text,
    reply: `order placed at ${match.store}: ${items} — total ${match.request.total} (request ${match.request.id})${answer.url ? ` at ${answer.url}` : ""}`,
  };
}

async function main() {
  const argv = process.argv.slice(2);
  // Before any store, any command: a card-shaped number is refused and never written.
  if (cardShaped(argv.join(" "))) {
    console.error(`ava-shop: ${CARD_REFUSAL}`);
    return 2;
  }
  const { has, arg, free } = argsOf(argv);
  const now = Date.now();

  if (has("check")) {
    const text = readShop();
    const problems = checkShops(text);
    if (problems.length) {
      for (const problem of problems) console.error(`ava-shop: ${problem}`);
      return 1;
    }
    const count = text.split("\n").filter(Boolean).length;
    console.log(`ava-shop: ${SHOPS_PATH} is well-formed — ${count} event(s), one cart per store, no card-shaped value`);
    return 0;
  }

  if (has("find")) {
    const query = arg("find");
    if (!query) return fail("usage: ava-shop --find \"<what to buy>\" [--store <name>]");
    const out = await findViaWorker(query, { storeName: arg("store") });
    if (out.error) return fail(out.error);
    if (!out.products.length) {
      console.log(`nothing found for "${query}"; what should I try next?`);
      return 0;
    }
    const recorded = recordSearch(readShop(), { query, store: out.store, products: out.products, now });
    saveShop(recorded.text);
    console.log(`found ${out.products.length} at ${out.store} for "${query}":`);
    for (const line of formatSearchResults(out.products)) console.log(line);
    return 0;
  }

  if (has("pick")) {
    const text = readShop();
    const search = latestSearch(text);
    if (!search || !search.results?.length) return fail("no search result to pick; run --find first");
    const at = Number(arg("pick"));
    if (!Number.isInteger(at) || at < 1 || at > search.results.length) return fail(`say which product to pick, 1 to ${search.results.length}`);
    const product = search.results[at - 1];
    const { stores, error } = loadStores();
    if (error) return fail(error);
    const found = resolveStore(stores, product.store);
    if (found.error) return fail(found.error);
    const store = found.store;
    if (!store.add) return fail(`${store.name} has no add control configured; nothing was put in a cart`);
    let answer;
    try {
      answer = await send({ op: "shopAdd", productUrl: product.url, addSelector: store.add, cartUrl: store.cart || "", selectors: store.selectors || {}, store: store.name });
    } catch (error) {
      return fail(`${store.name} failed to add the item: ${error.message}; stopped`);
    }
    const out = pickIntoCart(text, {
      store: store.name,
      product,
      fees: answer.fees || [],
      total: answer.total ?? null,
      currency: answer.currency || product.currency || "",
      now,
    });
    saveShop(out.text);
    console.log(`picked ${product.name} at ${product.price}${product.currency ? ` ${product.currency}` : ""}; ${out.cart.total ? `cart total ${out.cart.total}` : "cart total not shown yet"} at ${store.name}`);
    return 0;
  }

  if (has("drop")) {
    const text = readShop();
    const requested = arg("store");
    let store = requested;
    if (!store) {
      const carts = cartState(text).filter((cart) => cart.items.length);
      if (!carts.length) return fail("there is no cart to drop from");
      if (carts.length > 1) return fail(`more than one store has a cart (${carts.map((c) => c.store).join(", ")}); name the store with --store`);
      store = carts[0].store;
    }
    try {
      const out = dropFromCart(text, { store, index: arg("drop"), now });
      saveShop(out.text);
      console.log(`dropped ${out.dropped.name} from the cart at ${store}; the old total is void until the page shows one again`);
      return 0;
    } catch (error) {
      return fail(error.message);
    }
  }

  if (has("cart")) {
    console.log(formatCarts(readShop(), { store: arg("store") }));
    return 0;
  }

  if (has("address")) {
    const text = readShop();
    const wanted = arg("address");
    if (!wanted) {
      const saved = addressOf(text);
      console.log(saved ? `delivery address: ${saved}` : "no delivery address saved; say --address \"<address>\" once");
      return 0;
    }
    try {
      const out = saveAddress(text, wanted, now);
      if (out.created) saveShop(out.text);
      console.log(`${out.reason}: ${out.address}`);
      return 0;
    } catch (error) {
      return fail(error.message);
    }
  }

  if (has("checkout")) {
    const text = readShop();
    let storeName = arg("store");
    let cart;
    if (storeName) cart = latestCart(text, storeName);
    else {
      const carts = cartState(text).filter((entry) => entry.items.length);
      if (carts.length > 1) return fail(`more than one store has a cart (${carts.map((c) => c.store).join(", ")}); name the store with --store`);
      if (!carts.length) return fail("there is no cart to check out");
      cart = carts[0];
      storeName = cart.store;
    }
    if (!cart || !cart.items.length) return fail(`there is no cart at ${storeName}`);
    const { stores, error } = loadStores();
    if (error) return fail(error);
    const found = resolveStore(stores, storeName);
    if (found.error) return fail(found.error);
    const store = found.store;
    const address = addressOf(text);
    let answer;
    try {
      answer = await send({
        op: "shopCheckout",
        cartUrl: store.cart || "",
        checkoutSelector: store.checkout || "",
        checkoutUrl: store.checkoutUrl || "",
        address,
        addressSelector: store.addressSelector || "",
        continueSelector: store.continueSelector || "",
        selectors: store.selectors || {},
        store: store.name,
      });
    } catch (err) {
      return fail(`${store.name} failed to reach checkout: ${err.message}; stopped`);
    }
    if (!answer.hasPaymentForm) return fail(`${store.name} did not reach a payment form; stopped, nothing ordered`);
    if (!answer.total) return fail(`${store.name} payment page showed no total; stopped, no order request written`);
    const out = checkoutRequest(text, {
      store: store.name,
      fees: answer.fees || [],
      total: answer.total,
      currency: answer.currency || cart.currency || "",
      address,
      now,
    });
    saveShop(out.text);
    const request = out.request;
    const lines = [`Store: ${request.store}`, "Items:"];
    for (const item of request.items) lines.push(`- ${item.name} — ${item.price}${item.currency ? ` ${item.currency}` : ""}`);
    if (request.fees.length) lines.push(`Fees: ${request.fees.map((fee) => `${fee.label} ${fee.amount}`.trim()).join("; ")}`);
    lines.push(`Total: ${request.total}`);
    lines.push(`Stopped at the payment form. Order request ${request.id} is written; placing needs Andy's yes, then --place.`);
    console.log(lines.join("\n"));
    return 0;
  }

  if (has("place")) {
    const text = readShop();
    const match = matchOrderRequest(text, { store: arg("store"), observedTotal: arg("total") || null });
    if (!match.ok) return fail(`refused: ${match.reason}`);
    const out = await placeMatch(match, text, now);
    if (!out.ok) return fail(out.message);
    console.log(out.reply);
    return 0;
  }

  const said = free.join(" ");
  if (said) {
    const before = readShop();
    const out = await shopCommand(said, {
      text: before,
      now,
      find: async (query) => {
        const found = await findViaWorker(query, {});
        return found;
      },
      place: async (match) => {
        const done = await placeMatch(match, readShop(), now);
        if (!done.ok) throw new Error(done.message);
        return { reply: done.reply, text: done.text };
      },
    });
    if (typeof out.text === "string" && out.text !== before) saveShop(out.text);
    console.log(out.reply);
    if (/^\/place\b/i.test(said) && out.reply.startsWith("cannot place:")) return 1;
    return 0;
  }

  console.error('usage: ava-shop --find "<what>" | --pick <n> | --cart | --drop <n> | --address ["<address>"] | --checkout | --place | --check | "/shop <what>" | "/cart" | "/place"');
  return 2;
}

function fail(message, code = 1) {
  console.error(`ava-shop: ${message}`);
  return code;
}

main().then((code) => process.exit(code)).catch((error) => {
  console.error(`ava-shop: ${error.message}`);
  process.exit(1);
});
