#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-voice — the voice, held to the four rules.

   The named properties:
   - one turn is one reply and never silent (200+ random turns, plus the empty
     body case that used to return "");
   - never claim done without a check: no check → honest line, failed check →
     names the failure, passing check → keeps the claim and shows the check;
   - the reply is in the person's own language for the languages it knows;
   - the prompt carries the language, never-silent and check-before-done rules.

   Invariants touched: composeReply/voiceReply total over inputs (always a
   non-empty string); a done claim implies a passing check in the same reply.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import { VOICE_RULES, botSystemPrompt, composeReply } from "../packages/avante-engine-sdk/src/ai-cli.js";
import {
  LANGUAGE_NAMES, checkEvidence, claimsDone, detectLanguage, guardClaim, languageLine, localLine, voiceReply, voiceSystemRules,
} from "../packages/avante-engine-sdk/src/voice.js";

function seeded(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const PROMPTS = [
  "hi", "thanks", "are you doing the updates", "add a bench row", "fix the build",
  "what changed tonight", "Salamat po, kumusta ka?", "hola, como estas?", "dark mode",
  "", "   ", "?", "3", "ship it", "check the tests",
];
const BODIES = ["", "on it", "done", "it works", "all green", "fixed the router, tests pass", "there is nothing to add", "not done yet", "the check failed", "maybe later"];

test("the prompt carries the voice rules: one reply, never silent, no claim without a check, own language", () => {
  const rules = VOICE_RULES.join(" ");
  assert.match(rules, /person's own language/i);
  assert.match(rules, /never silent/i);
  assert.match(rules, /Never claim .* unless a check ran/i);
  assert.match(rules, /email/i, "the old no-referral rule still holds");
  const prompt = botSystemPrompt({});
  assert.match(prompt, /person's own language/i);
  assert.match(prompt, /never silent/i);
  assert.match(prompt, /unless a check ran/i);
  const lines = voiceSystemRules("hola, gracias por favor");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /person's own language/);
});

test("property: an interactive turn is never silent — composeReply and voiceReply always return words", () => {
  // This exact case returned "" before the fix: a task with no body and no ack.
  const fixed = composeReply({ prompt: "add a bench row please" });
  assert.ok(fixed.trim().length > 0, "composeReply never returns an empty reply for a task");
  assert.equal(composeReply({ prompt: "hi" }), "hey", "a greeting is still one warm line");
  assert.equal(composeReply({ prompt: "thanks" }), "any time");
  const rng = seeded(21);
  for (let i = 0; i < 250; i += 1) {
    const prompt = PROMPTS[Math.floor(rng() * PROMPTS.length)];
    const body = BODIES[Math.floor(rng() * BODIES.length)];
    const ack = rng() > 0.5 ? "on it" : "";
    const out = voiceReply({ prompt, body, ack });
    assert.equal(typeof out.reply, "string");
    assert.ok(out.reply.trim().length > 0, `silent turn: prompt=${JSON.stringify(prompt)} body=${JSON.stringify(body)}`);
    assert.equal(out.silent, false);
    assert.equal(out.replies, 1);
    assert.ok(out.language.code in LANGUAGE_NAMES);
  }
});

test("property: never claim done without a check", () => {
  const noCheck = voiceReply({ prompt: "ship the router", body: "done — fixed it, tests pass and it works" });
  assert.equal(noCheck.claim.claimed, true);
  assert.equal(noCheck.claim.allowed, false, "a claim with no check is not allowed");
  assert.match(noCheck.reply, /not done yet/);
  assert.equal(/tests pass|it works|fixed it/i.test(noCheck.reply), false, "the unchecked claim is not repeated");

  const failed = voiceReply({ prompt: "ship it", body: "done, all green", checks: { ran: true, ok: false, command: "node --test", result: "1 failed" } });
  assert.equal(failed.claim.allowed, false);
  assert.match(failed.reply, /check failed/);
  assert.match(failed.reply, /node --test/);

  const passed = voiceReply({ prompt: "ship it", body: "done, the router is fixed", checks: { ran: true, ok: true, command: "node --test scripts/test-ava.mjs", result: "9 passed" } });
  assert.equal(passed.claim.allowed, true);
  assert.match(passed.reply, /done, the router is fixed/);
  assert.match(passed.reply, /checked: node --test scripts\/test-ava\.mjs \(pass\)/);

  const plain = voiceReply({ prompt: "say something", body: "here is what i found in the ledger" });
  assert.equal(plain.claim.claimed, false);
  assert.equal(plain.claim.allowed, true);
  assert.match(plain.reply, /ledger/);

  assert.equal(claimsDone("all green"), true);
  assert.equal(claimsDone("not done yet"), false);
  assert.equal(claimsDone("i have not finished"), false);
  assert.equal(claimsDone("the check failed, so it is not fixed"), false);
  assert.equal(guardClaim({ reply: "done", checks: [{ ran: false }] }).allowed, false);
  assert.equal(guardClaim({ reply: "verified", checks: [{ ran: true, exitCode: 0, command: "cargo test" }] }).allowed, true);
  assert.equal(checkEvidence([{ ran: true, ok: true }, { ran: true, ok: false }]).ok, false);
  assert.equal(checkEvidence([]).ok, false);
});

test("property: the reply is in the person's own language", () => {
  const samples = [
    ["Salamat po, kumusta ka?", "tl"],
    ["hola, gracias por tu ayuda", "es"],
    ["bonjour, merci pour votre aide", "fr"],
    ["hallo, danke für die Hilfe bitte", "de"],
    ["halo, terima kasih, apa kabar", "id"],
    ["olá, obrigado pela ajuda por favor", "pt"],
    ["你好，请问怎么设置", "zh"],
    ["こんにちは、ありがとうございます", "ja"],
    ["안녕하세요 감사합니다", "ko"],
    ["مرحبا، شكرا على المساعدة", "ar"],
    ["привет, спасибо за помощь", "ru"],
    ["नमस्ते, मदद के लिए धन्यवाद", "hi"],
    ["xin chào, cảm ơn bạn", "vi"],
    ["hello, how are you today", "en"],
    ["", "en"],
  ];
  for (const [text, code] of samples) {
    assert.equal(detectLanguage(text).code, code, `${JSON.stringify(text)} is ${code}`);
    assert.match(languageLine(text), /person's own language/);
  }
  assert.match(languageLine("Salamat po"), /Filipino\/Tagalog/);
  const tl = voiceReply({ prompt: "Salamat po, kumusta ka?", body: "" });
  assert.equal(tl.language.code, "tl");
  assert.equal(tl.reply, "sige", "the silent Filipino turn gets a Filipino ack");
  assert.equal(localLine("ack", "hola, como estas"), "un momento, lo compruebo");
  assert.equal(localLine("ack", "hey"), "", "a greeting gets no ack");
  const es = voiceReply({ prompt: "arregla el router", body: "listo, ya está hecho", checks: [] });
  assert.equal(es.language.code, "es");
  assert.match(es.reply, /aún no está hecho/, "the honest line is in Spanish");
});

test("the voice CLI guard runs and prints one ok line", () => {
  const out = execFileSync(process.execPath, ["scripts/ava-voice.mjs", "--check"], { encoding: "utf8" });
  assert.match(out, /ava-voice: ok/);
  const language = execFileSync(process.execPath, ["scripts/ava-voice.mjs", "--language", "Salamat po"], { encoding: "utf8" });
  assert.match(language, /^tl — Filipino\/Tagalog/);
  const reply = execFileSync(process.execPath, ["scripts/ava-voice.mjs", "--reply", "--prompt", "ship it", "--body", "done, tests pass"], { encoding: "utf8" });
  assert.match(reply, /not done yet/);
});
