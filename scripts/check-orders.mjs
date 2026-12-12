#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-orders — the order caps, measured against the committed ledger.

   The caps live in `scripts/bot-order.mjs`: one running order at a time, a
   per-hour limit, owner-only, and no protected paths. On a laptop the ledger
   was `.internal/ORDERS/` and the caps saw nothing. It is `plans/orders.json`
   now, committed with the order, so the same decision can be made on CI — and
   this check makes that decision on every push instead of on the first order
   that happens to try.

   It fails on a malformed ledger, on more than one running order, and on a
   decision that disagrees with the ledger (a cap that says yes when the ledger
   says the cap is already spent).
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { LEDGER_PATH, planOrder } from "./bot-order.mjs";
import { BOT_OWNER } from "../packages/avante-engine-sdk/src/ai-cli.js";

const problems = [];
const note = (message) => problems.push(message);

let ledger = { orders: [] };
try {
  ledger = JSON.parse(readFileSync(LEDGER_PATH, "utf8"));
} catch (error) {
  note(`${LEDGER_PATH} is missing or not JSON: ${error.message}`);
}

const orders = Array.isArray(ledger?.orders) ? ledger.orders : [];
if (!Array.isArray(ledger?.orders)) note(`${LEDGER_PATH} has no orders array`);

let running = 0;
for (const order of orders) {
  if (!order || typeof order !== "object") {
    note("an order is not an object");
    continue;
  }
  if (!order.id) note("an order has no id");
  if (!order.created || !Number.isFinite(Date.parse(order.created))) {
    note(`order ${order.id || "(no id)"} has no readable created time`);
  }
  if (!order.state) note(`order ${order.id || "(no id)"} has no state`);
  if (order.state === "running") running += 1;
}
if (running > 1) note(`${running} orders are marked running; the cap is one at a time`);

// The same call the bot makes, against the committed ledger: what would happen
// to a new order right now, and why. `allowed` is the only thing this asserts.
const owner = String(BOT_OWNER?.id ?? "");
const decision = planOrder("check-orders: would this order be accepted", {
  owner,
  orders,
  now: new Date(),
});
console.log(`orders: ${orders.length} committed, ${running} running`);
console.log(`caps: ${decision.allowed ? "a new order would be allowed" : `a new order would be refused — ${decision.reason}`}`);
if (owner && !decision.allowed && !decision.reason) note("a refusal came back without a reason");
if (decision.allowed && running > 0) note("the plan allowed an order while one is running");

// A protected path and a stranger's chat are refused by name, not by luck.
const protectedOrder = planOrder("edit .github/workflows/ci.yml and push", { owner, orders: [], now: new Date() });
if (protectedOrder.allowed) note("an order naming a protected path was allowed");
const stranger = planOrder("do some work", { owner: "1", orders: [], now: new Date() });
if (stranger.allowed) note("an order from a chat that is not the owner's was allowed");

if (problems.length) {
  for (const problem of problems) console.error(`check-orders — ${problem}`);
  process.exit(1);
}
console.log("check-orders ok");
