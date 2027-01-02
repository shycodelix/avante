#!/usr/bin/env node
/* R-389: verified project lessons only, structured status preserved, stale
   ignored, partial never reported as complete, relevant retrieval bounded. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  answerQuestion,
  buildKnowledgeIndex,
  knowledgeDocsFromParts,
  searchKnowledge,
} from "../packages/avante-engine-sdk/src/ava-index.js";
import { lessonBlock, lessonState, recordLesson } from "../packages/avante-engine-sdk/src/lessons.js";
import { parseLessons } from "../packages/avante-engine-sdk/src/knowledge.js";

const LESSONS = `# Lessons

## k-1001
module: lib/llm/router.js
trap: A generic 429 is not the daily free quota; only a confirmed numeric-zero quota exhausts the daily cap.
check: node --test scripts/test-llm.mjs
proof: site 02319cf3706c69f87e3c1f1c803a8865708b8022
status: live
license: MIT

## k-1002
module: apps/ava-desktop/crates/ava-desktop/src/process.rs
trap: Native local chat must stay on the app-owned runner and refuse oversize input honestly.
check: node --test scripts/test-ava-local.mjs (browser smoke pending)
proof: 0d5a92351912018ac91c1ab7623def2bac037af9
status: partial
license: MIT

## k-1003
module: scripts/old.mjs
trap: Old quota rule that no longer holds and must never enter retrieval.
check: old check
proof: deadbeef
status: stale 0d5a9235
license: MIT
`;

test("R-389: lesson docs preserve verified/partial status, proof, license and exclude stale", () => {
  const docs = knowledgeDocsFromParts({ lessonsText: LESSONS });
  const byId = Object.fromEntries(docs.map((doc) => [doc.source.split("#").pop(), doc]));
  assert.equal(byId["k-1001"]?.verification, "verified");
  assert.equal(byId["k-1002"]?.verification, "partial");
  assert.equal(byId["k-1003"], undefined, "stale lesson is never indexed");
  assert.match(byId["k-1001"].text, /proof: site 02319cf3/);
  assert.match(byId["k-1001"].text, /license: MIT/);
  assert.match(byId["k-1002"].text, /status: partial/);
  const entries = parseLessons(LESSONS);
  assert.equal(entries.find((entry) => entry.id === "k-1002").status, "partial");
});

test("R-389: partial evidence is a caveat, never reported as completion or fact", () => {
  const docs = knowledgeDocsFromParts({ lessonsText: LESSONS });
  const index = buildKnowledgeIndex(docs);
  const partial = answerQuestion({ question: "native local chat oversize input budget", index });
  assert.equal(partial.ok, true);
  assert.match(partial.reply, /partial evidence/i);
  assert.match(partial.reply, /not complete/i);
  assert.doesNotMatch(partial.reply, /\bverified\b/i);
  assert.doesNotMatch(partial.reply, /\b(?:done|complete|completed)\b/i.source ? /completed successfully|is complete/i : /x/);
  const verified = answerQuestion({ question: "generic 429 daily free quota", index });
  assert.equal(verified.ok, true);
  assert.match(verified.reply, /verified/i);
  assert.match(verified.reply, /02319cf3/);
  assert.match(verified.reply, /MIT/);
});

test("R-389: stale journal lessons and unrelated retrieval are excluded", () => {
  let journal = "";
  const first = recordLesson(journal, {
    task: "oversize local chat", learned: "Refuse oversize local input honestly without remote fallback",
    source: "buffy", appliesTo: "native local chat", day: "2026-12-23", proof: "site 02319cf3", license: "MIT", status: "partial",
  });
  journal = first.text;
  journal += `${JSON.stringify({ op: "stale", id: first.id, day: "2026-12-23", reason: "superseded" })}\n`;
  const second = recordLesson(journal, {
    task: "free quota", learned: "Generic 429 is not confirmed daily quota", source: "buffy",
    appliesTo: "hosted Ava", day: "2026-12-23", proof: "site 02319cf3", license: "MIT",
  });
  journal = second.text;
  const docs = knowledgeDocsFromParts({ lessonsJournal: journal });
  assert.equal(docs.some((doc) => doc.source.endsWith(`#${first.id}`)), false, "stale journal lesson is not indexed");
  const state = lessonState(journal);
  assert.equal(state.live.length, 1);
  assert.equal(recordLesson(second.text, {
    task: "free quota", learned: "Generic 429 is not confirmed daily quota", source: "buffy",
    appliesTo: "hosted Ava", day: "2026-12-23", proof: "site 02319cf3", license: "MIT",
  }).duplicate, true, "same source and meaning deduplicates");
  const block = lessonBlock(journal, { task: "native local chat" });
  assert.equal(block.includes(first.id), false, "stale lesson not in prompt block");
  assert.match(lessonBlock(recordLesson("", {
    task: "native local chat", learned: "Refuse oversize local input honestly", source: "buffy",
    appliesTo: "native local chat", day: "2026-12-23", proof: "site 02319cf3", license: "MIT", status: "partial",
  }).text, { task: "native local chat" }), /partial/i);
});

test("R-389: relevant project lessons are retrieved by meaning and unrelated prompts get none", () => {
  const docs = knowledgeDocsFromParts({ lessonsText: LESSONS });
  const index = buildKnowledgeIndex(docs);
  const hits = searchKnowledge(index, "hosted free quota generic 429", { limit: 4 });
  assert.equal(hits.some((hit) => hit.source.endsWith("#k-1001")), true);
  assert.equal(hits.some((hit) => hit.source.endsWith("#k-1002")), false);
  assert.deepEqual(searchKnowledge(index, "sourdough bread recipe", { limit: 4 }), []);
});

test("R-419: actual project lessons retire the old local chat budget and retrieve only the scoped replacement", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText });
  assert.equal(docs.some((doc) => doc.source.endsWith("#k-0026")), false, "superseded byte rule must be absent");
  const replacement = docs.find((doc) => doc.source.endsWith("#k-0029"));
  assert.equal(replacement?.verification, "partial");
  assert.match(replacement.text, /\/props.*\/v1\/chat\/completions\/input_tokens/);
  assert.match(replacement.text, /4096.*1200/);
  assert.match(replacement.text, /without remote fallback/);
  assert.match(replacement.text, /macOS installed smoke was cancelled/);
  assert.match(replacement.proof, /c331a0c08ea40a62d3daaea621fd791c758b196f/);
  const index = buildKnowledgeIndex(docs);
  const query = "debug native local chat oversize input token budget";
  const hits = searchKnowledge(index, query, { limit: 4 });
  assert.equal(hits.some((hit) => hit.source.endsWith("#k-0029")), true);
  assert.equal(hits.some((hit) => hit.source.endsWith("#k-0026")), false);
  const answer = answerQuestion({ question: query, index });
  assert.match(answer.reply, /partial evidence \(not complete\)/i);
  assert.match(answer.reply, /k-0029/);
  assert.doesNotMatch(answer.reply, /k-0026|UTF-8 byte upper bound/i);
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 })
    .some((hit) => hit.source.endsWith("#k-0029")), false);
});

test("R-422: Ava retrieves the free-lane discovery cap lesson with bounded evidence", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText });
  const entry = docs.find(doc => doc.source.endsWith("#k-0031"));
  assert.equal(entry?.verification, "verified");
  assert.match(entry.text, /cap of two.*skip additional discovered candidates/);
  assert.match(entry.text, /existing total hop and deadline budgets/);
  assert.match(entry.text, /no live model benchmark/);
  assert.match(entry.proof, /fcb80839ab1afe3f123c084746a1ea4a4c432c93/);
  const index = buildKnowledgeIndex(docs);
  const hits = searchKnowledge(index, "discovered free lane attempt cap preferred task-fit sorting", { limit: 4 });
  assert.ok(hits.some(hit => hit.source.endsWith("#k-0031")));
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 })
    .some(hit => hit.source.endsWith("#k-0031")), false);
});

test("R-423: hosted receipt durability remains partial, never the superseded claim", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText });
  assert.equal(docs.some(doc => doc.source.endsWith("#k-0030")), false);
  const entry = docs.find(doc => doc.source.endsWith("#k-0032"));
  assert.equal(entry?.verification, "partial");
  assert.match(entry.text, /private durable owner-and-target-bound intent/);
  assert.match(entry.text, /read-only plan with no dispatch/);
  assert.match(entry.proof, /f2b7a1114d57fe3d29d636297b515ced64c73a64/);
  const index = buildKnowledgeIndex(docs);
  const query = "hosted receipt durability independent process response loss worker acceptance";
  const hits = searchKnowledge(index, query, { limit: 4 });
  assert.ok(hits.some(hit => hit.source.endsWith("#k-0032")));
  assert.equal(hits.some(hit => hit.source.endsWith("#k-0030")), false);
  const answer = answerQuestion({ question: query, index });
  assert.match(answer.reply, /partial evidence \(not complete\)/i);
  assert.ok(answer.sources.some(source => source.source.endsWith("#k-0032")));
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 }).some(hit => hit.source.endsWith("#k-0032")), false);
});

test("R-486: Ava retrieves the deterministic free-lane total order lesson", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText });
  const entry = docs.find((doc) => doc.source.endsWith("#k-0034"));
  assert.equal(entry?.verification, "verified");
  assert.match(entry.text, /deterministic total order/i);
  assert.match(entry.text, /task fit descending.*observed score descending.*fresh\/unmeasured lanes at 0.*preference index ascending/i);
  assert.match(entry.text, /does not claim model quality/i);
  assert.match(entry.proof, /ae7bbd778746b4140eb982d838e8181cfea0cfe6/);
  const index = buildKnowledgeIndex(docs);
  const query = "Ava free lane deterministic total order observed score task fit preference index";
  const hits = searchKnowledge(index, query, { limit: 4 });
  assert.ok(hits.some((hit) => hit.source.endsWith("#k-0034")));
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 })
    .some((hit) => hit.source.endsWith("#k-0034")), false);
});

test("R-481: Ava retrieves the reference-only Anime.js scoped motion evaluation", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText });
  const entry = docs.find((doc) => doc.source.endsWith("#k-0035"));
  assert.equal(entry?.verification, "verified");
  assert.match(entry.text, /reference-only/i);
  assert.match(entry.text, /do not install or vendor Anime\.js or duplicate a helper/i);
  assert.match(entry.text, /not browser-confirmed/i);
  assert.match(entry.proof, /ae7bbd778746b4140eb982d838e8181cfea0cfe6/);
  const index = buildKnowledgeIndex(docs);
  const query = "Anime.js reference-only scoped motion lifecycle duplicate animation runtime PauseMenu rAF";
  const hits = searchKnowledge(index, query, { limit: 5 });
  assert.ok(hits.some((hit) => hit.source.endsWith("#k-0035")));
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 })
    .some((hit) => hit.source.endsWith("#k-0035")), false);
});

test("R-472: actual Ava CLI retrieves canonical routing lesson fresh and cached, not unrelated", (t) => {
  const root = mkdtempSync(join(tmpdir(), "ava-routing-lesson-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "knowledge"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "knowledge/LESSONS.md"), readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url)));
  writeFileSync(join(root, "docs/andrew-rules.md"), "# Offline fixture rules\nKeep local evidence scoped.\n");
  const script = fileURLToPath(new URL("./ava-ask.mjs", import.meta.url));
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  assert.match(run("build"), /rules read: yes/);
  const query = "CLI skill routing automatic whole-keyword floor entry surface";
  for (const flags of [["--fresh"], []]) {
    const answer = JSON.parse(run("ask", query, "--json", ...flags));
    assert.equal(answer.cached, flags.length === 0);
    assert.equal(answer.rulesPresent, true);
    const source = answer.sources.find(item => item.source.endsWith("#k-0036"));
    assert.ok(source, "routing lesson not retrieved by actual CLI");
    assert.match(answer.reply, /explicit --entry overrides --surface/i);
    const other = JSON.parse(run("search", "sourdough bread recipe", "--json", ...flags));
    assert.equal(other.hits.some(item => item.source.endsWith("#k-0036")), false);
  }
});

test("R-487: actual Ava CLI retrieves source-bound launch teaser draft lesson fresh and cached, not unrelated", (t) => {
  const root = mkdtempSync(join(tmpdir(), "ava-launch-teaser-lesson-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,"knowledge"));
  mkdirSync(join(root,"docs"));
  writeFileSync(join(root,"knowledge/LESSONS.md"),readFileSync(new URL("../knowledge/LESSONS.md",import.meta.url)));
  writeFileSync(join(root,"docs/andrew-rules.md"),"# Offline fixture rules\nKeep local evidence scoped.\n");
  const script=fileURLToPath(new URL("./ava-ask.mjs",import.meta.url));
  const run=(...args)=>{
    const result=spawnSync(process.execPath,[script,...args,"--root",root],{encoding:"utf8"});
    assert.equal(result.status,0,result.stderr);
    return result.stdout;
  };
  assert.match(run("build"),/rules read: yes/);
  for (const flags of [["--fresh"],[]]) {
    const answer=JSON.parse(run("ask","Clipfarm launch teaser frame-exact reference-only draft CTA hold", "--json",...flags));
    assert.equal(answer.cached,flags.length===0);
    const lesson=answer.sources.find(source=>source.source.endsWith("#k-0037"));
    assert.ok(lesson,"launch teaser lesson missing from actual Ava CLI");
    assert.match(answer.reply,/reference-only/);
    assert.match(answer.reply,/draft/);
    const unrelated=JSON.parse(run("search","sourdough bread recipe","--json",...flags));
    assert.equal(unrelated.hits.some(hit=>hit.source.endsWith("#k-0037")),false);
  }
});

test("R-485: Ava retrieves the verified vgpu headless pixel proof lesson, not unrelated", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText });
  const entry = docs.find((doc) => doc.source.endsWith("#k-0038"));
  assert.equal(entry?.verification, "verified");
  assert.match(entry.text, /optional isolated QA-only shader check/i);
  assert.match(entry.text, /mock checks command\/resource lifecycle only and never proves shader pixels/i);
  assert.match(entry.text, /inverted gradient 6\/6/i);
  assert.match(entry.text, /no device performance or visual-gameplay claim/i);
  assert.match(entry.proof, /3b54f8d4a5cb1add78965861cb3656b096077b2c/);
  const index = buildKnowledgeIndex(docs);
  const query = "vgpu 0.7.1 optional QA shader check Dawn CPU readback golden pixel inverted gradient fail-before";
  const hits = searchKnowledge(index, query, { limit: 5 });
  assert.ok(hits.some((hit) => hit.source.endsWith("#k-0038")));
  assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 })
    .some((hit) => hit.source.endsWith("#k-0038")), false);
});

test("R-488: actual Ava CLI retrieves source-isolated series kit episode packaging fresh and cached, not unrelated", (t) => {
  const root = mkdtempSync(join(tmpdir(), "ava-series-kit-lesson-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,"knowledge"));
  mkdirSync(join(root,"docs"));
  writeFileSync(join(root,"knowledge/LESSONS.md"),readFileSync(new URL("../knowledge/LESSONS.md",import.meta.url)));
  writeFileSync(join(root,"docs/andrew-rules.md"),"# Offline fixture rules\nKeep local evidence scoped.\n");
  const script=fileURLToPath(new URL("./ava-ask.mjs",import.meta.url));
  const run=(...args)=>{
    const result=spawnSync(process.execPath,[script,...args,"--root",root],{encoding:"utf8"});
    assert.equal(result.status,0,result.stderr);
    return result.stdout;
  };
  assert.match(run("build"),/rules read: yes/);
  for (const flags of [["--fresh"],[]]) {
    const answer=JSON.parse(run("ask","Clipfarm series kit episode packaging sponsor disclosure source-isolated draft", "--json",...flags));
    assert.equal(answer.cached,flags.length===0);
    assert.ok(answer.sources.some(source=>source.source.endsWith("#k-0039")));
    assert.match(answer.reply,/series kit/i);
    assert.match(answer.reply,/request-only/i);
    const unrelated=JSON.parse(run("search","sourdough bread recipe","--json",...flags));
    assert.equal(unrelated.hits.some(hit=>hit.source.endsWith("#k-0039")),false);
  }
});

function indexedLessonCli(t) {
  const root = mkdtempSync(join(tmpdir(), "ava-indexed-lesson-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "knowledge"));
  mkdirSync(join(root, "docs"));
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  writeFileSync(join(root, "knowledge/LESSONS.md"), lessonsText);
  writeFileSync(join(root, "docs/andrew-rules.md"), "# Offline fixture rules\nKeep local evidence scoped.\n");
  const script = fileURLToPath(new URL("./ava-ask.mjs", import.meta.url));
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  assert.match(run("build"), /rules read: yes/);
  return { lessonsText, run };
}

test("R-491: actual Ava CLI retrieves the original Kanda radio fixture evidence, not a release claim", (t) => {
  const { lessonsText, run } = indexedLessonCli(t);
  const entry = knowledgeDocsFromParts({ lessonsText }).find(doc => doc.source.endsWith("#k-0040"));
  assert.equal(entry?.verification, "verified");
  assert.match(entry.text, /no consumer playback or public music release/i);
  assert.match(entry.proof, /1418970/);
  for (const flags of [["--fresh"], []]) {
    const answer = JSON.parse(run("ask", "Kanda radio original instrumental fixture source hash MP3 decoded rights", "--json", ...flags));
    assert.equal(answer.cached, flags.length === 0);
    assert.ok(answer.sources.some(source => source.source.endsWith("#k-0040")));
    assert.match(answer.reply, /original Kanda radio fixture/i);
    const other = JSON.parse(run("search", "sourdough bread recipe", "--json", ...flags));
    assert.equal(other.hits.some(hit => hit.source.endsWith("#k-0040")), false);
  }
});

test("R-339: playtest receipt is available for Kanda development, not travel or another game", (t) => {
  const { lessonsText, run } = indexedLessonCli(t);
  const id = "knowledge/LESSONS.md#k-0041";
  const entry = knowledgeDocsFromParts({ lessonsText }).find(doc => doc.source === id);
  assert.equal(entry?.verification, "verified");
  assert.match(lessonsText, /MarkBai's 15-repo game-development post \(https:\/\/x\.com\/MarkBaii\/status\/2135318061641281725\)/);
  assert.match(entry.text, /MarkBai's 15-repo game-development post/);
  assert.match(entry.text, /greybox one playable room or street before adding art or expanding the map/i);
  assert.match(entry.text, /playable, scripted and render-only proof separately/i);
  assert.match(entry.text, /no engine migration, paid tool, new MCP authority, model, copied game asset or duplicate installer/i);
  assert.match(entry.proof, /kanda-archive-browser/);
  assert.match(entry.proof, /390 touch emulation is not a physical phone/i);
  for (const flags of [["--fresh"], []]) {
    const ask = (query) => JSON.parse(run("ask", query, "--json", ...flags));
    const answer = ask("How should we playtest the Kanda penthouse archive return before expanding the map?");
    assert.equal(answer.cached, flags.length === 0);
    const receipt = answer.sources.find(hit => hit.source === id);
    assert.ok(receipt, "missing Kanda playtest receipt");
    assert.match(answer.reply, /greybox/i);
    assert.equal(receipt.verification, "verified");
    assert.match(receipt.proof, /51749831485\/job\/159981085364/);
    assert.match(receipt.proof, /not touch, physical hardware/i);
    assert.ok(ask("How can we verify the Room 03 archive return in Kanda?").sources.some(hit => hit.source === id));
    assert.ok(ask("How should we verify Kanda street player input?").sources.some(hit => hit.source === id));
    for (const query of [
      "Where should I stay in Kanda on my trip?",
      "Can you verify my hotel room booking in Kanda?",
      "Can you verify the street address of my hotel in Kanda?",
      "How do we playtest the archive room return path in another game?",
      "What is the rights review for the original Kanda radio fixture?",
    ]) {
      assert.ok(!ask(query).sources.some(hit => hit.source === id), query);
    }
  }
});

test("R-494: actual local Ava retrieves precise speech-lock draft evidence, not unrelated recipe advice", (t) => {
  const { run } = indexedLessonCli(t);
  const id = "knowledge/LESSONS.md#k-0043";
  for (const flags of [["--fresh"], []]) {
    const answer=JSON.parse(run("ask","Clipfarm speech-lock caller-reviewed transcript cue token source digest unchanged audio","--json",...flags));
    assert.equal(answer.cached,flags.length===0);
    const receipt=answer.sources.find(hit=>hit.source===id);
    assert.ok(receipt,"missing speech-lock receipt");
    assert.equal(receipt.verification,"verified");
    assert.match(answer.reply,/speech-lock/i);
    assert.match(answer.reply,/not independent audio\/ASR verification/i);
    const unrelated=JSON.parse(run("search","sourdough bread recipe","--json",...flags));
    assert.equal(unrelated.hits.some(hit=>hit.source===id),false);
  }
});


test("R-580: actual local Ava retrieves bounded Clipfarm trial-result evaluation evidence, not unrelated", (t) => {
  const { run } = indexedLessonCli(t);
  const id = "knowledge/LESSONS.md#k-0049";
  for (const flags of [["--fresh"], []]) {
    const answer = JSON.parse(run("ask", "Clipfarm trial-result evaluation supplied impressions baseline median Wilson uncertainty no winner", "--json", ...flags));
    assert.equal(answer.cached, flags.length === 0);
    const receipt = answer.sources.find((hit) => hit.source === id);
    assert.ok(receipt, "missing trial-result evaluation receipt");
    assert.equal(receipt.verification, "verified");
    assert.match(answer.reply, /review-only draft/i);
    assert.match(answer.reply, /owner-supplied observations/i);
    const unrelated = JSON.parse(run("search", "sourdough bread recipe", "--json", ...flags));
    assert.equal(unrelated.hits.some((hit) => hit.source === id), false);
  }
});

test("R-577: FreeAI project reference is vetted evidence and not a provider activation", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const entries = parseLessons(lessonsText);
  assert.equal(entries.filter(entry => entry.id === "k-0045").length, 1);
  const docs = knowledgeDocsFromParts({ lessonsText });
  const reference = docs.find(doc => doc.source === "knowledge/LESSONS.md#k-0045");
  assert.equal(reference?.verification, "verified");
  assert.match(reference.text, /reference-only/i);
  assert.match(reference.text, /no provider enabled/i);
  assert.match(reference.text, /no Codex replacement or allowance-saving proof/i);
  assert.match(reference.text, /private.*unknown.*local-only/i);
  assert.match(reference.proof, /86964713a357a11ee7bbc6b2611ff6d6bcf08db7/);
  const hits = searchKnowledge(buildKnowledgeIndex(docs), "Ava FreeAI offline routing reference privacy attribution", { limit: 4 });
  assert.ok(hits.some(hit => hit.source === reference.source));
});

test("R-577: actual offline Ava fresh and cached answers scope the FreeAI reference and avoid casual identity leakage", (t) => {
  const root = mkdtempSync(join(tmpdir(), "ava-freeai-evidence-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "knowledge"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "knowledge/LESSONS.md"), readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url)));
  writeFileSync(join(root, "docs/andrew-rules.md"), "# Offline fixture rules\nKeep local evidence scoped.\n");
  const ledgerText = readFileSync(new URL("../ROADMAP_LEDGER.md", import.meta.url), "utf8");
  const ledgerRow = ledgerText.split("\n").find(line => line.startsWith("| R-577 |"));
  assert.ok(ledgerRow, "canonical R-577 roadmap row");
  const oldLedgerRow = ledgerText.split("\n").find(line => line.startsWith("| R-486 |"));
  assert.ok(oldLedgerRow, "existing canonical R-486 roadmap row");
  writeFileSync(join(root, "ROADMAP_LEDGER.md"), [ledgerRow, oldLedgerRow].join("\n") + "\n");
  writeFileSync(join(root, "docs/FREEAI-OFFLINE-REFERENCE.md"), readFileSync(new URL("../docs/FREEAI-OFFLINE-REFERENCE.md", import.meta.url)));
  const script = fileURLToPath(new URL("./ava-ask.mjs", import.meta.url));
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  assert.match(run("build"), /rules read: yes/);
  const id = "knowledge/LESSONS.md#k-0045";
  const row = "ROADMAP_LEDGER.md#R-577";
  const scoped = source => source === row || source === id || source.startsWith("docs/FREEAI-OFFLINE-REFERENCE.md#");
  for (const flags of [["--fresh"], []]) {
    const ask = query => JSON.parse(run("ask", query, "--json", ...flags));
    for (const question of [
      "What is Ava's FreeAI offline routing reference and privacy attribution evidence?",
      "Can Avante use FreeAI as a verified routing evaluation for quota and eligibility?",
      "Does FreeAI replace Codex or prove allowance savings?",
      "Ava, can we use FreeAI without workplace credits?",
      "Should Ava use FreeAI for free model fallback?",
      "Could FreeAI handle my local-only Ava prompts?",
      "Would FreeAI be a sensible model provider for Ava?",
      "Could Ava send private project data to FreeAI?",
      "Can Ava evaluate FreeAI pricing for a parody song pipeline?",
      "Ava, tell me whether FreeAI pricing applies to song generation without workplace credits.",
      "Ava, write an evaluation of FreeAI privacy for a song pipeline.",
    ]) {
      const answer = ask(question);
      assert.equal(answer.cached, flags.length === 0);
      const lesson = answer.sources.find(source => source.source === id);
      assert.ok(lesson, question);
      assert.equal(lesson.verification, "verified");
      assert.match(answer.reply, /reference-only/i);
      assert.match(answer.reply, /no provider enabled/i);
      assert.match(answer.reply, /no Codex replacement or allowance-saving proof/i);
      assert.match(lesson.proof, /86964713a357a11ee7bbc6b2611ff6d6bcf08db7/);
    }
    for (const question of [
      "Hello Ava, how are you?",
      "What model are you using?",
      "Ava, are you FreeAI?",
      "Ava, what is the FreeAI model identity?",
      "Tell me about FreeAI",
      "What is FreeAI's model name?",
      "Can you write a FreeAI joke for Ava?",
      "Hey Ava, write a silly joke about FreeAI pricing.",
      "Ava, write a FreeAI routing parody song.",
      "Can you write a funny caption for Ava about FreeAI routing?",
      "Ava, what model provider are you using, FreeAI?",
      "Ava, are you using FreeAI as your provider?",
      "Ava, what is your model provider, FreeAI?",
      "Can you tell me which model provider you are using, FreeAI, Ava?",
      "Ava, are you actually using FreeAI as your provider?",
      "Is FreeAI the provider you are using, Ava?",
      "Sourdough bread recipe",
      "Ava free lane deterministic total order observed score task fit preference index",
    ]) {
      const answer = ask(question);
      assert.equal(answer.sources.some(source => scoped(source.source)), false, question);
      assert.doesNotMatch(answer.reply, /FreeAI|Cheaper Inference/i, question);
      const search = JSON.parse(run("search", question, "--json", ...flags));
      assert.equal(search.hits.some(hit => scoped(hit.source)), false, question);
    }
    const status = ask("What is the status of R-577?");
    assert.ok(status.sources.some(source => source.source === row), "explicit roadmap ID still retrieves");
    const oldStatus = ask("What is the status of R-486?");
    assert.ok(oldStatus.sources.some(source => source.source === "ROADMAP_LEDGER.md#R-486"), "existing roadmap ID still retrieves");
    const old = ask("Ava free lane deterministic total order observed score task fit preference index");
    assert.ok(old.sources.some(source => source.source === "knowledge/LESSONS.md#k-0034"), "existing routing lesson must still retrieve");
  }
});

test("R-579: actual offline Ava fresh and cached retrieval scopes Blender Skills and PS2 asset handoff guidance", (t) => {
  const root = mkdtempSync(join(tmpdir(), "ava-blender-skills-evidence-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "knowledge"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "knowledge/LESSONS.md"), readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url)));
  writeFileSync(join(root, "docs/andrew-rules.md"), "# Offline fixture rules\nKeep local evidence scoped.\n");
  writeFileSync(join(root, "docs/BLENDER-SKILLS-REFERENCE.md"), readFileSync(new URL("../docs/BLENDER-SKILLS-REFERENCE.md", import.meta.url)));
  const ledgerText = readFileSync(new URL("../ROADMAP_LEDGER.md", import.meta.url), "utf8");
  const ledgerRow = ledgerText.split("\n").find(line => line.startsWith("| R-579 |"));
  assert.ok(ledgerRow, "canonical R-579 roadmap row");
  const oldLedgerRow = ledgerText.split("\n").find(line => line.startsWith("| R-486 |"));
  assert.ok(oldLedgerRow, "existing canonical R-486 roadmap row");
  writeFileSync(join(root, "ROADMAP_LEDGER.md"), [ledgerRow, oldLedgerRow].join("\n") + "\n");
  const script = fileURLToPath(new URL("./ava-ask.mjs", import.meta.url));
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  assert.match(run("build"), /rules read: yes/);
  const id = "knowledge/LESSONS.md#k-0048";
  const row = "ROADMAP_LEDGER.md#R-579";
  const scoped = source => source === row || source === id || source.startsWith("docs/BLENDER-SKILLS-REFERENCE.md#");
  for (const flags of [["--fresh"], []]) {
    const ask = query => JSON.parse(run("ask", query, "--json", ...flags));
    const search = query => JSON.parse(run("search", query, "--json", ...flags));
    for (const question of [
      "What is the Blender Skills catalog and PS2 asset handoff reference?",
      "How do we check PS2 static prop scale axis facing pivot and target loader import?",
      "Does export success prove target-loader import for a Blender GLB asset with embedded texture?",
      "How should we record provenance, budgets and receipt for a Blender PS2 asset handoff?",
    ]) {
      const answer = ask(question);
      assert.equal(answer.cached, flags.length === 0, question);
      assert.ok(answer.sources.some(source => scoped(source.source)), question);
      assert.match(answer.reply, /reference only|reference catalog|PS2 static|target import|target-loader/i, question);
      const hits = search(question);
      assert.equal(hits.cached, flags.length === 0, question);
      assert.ok(hits.hits.some(hit => scoped(hit.source)), question);
    }
    for (const question of [
      "Hello Ava, how are you?",
      "What model are you using?",
      "How much is the Pro subscription for the model provider?",
      "Write a funny Blender asset export joke for Ava.",
      "Clipfarm speech-lock video creator brief thumbnail pipeline",
      "Clipfarm video export target loader for a Blender asset",
      "Kanda lounge satin oak floor albedo normal roughness Blender header",
      "Kanda lounge wood_floor satin oak albedo roughness normal",
      "Sourdough bread recipe",
    ]) {
      const answer = ask(question);
      assert.equal(answer.sources.some(source => scoped(source.source)), false, question);
      assert.doesNotMatch(answer.reply, /k-0048|BLENDER-SKILLS-REFERENCE|R-579/, question);
      const hits = search(question);
      assert.equal(hits.hits.some(hit => scoped(hit.source)), false, question);
    }
    const status = ask("What is the status of R-579?");
    assert.ok(status.sources.some(source => source.source === row), "explicit R-579 status still retrieves");
    const old = ask("Kanda lounge satin oak floor albedo normal roughness Blender header");
    assert.ok(old.sources.some(source => source.source === "knowledge/LESSONS.md#k-0047"), "existing floor lesson must still retrieve");
    assert.equal(old.sources.some(source => scoped(source.source)), false);
    const oldStatus = ask("What is the status of R-486?");
    assert.ok(oldStatus.sources.some(source => source.source === "ROADMAP_LEDGER.md#R-486"), "existing roadmap ID still retrieves");
  }
});

test("R-477: Ava retrieves the Kanda gait and window-city lessons as partial evidence", () => {
  const lessonsText = readFileSync(new URL("../knowledge/LESSONS.md", import.meta.url), "utf8");
  const docs = knowledgeDocsFromParts({ lessonsText }), index = buildKnowledgeIndex(docs);
  for (const [id, query, fact] of [
    ["#k-0051", "walk and run clips foot sliding at the engine speed", /plant/i],
    ["#k-0052", "window city skyline draw order lit windows speckle", /flat varying/i],
  ]) {
    const entry = docs.find((doc) => doc.source.endsWith(id));
    assert.equal(entry?.verification, "partial", id);
    assert.match(entry.text, fact);
    assert.ok(searchKnowledge(index, query, { limit: 4 }).some((hit) => hit.source.endsWith(id)), `${id} answers "${query}"`);
    assert.equal(searchKnowledge(index, "sourdough bread recipe", { limit: 4 }).some((hit) => hit.source.endsWith(id)), false);
  }
  assert.match(answerQuestion({ question: "walk and run clips foot sliding at the engine speed", index }).reply, /partial evidence \(not complete\)/i);
});
