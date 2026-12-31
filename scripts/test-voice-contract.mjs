#!/usr/bin/env node
/* R-593: one shared voice-tone contract for engine agent replies and Shy copy,
   concise casual wit, professional work tone, and no banter in work-critical output. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  VOICE_RULES,
  PERSONALITY,
  PROSE_RULE,
  CASUAL_WIT,
  NO_COPY,
  WORK_TONE,
  WORK_TOPIC,
  banterAllowed,
} from "../packages/avante-engine-sdk/src/voice-tone.js";
import { botSystemPrompt, composeReply } from "../packages/avante-engine-sdk/src/ai-cli.js";

const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

test("R-593 voice contract: engine replies read one shared module and keep each tone string once", () => {
  assert.equal(Object.isFrozen(VOICE_RULES), true);
  assert.equal(Object.isFrozen(PERSONALITY), true);
  assert.equal(VOICE_RULES.length, 5);
  assert.equal(PERSONALITY.length, 5);
  assert.equal(VOICE_RULES[0], PROSE_RULE);
  assert.equal(PERSONALITY[0], CASUAL_WIT);
  assert.equal(PERSONALITY[1], NO_COPY);
  assert.equal(PERSONALITY[3], WORK_TONE);
  const prompt = botSystemPrompt({});
  assert.equal((prompt.match(/Avoid unnecessary dashes or hyphens/g) || []).length, 1);
  assert.equal((prompt.match(/irreverent/gi) || []).length, 1);
  assert.equal((prompt.match(/Banter stays out of professional emails, client or partner work/g) || []).length, 1);
  assert.match(prompt, /preserve necessary compounds, literal quotes, names, URLs, code, commands, dates, identifiers and numbers/);
  assert.match(prompt, /One joke per reply at most/);
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/ai-cli.js", import.meta.url), "utf8");
  assert.match(source, /import \{ VOICE_RULES, PERSONALITY, banterAllowed \} from "\.\/voice-tone\.js";/);
  assert.doesNotMatch(source, /"Original voice: quick-witted/);
  assert.doesNotMatch(source, /"Banter stays out of professional emails/);
  assert.doesNotMatch(source, /"Short, warm, natural English\. One idea per sentence/);
});

test("R-593 voice contract: work-critical strings never pick up the banter style", () => {
  const quip = "we are so back";
  const bodies = [
    ["fix the parser", "Fixed the parser. commit d401882c4"],
    ["review this patch", "Patch ready: tests pass."],
    ["check the billing total", "Invoice total: $42."],
    ["quality-critical check", "Two tests failed."],
    ["update the financial report", "Budget line updated."],
    ["deploy the build", "Build is green."],
    ["what's the weather?", "Patch ready for the billing code."],
  ];
  for (const [prompt, body] of bodies) {
    assert.equal(banterAllowed(`${prompt}\n${body}`), false, prompt);
    const reply = composeReply({ ack: "", prompt, body, quip, model: "fixture/model:free" });
    assert.equal(reply.includes(quip), false, prompt);
    assert.equal(reply.includes(WORK_TONE), false, "the tone rule is not repeated into the reply");
    assert.match(reply, new RegExp(body.split(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 12)), prompt);
  }
  const workWords = ["code", "patch", "diff", "commit", "merge", "sha", "test", "tests", "ci", "build", "lint", "typecheck", "security", "quality", "quality-critical", "payment", "payments", "money", "budget", "financial", "billing", "price", "pricing", "revenue", "invoice"];
  assert.ok(WORK_TOPIC instanceof RegExp);
  const rng = seeded(593);
  for (let i = 0; i < 400; i += 1) {
    const word = workWords[Math.floor(rng() * workWords.length)];
    const body = `Work update ${i}: ${word} ${word} item.`;
    assert.equal(banterAllowed(body), false, "seeded work body " + i);
    const reply = composeReply({ ack: "", prompt: "what's the weather?", body, quip, model: "fixture/model:free" });
    assert.equal(reply.includes(quip), false, "seeded work reply " + i);
  }
});

test("R-593 voice contract: casual chat keeps at most one brief original quip", () => {
  assert.equal(banterAllowed("what's the weather?"), true);
  assert.equal(banterAllowed("that meeting was funny"), true);
  const body = "Sunny, 24 degrees.";
  const reply = composeReply({ ack: "", prompt: "what's the weather?", body, quip: "we are so back" });
  assert.equal(reply, `${body}\n\nwe are so back`);
  assert.equal((reply.match(/we are so back/g) || []).length, 1);
  assert.match(PERSONALITY.join(" "), /One joke per reply at most/);
  assert.match(WORK_TONE, /humor is optional and brief/);
});
