#!/usr/bin/env node
/* Deterministic seed dressing and original counter/vending dialogue lines. */
import test from "node:test";
import assert from "node:assert/strict";
import { DRESSING_CLEAR_X, DRESSING_SLOTS, DRESSING_Z_LIMIT, streetDressing } from "../packages/avante-engine/src/street-dressing.js";
import { counterLines, vendingLines, greeting, vendingTick } from "../packages/avante-engine/src/rain-block.js";

test("the same seed gives byte-identical street dressing and a different seed differs", () => {
  const a = streetDressing(24301);
  const b = streetDressing(24301);
  const c = streetDressing(24302);
  assert.equal(JSON.stringify(a), JSON.stringify(b), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(c), "a different seed changes the dressing");
  assert.equal(a.props.length, DRESSING_SLOTS);
  for (const prop of a.props) {
    assert.ok(Math.abs(prop.x) >= DRESSING_CLEAR_X, `prop ${prop.slot} stays clear of the walk line`);
    assert.ok(Math.abs(prop.z) <= DRESSING_Z_LIMIT, `prop ${prop.slot} stays on the lane`);
    assert.ok(["crate", "tin", "sack"].includes(prop.kind));
    assert.ok(["walnut", "shutter", "stone"].includes(prop.material), "reuses an existing material");
  }
});

test("counter and vending lines are original, short and cycle on entry", () => {
  for (const line of [greeting, ...counterLines, ...vendingLines]) {
    assert.ok(typeof line === "string" && line.length >= 12 && line.length <= 64, line);
    assert.equal(line.includes("\n"), false);
    assert.doesNotMatch(line, /\b(coca|pepsi|starbucks|nike|apple|samsung|sony|mcdonald|7-?eleven)\b/i, "no real brands");
  }
  assert.ok(new Set([...counterLines, ...vendingLines]).size === counterLines.length + vendingLines.length, "no duplicate lines");
  const s = { phase: "idle", near: false, greeted: false, wait: 0, can: null, line: "", counterVisits: 0, atCounter: false };
  vendingTick(s, { x: 1.8, z: -0.8 }, undefined);
  assert.equal(s.line, counterLines[0]);
  vendingTick(s, { x: 0, z: 0 }, undefined);
  assert.equal(s.line, "");
  vendingTick(s, { x: 1.8, z: -0.8 }, undefined);
  assert.equal(s.line, counterLines[1], "second visit takes the next line");
  vendingTick(s, { x: 0, z: -3.9 }, "yuzu");
  assert.equal(s.line, vendingLines[0]);
  for (let i = 0; i < 42; i += 1) vendingTick(s, { x: 0, z: -3.9 }, undefined);
  assert.equal(s.line, vendingLines[1], "ready tray has its own line");
});
