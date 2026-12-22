#!/usr/bin/env node
/* R-240: Ava closes items on her unknown list only with proof. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { closeUnknown, openUnknowns, parseUnknowns, renderUnknowns } from "../packages/avante-engine-sdk/src/unknowns.js";

test("unknowns round-trip and keep open and closed items distinct", () => {
  const source = "# what ava doesn't know yet\n\n- first item\n- second item\n";
  const items = parseUnknowns(source);
  assert.equal(items.length, 2);
  assert.equal(openUnknowns(items).length, 2);
  assert.equal(renderUnknowns(items, { preamble: "# what ava doesn't know yet" }), source);
});

test("closing requires proof and is faithful to the named item", () => {
  const items = parseUnknowns("- runner numbers: waiting on a run\n- sponsor slot: waiting on andy\n");
  assert.throws(() => closeUnknown(items, "runner", { proof: "", day: "2026-12-22" }), /proof/);
  assert.throws(() => closeUnknown(items, "missing", { proof: "https://example.test", day: "2026-12-22" }), /no item/);
  assert.throws(() => closeUnknown(items, "waiting", { proof: "https://example.test", day: "2026-12-22" }), /ambiguous/);
  const out = closeUnknown(items, "runner", { proof: "run 50994816086 measured 67 ms", day: "2026-12-22" });
  assert.equal(out.changed, true);
  assert.equal(out.items[0].closed, true);
  assert.equal(out.items[0].proof, "run 50994816086 measured 67 ms");
  assert.equal(out.items[1].closed, false);
  assert.equal(openUnknowns(out.items).length, 1);
  assert.equal(closeUnknown(items, "runner", { proof: "x", day: "2026-12-22" }).items[1].closed, false);
});

test("the first unknown item is closed by measured CI runner numbers", () => {
  const items = parseUnknowns(readFileSync(new URL("../knowledge/UNKNOWN.md", import.meta.url), "utf8"));
  const runner = items.find((item) => item.text.startsWith("runner numbers"));
  assert.ok(runner, "runner numbers item exists");
  assert.equal(runner.closed, true, "runner numbers item is closed");
  assert.match(runner.proof, /50994816086/, "proof names the CI run");
  assert.match(runner.proof, /67 ms/, "proof names the measured cold start");
  const architecture = readFileSync(new URL("../docs/ARCHITECTURE.md", import.meta.url), "utf8");
  assert.match(architecture, /67 ms/);
  assert.match(architecture, /10,000,000 bytes/);
  assert.match(architecture, /136,818,688 bytes/);
  assert.match(architecture, /60 fps/);
  assert.match(architecture, /actions\/runs\/50994816086/);
  assert.doesNotMatch(architecture, /Cold start and idle memory are \*\*not yet published\*\*/);
});

test("the consumer pin item is closed with both pins and the engine run id, four remain open", () => {
  const items = parseUnknowns(readFileSync(new URL("../knowledge/UNKNOWN.md", import.meta.url), "utf8"));
  const pins = items.find((item) => item.text.startsWith("consumer pins"));
  assert.ok(pins, "consumer pin item exists");
  assert.equal(pins.closed, true, "consumer pin item is closed");
  assert.match(pins.proof, /41a53fbdabf4159c922dbc6c013c11ac5df3dd70/, "proof names the pinned engine head");
  assert.match(pins.proof, /0175fdc72829206c4ac17848ac5cfc02622c9e19/, "proof names the site commit");
  assert.match(pins.proof, /3844c7aaccd9c8c417ed31073b82540c28a81ee4/, "proof names the esports commit");
  assert.match(pins.proof, /51183821905/, "proof names the engine run");
  assert.match(pins.proof, /51186707271/, "proof names the final site CI run");
  assert.match(pins.proof, /51185921840/, "proof names the final esports CI run");
  const open = openUnknowns(items).map((item) => item.text);
  assert.equal(open.length, 4, "three Andy-owned items plus the workflow staging gap stay open");
  assert.ok(open.some((text) => text.startsWith("sponsor slot")));
  assert.ok(open.some((text) => text.startsWith("apple + android store accounts")));
  assert.ok(open.some((text) => text.startsWith("telegram summary")));
  assert.ok(open.some((text) => text.startsWith("vendor-agents workflow staging gap")));
});
