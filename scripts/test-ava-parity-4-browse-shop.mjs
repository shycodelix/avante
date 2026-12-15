#!/usr/bin/env node
/* Part 4 properties: a sign-in gate stops for the person with a card that
   carries no secret and no password request; a shopping card shows the exact
   cart and total as text, refuses a card-shaped number, and never pays. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { authCard, authRecord, authReply, authSignal, browseCommand, profileDir, pending } from "../packages/avante-engine-sdk/src/browse-session.js";
import { cardShaped, renderShopEvent } from "../packages/avante-engine-sdk/src/shops.js";
import { renderCardText, shoppingApprovalCard, signInCard } from "../packages/avante-engine-sdk/src/cards.js";

test("a browser sign-in page stops with a guided card, never a password request or a secret", () => {
  assert.equal(authSignal({ url: "https://shop.example/login", hasPassword: true }), "sign_in");
  assert.equal(authSignal({ url: "https://bank.example/", hasOtp: true }), "2fa");
  assert.equal(authSignal({ url: "https://example.com/", hasCaptcha: true }), "captcha");
  const record = authRecord({ url: "https://accounts.example.com/login?token=abc123&next=/x", reason: "2fa", now: Date.parse("2026-12-16T12:00:00+08:00") });
  const card = authCard(record);
  assert.equal(card.kind, "signin");
  assert.equal(card.site, "accounts.example.com");
  assert.match(card.title, /^sign in to accounts\.example\.com to continue$/);
  assert.equal(card.asksForPassword, false);
  assert.equal(card.asksForCode, false);
  assert.equal(card.url.includes("token"), false, "query with a token is not in the card");
  assert.equal(card.password, undefined);
  assert.equal(card.cookie, undefined);
  assert.equal(JSON.stringify(card).includes("abc123"), false);
  assert.equal(authReply(record), "sign in to accounts.example.com to continue");
  const opened = browseCommand("/browse https://accounts.example.com/login", { run: () => ({ needsAuth: "sign_in" }) });
  assert.equal(opened.card.kind, "signin");
  assert.equal(opened.reply, "sign in to accounts.example.com to continue");
  // The profile and the auth journal live outside the repo.
  assert.match(profileDir("/home/andy"), /^\/home\/andy\/\.avante\/browser$/);
  const live = pending(JSON.stringify(record) + "\n", record.at + 1000);
  assert.equal(live.live.length, 1);
  assert.equal(live.stale.length, 0);
});

const cart = {
  id: "or-000001",
  store: "shop.example",
  items: [{ name: "Milk", price: "$3.50", store: "shop.example", url: "https://shop.example/p/milk" }],
  fees: [{ label: "Shipping", amount: "$2.00" }],
  total: "$5.50",
  currency: "USD",
  address: "12 Mabini St, Manila",
};

test("shopping approval card shows the exact cart and total as text and stops before payment", () => {
  const card = shoppingApprovalCard(cart);
  assert.equal(card.kind, "shopping");
  assert.equal(card.needsYes, true);
  assert.equal(card.confirmed, false);
  assert.equal(card.asksForCard, false);
  assert.equal(card.storesCard, false);
  assert.equal(card.pays, false);
  assert.equal(card.total, "$5.50");
  assert.equal(card.items[0].price, "$3.50");
  assert.equal(card.fees[0].amount, "$2.00");
  assert.match(card.title, /shop\.example/);
  assert.match(renderCardText(card), /Milk \$3\.50/);
  assert.match(renderCardText(card), /total \$5\.50 — needs your yes/);
  const ready = shoppingApprovalCard(cart, { confirmed: true });
  assert.equal(ready.needsYes, false);
  assert.equal(ready.pays, false, "even approved, a card never pays by itself");
  // Numeric prices and totals are refused, never parsed.
  assert.throws(() => shoppingApprovalCard({ ...cart, total: 5.5 }), /not a number/);
  assert.throws(() => shoppingApprovalCard({ ...cart, items: [{ ...cart.items[0], price: 3.5 }] }), /not a number/);
});

test("a card-shaped number never enters a shopping card or a shop event", () => {
  const cardNumber = "4111 1111 1111 1111";
  assert.equal(cardShaped(cardNumber), true);
  assert.throws(() => shoppingApprovalCard({ ...cart, address: `12 Mabini St ${cardNumber}` }), /refused: that looks like a card number/);
  assert.throws(() => renderShopEvent({ kind: "address", address: cardNumber, at: 1 }), /refused: that looks like a card number/);
  const safe = signInCard({ site: "example.com", url: "https://example.com/login", reason: "sign_in" });
  assert.equal(JSON.stringify(safe).includes("4111"), false);
});
