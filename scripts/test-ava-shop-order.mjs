#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-shop-order — one order at a time.

   The named property: while one store has an open order request whose cart,
   fees and total still match, a second store cannot open another; placing the
   first or dropping its cart frees the way.

   Invariants touched: at most one store has an open order request; a changed
   cart voids its request; the request line is never rewritten.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  checkoutRequest, dropFromCart, latestCart, makeProduct, markOrderPlaced, openOrderRequests, pickIntoCart,
} from "../packages/avante-engine-sdk/src/shops.js";

const product = (store, name = "Milk", price = "$3.50") => makeProduct({ name, price, store, url: `https://${store}/p/${name}`, currency: "USD" });
const checkoutOptions = (store, total) => ({ store, fees: [{ label: "Shipping", amount: "$2.00" }], total, currency: "USD", address: "12 Mabini St, Manila", now: 10 });

function journalWithTwoCarts() {
  let text = "memory-shop-test";
  text = pickIntoCart(text, { store: "a.example", product: product("a.example"), fees: [{ label: "Shipping", amount: "$2.00" }], total: "$5.50", currency: "USD", now: 1 }).text;
  text = pickIntoCart(text, { store: "b.example", product: product("b.example", "Bread", "$7.00"), fees: [{ label: "Shipping", amount: "$2.00" }], total: "$9.00", currency: "USD", now: 2 }).text;
  return text;
}

test("property: one order at a time — a second store's checkout waits while the first request is open", () => {
  let text = journalWithTwoCarts();
  const first = checkoutRequest(text, checkoutOptions("a.example", "$5.50"));
  text = first.text;
  assert.equal(openOrderRequests(text).length, 1);
  assert.equal(openOrderRequests(text)[0].store, "a.example");
  assert.throws(() => checkoutRequest(text, checkoutOptions("b.example", "$9.00")), /one order at a time — a\.example has open order request or-000001/);
  // The same store may refresh its own request.
  const sameStore = checkoutRequest(text, checkoutOptions("a.example", "$5.50"));
  assert.equal(openOrderRequests(sameStore.text).filter((request) => request.store === "a.example").length, 2, "same store may ask again");
  assert.equal(latestCart(sameStore.text, "a.example").total, "$5.50");
  // Placing the first order closes the request and frees the other store.
  const placed = markOrderPlaced(text, first.request);
  assert.equal(openOrderRequests(placed.text).length, 0, "a placed request is closed");
  const second = checkoutRequest(placed.text, checkoutOptions("b.example", "$9.00"));
  assert.equal(second.request.store, "b.example");
  // A changed total voids the open request, so another store can go ahead.
  const moved = checkoutRequest(sameStore.text, checkoutOptions("a.example", "$5.51"));
  assert.equal(openOrderRequests(moved.text).length, 1, "the new total is the open request");
  assert.throws(() => checkoutRequest(moved.text, checkoutOptions("b.example", "$9.00")), /one order at a time/);
  const dropped = dropFromCart(moved.text, { store: "a.example", index: 1, now: 11 });
  assert.equal(openOrderRequests(dropped.text).length, 0, "dropping the item voids the open request");
  assert.equal(checkoutRequest(dropped.text, checkoutOptions("b.example", "$9.00")).request.store, "b.example");
});
