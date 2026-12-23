#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-agent — one agent turn, for real.

     node scripts/ava-agent.mjs "read README.md and summarise it" [--model m] [--fallback f]
       [--max-iterations 60] [--full-access] [--json]

   The loop is `runAgentTurn` in the SDK (model call → tool → result, turn cap,
   fallback model on 429/5xx, compaction, stop summary). The model is the
   engine's FCC client (free lanes); tools are read_file, write_file, list_dir,
   run and browser. `run`, write_file and browser pass through the Full Access
   gate (off by default); a destructive command needs one tap, which this CLI
   prints and refuses to guess. Every prompt, answer and log line is scrubbed
   through the chat secret store first.

   Notes: lesson from NousResearch/hermes-agent (Nous Research, MIT).
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_TURN_CAP, resolveTurnCap, runAgentTurn } from "../packages/avante-engine-sdk/src/ava-agent.js";
import { translateToolAction } from "../packages/avante-engine-sdk/src/typed-action.js";
import { parsePentestCommand, parseResearchCommand, parseSkillsCommand, skillsListReply } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { parseCreatorDraftCommand, runCreatorStrategyDraft } from "../packages/avante-engine-sdk/src/youtube-research.js";
import { pickSkillsForEntryPoint } from "../packages/avante-engine-sdk/src/skills.js";
import { readSkillRegistry, runResearchTask, skillBlocksFor } from "../packages/avante-engine-sdk/src/skill-load.js";
import { createChatSecrets } from "../packages/avante-engine-sdk/src/ava-secrets.js";
import { createFullAccessGate } from "../packages/avante-engine-sdk/src/full-access.js";
import { createPythonBrowserTool } from "../packages/avante-engine-sdk/src/ava-python-browser.js";
import { createFccClient, validateFccConfig } from "../packages/avante-engine-sdk/src/fcc.js";
import { createFccSecretStore, fccSecretStorePath } from "./lib/fcc-secret-store.mjs";
import { chatSecretStorePath, createChatSecretFileStore } from "./lib/ava-chat-secrets.mjs";
import { runBrowserCode } from "./ava-python-browser.mjs";
import { runPentestCommand } from "./lib/pentest-builder.mjs";
import { readEntryContext, readLessonBlock, runApprovalEntry, runLessonEntry, runRulesEntry } from "./lib/ava-entry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function flag(argv, name) {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return undefined;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : true;
}

function loadModel() {
  const config = validateFccConfig(JSON.parse(readFileSync(join(ROOT, "registry/fcc.json"), "utf8")));
  let secrets = {};
  try {
    const store = createFccSecretStore({ file: fccSecretStorePath(process.env), root: ROOT });
    secrets = store.all();
  } catch { secrets = {}; }
  for (const provider of config.secrets.providers) {
    const value = process.env[provider.env];
    if (value && !secrets[provider.id]) secrets[provider.id] = [value];
  }
  return createFccClient({ config, secrets, env: process.env });
}

export async function agentCli(argv = process.argv.slice(2), { env = process.env, stdout = console.log, stderr = console.error, client = null, root = ROOT } = {}) {
  const json = argv.includes("--json");
  const fullAccess = argv.includes("--full-access");
  const model = flag(argv, "model");
  const fallback = flag(argv, "fallback") || null;
  const maxIterations = Number(flag(argv, "max-iterations")) || resolveTurnCap({ env });
  const takesValue = new Set(["--model", "--fallback", "--max-iterations"]);
  const words = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) {
      if (takesValue.has(argv[i])) i += 1;
      continue;
    }
    words.push(argv[i]);
  }
  const rawPrompt = words.join(" ").trim();
  if (!rawPrompt) {
    stderr("usage: ava-agent \"prompt\" [--model m] [--fallback f] [--max-iterations 60] [--full-access] [--json]");
    return 2;
  }
  const store = createChatSecretFileStore({ file: chatSecretStorePath(env), root: ROOT });
  const chatSecrets = createChatSecrets({ store });
  const prompt = chatSecrets.scrub(rawPrompt);
  // Explicit offline creator strategy stays outside the agent/tool loop.
  const creatorDraft = parseCreatorDraftCommand(prompt);
  if (creatorDraft) {
    const result = runCreatorStrategyDraft({ payload: creatorDraft.payload, registry: readSkillRegistry(ROOT), scrub: chatSecrets.scrub });
    if (json) stdout(JSON.stringify(result, null, 2));
    else stdout(result.reply);
    return result.ok ? 0 : 2;
  }
  const today = new Date().toISOString().slice(0, 10);
  const approvalResult = runApprovalEntry({ root, text: prompt, day: today });
  if (approvalResult.handled) {
    const safe = { ok: approvalResult.ok, command: approvalResult.command, reply: chatSecrets.scrub(approvalResult.reply), approved: Boolean(approvalResult.approved) };
    if (json) stdout(JSON.stringify(safe, null, 2));
    else stdout(safe.reply);
    return approvalResult.ok ? 0 : 2;
  }
  const lessonResult = runLessonEntry({
    root,
    surface: "cli",
    text: prompt,
    secrets: Object.values(store.list()),
    day: today,
  });
  if (lessonResult.handled) {
    const safe = {
      ok: lessonResult.ok,
      command: "lesson",
      reply: chatSecrets.scrub(lessonResult.reply),
      added: Boolean(lessonResult.added),
      lesson: lessonResult.lesson,
      lessonsPath: lessonResult.lessonsPath,
    };
    if (json) stdout(JSON.stringify(safe, null, 2));
    else stdout(safe.reply);
    return lessonResult.ok ? 0 : 2;
  }
  const rulesResult = runRulesEntry({
    root,
    surface: "cli",
    text: prompt,
    secrets: Object.values(store.list()),
    day: today,
  });
  if (rulesResult.handled) {
    const safe = {
      ok: rulesResult.ok,
      command: rulesResult.command,
      reply: chatSecrets.scrub(rulesResult.reply),
      added: Boolean(rulesResult.added),
      rulesPath: rulesResult.rulesPath,
    };
    if (json) stdout(JSON.stringify(safe, null, 2));
    else stdout(safe.reply);
    return rulesResult.ok ? 0 : 2;
  }
  const registry = readSkillRegistry(ROOT);
  const pentestCmd = parsePentestCommand(prompt);
  if (pentestCmd) {
    const result = runPentestCommand({ command: pentestCmd, env, root: ROOT });
    const safe = { ...result, reply: chatSecrets.scrub(result.reply) };
    if (json) stdout(JSON.stringify(safe, null, 2));
    else stdout(safe.reply);
    return 0;
  }
  const researchCmd = parseResearchCommand(prompt);
  if (researchCmd) {
    const task = runResearchTask({ root: ROOT, registry, target: researchCmd.target, env, entryPoint: "cli" });
    const safe = { ...task, reply: chatSecrets.scrub(task.reply) };
    if (json) stdout(JSON.stringify(safe, null, 2));
    else stdout(safe.reply);
    return researchCmd.missing ? 2 : 0;
  }
  const skillsCmd = parseSkillsCommand(prompt);
  if (skillsCmd?.action === "list") {
    const reply = chatSecrets.scrub(skillsListReply(registry));
    if (json) stdout(JSON.stringify({ ok: true, action: "list", reply }, null, 2));
    else stdout(reply);
    return 0;
  }
  if (skillsCmd?.action === "why") {
    const reply = "No skill has been picked in this fresh CLI turn; use a prompt that names one, or /skills to list them.";
    if (json) stdout(JSON.stringify({ ok: true, action: "why", reply }, null, 2));
    else stdout(reply);
    return 0;
  }
  const picks = pickSkillsForEntryPoint({ registry, entryPoint: "cli", text: prompt, repo: "avante" });
  const skillBlocks = skillBlocksFor(ROOT, registry, picks);
  const gate = createFullAccessGate({ projectRoot: process.cwd(), enabled: fullAccess });
  const fcc = client || loadModel();
  const browser = createPythonBrowserTool({
    worker: { run: async (code) => {
      const result = await runBrowserCode({ code });
      return result.ok ? result : { ...result, ok: false, error: result.error || result.stderr };
    } },
    secrets: Object.values(store.list()),
  });

  const gateLine = (review) => (review.allowed ? null : review.line || review.prompt || "refused");
  const tools = {
    read_file: async ({ path }) => {
      const file = String(path || "");
      if (!file) return { ok: false, output: "read_file needs a path" };
      return readFileSync(file, "utf8").slice(0, 20000);
    },
    list_dir: async ({ path = "." }) => readdirSync(String(path || ".")).slice(0, 200).join("\n"),
    write_file: async ({ path, text = "" }) => {
      const review = gate.review(`write to ${path}`);
      const refused = gateLine(review);
      if (refused) return { ok: false, output: refused };
      mkdirSync(dirname(String(path)), { recursive: true });
      writeFileSync(String(path), String(text), "utf8");
      return { ok: true, output: `wrote ${path}` };
    },
    run: async ({ command }) => {
      const line = String(command || "");
      const review = gate.review(line);
      if (!review.allowed) return { ok: false, output: review.prompt || review.line || "refused" };
      const out = spawnSync(line, { shell: true, cwd: process.cwd(), encoding: "utf8", timeout: 60000 });
      const result = { ok: out.status === 0, output: `${out.stdout || ""}${out.stderr || ""}`.slice(0, 12000) };
      gate.recordRun(line, result);
      return result;
    },
    browser: async ({ code }) => {
      const review = gate.review("browser script");
      if (!review.allowed) return { ok: false, output: review.line || "refused" };
      return browser.run(code);
    },
  };

  const entry = readEntryContext(root, "cli");
  const system = [
    "You are Ava. Use the tools when needed. To call a tool, answer with exactly one <tool name=\"read_file\">{\"path\":\"...\"}</tool> tag and nothing else; wait for the result before writing prose.",
    "Tools: read_file {path}, list_dir {path}, write_file {path,text}, run {command}, browser {code} (Python with goto, click, fill, js, screenshot, state).",
    "The four stops stay: no malware, no attacks on systems the person does not own, no weapons, no spending.",
    entry.rulesBlock,
    readLessonBlock(root, prompt, { secrets: Object.values(store.list()) }),
    "Shared work tracker: read ROADMAP_LEDGER.md and docs/WORK-TRACKER.md before work. Your tool name is ava. Claim one [ ] row as [~] ava <run> <UTC time> and push before work; skip [x] and [~] rows; mark [x] <sha> <UTC time> ava only with proof that ran; append follow-ups to Next Queue.",
    ...skillBlocks,
  ].filter(Boolean).join("\n\n");

  const complete = async ({ model: wanted, messages, system: sys }) => {
    const turns = messages.map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: message.role === "tool" ? `tool result (${message.tool || "tool"}): ${message.text}` : `${message.role === "system" ? "folded context: " : ""}${message.text}`,
    }));
    const result = await fcc.turn({
      prompt: prompt,
      messages: turns,
      system: sys,
      endpoint: "chat",
      model: wanted && wanted !== "default" ? wanted : null,
      maxTokens: 1500,
      task: "default",
    });
    if (!result.ok) {
      const attempts = Array.isArray(result.attempts) ? result.attempts : [];
      return { ok: false, status: attempts.length ? attempts[attempts.length - 1].status : 0, error: result.line || result.code };
    }
    const parsed = await translateToolAction(result.text);
    return { ok: true, text: parsed.text, toolCalls: parsed.toolCalls, status: 200 };
  };

  const result = await runAgentTurn({
    prompt,
    complete,
    tools,
    model: model || "default",
    fallbackModel: fallback,
    system,
    maxIterations,
    onEvent: (event) => {
      if (json) return;
      if (event.type === "iteration") stdout(`iteration ${event.iteration}/${event.cap}`);
      if (event.type === "fallback") stdout(`fallback: ${event.from} → ${event.to} (HTTP ${event.status})`);
      if (event.type === "tool_start") stdout(`tool: ${event.name}`);
    },
  });
  const answer = chatSecrets.scrub(result.answer || "");
  const summary = chatSecrets.scrub(result.summary || "");
  const skillNames = picks.map((pick) => pick.name);
  if (json) stdout(JSON.stringify({ ...result, answer, summary, skills: skillNames }, null, 2));
  else {
    if (answer) stdout(answer);
    stdout(summary);
  }
  return result.ok ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  agentCli().then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-agent: ${error?.message || error}`);
    process.exit(1);
  });
}
