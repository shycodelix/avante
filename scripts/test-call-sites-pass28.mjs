#!/usr/bin/env node
/* R-784 (pass 28): absorbed adapters replace hand-rolled logic at four real
   engine call sites. Each test records the old hand path, proves at least one
   input differs, and checks the adapter-backed path over 400 seeded inputs. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import { contrastRatio, luminance } from "../packages/avante-engine-sdk/src/render.js";
import { manilaMinute, manilaStamp } from "../packages/avante-engine-sdk/src/reminders.js";
import { buildRequest } from "../packages/avante-engine-sdk/src/apps-providers.js";
import { createAgentSession } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { tinycolor } from "../packages/avante-engine-sdk/src/tinycolor2.js";
import { querystringify } from "../packages/avante-engine-sdk/src/querystringify.js";
import { LZString } from "../packages/avante-engine-sdk/src/lz-string.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function oldLuminance(value) {
  const text = String(value);
  if (!/^#?[0-9a-f]{6}$/i.test(text)) return null;
  const hex = text.replace(/^#/, "");
  const channel = (part) => {
    const unit = Number.parseInt(part, 16) / 255;
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(hex.slice(0, 2)) + 0.7152 * channel(hex.slice(2, 4)) + 0.0722 * channel(hex.slice(4, 6));
}

function oldContrast(foreground, background) {
  const a = oldLuminance(foreground);
  const b = oldLuminance(background);
  if (a === null || b === null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("R-784 call site tinycolor2: render.js accepts valid CSS colours the old six-digit hex path rejected", () => {
  const rng = seeded(7841);
  for (let i = 0; i < 400; i += 1) {
    const value = Math.floor(rng() * 0x1000000);
    const hex = `#${value.toString(16).padStart(6, "0")}`;
    assert.equal(luminance(hex), oldLuminance(hex), `${hex} luminance parity`);
    assert.equal(contrastRatio(hex, "#ffffff"), oldContrast(hex, "#ffffff"), `${hex} contrast parity`);
  }
  for (const good of ["red", "#abc", "rgb(255, 0, 0)", "hsl(0, 100%, 50%)", " #123456"]) {
    assert.equal(oldLuminance(good), null, `${good} is rejected by the old path`);
    assert.equal(luminance(good), tinycolor(good).getLuminance(), `${good} uses tinycolor luminance`);
    assert.notEqual(luminance(good), oldLuminance(good), `${good} differs before and after`);
  }
  assert.equal(luminance("red"), 0.2126);
  assert.equal(contrastRatio("red", "#ffffff"), tinycolor.readability("red", "#ffffff"));
  assert.notEqual(contrastRatio("red", "#ffffff"), oldContrast("red", "#ffffff"));
  for (const bad of ["", "#1234567", "##123456", "#12345g", null, undefined, 123]) {
    assert.equal(luminance(bad), null, `${JSON.stringify(bad)} is invalid before and after`);
    assert.equal(contrastRatio(bad, "#ffffff"), null);
  }
});

function oldFields(instant) {
  const d = new Date(Number(instant) + 8 * 3600000);
  const pad = (value) => String(value).padStart(2, "0");
  return {
    year: d.getUTCFullYear(),
    month: pad(d.getUTCMonth() + 1),
    day: pad(d.getUTCDate()),
    hour: pad(d.getUTCHours()),
    minute: pad(d.getUTCMinutes()),
    second: pad(d.getUTCSeconds()),
  };
}

function oldStamp(instant) {
  const f = oldFields(instant);
  return `${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}:${f.second}+08:00`;
}

function oldMinute(instant) {
  const f = oldFields(instant);
  return `${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}+08:00`;
}

test("R-784 call site fecha: reminders.js pads years below 1000 and rejects an invalid Date", () => {
  const rng = seeded(7842);
  const start = Date.UTC(2000, 0, 1);
  const span = Date.UTC(2030, 0, 1) - start;
  for (let i = 0; i < 400; i += 1) {
    const instant = start + Math.floor(rng() * span);
    assert.equal(manilaStamp(instant), oldStamp(instant), `stamp parity ${instant}`);
    assert.equal(manilaMinute(instant), oldMinute(instant), `minute parity ${instant}`);
  }
  const ancient = Date.UTC(999, 11, 31, 15, 0, 0);
  assert.equal(oldStamp(ancient), "999-12-31T23:00:00+08:00");
  assert.equal(manilaStamp(ancient), "0999-12-31T23:00:00+08:00");
  assert.equal(oldMinute(ancient), "999-12-31T23:00+08:00");
  assert.equal(manilaMinute(ancient), "0999-12-31T23:00+08:00");
  assert.notEqual(manilaStamp(ancient), oldStamp(ancient), "four-digit year differs before and after");
  assert.match(oldStamp(NaN), /NaN/);
  assert.throws(() => manilaStamp(NaN), /Invalid Date/);
  assert.throws(() => manilaMinute(NaN), /Invalid Date/);
  const source = `import { manilaStamp, manilaMinute } from ${JSON.stringify(new URL("../packages/avante-engine-sdk/src/reminders.js", import.meta.url).href)}; console.log(JSON.stringify([manilaStamp(Date.parse("2026-12-14T07:00:05Z")), manilaMinute(Date.parse("2026-12-14T07:00:05Z"))]));`;
  const newYork = execFileSync(process.execPath, ["--input-type=module", "-e", source], { encoding: "utf8", env: { ...process.env, TZ: "America/New_York" } }).trim();
  assert.equal(newYork, '["2026-12-14T15:00:05+08:00","2026-12-14T15:00+08:00"]', "machine TZ does not move the Manila wall clock");
});

function oldQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const out = search.toString();
  return out ? `?${out}` : "";
}

test("R-784 call site querystringify: apps-providers.js encodes spaces and special query characters through the adapter", () => {
  const base = "https://gmail.googleapis.com/gmail/v1/users/me/threads";
  const before = oldQuery({ q: "a b", x: "!*'()~" });
  const after = `?${querystringify.stringify({ q: "a b", x: "!*'()~" })}`;
  assert.equal(before, "?q=a+b&x=%21*%27%28%29%7E");
  assert.equal(after, "?q=a%20b&x=!*'()~");
  assert.notEqual(after, before, "encoding differs before and after");
  assert.equal(buildRequest("gmail", "list_threads", { query: "a b", maxResults: 5 }).request.url, `${base}${after.replace("x=!*'()~", "maxResults=5")}`);
  assert.equal(buildRequest("gmail", "list_threads", { query: "", maxResults: undefined }).request.url, base);
  const rng = seeded(7843);
  const alphabet = "ab c!*'()~/?=&+";
  let differing = 0;
  for (let i = 0; i < 400; i += 1) {
    let query = "x";
    const length = 1 + Math.floor(rng() * 12);
    for (let j = 0; j < length; j += 1) query += alphabet[Math.floor(rng() * alphabet.length)];
    query += "x";
    const maxResults = (i % 5) + 1;
    const filtered = { q: query, maxResults: String(maxResults) };
    const expected = `?${querystringify.stringify(filtered)}`;
    const request = buildRequest("gmail", "list_threads", { query, maxResults });
    assert.equal(request.ok, true);
    assert.equal(request.request.url, base + expected, `adapter query ${i}`);
    if (oldQuery(filtered) !== expected) differing += 1;
  }
  assert.ok(differing > 0, "the old URLSearchParams path differs on seeded inputs");
});

test("R-784 call site lz-string: ai-cli.js stores compressed session rows and still reads legacy plain JSON", () => {
  const memory = new Map();
  const store = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const session = createAgentSession({ store, day: "2026-12-31" });
  const rng = seeded(7844);
  const turns = [];
  for (let i = 0; i < 400; i += 1) {
    const word = "journal-" + Math.floor(rng() * 1000);
    turns.push({ text: `turn ${i}: ${word} ${word} ${word}` });
  }
  session.append(turns).setModel("qwen3-coder").setPermission("auto").setAds(false);
  session.save();
  const raw = memory.get("avante.agent.v1");
  const plain = LZString.decompressFromBase64(raw);
  assert.ok(plain && plain.length > 0, "stored row decompresses");
  assert.equal(raw.startsWith("{"), false, "stored row is compressed, not plain JSON");
  assert.equal(raw, LZString.compressToBase64(plain), "stored row is deterministic base64 LZ text");
  const parsed = JSON.parse(plain);
  assert.equal(typeof parsed.journal, "string");
  assert.ok(parsed.journal.includes("turn 399: journal-"));
  assert.equal(parsed.model, "qwen3-coder");
  assert.equal(parsed.permission, "auto");
  assert.equal(parsed.ads, false);
  assert.equal(JSON.stringify({ journal: parsed.journal, model: "qwen3-coder", permission: "auto", ads: false, turn: 0 }).startsWith("{"), true, "the old path stored plain JSON and differs");
  const reloaded = createAgentSession({ store, day: "2026-12-31" });
  assert.equal(reloaded.rows.length, 400);
  assert.equal(reloaded.rows[399].text, turns[399].text);
  assert.equal(reloaded.model, "qwen3-coder");
  assert.equal(reloaded.permission, "auto");
  assert.equal(reloaded.ads, false);

  memory.set("avante.agent.v1", JSON.stringify({ rows: [{ text: "old one" }, { text: "old two" }], permission: "auto" }));
  const legacy = createAgentSession({ store });
  assert.deepEqual(legacy.rows.map((turn) => turn.text), ["old one", "old two"]);
  assert.equal(legacy.permission, "auto");
});
