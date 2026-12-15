#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-voice — one reply, never silent, no claim without a check, the person's
   own language.

     node scripts/ava-voice.mjs --language "Salamat po, kumusta ka?"
     node scripts/ava-voice.mjs --reply --prompt "add a bench row" --body "done, tests pass" [--check "node --test|pass"]
     node scripts/ava-voice.mjs --check

   `--check` proves the three rules the engine owns: composeReply never returns
   an empty turn, a completion claim without a passing check is replaced by an
   honest line, a passing check keeps the claim and names the check, and the
   language line plus the voice rules are in the bot prompt.
   --------------------------------------------------------------------------- */

import {
  VOICE_RULES, botSystemPrompt, composeReply,
} from "../packages/avante-engine-sdk/src/ai-cli.js";
import {
  checkEvidence, claimsDone, detectLanguage, guardClaim, languageLine, localLine, voiceReply, voiceSystemRules,
} from "../packages/avante-engine-sdk/src/voice.js";

function parseCheckSpec(spec) {
  const [command, result = "pass"] = String(spec).split("|");
  return { ran: true, ok: result !== "fail", command, result };
}

function runCheck() {
  const problems = [];
  const rules = VOICE_RULES.join(" ");
  if (!/person's own language/i.test(rules)) problems.push("VOICE_RULES has no language rule");
  if (!/never silent/i.test(rules)) problems.push("VOICE_RULES has no never-silent rule");
  if (!/Never claim .* unless a check ran/i.test(rules)) problems.push("VOICE_RULES has no check-before-done rule");
  if (!/person's own language/i.test(botSystemPrompt({}))) problems.push("botSystemPrompt does not carry the language rule");
  const silent = composeReply({ prompt: "add a bench row please" });
  if (!String(silent).trim()) problems.push("composeReply returned an empty reply for a task");
  const noCheck = voiceReply({ prompt: "add a bench row", body: "done, tests pass", checks: [] });
  if (!/not done yet/i.test(noCheck.reply) || noCheck.claim.allowed) problems.push("a claim without a check was not blocked");
  const passed = voiceReply({ prompt: "add a bench row", body: "done, tests pass", checks: { ran: true, ok: true, command: "node --test", result: "6 passed" } });
  if (!passed.claim.allowed || !/checked: node --test \(pass\)/.test(passed.reply)) problems.push("a passing check did not keep the claim with its evidence");
  const failed = voiceReply({ prompt: "add a bench row", body: "done, fixed", checks: { ran: true, ok: false, command: "node --test", result: "1 failed" } });
  if (failed.claim.allowed || !/check failed/i.test(failed.reply)) problems.push("a failed check did not block the claim");
  const tl = voiceReply({ prompt: "Salamat po, kumusta ka?", body: "" });
  if (tl.language.code !== "tl" || !tl.reply.trim()) problems.push("the Filipino sample did not answer in Filipino");
  if (voiceSystemRules("hola, gracias por tu ayuda").length !== 3) problems.push("voiceSystemRules did not return three lines");
  if (!claimsDone("all green") || claimsDone("not done yet")) problems.push("claimsDone misread a claim or a negative");
  if (!languageLine("Salamat po").includes("person's own language")) problems.push("languageLine lost its framing");
  if (checkEvidence([{ ran: true, ok: true }]).ok !== true) problems.push("checkEvidence misread a pass");
  if (!detectLanguage("gracias por favor").name) problems.push("detectLanguage has no name");
  if (localLine("ack", "hi") !== "") problems.push("a greeting was given an ack");
  if (!localLine("ack", "arregla el router").trim()) problems.push("a task got no ack");
  if (problems.length) {
    for (const problem of problems) console.error(`ava-voice: ${problem}`);
    return 1;
  }
  console.log("ava-voice: ok — one reply, never silent, no claim without a check, language line present");
  return 0;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--check")) return runCheck();
  const value = (name) => {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] ?? "" : "";
  };
  if (args.includes("--language")) {
    const text = value("language");
    const language = detectLanguage(text);
    if (args.includes("--json")) console.log(JSON.stringify({ language, line: languageLine(text) }, null, 2));
    else console.log(`${language.code} — ${language.name}\n${languageLine(text)}`);
    return 0;
  }
  if (args.includes("--reply")) {
    const checks = [];
    for (let i = 0; i < args.length; i += 1) {
      if (args[i] === "--check" && args[i + 1]) checks.push(parseCheckSpec(args[i + 1]));
    }
    const out = voiceReply({
      prompt: value("prompt"),
      ack: value("ack"),
      body: value("body"),
      quip: value("quip"),
      checks,
    });
    if (args.includes("--json")) console.log(JSON.stringify(out, null, 2));
    else console.log(out.reply);
    return 0;
  }
  console.error('usage: ava-voice --language "<text>" | --reply --prompt "<text>" --body "<text>" [--check "cmd|pass"] | --check');
  return 2;
}

process.exitCode = main();
