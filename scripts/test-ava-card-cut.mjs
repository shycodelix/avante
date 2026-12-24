#!/usr/bin/env node
/* R-432: every oneLine cut in cards.js stays on whole Unicode code points.
   Before the fix truncateText() kept a high surrogate at the cut and pointed
   it at the ellipsis in card titles, summaries, paths and other fields. */
import test from "node:test";
import assert from "node:assert/strict";
import {
  approvalCard,
  chatCard,
  documentCard,
  pictureCard,
  shoppingApprovalCard,
} from "../packages/avante-engine-sdk/src/cards.js";

const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const cart = (overrides = {}) => ({
  store: "Corner Shop",
  items: [{ name: "Soap", price: "₱20", store: "Corner Shop" }],
  total: "₱20",
  currency: "PHP",
  address: "Manila",
  ...overrides,
});

test("R-432 invariant: an emoji at the card title and summary cuts stays whole", () => {
  const title = `${"a".repeat(238)}😀x`;
  const summary = `${"b".repeat(398)}😀x`;
  const card = documentCard({ title, path: "docs/brief.md", summary });
  assert.equal(card.title, `${"a".repeat(238)}…`);
  assert.equal(card.title.length, 239);
  assert.equal(card.summary, `${"b".repeat(398)}…`);
  assert.equal(card.summary.length, 399);
  assert.doesNotMatch(card.title, loneSurrogate);
  assert.doesNotMatch(card.summary, loneSurrogate);
});

test("R-432 property: every oneLine max used by cards keeps a boundary emoji whole", () => {
  const cases = [
    ["currency", 12, (text) => shoppingApprovalCard(cart({ currency: text })).currency],
    ["item price", 60, (text) => shoppingApprovalCard(cart({ items: [{ name: "Soap", price: text, store: "Corner Shop" }] })).items[0].price],
    ["approval app", 80, (text) => approvalCard({ app: text }).app],
    ["chat id", 120, (text) => chatCard({ chatId: text }).chatId],
    ["item name", 160, (text) => shoppingApprovalCard(cart({ items: [{ name: text, price: "₱20", store: "Corner Shop" }] })).items[0].name],
    ["document title", 240, (text) => documentCard({ title: text, path: "docs/brief.md" }).title],
    ["picture alt", 240, (text) => pictureCard({ title: "Picture", path: "pic.png", alt: text }).alt],
    ["shopping address", 300, (text) => shoppingApprovalCard(cart({ address: text })).address],
    ["document path", 400, (text) => documentCard({ title: "Doc", path: text }).path],
    ["document summary", 400, (text) => documentCard({ title: "Doc", path: "docs/brief.md", summary: text }).summary],
  ];
  for (const [name, max, field] of cases) {
    const text = `${"a".repeat(max - 2)}😀x`;
    const out = field(text);
    assert.equal(out, `${"a".repeat(max - 2)}…`, `${name} max ${max}`);
    assert.equal(out.length, max - 1, `${name} max ${max}`);
    assert.doesNotMatch(out, loneSurrogate, `${name} max ${max}`);
  }
});

test("R-432 property: seeded card fields never emit a lone surrogate and stay within their cap", () => {
  const rng = seeded(47);
  const alphabet = ["a", "b", " ", "é", "😀", "🚀", "x"];
  for (let i = 0; i < 160; i += 1) {
    const word = () => {
      let out = "";
      const length = 1 + Math.floor(rng() * 12);
      for (let j = 0; j < length; j += 1) out += alphabet[Math.floor(rng() * alphabet.length)];
      return out;
    };
    const title = `${"t".repeat(Math.floor(rng() * 260))}${word()}😀${word()}`;
    const summary = `${"s".repeat(Math.floor(rng() * 420))}${word()}😀${word()}`;
    const path = `docs/${"p".repeat(Math.floor(rng() * 410))}😀${word()}.md`;
    const card = documentCard({ title, path, summary });
    for (const [field, max] of [["title", 240], ["path", 400], ["summary", 400]]) {
      assert.ok(card[field].length <= max, `${field} ${card[field].length} > ${max}`);
      assert.doesNotMatch(card[field], loneSurrogate, `${field} sample ${i}`);
    }
  }
});
