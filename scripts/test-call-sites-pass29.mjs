#!/usr/bin/env node
/* Pass 29 (R-785): four absorbed adapter call sites with fail-before/pass-after property tests. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import { parseCsv, toCsv } from "../packages/avante-engine-sdk/src/artifacts.js";
import { captionContrast, frameContrastRatio } from "../packages/avante-engine-sdk/src/captions.js";
import { manilaParts, manilaStamp } from "../packages/avante-engine-sdk/src/night-runner.js";
import { planSlug } from "../packages/avante-engine-sdk/src/workspots.js";

const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

function oldParseCsv(text) {
  const input = String(text ?? "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') { quoted = true; continue; }
    if (ch === ",") { row.push(cell); cell = ""; continue; }
    if (ch === "\r") {
      if (input[i + 1] === "\n") i += 1;
      row.push(cell); rows.push(row); row = []; cell = "";
      continue;
    }
    if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; continue; }
    cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((entry) => !(entry.length === 1 && entry[0] === "" && rows.length > 1));
}

test("R-785 call site udsv: parseCsv keeps RFC 4180 rows, quoted newlines and BOM, and keeps a literal quote in an unquoted field", () => {
  const edge = 'a,b\n1,x"y\n';
  assert.equal(oldParseCsv(edge)[1][1], "xy\n", "the old hand parser swallowed the quote and newline");
  assert.deepEqual(parseCsv(edge), [["a", "b"], ["1", 'x"y']], "uDSV keeps the literal quote and ends the row");
  assert.notDeepEqual(parseCsv(edge), oldParseCsv(edge), "the differing edge fails before");
  assert.deepEqual(parseCsv("\uFEFF\uFEFFa\n1\n"), [["\uFEFFa"], ["1"]], "one BOM is removed, a second stays");
  assert.deepEqual(parseCsv('"a,b"'), [["a,b"]], "single quoted comma cell");
  assert.deepEqual(parseCsv(null), []);
  assert.deepEqual(parseCsv("a,b\r\n1,2\r\n"), [["a", "b"], ["1", "2"]]);

  const pool = ["plain", "with,comma", 'say "hi"', "line\nbreak", "Zoë", "", " padded "];
  const rng = seeded(7851);
  for (let i = 0; i < 400; i += 1) {
    const columns = 2 + Math.floor(rng() * 3);
    const header = Array.from({ length: columns }, (_, c) => `c${c}`);
    const body = Array.from({ length: 1 + Math.floor(rng() * 5) }, (_, r) =>
      Array.from({ length: columns }, (_, c) => `${r}-${c}-${pool[Math.floor(rng() * pool.length)]}`));
    const rows = [header, ...body];
    const crlf = rng() < 0.5;
    const bom = rng() < 0.2 ? "\uFEFF" : "";
    const text = bom + toCsv(rows).replace(/\n$/, "").replace(/\n/g, crlf ? "\r\n" : "\n") + (crlf ? "\r\n" : "\n");
    const expected = crlf ? rows.map((row) => row.map((cell) => cell.replace(/\n/g, "\r\n"))) : rows;
    assert.deepEqual(parseCsv(text), expected, "seeded CSV " + i);
  }
});

function oldLuminance([r, g, b]) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function oldRatio(a, b) {
  const [la, lb] = [oldLuminance(a), oldLuminance(b)];
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la];
  return (lighter + 0.05) / (darker + 0.05);
}

test("R-785 call site tinycolor2: frameContrastRatio matches WCAG for byte colours and clamps out-of-range channels", () => {
  const edge = [300, -10, 12.5];
  const clamped = [255, 0, 13];
  assert.notEqual(oldRatio([255, 255, 255], edge), oldRatio([255, 255, 255], clamped), "the old formula did not clamp or round channels");
  assert.ok(Math.abs(frameContrastRatio([255, 255, 255], edge) - oldRatio([255, 255, 255], clamped)) < 1e-12);
  assert.ok(Math.abs(captionContrast(edge) - oldRatio([255, 255, 255], clamped)) < 1e-12);
  assert.equal(frameContrastRatio([0, 0, 0], [0, 0, 0]), 1);
  assert.equal(frameContrastRatio([255, 255, 255], [0, 0, 0]), 21);

  const rng = seeded(7852);
  for (let i = 0; i < 400; i += 1) {
    const a = [Math.floor(rng() * 256), Math.floor(rng() * 256), Math.floor(rng() * 256)];
    const b = [Math.floor(rng() * 256), Math.floor(rng() * 256), Math.floor(rng() * 256)];
    assert.ok(Math.abs(frameContrastRatio(a, b) - oldRatio(a, b)) < 1e-12, "seeded ratio " + i);
    assert.ok(Math.abs(captionContrast(a) - oldRatio([255, 255, 255], a)) < 1e-12, "seeded caption " + i);
    assert.ok(frameContrastRatio(a, b) >= 1 && frameContrastRatio(a, b) <= 21, "ratio bounds " + i);
  }
});

function oldStamp(nowMs) {
  const p = manilaParts(nowMs);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

function modelStamp(nowMs) {
  const d = new Date(Number(nowMs) + 8 * 60 * 60000);
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

test("R-785 call site fecha: manilaStamp pads four-digit years, throws on invalid Date and ignores machine TZ", () => {
  const ancient = Date.parse("0999-12-31T15:00:00Z");
  assert.equal(oldStamp(ancient), "999-12-31", "the old stamp has a three-digit year");
  assert.equal(manilaStamp(ancient), "0999-12-31");
  assert.notEqual(manilaStamp(ancient), oldStamp(ancient), "the differing edge fails before");
  assert.match(oldStamp(NaN), /NaN/);
  assert.throws(() => manilaStamp(NaN), /Invalid Date/);
  assert.equal(manilaStamp(Date.parse("2026-12-15T15:45:00Z")), "2026-12-15");

  const rng = seeded(7853);
  for (let i = 0; i < 400; i += 1) {
    const ms = Math.floor(rng() * Date.UTC(2200, 0, 1));
    const actual = manilaStamp(ms);
    assert.equal(actual, modelStamp(ms), "seeded stamp " + i);
    if (ms > Date.UTC(1000, 0, 1)) assert.equal(actual, oldStamp(ms), "seeded old parity " + i);
  }
  const script = `import { manilaStamp } from ${JSON.stringify(new URL("../packages/avante-engine-sdk/src/night-runner.js", import.meta.url).href)}; console.log(manilaStamp(Date.parse("2026-12-14T07:00:05Z")));`;
  const newYork = execFileSync(process.execPath, ["--input-type=module", "-e", script], {
    encoding: "utf8", env: { ...process.env, TZ: "America/New_York" },
  }).trim();
  assert.equal(newYork, "2026-12-14", "machine TZ does not move the Manila date");
});

function oldPlanSlug(text = "") {
  return String(text ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").split("-").filter(Boolean).slice(0, 6).join("-") || "handoff";
}

test("R-785 call site slugify: planSlug transliterates non-ASCII words, caps six words and keeps the fallback", () => {
  assert.equal(oldPlanSlug("Łódź Việt"), "d-vi-t");
  assert.equal(planSlug("Łódź Việt"), "lodz-viet");
  assert.notEqual(planSlug("Łódź Việt"), oldPlanSlug("Łódź Việt"), "the differing edge fails before");
  assert.equal(planSlug("Añadir café"), "anadir-cafe");
  assert.equal(planSlug("one two three four five six seven eight"), "one-two-three-four-five-six");
  assert.equal(planSlug("---"), "handoff");
  assert.equal(planSlug(""), "handoff");
  assert.equal(planSlug(null), "handoff");

  const words = [
    ["Café", "cafe"], ["Łódź", "lodz"], ["Việt", "viet"], ["Night", "night"], ["task", "task"],
    ["Añadir", "anadir"], ["mañana", "manana"], ["rocket", "rocket"], ["🚀", ""], ["123", "123"],
  ];
  const rng = seeded(7854);
  let differing = 0;
  for (let i = 0; i < 400; i += 1) {
    const count = 1 + Math.floor(rng() * 10);
    const picked = [];
    for (let j = 0; j < count; j += 1) picked.push(words[Math.floor(rng() * words.length)]);
    const sample = picked.map(([raw]) => raw).join(" ");
    const expected = picked.map(([, ascii]) => ascii).filter(Boolean).slice(0, 6).join("-") || "handoff";
    const actual = planSlug(sample);
    assert.equal(actual, expected, "seeded slug " + i);
    assert.match(actual, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, "bounded ASCII slug " + i);
    assert.ok(actual.split("-").length <= 6, "at most six words " + i);
    if (actual !== oldPlanSlug(sample)) differing += 1;
  }
  assert.ok(differing > 0, "the old slug helper differs on seeded accented inputs");
});
