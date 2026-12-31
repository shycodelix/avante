#!/usr/bin/env node
/* Pass 30 (R-648 batch): four absorbed adapter call sites with fail-before/pass-after property tests. */
import test from "node:test";
import assert from "node:assert/strict";

import { materializeImprovement } from "../packages/avante-engine-sdk/src/self-improve.js";
import { createGameProject } from "../packages/avante-engine-sdk/src/game-studio.js";
import { ruleForGap } from "../packages/avante-engine-sdk/src/authority.js";
import { pageCard } from "../packages/avante-engine-sdk/src/cards.js";

const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const oldSlug = (text = "", cap = 8, fallback = "improvement") =>
  String(text ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").split("-").filter(Boolean).slice(0, cap).join("-") || fallback;

test("R-648 batch call site slugify: self-improve docs path transliterates non-ASCII titles and caps eight words", () => {
  const edge = "Añadir café";
  assert.equal(oldSlug(edge), "a-adir-caf", "the old helper dropped accented letters");
  const out = materializeImprovement({ kind: "docs", title: edge, reason: "r", source: "s" }, { day: "2026-12-31" });
  assert.deepEqual(Object.keys(out.files), ["docs/notes/anadir-cafe.md"]);
  assert.notEqual("docs/notes/a-adir-caf.md", Object.keys(out.files)[0], "the differing edge fails before");
  assert.deepEqual(Object.keys(materializeImprovement({ kind: "docs", title: "Łódź Việt", reason: "r" }, { day: "2026-12-31" }).files), ["docs/notes/lodz-viet.md"]);
  assert.deepEqual(Object.keys(materializeImprovement({ kind: "docs", title: "---", reason: "r" }, { day: "2026-12-31" }).files), ["docs/notes/improvement.md"]);
  const words = ["cafe", "alpha", "beta", "gamma", "delta", "omega", "night", "build", "one", "two", "three"];
  const rng = seeded(3001);
  for (let i = 0; i < 400; i += 1) {
    const count = 1 + Math.floor(rng() * 12);
    const title = Array.from({ length: count }, () => words[Math.floor(rng() * words.length)]).join(" ");
    const expected = oldSlug(title, 8);
    const slug = Object.keys(materializeImprovement({ kind: "docs", title, reason: "r" }, { day: "2026-12-31" }).files)[0].replace(/^docs\/notes\/|\.md$/g, "");
    assert.equal(slug, expected, "seeded ASCII title " + i);
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(slug.split("-").length <= 8, "eight-word cap " + i);
  }
});

test("R-648 batch call site slugify: game-studio default id transliterates accented titles and keeps the game fallback", () => {
  const edge = "Añadir café";
  assert.equal(oldSlug(edge, 8, "game"), "a-adir-caf", "the old inline slug dropped accented letters");
  assert.equal(createGameProject({ title: edge }).id, "anadir-cafe");
  assert.notEqual(createGameProject({ title: edge }).id, oldSlug(edge, 8, "game"), "the differing edge fails before");
  assert.equal(createGameProject({ title: "Łódź Việt" }).id, "lodz-viet");
  assert.equal(createGameProject({ title: "---" }).id, "game");
  assert.equal(createGameProject({ title: "Neon Drift" }).id, "neon-drift");
  const words = ["neon", "drift", "score", "test", "arcade", "pixel", "retro", "rocket", "moon", "star"];
  const rng = seeded(3002);
  for (let i = 0; i < 400; i += 1) {
    const count = 1 + Math.floor(rng() * 6);
    const title = Array.from({ length: count }, () => words[Math.floor(rng() * words.length)]).join(" ");
    const expected = oldSlug(title, 8, "game");
    const id = createGameProject({ title }).id;
    assert.equal(id, expected, "seeded ASCII title " + i);
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
});

test("R-648 batch call site slugify: authority gap id transliterates action kinds and has no trailing separator", () => {
  const edge = ["café"];
  const oldGap = (kinds) => `gap-${kinds.join("-")}`.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  assert.equal(oldGap(edge), "gap-caf-", "the old gap id dropped the accent and left a trailing hyphen");
  assert.equal(ruleForGap({ kind: edge }, { rung: "ask" }).id, "gap-cafe");
  assert.notEqual(ruleForGap({ kind: edge }, { rung: "ask" }).id, oldGap(edge), "the differing edge fails before");
  assert.equal(ruleForGap({ kind: ["paint", "the-room"] }).id, "gap-paint-the-room");
  const words = ["paint", "room", "build", "plan", "review", "check", "send", "draft", "fix", "test"];
  const rng = seeded(3003);
  for (let i = 0; i < 400; i += 1) {
    const count = 1 + Math.floor(rng() * 4);
    const kinds = Array.from({ length: count }, () => words[Math.floor(rng() * words.length)]);
    const expected = oldGap(kinds);
    const id = ruleForGap({ kind: kinds }, { rung: "ask" }).id;
    assert.equal(id, expected, "seeded ASCII kinds " + i);
    assert.match(id, /^gap-[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
});

const oldPageUrl = (url) => {
  const parsed = new URL(String(url));
  if (!/^https?:$/.test(parsed.protocol)) throw new Error("scheme");
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString();
};

test("R-648 batch call site normalize-url: pageCard strips credentials, query and hash and keeps ordinary URLs", () => {
  const edge = "https://user:pass@example.com/a?x=1#h";
  assert.equal(oldPageUrl(edge), "https://user:pass@example.com/a", "the old page card kept credentials");
  assert.equal(pageCard({ url: edge }).url, "https://example.com/a");
  assert.notEqual(pageCard({ url: edge }).url, oldPageUrl(edge), "the differing edge fails before");
  assert.equal(pageCard({ url: "https://shop.example/cart?token=123" }).url, "https://shop.example/cart");
  assert.equal(pageCard({ url: "http://example.com" }).url, "http://example.com");
  assert.throws(() => pageCard({ url: "example.com" }), /http\(s\) url/);
  assert.throws(() => pageCard({ url: "ftp://example.com/a" }), /http\(s\) url/);
  assert.throws(() => pageCard({ url: "javascript:alert(1)" }), /http\(s\) url/);
  const hosts = ["example", "shop", "docs", "api", "www"];
  const tlds = ["com", "org", "net", "io"];
  const segments = ["a", "cart", "docs", "v1", "page", "x-y", "items"];
  const rng = seeded(3004);
  for (let i = 0; i < 400; i += 1) {
    const scheme = rng() < 0.5 ? "http" : "https";
    const host = hosts[Math.floor(rng() * hosts.length)] + "." + tlds[Math.floor(rng() * tlds.length)];
    const depth = Math.floor(rng() * 3) + 1;
    const path = Array.from({ length: depth }, () => segments[Math.floor(rng() * segments.length)]).join("/");
    const query = rng() < 0.6 ? `?q=${Math.floor(rng() * 1000)}&token=${Math.floor(rng() * 1000)}` : "";
    const hash = rng() < 0.5 ? `#part${Math.floor(rng() * 100)}` : "";
    const input = `${scheme}://${host}/${path}${query}${hash}`;
    const expected = oldPageUrl(input);
    const actual = pageCard({ url: input }).url;
    assert.equal(actual, expected, "seeded URL " + i);
    assert.equal(/[?#]/.test(actual), false, "no query or hash " + i);
  }
});
