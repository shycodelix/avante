/* ---------------------------------------------------------------------------
   test-absorb — the absorb pass's ledger, candidates, plugins, skills router,
   panel, whisper worker, game loop and OG cards.

   Every bug fixed here has a property test that would fail on the old code:
   - the skill router ignored a caller's `limit` above two (cap test);
   - a normalized plugin manifest with no `skills` failed to re-validate.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ABSORB_LINK_COUNT,
  candidateErrors,
  copiedRepos,
  isPermissiveAbsorbLicence,
  RESTRICTED_ABSORB_LICENCES,
  validateAbsorbLedger,
  validateCandidates,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import {
  manifestFromRuntimePlugin,
  pluginManifestErrors,
  validatePluginManifest,
} from "../packages/avante-engine-sdk/src/plugin-manifest.js";
import { PLUGINS } from "../packages/avante-engine-sdk/src/plugins/index.js";
import { pickSkills, MAX_SKILLS_PER_REQUEST, skillsLine } from "../packages/avante-engine-sdk/src/skills.js";
import {
  addApproval,
  approvalInboxText,
  APPROVAL_MODES,
  createApprovalInbox,
  createToolCall,
  cycleApprovalMode,
  decideApproval,
  finishToolCall,
  formatTimer,
  parseApprovalReply,
  pendingApprovals,
  renderApprovalInbox,
  renderToolCallCard,
  toolCallView,
} from "../packages/avante-engine-sdk/src/panel.js";
import {
  parseWhisperJson,
  segmentsToCues,
  toSrt,
  toVtt,
  transcriptText,
} from "../packages/avante-engine-sdk/src/whisper.js";
import {
  GAME_LOOP_STAGES,
  MAX_SCORES,
  addHighScore,
  createGameProject,
  finishStage,
  highScoreTable,
  nextGame,
} from "../packages/avante-engine-sdk/src/game-studio.js";
import { OG_HEIGHT, OG_WIDTH, renderOgCard, renderOgHtml, renderOgSvg } from "../packages/avante-engine-sdk/src/og-cards.js";
import { checkAbsorb } from "./check-absorb.mjs";
import { routeSkills } from "./skill-route.mjs";
import { taskSkillPicks, runTask, reportLines } from "./bot-task.mjs";
import { pickForRow } from "./heartbeat.mjs";
import { runWhisper } from "./whisper-worker.mjs";
import { writeOgCard } from "./og-card.mjs";
import { renderLedgerDoc, main as ledgerMain } from "./absorb-ledger.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ledger = JSON.parse(readFileSync(join(ROOT, "registry/absorb-ledger.json"), "utf8"));
const candidates = JSON.parse(readFileSync(join(ROOT, "registry/absorb-candidates.json"), "utf8"));
const registry = JSON.parse(readFileSync(join(ROOT, "registry/skills.json"), "utf8"));
const licences = JSON.parse(readFileSync(join(ROOT, "licenses.json"), "utf8"));

/** Deterministic pseudo-random numbers, so a property test never flakes. */
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}
const pickOne = (rng, list) => list[Math.floor(rng() * list.length)];

/* ----------------------------- ledger ----------------------------- */

test(`the absorb ledger has one complete row per link, 1..${ABSORB_LINK_COUNT}`, () => {
  validateAbsorbLedger(ledger);
  assert.equal(ledger.rows.length, ABSORB_LINK_COUNT);
  assert.deepEqual(ledger.rows.map((row) => row.link), Array.from({ length: ABSORB_LINK_COUNT }, (_, i) => i + 1));
  for (const row of ledger.rows) {
    assert.match(row.commit, /^[0-9a-f]{40}$/);
    assert.ok(row.taken && row.skipped && row.speed, `row ${row.link} has a missing field`);
    assert.ok(!/speedup|faster/i.test(row.speed) || /no speed|no before\/after|bundle-size gate/i.test(row.speed), `row ${row.link} makes an unmeasured speed claim`);
    if (row.copied.length) {
      assert.ok(isPermissiveAbsorbLicence(row.spdx), `row ${row.link} copies under ${row.spdx}`);
      assert.ok(row.licenseFile && row.licenseSha256, `row ${row.link} has no pinned licence file`);
    }
  }
});

test("every copied file exists, has one ledger row and one licenses.json entry", () => {
  const repos = copiedRepos(ledger);
  assert.ok(repos.size >= 14);
  for (const row of ledger.rows) {
    for (const file of row.copied) assert.ok(existsSync(join(ROOT, file)), `${file} is missing`);
  }
  assert.ok(ledger.rows.every((row) => !row.copied.length || !RESTRICTED_ABSORB_LICENCES.includes(row.spdx)));
  for (const link of [11, 13, 17, 24, 25, 29, 37]) {
    const row = ledger.rows.find((entry) => entry.link === link);
    assert.deepEqual(row.copied, [], `restricted link ${link} must not copy files`);
  }
  for (const repo of ["wrong-nebula/sculta", "ahujasid/mcp-for-blender", "nevertoday/world-traditional-colors", "remotion-dev/remotion"]) {
    const row = ledger.rows.find((entry) => entry.repo === repo);
    assert.deepEqual(row.copied, [], `${repo} must stay outside the MIT tree`);
    assert.ok(!licences.entries.some((entry) => String(entry.source).toLowerCase().includes(repo.toLowerCase())), `${repo} has a licence entry`);
  }
  for (const key of repos.keys()) {
    const repo = key.split("@")[0];
    assert.ok(licences.entries.some((entry) => String(entry.source).includes(`github.com/${repo}`)), `${repo} has no licenses.json entry`);
  }
  assert.ok(licences.entries.every((entry) => isPermissiveAbsorbLicence(entry.licence)
    || (entry.separateProcess === true && /AGPL/i.test(String(entry.licence))
      && entry.paths?.every((prefix) => prefix.startsWith("vendor/free-claude-code/")))
    || (entry.optIn === true && entry.licence === "GPL-3.0"
      && entry.paths?.length > 0 && entry.paths.every((prefix) => prefix.startsWith("vendor/")))));
});

test("property: every whole vendor row is counted separately from references", () => {
  const fixture = structuredClone(ledger);
  const whole = fixture.rows.filter((row) => row.vendored);
  const uncopied = fixture.rows.filter((row) => !row.copied.length).length;
  for (let n = whole.length; n >= 0; n--) {
    const doc = renderLedgerDoc(fixture);
    assert.ok(doc.includes(`- Whole vendor trees: ${n}\n`));
    assert.ok(doc.includes(`- Ideas/reference/link-only rows: ${uncopied - n}\n`));
    if (n) delete whole[n - 1].vendored;
  }
});

test("the generated ledger document and the absorb gate agree with the tree", () => {
  assert.deepEqual(checkAbsorb(), []);
  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync(join(ROOT, "docs/ABSORB-LEDGER.md"), "utf8"));
  assert.equal(ledgerMain(["--check"]), 0);
  assert.match(generated, /^# Absorb ledger/);
  assert.match(generated, new RegExp(`\\| ${ABSORB_LINK_COUNT} \\|`));
});

/* ----------------------------- candidates ----------------------------- */

test("fonts, icons and capture tools are candidates, not adopted dependencies", () => {
  validateCandidates(candidates);
  const repos = candidates.candidates.map((candidate) => candidate.repo);
  for (const required of [
    "pqoqubbw/icons", "itshover/itshover", "basmilius/meteocons", "lobehub/lobe-icons", "pheralb/svgl",
    "arrowtype/recursive", "0xType/0xProto", "zumerlab/snapdom", "kane50613/takumi",
  ]) {
    assert.ok(repos.includes(required), `${required} candidate is missing`);
  }
  for (const candidate of candidates.candidates) {
    assert.equal(candidate.adopted, false, `${candidate.id} must not be adopted without a bundle measurement`);
    assert.equal(candidate.measuredBytes, null);
  }
  const matcaps = candidates.candidates.find((candidate) => candidate.repo === "nidorx/matcaps");
  assert.ok(candidateErrors({ ...matcaps, adopted: true, measuredBytes: 100 }).some((error) => /cannot be adopted/.test(error)));
});

test("property: an over-budget, unmeasured or restricted candidate is never adoptable", () => {
  const rng = seeded(7);
  const base = candidates.candidates.find((candidate) => candidate.repo === "pqoqubbw/icons");
  for (let i = 0; i < 100; i += 1) {
    const budget = 1 + Math.floor(rng() * 500000);
    const over = Math.floor(rng() * 3) === 0;
    const measured = over ? budget + 1 + Math.floor(rng() * 1000) : 1 + Math.floor(rng() * budget);
    const licence = pickOne(rng, ["MIT", "Apache-2.0", "GPL-3.0", "LicenseRef-Remotion", "NOASSERTION"]);
    const candidate = { ...base, budgetBytes: budget, adopted: true, measuredBytes: rng() < 0.15 ? null : measured, spdx: licence };
    const errors = candidateErrors(candidate);
    if (!isPermissiveAbsorbLicence(licence)) assert.ok(errors.some((error) => /cannot be adopted/.test(error)));
    if (candidate.measuredBytes === null) assert.ok(errors.some((error) => /no measured bundle size/.test(error)));
    else if (candidate.measuredBytes > budget) assert.ok(errors.some((error) => /over the/.test(error)));
    else if (isPermissiveAbsorbLicence(licence)) assert.equal(errors.length, 0);
    if (errors.length) assert.throws(() => validateCandidates({ candidates: [candidate] }), /./);
    else validateCandidates({ candidates: [candidate] });
  }
});

/* ----------------------------- plugin manifests ----------------------------- */

test("all seven runtime plugins have a validating aligned manifest", () => {
  assert.equal(PLUGINS.length, 7);
  for (const descriptor of PLUGINS) {
    const path = join(ROOT, `plugins/${descriptor.id}/.codex-plugin/plugin.json`);
    const manifest = JSON.parse(readFileSync(path, "utf8"));
    assert.deepEqual(pluginManifestErrors(manifest), [], `${descriptor.id} manifest is invalid`);
    const checked = validatePluginManifest(manifest);
    assert.equal(checked.name, descriptor.id);
    assert.equal(checked.license, descriptor.licence);
    // The normalized manifest must validate again (bug fixed: empty skills array failed).
    assert.equal(pluginManifestErrors(checked).length, 0);
    assert.equal(pluginManifestErrors(manifestFromRuntimePlugin(descriptor)).length, 0);
  }
});

test("property: a broken manifest is rejected and a valid manifest validates again", () => {
  const rng = seeded(19);
  const valid = manifestFromRuntimePlugin(PLUGINS[0]);
  for (let i = 0; i < 100; i += 1) {
    const mutated = JSON.parse(JSON.stringify(valid));
    const kind = Math.floor(rng() * 6);
    if (kind === 0) mutated.name = pickOne(rng, ["", "Bad Name", "UPPER", "-start"]);
    else if (kind === 1) mutated.license = pickOne(rng, ["GPL-3.0", "LicenseRef-Remotion", "", "NOASSERTION"]);
    else if (kind === 2) mutated.author = {};
    else if (kind === 3) mutated.skills = "./../outside";
    else if (kind === 4) mutated.commands = [{ id: "same", summary: "a" }, { id: "same", summary: "b" }];
    else mutated.version = "one";
    assert.ok(pluginManifestErrors(mutated).length > 0, `mutation ${kind} was accepted`);
    assert.equal(pluginManifestErrors(validatePluginManifest(valid)).length, 0);
  }
});

/* ----------------------------- skills router ----------------------------- */

test("all 16 absorbed skills are routed and have a SKILL.md", () => {
  const absorbed = registry.skills.filter((skill) => skill.source === "absorbed");
  assert.equal(absorbed.length, 16);
  for (const skill of absorbed) {
    assert.ok(skill.file && existsSync(join(ROOT, skill.file)), `${skill.name} file missing`);
    const text = readFileSync(join(ROOT, skill.file), "utf8");
    assert.match(text, /^---\n[\s\S]*?name:\s*\S/);
    assert.match(text, /licence:\s*(MIT|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|ISC|CC0-1\.0|Unlicense|OFL-1\.1)/);
  }
});

test("key requests pick one or two absorbed skills, and never more than two", () => {
  const cases = [
    ["motion design easing and choreography for the entrance", "avante", "chat", "motion-design"],
    ["motion skills for a kinetic type lower third", "avante", "chat", "motion-skills"],
    ["styleseed design method and interaction pattern", "avante", "command", "styleseed"],
    ["motion anything motion recipe with a soft landing", "avante", "chat", "motion-anything"],
    ["imagegen prompt for a bitmap asset", "avante", "chat", "imagegen"],
    ["hatch pet avatar sprite states", "avante", "chat", "hatch-pet"],
    ["speech tts voiceover narration", "avante", "chat", "speech"],
    ["local whisper voice note caption cues", "avante", "heartbeat", "whisper"],
    ["video-use clip cut from the recording", "avante", "chat", "video-use"],
    ["rea-video reel beat sheet", "avante", "chat", "rea-video"],
    ["game studio playtest high scores game loop", "avante", "chat", "game-studio"],
    ["hyperframes html video render composition", "avante", "chat", "hyperframes"],
    ["huashu motion explainer story through-line", "avante", "chat", "huashu-motion"],
    ["three.js scene orbit controls", "avante", "chat", "open-3d-skills"],
    ["web design direction and design slop", "avante", "chat", "mengto-web-design"],
    ["light a threejs rim light", "avante", "chat", "mengto-threejs"],
  ];
  for (const [text, repo, surface, expected] of cases) {
    const picks = pickSkills({ registry, text, repo, surface });
    assert.ok(picks.length >= 1 && picks.length <= MAX_SKILLS_PER_REQUEST, `${text} picked ${picks.length}`);
    assert.ok(picks.some((pick) => pick.name === expected), `${text} picked ${picks.map((p) => p.name).join(", ")} instead of ${expected}`);
  }
});

test("property: the router cap holds for any caller limit (bug fixed: limit > 2 was honoured)", () => {
  const rng = seeded(23);
  const names = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"];
  for (let i = 0; i < 100; i += 1) {
    const count = 1 + Math.floor(rng() * names.length);
    const randomRegistry = {
      skills: names.slice(0, count).map((name) => ({
        name,
        when: "build the engine",
        keywords: ["engine"],
        cost: pickOne(rng, ["cheap", "normal", "heavy"]),
        applies_to: ["chat", "command", "heartbeat"],
        scope: null,
        repo: "shycodelix/avante",
        licence: "MIT",
        path: "registry/skills.json",
      })),
    };
    const limit = Math.floor(rng() * 10);
    const picks = pickSkills({ registry: randomRegistry, text: "build the engine", repo: "avante", surface: "command", limit });
    assert.ok(picks.length <= MAX_SKILLS_PER_REQUEST, `limit ${limit} returned ${picks.length}`);
    assert.equal(picks.length, Math.min(limit, MAX_SKILLS_PER_REQUEST, count));
  }
});

test("the same router serves the CLI, the Ava bot task and heartbeats", () => {
  const text = "a Rust and WASM change to the engine crate: cargo build and wasm-bindgen";
  const cli = routeSkills({ root: ROOT, text, repo: "avante", surface: "heartbeat", limit: 5 });
  const bot = taskSkillPicks({ id: "share", goal: text, steps: [] }, { registry, repo: "avante", surface: "heartbeat" });
  const beat = pickForRow({ item: text, files: "crates/engine/src/lib.rs", repo: "avante" }, { registry });
  assert.ok(cli.length >= 1 && cli.length <= 2);
  assert.deepEqual(bot.map((pick) => pick.name), cli.map((pick) => pick.name));
  assert.deepEqual(beat.map((pick) => pick.name), cli.map((pick) => pick.name));
  assert.equal(skillsLine(cli), `skills: ${cli.map((pick) => pick.name).join(", ")}`);

  const out = spawnSync(process.execPath, ["scripts/skill-route.mjs", "--json", "--text", text, "--repo", "avante", "--surface", "heartbeat", "--limit", "5"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  const json = JSON.parse(out.stdout);
  assert.deepEqual(json.picks.map((pick) => pick.name), cli.map((pick) => pick.name));
  assert.ok(json.picks.length <= 2);
});

test("a bot owner choice waits with one line and a yes/no inbox item", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-absorb-bot-"));
  const task = { id: "ask", goal: "set the sponsor price", state: "open", steps: [{ text: "set the sponsor price", check: "true", state: "open" }] };
  const result = runTask(task, { root, registry, repo: "avante", surface: "chat" });
  const lines = reportLines(result);
  assert.equal(lines.length, 1);
  assert.equal((lines[0].match(/\?/g) ?? []).length, 1);
  assert.equal(pendingApprovals(result.inbox).length, 1);
  assert.match(result.approvalText, /Reply yes or no\./);
  assert.ok(result.skills.length <= 2);
  const decision = parseApprovalReply("yes");
  assert.equal(decision, "yes");
  const decided = decideApproval(result.inbox, pendingApprovals(result.inbox)[0].id, decision);
  assert.equal(pendingApprovals(decided).length, 0);
  assert.throws(() => decideApproval(decided, pendingApprovals(result.inbox)[0].id, "no"), /already approved/);
});

/* ----------------------------- panel ----------------------------- */

test("tool-call cards show a live timer, then a final status", () => {
  const call = createToolCall({ id: "t1", name: "read_file", args: { path: "a.js" }, startedAt: 1000, mode: "bogus" });
  assert.equal(call.mode, "suggest");
  const running = toolCallView(call, 3500);
  assert.equal(running.statusText, "running");
  assert.equal(running.timer, "2.5s");
  assert.equal(running.elapsedMs, 2500);
  const done = finishToolCall(call, { ok: true, result: "ok", now: 6000 });
  assert.equal(done.status, "done");
  assert.equal(done.endedAt, 6000);
  const card = renderToolCallCard(done, 99999);
  assert.match(card, /data-status="done"/);
  assert.match(card, /read_file/);
  assert.equal(toolCallView(done, 99999).elapsedMs, 5000, "a finished timer stops");
  const failed = finishToolCall(createToolCall({ id: "t2", name: "run", startedAt: 0 }), { ok: false, now: 10 });
  assert.match(renderToolCallCard(failed, 20), /data-status="failed"/);
  assert.equal(formatTimer(0), "0ms");
  assert.equal(formatTimer(1000), "1.0s");
  assert.equal(formatTimer(65000), "1m 05s");
});

test("tool cards escape HTML and approval modes cycle", () => {
  const call = createToolCall({ id: "x", name: "<img src=x onerror=1>", args: { '<script>': '"&' }, startedAt: 0 });
  const card = renderToolCallCard(call, 100);
  assert.ok(!card.includes("<img"));
  assert.ok(!card.includes("<script>"));
  assert.match(card, /&lt;img/);
  assert.equal(APPROVAL_MODES.length, 3);
  let mode = "suggest";
  const seen = new Set([mode]);
  for (let i = 0; i < 3; i += 1) {
    mode = cycleApprovalMode(mode);
    seen.add(mode);
  }
  assert.deepEqual([...seen].sort(), [...APPROVAL_MODES].sort());
});

test("the approval inbox is yes/no, written once, and final", () => {
  let inbox = createApprovalInbox();
  inbox = addApproval(inbox, { id: "a1", title: "Push <branch>", detail: "Run git push", action: "git push", now: 10 });
  inbox = addApproval(inbox, { id: "a2", title: "Delete cache", now: 20 });
  assert.equal(pendingApprovals(inbox).length, 2);
  assert.throws(() => addApproval(inbox, { id: "a1", title: "again" }), /already exists/);
  assert.match(approvalInboxText(inbox), /Approval 1: Push <branch>[\s\S]*Reply yes or no\./);
  const html = renderApprovalInbox(inbox);
  assert.match(html, /data-decision="yes"/);
  assert.match(html, /data-decision="no"/);
  assert.ok(!html.includes("<branch>"));
  inbox = decideApproval(inbox, "a1", "no", { by: "andy", now: 30 });
  assert.equal(inbox.items[0].status, "denied");
  assert.equal(pendingApprovals(inbox).length, 1);
  assert.match(renderApprovalInbox(inbox), /Denied · andy/);
  assert.throws(() => decideApproval(inbox, "a1", "yes"), /already denied/);
  assert.throws(() => decideApproval(inbox, "a2", "maybe"), /yes or no/);
  assert.throws(() => decideApproval(inbox, "missing", "yes"), /no approval/);
  assert.equal(parseApprovalReply(" YES! "), "yes");
  assert.equal(parseApprovalReply("nope"), "no");
  assert.equal(parseApprovalReply("maybe later"), null);
});

test("property: timers never go backwards and decisions are final", () => {
  const rng = seeded(31);
  for (let i = 0; i < 100; i += 1) {
    const startedAt = Math.floor(rng() * 10000);
    const endedAt = startedAt + Math.floor(rng() * 5000);
    const call = finishToolCall(createToolCall({ id: "p", name: "tool", startedAt }), { ok: rng() < 0.5, now: endedAt });
    let last = -1;
    for (let t = startedAt; t <= endedAt; t += 97) {
      const view = toolCallView(call, t);
      assert.ok(view.elapsedMs >= last, "timer moved backwards");
      assert.ok(view.elapsedMs <= endedAt - startedAt);
      last = view.elapsedMs;
    }
    let inbox = addApproval(createApprovalInbox(), { id: `i${i}`, title: "do it" });
    const answer = pickOne(rng, ["yes", "no"]);
    inbox = decideApproval(inbox, `i${i}`, answer);
    const status = inbox.items[0].status;
    assert.throws(() => decideApproval(inbox, `i${i}`, answer === "yes" ? "no" : "yes"));
    assert.equal(inbox.items[0].status, status);
  }
});

/* ----------------------------- whisper ----------------------------- */

test("whisper converts local segments to monotonic SRT and VTT cues", () => {
  const segments = parseWhisperJson({ segments: [{ start: 2, end: 5, text: " second " }, { start: 0, end: 2, text: "first" }, { start: 0, end: 0, text: "  " }] });
  assert.deepEqual(segments.map((s) => s.text), ["first", "second"]);
  const cues = segmentsToCues(segments, { maxChars: 12, maxDuration: 2 });
  assert.ok(cues.length >= 2);
  for (let i = 0; i < cues.length; i += 1) {
    assert.ok(cues[i].start <= cues[i].end);
    if (i > 0) assert.ok(cues[i].start >= cues[i - 1].end - 1e-9, "cue times overlap or go backwards");
  }
  assert.match(toSrt(cues), /^1\n00:00:00,000 --> /);
  assert.match(toVtt(cues), /^WEBVTT\n\n00:00:00\.000 --> /);
  assert.equal(transcriptText(cues).replace(/\s+/g, " "), "first second");
  assert.throws(() => parseWhisperJson("{not json"), /not valid JSON/);
});

test("whisper.cpp millisecond offsets produce exact captions without invalid cues", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-offsets-"));
  try {
    const audio = join(dir, "note.wav");
    const model = join(dir, "model.bin");
    writeFileSync(audio, "fixture audio");
    writeFileSync(model, "fixture model");
    const result = runWhisper({ audio, model, outDir: dir, spawn(_binary, args) {
      writeFileSync(args[args.indexOf("-of") + 1] + ".json", JSON.stringify({ transcription: [
        { offsets: { from: 1250, to: 2750 }, text: "timed caption" },
        { offsets: { from: 4000, to: 3900 }, text: "reversed" },
        { offsets: { from: -100, to: 4000 }, text: "negative" },
        { offsets: { from: 5000, to: 5000 }, text: "empty interval" },
        { offsets: { from: 5000, to: null }, text: "invalid offset" },
        { offsets: { from: "7000", to: 7250 }, text: "coerced offset" },
        { offsets: { from: 6000 }, text: "missing offset" },
      ] }));
      return { status: 0 };
    } });
    assert.equal(readFileSync(result.srtPath, "utf8"), "1\n00:00:01,250 --> 00:00:02,750\ntimed caption\n");
    assert.equal(readFileSync(result.vttPath, "utf8"), "WEBVTT\n\n00:00:01.250 --> 00:00:02.750\ntimed caption\n");
    assert.equal(result.cues, 1);
    assert.deepEqual(parseWhisperJson({ segments: [{ start: 0.125, end: 1.375, text: " legacy " }] }),
      [{ start: 0.125, end: 1.375, text: "legacy" }]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the whisper caption worker asks for JSON without disabling timestamp decoding", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-args-"));
  try {
    const audio = join(dir, "note.wav");
    const model = join(dir, "model.bin");
    writeFileSync(audio, "fixture audio");
    writeFileSync(model, "fixture model");
    const result = runWhisper({ audio, model, outDir: dir, spawn(_binary, args) {
      assert.ok(args.includes("-oj") && args.includes("-of"));
      assert.ok(!args.includes("-nt") && !args.includes("--no-timestamps"), "caption decoding needs timestamp tokens");
      writeFileSync(args[args.indexOf("-of") + 1] + ".json", '{"segments":[]}');
      return { status: 0 };
    } });
    assert.equal(result.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("property: splitting segments keeps every word and stays monotonic", () => {
  const rng = seeded(41);
  const words = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"];
  for (let i = 0; i < 100; i += 1) {
    const count = 1 + Math.floor(rng() * 14);
    const text = Array.from({ length: count }, () => pickOne(rng, words)).join(" ");
    const start = Math.floor(rng() * 10);
    const end = start + 0.5 + Math.floor(rng() * 12) + rng();
    const cues = segmentsToCues([{ start, end, text }], { maxChars: 8 + Math.floor(rng() * 20), maxDuration: 0.5 + rng() * 3 });
    assert.equal(cues.map((cue) => cue.text).join(" ").replace(/\s+/g, " "), text.replace(/\s+/g, " "));
    assert.ok(cues[0].start >= start && cues[cues.length - 1].end <= end + 1e-9);
    for (let j = 0; j < cues.length; j += 1) {
      assert.ok(cues[j].start <= cues[j].end);
      if (j > 0) assert.ok(cues[j].start >= cues[j - 1].end - 1e-9);
    }
  }
});

test("the local whisper worker runs a local binary and fails plainly without a model", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-test-"));
  const audio = join(dir, "note.m4a");
  const model = join(dir, "ggml-base.bin");
  const fake = join(dir, "fake-whisper.sh");
  writeFileSync(audio, "fake audio");
  writeFileSync(model, "fake model");
  writeFileSync(fake, `#!/usr/bin/env bash
out=""
while [ $# -gt 0 ]; do
  case "$1" in
    -of) out="$2"; shift 2 ;;
    *) shift ;;
  esac
done
cat > "\${out}.json" <<'JSON'
{"segments":[{"start":0,"end":2.5,"text":"hello local whisper"},{"start":2.5,"end":7.5,"text":"this is a longer second segment with several words for splitting"}]}
JSON
`);
  chmodSync(fake, 0o755);
  const outDir = join(dir, "captions");
  const result = runWhisper({ audio, model, outDir, binary: fake, maxChars: 22 });
  assert.equal(result.ok, true);
  assert.equal(result.local, true);
  assert.ok(result.cues >= 2);
  assert.match(readFileSync(result.srtPath, "utf8"), /00:00:00,000 --> 00:00:02,500\nhello local whisper/);
  assert.match(readFileSync(result.vttPath, "utf8"), /^WEBVTT/);
  assert.match(readFileSync(result.txtPath, "utf8"), /hello local whisper/);
  assert.throws(() => runWhisper({ audio, model: join(dir, "missing.bin"), outDir, binary: fake }), /local model not found/);

  const cli = spawnSync(process.execPath, ["scripts/whisper-worker.mjs", "--audio", audio, "--model", model, "--out", join(dir, "cli"), "--binary", fake, "--max-chars", "22"], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, OPENAI_API_KEY: "not-used-by-the-local-worker" },
  });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stdout, /local whisper: \d+ cues/);
  const missing = spawnSync(process.execPath, ["scripts/whisper-worker.mjs", "--audio", audio, "--model", join(dir, "missing.bin"), "--out", join(dir, "cli2"), "--binary", fake], { cwd: ROOT, encoding: "utf8" });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /local model not found/);
});

/* ----------------------------- game studio ----------------------------- */

test("the game-studio loop runs in order with evidence and local high scores", () => {
  let game = createGameProject({ title: "Neon Drift", idea: "drift a toy car" });
  assert.equal(game.stage, "design");
  assert.throws(() => finishStage(game, { stage: "playtest", evidence: "x" }), /cannot finish playtest/);
  assert.throws(() => nextGame(game, { id: "next", title: "Next" }), /capture is not finished/);
  game = finishStage(game, { stage: "design" });
  game = finishStage(game, { stage: "build" });
  assert.equal(game.stage, "playtest");
  assert.throws(() => finishStage(game), /playtest needs evidence/);
  game = finishStage(game, { evidence: "played 3 rounds, score 900" });
  game = finishStage(game, { evidence: "clip recorded, frame check ok" });
  assert.equal(game.readyForNext, true);
  assert.equal(game.stage, "next");
  assert.deepEqual(GAME_LOOP_STAGES, ["design", "build", "playtest", "capture"]);
  game = addHighScore(game, { name: "andy", score: 900, at: 1 });
  game = addHighScore(game, { name: "ava", score: 1200, at: 2 });
  assert.deepEqual(highScoreTable(game).map((row) => row.score), [1200, 900]);
  const next = nextGame(game, { id: "neon-drift-2", title: "Neon Drift 2" });
  assert.equal(next.previous, "neon-drift");
  assert.equal(next.stage, "design");
  assert.deepEqual(next.scores, []);
});

test("property: high scores stay sorted, stable and capped at ten", () => {
  const rng = seeded(53);
  for (let i = 0; i < 100; i += 1) {
    let game = createGameProject({ title: "Score Test" });
    const n = 1 + Math.floor(rng() * 25);
    const scores = [];
    for (let j = 0; j < n; j += 1) {
      const score = 1 + Math.floor(rng() * 500);
      const at = Math.floor(rng() * 1000);
      scores.push({ score, at });
      game = addHighScore(game, { name: `p${j}`, score, at });
    }
    const table = highScoreTable(game);
    assert.ok(table.length <= MAX_SCORES);
    for (let k = 1; k < table.length; k += 1) {
      assert.ok(table[k - 1].score > table[k].score || (table[k - 1].score === table[k].score && table[k - 1].at <= table[k].at), "table is not sorted");
    }
    const top = scores.sort((a, b) => b.score - a.score || a.at - b.at).slice(0, MAX_SCORES);
    if (top.length === table.length) assert.deepEqual(table.map((row) => row.score), top.map((row) => row.score));
  }
});

/* ----------------------------- OG cards ----------------------------- */

test("OG cards render HTML and SVG at 1200×630 and escape content", () => {
  const card = renderOgCard({ title: "Avante <script>", subtitle: "One & only", accent: "javascript:bad" });
  assert.equal(card.width, OG_WIDTH);
  assert.equal(card.height, OG_HEIGHT);
  assert.equal(OG_WIDTH, 1200);
  assert.equal(OG_HEIGHT, 630);
  assert.match(card.svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="1200" height="630"/);
  assert.ok(!card.svg.includes("<script>"));
  assert.ok(card.html.includes("&lt;script&gt;"));
  assert.ok(!card.html.includes("<script>"));
  assert.equal(card.accent, "#FE3C01");
  assert.equal(renderOgSvg({ title: "Same" }), renderOgSvg({ title: "Same" }));
  assert.equal(renderOgHtml({ title: "Same" }), renderOgHtml({ title: "Same" }));
  assert.match(renderOgHtml({ title: "Light", theme: "light" }), /background:#ffffff/);
});

test("property: arbitrary titles cannot inject markup into an OG card", () => {
  const rng = seeded(61);
  const parts = ["a", "<", ">", "&", "\"", "'", "script", "img", "onerror", " ", "x"];
  for (let i = 0; i < 100; i += 1) {
    const title = Array.from({ length: 1 + Math.floor(rng() * 8) }, () => pickOne(rng, parts)).join("");
    const subtitle = Array.from({ length: 1 + Math.floor(rng() * 8) }, () => pickOne(rng, parts)).join("");
    const card = renderOgCard({ title, subtitle });
    assert.ok(!/<script|onerror\s*=/i.test(card.svg.slice(0, 300)), "raw markup leaked into the SVG tag");
    assert.ok(!/<img|<script/i.test(card.html), "raw markup leaked into the HTML");
    assert.ok(card.svg.includes("&lt;") === (title.includes("<") || subtitle.includes("<")));
    assert.match(card.html, /^<!doctype html>/);
  }
});

test("the OG card CLI writes HTML and SVG files", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-og-"));
  const html = writeOgCard({ title: "Server OG", subtitle: "No browser", out: join(dir, "card.html") });
  const svg = writeOgCard({ title: "Server OG", out: join(dir, "card.svg"), theme: "light" });
  assert.equal(html.format, "html");
  assert.equal(svg.format, "svg");
  assert.match(readFileSync(join(dir, "card.html"), "utf8"), /<!doctype html>/);
  assert.match(readFileSync(join(dir, "card.svg"), "utf8"), /^<svg /);
  const cli = spawnSync(process.execPath, ["scripts/og-card.mjs", "--title", "CLI card", "--out", join(dir, "cli.html")], { cwd: ROOT, encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  assert.ok(existsSync(join(dir, "cli.html")));
});
