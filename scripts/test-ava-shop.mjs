#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-shop — Part 8: shopping, with paying left to Andy.

   Prices stay text, one cart is one store, the address is stored once, a card
   is refused before anything is written, and --place refuses unless an exact
   order-request matches the cart and total. The browser is a stub here; the
   real worker uses the same newline-delimited protocol.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CARD_REFUSAL, MAX_RESULTS, SHOPS_PATH, addressOf, cardShaped, cartState, checkShops, checkoutRequest, dropFromCart,
  formatCarts, formatSearchResults, latestCart, latestSearch, makeProduct, markOrderPlaced, matchOrderRequest,
  pickIntoCart, recordSearch, renderShopEvent, saveAddress, shopCommand, shopState,
} from "../packages/avante-engine-sdk/src/shops.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-shop.mjs");
const CARD = "4111 1111 1111 1111";

const product = (name, price, store = "shop.example", url = `https://shop.example/p/${encodeURIComponent(name)}`) => ({
  name, price, currency: "USD", url, store,
});

test("a product price stays the text the page showed, and a numeric price is refused", () => {
  assert.equal(cardShaped(CARD), true, "a spaced card number is card-shaped");
  assert.equal(cardShaped("4111111111111111"), true, "a bare card number is card-shaped");
  assert.equal(cardShaped("$12.00"), false, "a price is not a card");
  assert.equal(cardShaped("or-000001"), false, "an order id is not a card");
  assert.throws(() => makeProduct({ ...product("Milk", "$3.50"), price: 3.5 }), /must be text/);
  const recorded = recordSearch("", { query: "milk", store: "shop.example", products: [product("Milk", "$3.50")], now: 1 });
  const stored = JSON.parse(recorded.text.trim());
  assert.equal(stored.results[0].price, "$3.50");
  assert.equal(typeof stored.results[0].price, "string");
  assert.equal(stored.results[0].currency, "USD");
  assert.equal(stored.results[0].store, "shop.example");
  assert.equal(stored.results[0].url, "https://shop.example/p/Milk");
});

test("a search keeps at most eight results", () => {
  const many = Array.from({ length: 12 }, (_, i) => product(`Item ${i + 1}`, `$${i + 1}.00`));
  const recorded = recordSearch("", { query: "item", store: "shop.example", products: many, now: 1 });
  const stored = JSON.parse(recorded.text.trim());
  assert.equal(stored.results.length, MAX_RESULTS);
  assert.equal(MAX_RESULTS, 8);
  const lines = formatSearchResults(many);
  assert.equal(lines.length, 8);
  assert.match(lines[0], /^1\. Item 1 — \$1\.00 USD — store: shop\.example — https:\/\/shop\.example\/p\/Item%201$/);
});

test("a cart is one store; two stores keep two carts and never mix items", () => {
  let text = "";
  text = pickIntoCart(text, { store: "shop.example", product: product("Milk", "$3.50"), now: 1 }).text;
  text = pickIntoCart(text, { store: "other.example", product: product("Bread", "$2.25", "other.example"), now: 2 }).text;
  const carts = cartState(text);
  assert.equal(carts.length, 2, "one cart per store");
  assert.deepEqual(carts.find((cart) => cart.store === "shop.example").items.map((item) => item.name), ["Milk"]);
  assert.deepEqual(carts.find((cart) => cart.store === "other.example").items.map((item) => item.name), ["Bread"]);
  assert.throws(
    () => pickIntoCart(text, { store: "shop.example", product: product("Bread", "$2.25", "other.example"), now: 3 }),
    /one cart is one store/,
  );
});

test("cart formatting shows prices, fees only when shown, and total only when the page showed one", () => {
  let text = pickIntoCart("", { store: "shop.example", product: product("Milk", "$3.50"), now: 1 }).text;
  const before = formatCarts(text);
  assert.match(before, /- Milk — \$3\.50 USD/);
  assert.match(before, /Fees: not shown on the page/);
  assert.match(before, /Total: not shown on the page/);
  assert.doesNotMatch(before, /\$3\.50.*Total: \$3\.50/);
  const checked = checkoutRequest(text, {
    store: "shop.example",
    fees: [{ label: "Shipping", amount: "$2.00" }],
    total: "$5.50",
    currency: "USD",
    now: 2,
  });
  const after = formatCarts(checked.text);
  assert.match(after, /Fees: Shipping \$2\.00/);
  assert.match(after, /Total: \$5\.50 \(as shown on the page\)/);
  assert.equal(checked.request.total, "$5.50");
  assert.equal(typeof checked.request.total, "string");
});

test("drop removes one item and makes the old total no longer shown", () => {
  let text = pickIntoCart("", { store: "shop.example", product: product("Milk", "$3.50"), now: 1 }).text;
  text = pickIntoCart(text, { store: "shop.example", product: product("Eggs", "$4.00"), now: 2 }).text;
  text = checkoutRequest(text, { store: "shop.example", total: "$7.50", currency: "USD", now: 3 }).text;
  const out = dropFromCart(text, { store: "shop.example", index: 1, now: 4 });
  assert.equal(out.dropped.name, "Milk");
  assert.deepEqual(out.cart.items.map((item) => item.name), ["Eggs"]);
  assert.equal(out.cart.total, null, "a changed cart has no shown total");
  assert.match(formatCarts(out.text), /Total: not shown on the page/);
  assert.ok(out.text.startsWith(text), "drop appends; it never rewrites the store");
});

test("the delivery address is stored the first time and reused, never asked for twice", () => {
  const first = saveAddress("", "12 Mabini St, Manila", 1);
  assert.equal(first.created, true);
  assert.equal(first.address, "12 Mabini St, Manila");
  const second = saveAddress(first.text, "99 Another Rd", 2);
  assert.equal(second.created, false);
  assert.equal(second.address, "12 Mabini St, Manila");
  assert.equal(second.text, first.text, "no new state on reuse");
  assert.equal(addressOf(first.text), "12 Mabini St, Manila");
  assert.equal(first.text.split("\n").filter(Boolean).length, 1);
});

test("a card-shaped number is refused in every shape and never reaches the store", () => {
  for (const value of [CARD, "4111111111111111", "5555 5555 5555 4444"]) {
    assert.throws(() => saveAddress("", value, 1), /card number/);
    assert.throws(() => recordSearch("", { query: value, store: "shop.example", products: [], now: 1 }), /card number/);
    assert.throws(() => renderShopEvent({ kind: "pick", store: "shop.example", product: product(value, "$1.00"), at: 1 }), /card number/);
  }
  assert.match(CARD_REFUSAL, /never asks for or stores a card/);
});

test("--place refuses with no matching request, and a total moved by one cent voids the yes", () => {
  let text = pickIntoCart("", { store: "shop.example", product: product("Milk", "$3.50"), total: "$5.50", currency: "USD", now: 1 }).text;
  const noRequest = matchOrderRequest(text, { store: "shop.example" });
  assert.equal(noRequest.ok, false);
  assert.match(noRequest.reason, /no order-request matches/);

  const checked = checkoutRequest(text, { store: "shop.example", total: "$5.50", currency: "USD", now: 2 });
  text = checked.text;
  const exact = matchOrderRequest(text, { store: "shop.example" });
  assert.equal(exact.ok, true);
  assert.equal(exact.request.id, "or-000001");

  const oneCent = matchOrderRequest(text, { store: "shop.example", observedTotal: "$5.51" });
  assert.equal(oneCent.ok, false);
  assert.match(oneCent.reason, /total moved from \$5\.50 to \$5\.51; the yes is void/);

  // The cart itself moved by one cent after checkout: same refusal without an override.
  const movedCart = JSON.parse(JSON.stringify(checked.request));
  movedCart.kind = "cart";
  movedCart.total = "$5.51";
  const movedText = `${text}${JSON.stringify(movedCart)}\n`;
  const moved = matchOrderRequest(movedText, { store: "shop.example" });
  assert.equal(moved.ok, false);
  assert.match(moved.reason, /total changed|total moved/);

  const placed = markOrderPlaced(text, exact.request, 3);
  assert.equal(placed.text.startsWith(text), true, "placing appends a copy, never rewrites the request");
  assert.equal(matchOrderRequest(placed.text, { store: "shop.example" }).ok, false, "a placed request cannot be placed twice");
});

test("--check catches malformed lines, card numbers and a numeric total", () => {
  const clean = pickIntoCart("", { store: "shop.example", product: product("Milk", "$3.50"), now: 1 }).text;
  assert.deepEqual(checkShops(clean), []);
  assert.match(checkShops(`${clean}not json\n`)[0], /not JSON/);
  assert.match(checkShops(`${clean}${JSON.stringify({ kind: "address", address: CARD, at: 2 })}\n`)[0], /card-shaped/);
  const numeric = `${JSON.stringify({ kind: "cart", store: "shop.example", items: [product("Milk", "$3.50")], fees: [], total: 5.5, currency: "USD", at: 2 })}\n`;
  assert.match(checkShops(numeric)[0], /must be text/);
  assert.match(checkShops(`${clean}${JSON.stringify({ kind: "nope" })}\n`)[0], /unknown kind|kind is/);
});

test("the text commands /shop, /cart and /place answer from the store", async () => {
  let text = "";
  const found = await shopCommand("/shop milk", {
    text,
    find: async () => ({ products: [product("Milk", "$3.50")], store: "shop.example" }),
  });
  assert.match(found.reply, /1\. Milk — \$3\.50 USD — store: shop\.example/);
  text = found.text;
  assert.equal(latestSearch(text).query, "milk");
  const none = await shopCommand("/shop unicorn", { text, find: async () => ({ products: [], store: "shop.example" }) });
  assert.equal(none.reply, 'nothing found for "unicorn"; what should I try next?');
  const cart = await shopCommand("/cart", { text });
  assert.match(cart.reply, /the cart is empty/);
  const no = await shopCommand("/place", { text });
  assert.match(no.reply, /cannot place: there is no cart to place/);
  const picked = pickIntoCart(text, { store: "shop.example", product: product("Milk", "$3.50"), now: 1 });
  text = checkoutRequest(picked.text, { store: "shop.example", total: "$3.50", currency: "USD", now: 2 }).text;
  const yes = await shopCommand("/place", { text });
  assert.match(yes.reply, /order request or-000001 matches this cart and total/);
  const done = await shopCommand("/place", { text, place: async () => ({ reply: "order placed", text }) });
  assert.equal(done.reply, "order placed");
});

test("shopping commands are append-only: each write keeps the old text byte for byte", () => {
  const steps = [];
  let text = "";
  steps.push((text = recordSearch(text, { query: "milk", store: "shop.example", products: [product("Milk", "$3.50")], now: 1 }).text));
  steps.push((text = pickIntoCart(text, { store: "shop.example", product: product("Milk", "$3.50"), now: 2 }).text));
  steps.push((text = saveAddress(text, "12 Mabini St", 3).text));
  steps.push((text = checkoutRequest(text, { store: "shop.example", total: "$5.50", currency: "USD", now: 4 }).text));
  for (let i = 1; i < steps.length; i += 1) assert.ok(steps[i].startsWith(steps[i - 1]), `step ${i} rewrote earlier bytes`);
  assert.equal(steps.at(-1).split("\n").filter(Boolean).length, 6, "search, pick, cart, address, cart snapshot, order-request");
});

/* ---------------------------------------------------------- the CLI + stub --- */

function stubWorker(dir, { mode = "ok", products, checkoutTotal = "$5.50", cartTotal = "$5.50" } = {}) {
  const file = join(dir, `stub-shop-${mode}.mjs`);
  const log = join(dir, `stub-shop-${mode}.log`);
  const state = { mode, products: products || [product("Milk", "$3.50")], checkoutTotal, cartTotal, log };
  writeFileSync(file, `
    import { createServer } from "node:net";
    import { appendFileSync, writeFileSync } from "node:fs";
    import { join } from "node:path";
    const HOME = process.env.HOME;
    const state = ${JSON.stringify(state)};
    const log = (entry) => appendFileSync(state.log, JSON.stringify(entry) + "\\n");
    const server = createServer((socket) => {
      let buffer = "";
      socket.on("data", (chunk) => {
        buffer += chunk;
        const at = buffer.indexOf("\\n");
        if (at < 0) return;
        let request;
        try { request = JSON.parse(buffer.slice(0, at)); } catch { socket.write(JSON.stringify({ ok: false, error: "bad json" }) + "\\n"); return; }
        const reply = (body) => socket.write(JSON.stringify(body) + "\\n");
        log({ op: request.op, url: request.url || request.productUrl || request.cartUrl || "", address: request.address || "" });
        if (state.mode === "fail" && request.op === "shopSearch") return reply({ ok: false, error: "connection refused" });
        if (state.mode === "empty" && request.op === "shopSearch") return reply({ ok: true, products: [] });
        if (request.op === "shopSearch") return reply({ ok: true, products: state.products, url: request.url, title: "Shop" });
        if (request.op === "shopAdd") return reply({ ok: true, fees: [{ label: "Shipping", amount: "$2.00" }], total: state.cartTotal, currency: "USD", hasPaymentForm: false, url: request.cartUrl || "" });
        if (request.op === "shopCheckout") return reply({ ok: true, fees: [{ label: "Shipping", amount: "$2.00" }], total: state.checkoutTotal, currency: "USD", hasPaymentForm: true, url: "https://shop.example/payment" });
        if (request.op === "shopPlace") return reply({ ok: true, url: "https://shop.example/confirmed", title: "Confirmed" });
        return reply({ ok: false, error: "no op " + request.op });
      });
    });
    server.listen(0, "127.0.0.1", () => {
      writeFileSync(join(HOME, ".avante", "browser.json"), JSON.stringify({ pid: process.pid, port: server.address().port }) + "\\n");
    });
  `);
  return { worker: file, log };
}

function config(dir, stores) {
  const file = join(dir, "shops.json");
  writeFileSync(file, JSON.stringify({ stores }));
  return file;
}

function storeConfig(name = "shop.example", search = "https://shop.example/search?q={query}") {
  return {
    name,
    search,
    cart: "https://shop.example/cart",
    add: "button.add",
    checkout: "button.checkout",
    checkoutUrl: "https://shop.example/checkout",
    addressSelector: "#address",
    continueSelector: "button.continue",
    place: "button.place",
    selectors: {
      item: ".product", name: ".name", price: ".price", link: "a", currency: "USD",
      fees: { row: ".fee", label: ".label", amount: ".amount" }, total: ".total",
    },
  };
}

function runCli({ args, home, worker, store, configFile }) {
  const out = spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 30000,
    env: {
      ...process.env,
      HOME: home,
      AVA_SHOP_WORKER: worker,
      AVA_SHOPS_STORE: store,
      AVA_SHOPS_CONFIG: configFile,
      AVA_BROWSE_CAP_MS: "3000",
    },
  });
  return { ...out, text: `${out.stdout}${out.stderr}` };
}

function stopStub(home) {
  const file = join(home, ".avante", "browser.json");
  if (!existsSync(file)) return;
  try {
    const info = JSON.parse(readFileSync(file, "utf8"));
    if (info.pid) process.kill(info.pid);
  } catch {
    /* already gone */
  }
}

test("CLI: find, pick, cart, address reuse, checkout stop, then place with the exact request", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-shop-cli-"));
  const home = join(dir, "home");
  const store = join(dir, "shops.jsonl");
  const configFile = config(dir, [storeConfig()]);
  const stub = stubWorker(dir, { products: [product("Milk", "$3.50")], checkoutTotal: "$5.50" });
  try {
    const find = runCli({ args: ["--find", "milk"], home, worker: stub.worker, store, configFile });
    assert.equal(find.status, 0, find.text);
    assert.match(find.stdout, /found 1 at shop\.example/);
    assert.match(find.stdout, /1\. Milk — \$3\.50 USD — store: shop\.example/);

    const pick = runCli({ args: ["--pick", "1"], home, worker: stub.worker, store, configFile });
    assert.equal(pick.status, 0, pick.text);
    assert.match(pick.stdout, /picked Milk at \$3\.50 USD; cart total \$5\.50 at shop\.example/);

    const cart = runCli({ args: ["--cart"], home, worker: stub.worker, store, configFile });
    assert.equal(cart.status, 0, cart.text);
    assert.match(cart.stdout, /- Milk — \$3\.50 USD/);
    assert.match(cart.stdout, /Fees: Shipping \$2\.00/);
    assert.match(cart.stdout, /Total: \$5\.50 \(as shown on the page\)/);

    const addr1 = runCli({ args: ["--address", "12 Mabini St, Manila"], home, worker: stub.worker, store, configFile });
    assert.equal(addr1.status, 0, addr1.text);
    const beforeSecond = readFileSync(store, "utf8");
    const addr2 = runCli({ args: ["--address"], home, worker: stub.worker, store, configFile });
    assert.equal(addr2.status, 0, addr2.text);
    assert.match(addr2.stdout, /delivery address: 12 Mabini St, Manila/);
    assert.equal(readFileSync(store, "utf8"), beforeSecond, "asking again writes nothing");

    const checkout = runCli({ args: ["--checkout"], home, worker: stub.worker, store, configFile });
    assert.equal(checkout.status, 0, checkout.text);
    assert.match(checkout.stdout, /Store: shop\.example/);
    assert.match(checkout.stdout, /- Milk — \$3\.50 USD/);
    assert.match(checkout.stdout, /Total: \$5\.50/);
    assert.match(checkout.stdout, /Stopped at the payment form\. Order request or-000001/);
    const journal = readFileSync(store, "utf8");
    assert.match(journal, /"kind":"order-request"/);
    assert.match(journal, /"address":"12 Mabini St, Manila"/);
    const log = readFileSync(stub.log, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    const checkoutRequestLog = log.find((entry) => entry.op === "shopCheckout");
    assert.equal(checkoutRequestLog.address, "12 Mabini St, Manila", "the stored address was reused by the checkout browser call");
    assert.ok(!journal.includes(CARD));

    const noPlace = runCli({ args: ["--place", "--total", "$5.51"], home, worker: stub.worker, store, configFile });
    assert.equal(noPlace.status, 1, "one cent moved: refused");
    assert.match(noPlace.text, /total moved from \$5\.50 to \$5\.51; the yes is void/);

    const place = runCli({ args: ["--place"], home, worker: stub.worker, store, configFile });
    assert.equal(place.status, 0, place.text);
    assert.match(place.stdout, /order placed at shop\.example: Milk \(\$3\.50 USD\) — total \$5\.50 \(request or-000001\)/);
    const twice = runCli({ args: ["--place"], home, worker: stub.worker, store, configFile });
    assert.equal(twice.status, 1, "the same yes cannot be placed twice");
    assert.match(twice.text, /already placed/);

    const check = runCli({ args: ["--check"], home, worker: stub.worker, store, configFile });
    assert.equal(check.status, 0, check.text);
    assert.match(check.stdout, /is well-formed/);
  } finally {
    stopStub(home);
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: a place with no matching request is refused before the browser is called", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-shop-noplace-"));
  const home = join(dir, "home");
  const store = join(dir, "shops.jsonl");
  const configFile = config(dir, [storeConfig()]);
  const stub = stubWorker(dir, { products: [product("Milk", "$3.50")] });
  try {
    const find = runCli({ args: ["--find", "milk"], home, worker: stub.worker, store, configFile });
    assert.equal(find.status, 0, find.text);
    const pick = runCli({ args: ["--pick", "1"], home, worker: stub.worker, store, configFile });
    assert.equal(pick.status, 0, pick.text);
    const before = readFileSync(store, "utf8");
    const place = runCli({ args: ["--place"], home, worker: stub.worker, store, configFile });
    assert.equal(place.status, 1);
    assert.match(place.text, /refused: no order-request matches this cart and total/);
    assert.equal(readFileSync(store, "utf8"), before, "refusal writes nothing");
    const ops = readFileSync(stub.log, "utf8").trim().split("\n").map((line) => JSON.parse(line).op);
    assert.ok(!ops.includes("shopPlace"), "the browser was never asked to place");
  } finally {
    stopStub(home);
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: a card-shaped number pasted into any command is refused and not written", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-shop-card-"));
  const home = join(dir, "home");
  const store = join(dir, "shops.jsonl");
  const configFile = config(dir, [storeConfig()]);
  const stub = stubWorker(dir, { products: [product("Milk", "$3.50")] });
  try {
    for (const args of [["--find", CARD], ["--address", CARD], ["--cart", CARD], ["--place", "--store", CARD], ["--check", CARD], ["/shop " + CARD]]) {
      const out = runCli({ args, home, worker: stub.worker, store, configFile });
      assert.equal(out.status, 2, `${args.join(" ")} must be refused: ${out.text}`);
      assert.match(out.text, /refused: that looks like a card number; Ava never asks for or stores a card/);
      assert.equal(existsSync(store), false, `${args[0]} must not write the store`);
    }
    assert.equal(existsSync(stub.log), false, "the store was never contacted for a card command");
  } finally {
    stopStub(home);
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: a store that fails to load gives one line and stops, and an empty search asks what to try next", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-shop-fail-"));
  const home = join(dir, "home");
  const store = join(dir, "shops.jsonl");
  const failConfig = config(dir, [storeConfig("store-a.example"), storeConfig("store-b.example", "https://store-b.example/s?q={query}")]);
  const failed = stubWorker(dir, { mode: "fail" });
  try {
    const out = runCli({ args: ["--find", "milk"], home, worker: failed.worker, store, configFile: failConfig });
    assert.equal(out.status, 1, out.text);
    assert.equal(out.stdout, "", "nothing is printed to stdout");
    assert.equal(out.text.trim().split("\n").length, 1, "one line and stop");
    assert.match(out.text, /store-a\.example failed to load: connection refused; stopped/);
    const calls = readFileSync(failed.log, "utf8").trim().split("\n").filter(Boolean);
    assert.equal(calls.length, 1, "no silent retry and no second store after a failure");
    assert.equal(existsSync(store), false);
  } finally {
    stopStub(home);
    rmSync(dir, { recursive: true, force: true });
  }

  const dir2 = mkdtempSync(join(tmpdir(), "ava-shop-empty-"));
  const home2 = join(dir2, "home");
  const store2 = join(dir2, "shops.jsonl");
  const config2 = config(dir2, [storeConfig()]);
  const empty = stubWorker(dir2, { mode: "empty" });
  try {
    const out = runCli({ args: ["--find", "unicorn"], home: home2, worker: empty.worker, store: store2, configFile: config2 });
    assert.equal(out.status, 0, out.text);
    assert.equal(out.stdout.trim(), 'nothing found for "unicorn"; what should I try next?');
    assert.equal(existsSync(store2), false);
  } finally {
    stopStub(home2);
    rmSync(dir2, { recursive: true, force: true });
  }
});

test("CLI: text /shop, /cart and /place work through the same store", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-shop-text-"));
  const home = join(dir, "home");
  const store = join(dir, "shops.jsonl");
  const configFile = config(dir, [storeConfig()]);
  const stub = stubWorker(dir, { products: [product("Milk", "$3.50")], checkoutTotal: "$5.50" });
  try {
    const shop = runCli({ args: ["/shop milk"], home, worker: stub.worker, store, configFile });
    assert.equal(shop.status, 0, shop.text);
    assert.match(shop.stdout, /1\. Milk — \$3\.50 USD/);
    const pick = runCli({ args: ["--pick", "1"], home, worker: stub.worker, store, configFile });
    assert.equal(pick.status, 0, pick.text);
    const cart = runCli({ args: ["/cart"], home, worker: stub.worker, store, configFile });
    assert.equal(cart.status, 0, cart.text);
    assert.match(cart.stdout, /Total: \$5\.50/);
    const no = runCli({ args: ["/place"], home, worker: stub.worker, store, configFile });
    assert.equal(no.status, 1);
    assert.match(no.text, /cannot place: no order-request matches this cart and total/);
    const checkout = runCli({ args: ["--checkout"], home, worker: stub.worker, store, configFile });
    assert.equal(checkout.status, 0, checkout.text);
    const yes = runCli({ args: ["/place"], home, worker: stub.worker, store, configFile });
    assert.equal(yes.status, 0, yes.text);
    assert.match(yes.stdout, /order placed at shop\.example/);
  } finally {
    stopStub(home);
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: checkout refuses when the page total moved by one cent before --place", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-shop-cent-"));
  const home = join(dir, "home");
  const store = join(dir, "shops.jsonl");
  const configFile = config(dir, [storeConfig()]);
  const stub = stubWorker(dir, { products: [product("Milk", "$3.50")], checkoutTotal: "$5.50" });
  try {
    assert.equal(runCli({ args: ["--find", "milk"], home, worker: stub.worker, store, configFile }).status, 0);
    assert.equal(runCli({ args: ["--pick", "1"], home, worker: stub.worker, store, configFile }).status, 0);
    assert.equal(runCli({ args: ["--checkout"], home, worker: stub.worker, store, configFile }).status, 0);
    const before = readFileSync(store, "utf8");
    const moved = runCli({ args: ["--place", "--total", "$5.51"], home, worker: stub.worker, store, configFile });
    assert.equal(moved.status, 1);
    assert.match(moved.text, /total moved from \$5\.50 to \$5\.51; the yes is void/);
    assert.equal(readFileSync(store, "utf8"), before, "a voided yes writes nothing");
  } finally {
    stopStub(home);
    rmSync(dir, { recursive: true, force: true });
  }
});

/* --------------------------------------------------------- speed and shape --- */

test("the cart read is 100x faster than replaying the whole journal, measured at 10 000 events", () => {
  const lines = [];
  const samples = Array.from({ length: 8 }, (_, i) => product(`Item ${i + 1}`, `$${i + 1}.00`));
  for (let i = 0; i < 9998; i += 1) {
    lines.push(renderShopEvent({ kind: "search", query: `query ${i}`, store: "shop.example", results: samples, at: i + 1 }));
  }
  lines.push(JSON.stringify({ kind: "cart", store: "shop.example", items: [product("Milk", "$3.50")], fees: [], total: "$5.50", currency: "USD", at: 10000 }));
  const text = `${lines.join("\n")}\n`;
  const measure = (fn) => {
    const times = [];
    for (let i = 0; i < 5; i += 1) {
      const started = performance.now();
      fn();
      times.push(performance.now() - started);
    }
    times.sort((a, b) => a - b);
    return times[Math.floor(times.length / 2)];
  };
  // Before: split and parse every line, then replay the whole journal.
  const before = measure(() => shopState(text));
  // After: read backwards; only the latest cart snapshot line is parsed.
  const after = measure(() => latestCart(text, "shop.example"));
  const ratio = before / after;
  console.log(`shop cart at 10 000 events — full replay ${before.toFixed(3)} ms, latestCart ${after.toFixed(3)} ms, ${ratio.toFixed(1)}x faster`);
  assert.equal(latestCart(text, "shop.example").total, "$5.50");
  assert.ok(after < before, "the snapshot read is faster than the full replay");
  assert.ok(ratio >= 100, `the 100x rule is not met: ${ratio.toFixed(1)}x`);
});
