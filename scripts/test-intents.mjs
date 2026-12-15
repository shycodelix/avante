#!/usr/bin/env node
/* test-intents — registry/intents.json and the module's default agree, and
   every gate the table names is a command this repository really has. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_INTENTS, intentFor, gateFor } from "../packages/avante-engine-sdk/src/intents.js";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const registry = JSON.parse(readFileSync(join(ROOT, "registry/intents.json"), "utf8"));

test("the registry and the module hold the same table", () => {
  assert.deepEqual(registry.intents, DEFAULT_INTENTS);
  assert.equal(registry.intents.length, 5);
});

test("every intent names a skill and a gate, and the gate has a command", () => {
  for (const intent of registry.intents) {
    assert.ok(intent.skills.length > 0, `${intent.id} names a skill`);
    assert.ok(intent.gate.startsWith("node ") || intent.gate.startsWith("cargo "), `${intent.id} gate is a command`);
    const script = intent.gate.match(/(?:scripts|packages)\/[\w./-]+/)?.[0];
    if (script) assert.ok(existsSync(join(ROOT, script)), `${intent.id} gate points at ${script}, which exists`);
  }
});

test("the web intent points at the design-method checklist", () => {
  const web = registry.intents.find((intent) => intent.id === "web");
  assert.equal(web.checklist, ".agents/skills/design-taste-tobi/CHECKLIST.md");
  assert.ok(existsSync(join(ROOT, web.checklist)), "the checklist path does not exist");
});

test("a prompt finds its intent, and a prompt with no intent gets no gate", () => {
  assert.equal(intentFor("fix the shader in the garage").id, "3d");
  assert.equal(intentFor("a Rust safety pass over the SoA store").id, "rust");
  assert.equal(intentFor("make the esports page match the design").id, "web");
  assert.equal(intentFor("cut a clip with clipfarm").id, "video");
  assert.equal(gateFor("absorb morluto/rea"), "node scripts/check-licences.mjs");
  assert.equal(intentFor("say hello"), null);
  assert.equal(gateFor("say hello"), null);
});
