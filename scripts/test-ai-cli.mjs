/* ---------------------------------------------------------------------------
   test-ai-cli — the command and schema layer, held to the CLI.

   Two jobs: the registry is well-formed enough that a caller can trust it,
   and the registry cannot drift from the executable. The second half reads
   `docs/CLI.md`, which is the file the Rust CLI's help and caps output name,
   so a command added on one side and not the other fails here rather than in
   an agent's argument list.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  COMMANDS,
  cliName,
  commandById,
  validateArgs,
  renderHelp,
  MODEL_POOL,
  EDGE_MODEL,
  MODEL_TIERS,
  pickModel,
  describeModel,
  PERMISSION_MODES,
  cyclePermission,
  permissionMode,
  traceStep,
  formatElapsed,
  consolidate,
  renderPlan,
  SPONSORS,
  SPONSOR_DISCLOSURE,
  sponsorFor,
  sponsorCard,
  adsLive,
  adsEnabled,
  NO_AD_SURFACES,
  moneyLine,
  MONEY_FREE,
  modelReport,
  statusBrief,
  MANAGER_NAME,
  resolveCommandName,
  createAgentSession,
  parseSlash,
  SLASH_COMMANDS,
  DATA_HANDLING,
  LANE_BY_MODEL,
  laneOf,
  handlingOf,
  describeLane,
  modelsForLane,
  FREE_TIER,
  createAllowance,
  planJobs,
  startJob,
  finishJob,
  jobNote,
  SESSION_VIEWS,
  RAIL_GROUPS,
  railGroups,
  TELEGRAM_LIMIT,
  TELEGRAM_COALESCE_MS,
  TELEGRAM_COMMANDS,
  TELEGRAM_ALLOWLIST_ENV,
  parseTelegramCommand,
  telegramSessionKey,
  coalesceTexts,
  chunkReply,
  sameSecret,
  allowlistFromEnv,
  chatAllowed,
  telegramStatus,
  ABSORB_STAGES,
  ABSORB_TARGETS,
  PERMISSIVE_LICENSES,
  licenseAccepted,
  absorbRecord,
  noticeEntry,
  verifyBeforeClose,
  REVIEW_SEVERITIES,
  reviewGate,
  renderReview,
  closeGate,
  absorbPlan,
  replyText,
  PROMPT_PROFILES,
  profileById,
  SAFETY,
  parseStructured,
  planEnsemble,
  judgeCandidates,
  planWaves,
  renderWaves,
  collectResults,
} from "../packages/avante-engine-sdk/src/ai-cli.js";

const KINDS = new Set(["string", "number", "bool"]);

test("the registry is one entry per command, with dotted ids", () => {
  assert.ok(COMMANDS.length >= 4, `four commands are the floor, got ${COMMANDS.length}`);
  const ids = new Set(COMMANDS.map((command) => command.id));
  assert.equal(ids.size, COMMANDS.length, "ids are unique");
  for (const command of COMMANDS) {
    assert.match(command.id, /^engine\.[a-z][a-z-]*$/, `${command.id} is an engine command`);
    assert.ok(command.summary.length > 10, `${command.id} says what it does`);
    assert.ok(command.usage.startsWith("avante "), `${command.id} is spelled out`);
  }
});

test("every parameter has a kind, and the kinds are the three the CLI parses", () => {
  for (const command of COMMANDS) {
    const names = new Set();
    for (const param of command.params) {
      assert.ok(KINDS.has(param.kind), `${command.id}'s ${param.name} has kind ${param.kind}`);
      assert.ok(param.name.length > 0, "a parameter has a name");
      assert.equal(param.default === null, param.required, `${command.id}'s ${param.name} is required xor defaulted`);
      assert.ok(!names.has(param.name), `${command.id} names ${param.name} twice`);
      names.add(param.name);
    }
  }
});

test("the CLI name is the id without its engine prefix", () => {
  assert.equal(cliName("engine.caps"), "caps");
  assert.equal(cliName("engine.sector"), "sector");
  // An id without the prefix passes through: the function is a formatter, not
  // a validator.
  assert.equal(cliName("caps"), "caps");
});

test("a good call answers the arguments a caller should send", () => {
  const result = validateArgs("engine.sens", { sens: 0.382 });
  assert.equal(result.ok, true);
  assert.deepEqual(result.args, { from: "valorant", to: "cs2", sens: 0.382, dpi: 1600 });
  // Defaults are coerced to their declared kind, not handed back as strings.
  assert.equal(typeof result.args.dpi, "number");
  const device = validateArgs("engine.device", { reduced: true, cores: 8 });
  assert.equal(device.ok, true);
  assert.equal(device.args.reduced, true);
  assert.equal(device.args.mobile, false);
  assert.equal(device.args.cores, 8);
});

test("a required parameter that is missing is named", () => {
  const result = validateArgs("engine.sens", {});
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((message) => message.includes("--sens")), result.errors.join("; "));
});

test("an unknown parameter is refused rather than ignored", () => {
  const result = validateArgs("engine.sens", { sens: 0.382, colour: "red" });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((message) => message.includes("colour")), result.errors.join("; "));
});

test("a value that cannot be the declared kind fails here, in the browser", () => {
  const word = validateArgs("engine.sens", { sens: "potato" });
  assert.equal(word.ok, false);
  assert.ok(word.errors.some((message) => message.includes("--sens")), word.errors.join("; "));
  const nan = validateArgs("engine.sens", { sens: Number.NaN });
  assert.equal(nan.ok, false, "NaN is not a number a conversion can use");
  const blank = validateArgs("engine.sector", { x: "" });
  assert.equal(blank.ok, false, "an empty string is not a number");
});

test("an unknown command and a non-object payload are both refused", () => {
  assert.equal(validateArgs("engine.nope", {}).ok, false);
  assert.equal(validateArgs("engine.sector", null).ok, false);
  assert.equal(commandById("engine.nope"), null);
});

test("help prints the usage and every parameter name", () => {
  for (const command of COMMANDS) {
    const text = renderHelp(command.id);
    assert.ok(text.includes(command.usage), `${command.id}'s help names its usage`);
    for (const param of command.params) {
      assert.ok(text.includes(`--${param.name}`), `${command.id}'s help names --${param.name}`);
      // A required parameter says so, rather than looking like a defaulted one.
      if (param.default === null) {
        assert.ok(text.includes("(required)"), `${command.id}'s help marks ${param.name} required`);
      }
    }
  }
  const all = renderHelp();
  for (const command of COMMANDS) {
    assert.ok(all.includes(command.usage), `the shared help lists ${command.id}`);
  }
  assert.match(renderHelp("engine.nope"), /unknown command/, "an unknown id is named, not empty");
});

test("the registry cannot drift from the CLI's own documentation", () => {
  // docs/CLI.md is the contract the Rust binary prints through `caps` and
  // `--help`; every command here must appear there, or one half of the pair
  // has moved.
  const doc = readFileSync(new URL("../docs/CLI.md", import.meta.url), "utf8");
  for (const command of COMMANDS) {
    assert.ok(doc.includes(command.id), `docs/CLI.md is missing ${command.id}`);
    assert.ok(doc.includes(command.usage), `docs/CLI.md is missing the usage for ${command.id}`);
  }
  // And the reverse: a command documented but not registered would be a
  // schema nobody can validate against.
  for (const match of doc.matchAll(/`(engine\.[a-z-]+)`/g)) {
    assert.ok(commandById(match[1]), `docs/CLI.md names ${match[1]}, which the registry does not`);
  }
});

test("the engine facade answers the same device and sensitivity numbers as Rust", async () => {
  // Headless, `createEngine` falls back to the JavaScript mirror, whose tables
  // are the twins of `device.rs`/`sens.rs`. The expected values are the Rust
  // tests' own: ultra at 240 Hz/8 cores supersamples at 1.35, and the VALORANT
  // preset lands on the 21.38 cm reference turn in CS2 units.
  const { createEngine } = await import("../packages/avante-engine-sdk/src/engine.js");
  const engine = await createEngine({ seed: 1 });
  try {
    const ultra = engine.deviceProfile({ cores: 8, memory: 16, refresh: 240, gpuTier: 2 });
    assert.equal(ultra.tier, "ultra");
    assert.equal(ultra.scale, 1.35);
    assert.equal(engine.deviceProfile({ cores: 4, memory: 3, refresh: 120, mobile: true }).tier, "low");
    assert.ok(engine.deviceProfile({}).scale >= 1.0, "no tier scales below native resolution");

    const converted = engine.sensConvert("valorant", "cs2", 0.382, 1600);
    assert.ok(Math.abs(converted.targetSens - 1.2154545) < 0.0005, `got ${converted.targetSens}`);
    assert.ok(Math.abs(converted.cm360 - 21.38) < 0.02, `got ${converted.cm360}`);
    assert.equal(engine.sensConvert("chess", "cs2", 1), null, "an unknown game converts to null, not a throw");
    assert.equal(engine.yawDegrees("cs2"), 0.022);
    assert.equal(engine.yawDegrees("chess"), -1);
    assert.ok(Math.abs(engine.lookGainFor("valorant", 0.382) - 1.0) < 0.01);
  } finally {
    engine.dispose();
  }
});

/* ---------- the agent layer ---------- */

test("the model pool is open-weight, tiered and answerable", () => {
  assert.ok(MODEL_POOL.length >= 6, `a pool of ${MODEL_POOL.length} is not a pool`);
  const ids = new Set(MODEL_POOL.map((model) => model.id));
  assert.equal(ids.size, MODEL_POOL.length, "model ids are unique");
  for (const model of MODEL_POOL) {
    assert.ok(MODEL_TIERS.includes(model.tier), `${model.id} has tier ${model.tier}`);
    assert.ok(model.context >= 8192, `${model.id} has no usable context`);
    assert.ok(model.latencyMs > 0, `${model.id} has no latency estimate`);
    assert.ok(typeof model.provider === "string" && model.provider.length > 0, `${model.id} names its gateway`);
  }
  assert.equal(EDGE_MODEL.provider, "local", "the edge profile says it is local");
});

test("the router never sends an unkeyed visitor to a gateway", () => {
  const pick = pickModel({ task: "edit", keyed: false });
  assert.equal(pick.model.id, EDGE_MODEL.id);
  assert.equal(pick.reason, "offline");
});

test("the router answers the tier a task asks for", () => {
  const edit = pickModel({ task: "edit", keyed: true });
  assert.equal(edit.model.tier, "code", `an edit went to ${edit.model.id} (${edit.model.tier})`);
  const plan = pickModel({ task: "plan", keyed: true });
  assert.equal(plan.model.tier, "reason");
  const chat = pickModel({ task: "chat", keyed: true });
  assert.equal(chat.model.tier, "fast");
});

test("a down model is skipped and a pin outranks the router", () => {
  const down = pickModel({ task: "edit", keyed: true, health: { "qwen3-coder": "down" } });
  assert.notEqual(down.model.id, "qwen3-coder", "a down model was chosen");
  const pinned = pickModel({ task: "chat", keyed: true, prefer: "glm-4" });
  assert.equal(pinned.model.id, "glm-4");
  assert.equal(pinned.reason, "pinned");
  const pinnedDown = pickModel({ task: "chat", keyed: true, prefer: "glm-4", health: { "glm-4": "down" } });
  assert.notEqual(pinnedDown.model.id, "glm-4", "a pinned model that is down is not used");
});

test("a pool with nothing healthy falls back to the edge profile", () => {
  const health = Object.fromEntries(MODEL_POOL.map((model) => [model.id, "down"]));
  const pick = pickModel({ task: "plan", keyed: true, health });
  assert.equal(pick.model.id, EDGE_MODEL.id);
  assert.equal(pick.reason, "all-down");
});

test("the model label names its lane", () => {
  assert.match(describeModel(EDGE_MODEL), /offline/, "the edge profile reads as offline");
  assert.match(describeModel(MODEL_POOL[0]), /free/, "a free gateway model reads as free");
  assert.equal(describeModel(null), "no model");
});

test("the permission pill cycles three modes and never lands on an unknown one", () => {
  assert.deepEqual(PERMISSION_MODES.map((mode) => mode.id), ["ask", "auto", "bypass"]);
  assert.equal(cyclePermission("ask"), "auto");
  assert.equal(cyclePermission("auto"), "bypass");
  assert.equal(cyclePermission("bypass"), "ask");
  assert.equal(permissionMode("nonsense").id, "ask", "an unknown mode reads as the safe one");
});

test("a trace badge and the elapsed timer read like an agent's", () => {
  assert.equal(traceStep("Read", "app/room/page.js").text, "Read app/room/page.js");
  assert.equal(traceStep("Nonsense").verb, "Read", "an unknown verb falls back to Read");
  assert.equal(formatElapsed(12_000), "Worked for 12s");
  assert.equal(formatElapsed(64_000), "Worked for 1m 04s");
  assert.equal(formatElapsed(0), "Worked for 0s");
  assert.equal(formatElapsed(Number.NaN), "Worked for 0s");
});

test("Buffy folds duplicate tasks and orders the rest by dependency", () => {
  const plan = consolidate([
    { id: "a", repo: "avante", title: "Re-record the bench baseline", kind: "performance" },
    { id: "b", repo: "site", title: "Room  route metadata", blockedBy: ["a"], kind: "seo" },
    { id: "a2", repo: "avante", title: "re-record the BENCH baseline" },
    { id: "c", repo: "site", title: "Caption sweep verdict" },
  ]);
  assert.deepEqual(plan.duplicates, [{ id: "a2", of: "a" }], "the duplicated row is folded into the first");
  assert.ok(plan.order.indexOf("a") < plan.order.indexOf("b"), "a blocker is ordered before the task it blocks");
  assert.deepEqual(plan.groups.map((group) => group.repo), ["avante", "site"]);
  assert.equal(plan.groups[1].tasks.length, 2);
  assert.deepEqual(plan.cycles, []);
  const text = renderPlan(plan);
  assert.match(text, /### avante \(1\)/, "the plan names each repo");
  assert.match(text, /duplicates folded: a2→a/);
});

test("a dependency cycle is named, not silently ordered", () => {
  const plan = consolidate([
    { id: "x", repo: "a", title: "one", blockedBy: ["y"] },
    { id: "y", repo: "a", title: "two", blockedBy: ["x"] },
    { id: "z", repo: "a", title: "three" },
  ]);
  assert.deepEqual(plan.cycles, ["x", "y"]);
  assert.deepEqual(plan.order, ["z"], "the orderable work is still ordered");
  assert.match(renderPlan(plan), /cannot order \(a cycle\): x, y/);
  assert.match(renderPlan(consolidate([])), /Nothing to consolidate/);
});

test("the sponsored card rotates deterministically and is disclosed", () => {
  assert.equal(sponsorFor(0).id, sponsorFor(SPONSORS.length).id, "the rotation wraps on its own length");
  assert.equal(sponsorFor(1).id, SPONSORS[1].id);
  const card = sponsorFor(3);
  assert.equal(card.sponsored, true);
  assert.equal(card.disclosure, SPONSOR_DISCLOSURE);
  assert.match(card.disclosure, /subsidized/, "the card says what pays for it");
  for (const sponsor of SPONSORS) {
    assert.ok(!/\.(png|jpg|gif|mp4|webm)$/i.test(sponsor.url), `${sponsor.id} links a page, not an asset`);
    assert.ok(sponsor.line.length > 20, `${sponsor.id} has a line worth reading`);
  }
  // The slot is off until a real network is wired: an unwired card earns
  // nothing, so the footer stays hidden.
  assert.equal(adsEnabled({}), false, "an unwired slot is off");
  assert.equal(adsEnabled({}, { AVANTE_ADS_LIVE: "true" }), true);
  assert.equal(adsEnabled({ ads: false }, { AVANTE_ADS_LIVE: "true" }), false);
  assert.equal(adsEnabled({ ads: false }), false);
});

test("the session keeps every turn, its settings, and survives a corrupt store", () => {
  // This test used to assert `rows.length === 3` with `limit: 3` and the comment
  // "a session is a window, not a log file". That window was the bug: a long
  // chat lost its start. The session is the journal now, so all four turns stay.
  const memory = new Map();
  const store = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const session = createAgentSession({ store });
  session.append({ text: "one" }).append([{ text: "two" }, { text: "three" }, { text: "four" }]);
  assert.equal(session.rows.length, 4, "a session is a journal: no turn drops off the end");
  assert.equal(session.rows[0].text, "one", "the first turn survives, past the old 200-row window");
  session.setPermission("auto").setModel("qwen3-coder").setAds(false);
  assert.equal(session.setPermission("bypass").permission, "bypass");
  assert.equal(session.endTurn(), 1);
  session.save();

  const reloaded = createAgentSession({ store });
  assert.equal(reloaded.permission, "bypass", "the mode survives a reload");
  assert.equal(reloaded.model, "qwen3-coder");
  assert.equal(reloaded.ads, false);
  assert.equal(reloaded.turn, 1);
  assert.deepEqual(reloaded.rows.map((turn) => turn.text), ["one", "two", "three", "four"], "a restart resumes the same thread");

  // The old shape held a window of rows. It is read once, as the first turns,
  // so a session already in a browser does not start again from nothing.
  memory.set("avante.agent.v1", JSON.stringify({ rows: [{ text: "old one" }, { text: "old two" }], permission: "auto" }));
  const migrated = createAgentSession({ store });
  assert.deepEqual(migrated.rows.map((turn) => turn.text), ["old one", "old two"], "the old rows become the first turns");
  assert.equal(migrated.permission, "auto");

  memory.set("avante.agent.v1", '{"rows":[{"line":1}],"permission":"nonsense"');
  const corrupt = createAgentSession({ store });
  assert.equal(corrupt.permission, "ask", "a truncated session reads as the safe default");
  assert.deepEqual(corrupt.rows, []);
});

test("the composer tells a slash command from a question", () => {
  assert.equal(parseSlash("read the room page"), null, "a sentence is not a command");
  assert.deepEqual(parseSlash("/model qwen3-coder"), { command: "model", arg: "qwen3-coder", known: true });
  assert.equal(parseSlash("/buffy").known, true);
  assert.equal(parseSlash("/nope").known, false, "an unknown slash command says so rather than being a question");
  for (const command of SLASH_COMMANDS) {
    assert.ok(parseSlash(`/${command.id}`).known, `${command.id} is in the list but does not parse`);
  }
});



/* ---------- lanes, allowance, jobs, rail ---------- */

test("every model has a lane, and the may-train entries are real", () => {
  for (const model of [...MODEL_POOL, EDGE_MODEL]) {
    assert.ok(LANE_BY_MODEL[model.id], `${model.id} has no lane`);
    assert.ok(DATA_HANDLING[handlingOf(model)], `${model.id} has no disclosure`);
  }
  assert.equal(handlingOf(EDGE_MODEL), "local", "the edge profile is local by definition");
  const mayTrain = MODEL_POOL.filter((model) => handlingOf(model) === "may-train");
  assert.ok(mayTrain.length >= 1, "a disclosure that never says no is not a disclosure");
  assert.match(describeLane(MODEL_POOL[0]), /·/, "the picker line names lane and handling");
  assert.deepEqual(laneOf("nonsense").id, "fast-scout", "an unknown model reads as the scout lane");
});

test("the selector filters by lane and by what a caller will accept being logged", () => {
  const code = modelsForLane("uncensored-code");
  assert.ok(code.length >= 2, "the uncensored lane is not empty");
  assert.ok(code.every((model) => LANE_BY_MODEL[model.id] === "uncensored-code"));
  const private_ = modelsForLane(null, { refuseTraining: true });
  assert.ok(private_.every((model) => handlingOf(model) !== "may-train"), "a may-train model survived the filter");
  assert.deepEqual(modelsForLane(null, { keyed: false }).map((model) => model.id), [EDGE_MODEL.id], "no key means only the edge profile");
});

test("the allowance spends per lane, refuses when spent, and rolls over", () => {
  const memory = new Map();
  const store = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  const allowance = createAllowance({ store, today: "2026-12-10" });
  assert.equal(allowance.remaining(), FREE_TIER.turnsPerDay);
  assert.equal(allowance.costFor("deep-synth"), 3);
  assert.equal(allowance.spend("local/byok").ok, true, "the local lane is free");
  assert.equal(allowance.spent, 0, "a free lane spends nothing");
  assert.equal(allowance.spend("deep-synth").ok, true);
  assert.equal(allowance.remaining(), FREE_TIER.turnsPerDay - 3);
  // Spend the day out, then the next turn is refused rather than silently free.
  let guard = 100;
  while (allowance.remaining() > 2 && guard-- > 0) allowance.spend("fast-scout");
  assert.equal(allowance.canAfford("deep-synth").ok, false, "a deep turn that does not fit is refused");
  assert.equal(allowance.spend("deep-synth").ok, false);
  assert.equal(allowance.spend("fast-scout").ok, true, "a cheap turn still fits");
  assert.equal(allowance.roll("2026-12-11").remaining(), FREE_TIER.turnsPerDay, "a new day resets the count");
  assert.equal(createAllowance({ store }).day, "2026-12-11", "the roll is persisted");
});

test("a job moves queued → running → done, or stops as a gap", () => {
  const jobs = planJobs([{ id: "a", repo: "avante", title: "one" }, { id: "b", repo: "site", title: "two" }]);
  assert.equal(jobs[0].status, "queued");
  const running = startJob(jobs, "a");
  assert.equal(running[0].status, "running");
  assert.equal(startJob(running, "a")[0].status, "running", "starting a running job changes nothing");
  const gap = finishJob(running, "a", { ok: false, note: "bench could not run here" });
  assert.equal(gap[0].status, "gap");
  assert.match(gap[0].note, /bench could not run/);
  const done = finishJob(gap, "b", { ok: true });
  assert.equal(done[1].status, "done");
  assert.equal(jobNote(done), "1 of 2 verified · 1 gap");
});

test("the rail stacks pinned, project, active, history and the bot's chats without repeating a row", () => {
  const now = 10 * 3_600_000;
  const groups = railGroups(
    [
      { id: "p", title: "Pinned", pinned: true, updatedAt: now - 8 * 3_600_000 },
      { id: "j", title: "Project", project: "shycodelix-site", updatedAt: now - 11 * 3_600_000 },
      { id: "a", title: "Active", active: true, updatedAt: now - 30_000 },
      { id: "h", title: "History", updatedAt: now - 3 * 86_400_000 },
      { id: "tg", title: "@avanteenginebot", kind: "telegram", updatedAt: now - 90_000 },
    ],
    now,
  );
  assert.deepEqual(groups.pinned.map((row) => row.id), ["p"]);
  assert.deepEqual(groups.projects.map((row) => row.id), ["j"]);
  assert.deepEqual(groups.active.map((row) => row.id), ["a"]);
  assert.deepEqual(groups.sessions.map((row) => row.id), ["h"]);
  assert.deepEqual(groups.telegram.map((row) => row.id), ["tg"], "a remote chat is its own section");
  assert.equal(groups.pinned[0].age, "8h");
  assert.equal(groups.projects[0].age, "11h");
  assert.equal(groups.active[0].age, "now");
  assert.equal(groups.sessions[0].age, "3d");
  const total = Object.values(groups).reduce((sum, list) => sum + list.length, 0);
  assert.equal(total, 5, "a session appears in exactly one group");
  assert.equal(SESSION_VIEWS.length, 5, "the reference's five views");
  assert.equal(RAIL_GROUPS.length, 5, "the reference's four groups plus the bot's chats");
});



/* ---------- profiles, structured output, the ensemble ---------- */

test("the prompt profiles are complete, and the safety line is theirs too", () => {
  assert.equal(PROMPT_PROFILES.length, 4);
  for (const profile of PROMPT_PROFILES) {
    assert.ok(profile.system.length > 20, `${profile.id} has no system line`);
    assert.ok(profile.label.length > 0);
  }
  assert.equal(profileById("nonsense").id, "diff-only", "an unknown profile reads as the first");
  assert.match(SAFETY, /refusal/, "the boundary says a refusal is correct");
});

test("a structured answer is split into reasoning, patch and prose", () => {
  const parsed = parseStructured("Thinking…\n<thinking>check the invariant</thinking>\nHere:\n```js\nconst a = 1;\n```\nDone.");
  assert.equal(parsed.reasoning, "check the invariant");
  assert.equal(parsed.language, "js");
  assert.equal(parsed.patch, "const a = 1;");
  assert.match(parsed.prose, /Here:/);
  assert.doesNotMatch(parsed.prose, /thinking|const a/, "neither block leaks into the prose");
  const plain = parseStructured("just words");
  assert.deepEqual(plain, { reasoning: "", language: "", patch: "", prose: "just words" });
  assert.deepEqual(parseStructured("").patch, "");
});

test("the ensemble plans one candidate per lane and judges only on evidence", () => {
  const plan = planEnsemble("tighten the grid walk", { lanes: ["uncensored-code", "deep-synth"] });
  assert.equal(plan.candidates.length, 2);
  assert.equal(plan.candidates[0].lane, "uncensored-code");
  assert.ok(plan.candidates.every((candidate) => candidate.model && candidate.model.id));
  assert.equal(plan.judge.tier, "reason", "the judge is a reasoning lane");
  assert.match(plan.safety, /malware/);

  const judged = judgeCandidates([
    { id: "a", ok: false, complete: true, todos: 0 },
    { id: "b", ok: true, complete: true, todos: 0 },
    { id: "c", ok: true, complete: false, todos: 3 },
  ]);
  assert.equal(judged.best.id, "b");
  assert.equal(judged.reason, "verified");
  assert.deepEqual(judgeCandidates([]).best, null);
  assert.equal(judgeCandidates([]).reason, "empty");
  assert.equal(judgeCandidates([{ id: "z", ok: false, complete: false, todos: 2 }]).reason, "no verifiable candidate");
});

test("the wave planner groups independent work and keeps the level a linear order throws away", () => {
  const plan = planWaves([
    { id: "a", repo: "avante", title: "Re-record the bench baseline", kind: "performance" },
    { id: "b", repo: "site", title: "Room route metadata", blockedBy: ["a"], kind: "seo" },
    { id: "c", repo: "site", title: "Caption sweep verdict" },
    { id: "a2", repo: "avante", title: "re-record the BENCH baseline" },
    { id: "d", repo: "site", title: "Ship the caption verdict", blockedBy: ["b", "c"] },
  ]);
  assert.deepEqual(plan.duplicates, [{ id: "a2", of: "a" }], "the same dedup rule as consolidate");
  assert.deepEqual(
    plan.waves.map((wave) => wave.tasks.map((task) => task.id)),
    [["a", "c"], ["b"], ["d"]],
    "a wave is every task whose blockers already ran, sorted and independent",
  );
  assert.equal(plan.width, 2, "the widest wave is the parallelism the work offers");
  assert.deepEqual(plan.cycles, []);
  assert.match(renderWaves(plan), /wave 1 ×2: \[performance\] Re-record the bench baseline {2}\(a\), Caption sweep verdict {2}\(c\)/);
});

test("a concurrency cap splits a wide wave into batches without reordering it", () => {
  const plan = planWaves(
    [
      { id: "a", repo: "r", title: "one" },
      { id: "b", repo: "r", title: "two" },
      { id: "c", repo: "r", title: "three" },
      { id: "d", repo: "r", title: "four" },
      { id: "e", repo: "r", title: "five" },
    ],
    { concurrency: 2 },
  );
  assert.equal(plan.concurrency, 2);
  assert.equal(plan.width, 5, "width is the real parallelism, not the cap");
  assert.deepEqual(
    plan.waves[0].batches.map((batch) => batch.map((task) => task.id)),
    [["a", "b"], ["c", "d"], ["e"]],
    "the wave runs two at a time, in order, with a short last batch",
  );
  assert.match(renderWaves(plan), /wave 1 ×2:/, "the row shows the batch size the cap imposed");
});

test("the wave planner names a cycle instead of fanning it out as independent", () => {
  const plan = planWaves([
    { id: "x", repo: "r", title: "one", blockedBy: ["y"] },
    { id: "y", repo: "r", title: "two", blockedBy: ["x"] },
    { id: "z", repo: "r", title: "three" },
  ]);
  assert.deepEqual(plan.cycles, ["x", "y"]);
  assert.deepEqual(plan.waves.map((wave) => wave.tasks.map((task) => task.id)), [["z"]], "the runnable work still gets a wave");
  assert.match(renderWaves(plan), /cannot run \(a cycle\): x, y/);
  assert.match(renderWaves(planWaves([])), /Nothing to run/);
});

test("collectResults folds a settled fan-out back into jobs, isolating a failure", () => {
  const jobs = planJobs(planWaves([
    { id: "a", repo: "r", title: "one" },
    { id: "b", repo: "r", title: "two" },
    { id: "c", repo: "r", title: "three" },
  ]).tasks);
  const merged = collectResults(jobs, [
    { id: "a", ok: true, elapsedMs: 120 },
    { id: "b", ok: false, note: "the golden fixtures did not run" },
    // c never settled: a wave that half-ran reports the rest still queued.
  ]);
  assert.equal(merged.done, 1);
  assert.equal(merged.gaps, 1);
  assert.equal(merged.jobs.find((job) => job.id === "a").status, "done");
  assert.equal(merged.jobs.find((job) => job.id === "a").elapsedMs, 120);
  assert.equal(merged.jobs.find((job) => job.id === "b").status, "gap");
  assert.equal(merged.jobs.find((job) => job.id === "b").note, "the golden fixtures did not run");
  assert.equal(merged.jobs.find((job) => job.id === "c").status, "queued", "an unsettled job is untouched, not failed");
  assert.match(merged.note, /1 of 3 verified · 1 gap · 1 queued/);
});

/* ---------- the Telegram surface and the absorption gate ---------- */

test("the bot's commands are the registry, and a sentence is a prompt, not an error", () => {
  // The merged list (the ava lane pass added /sync, /skills, /plugins and
  // /awake before I did), with each id appearing once.
  assert.deepEqual(TELEGRAM_COMMANDS.map((entry) => entry.id), ["start", "ava", "buffy", "model", "status", "selfcheck", "edit", "clip", "captions", "reframe", "cancel", "help", "improve", "absorb", "sync", "skills", "research", "pentest", "plugins", "awake", "feed", "learn", "note", "rules", "remember", "lesson", "approve", "pin", "night", "report", "replay", "clear", "reset"]);
  assert.equal(new Set(TELEGRAM_COMMANDS.map((entry) => entry.id)).size, TELEGRAM_COMMANDS.length, "a command appears once");
  const buffy = parseTelegramCommand("/buffy re-record the bench");
  assert.equal(buffy.command, "ava", "the old name resolves to the new one");
  assert.equal(buffy.arg, "re-record the bench");
  assert.equal(buffy.known, true);
  assert.equal(parseTelegramCommand("fix the bench"), null, "a sentence is a prompt");
  assert.equal(parseTelegramCommand("/nonsense").known, false, "unknown but still a command");
  assert.equal(telegramSessionKey(42), "tg:42", "the key the rail mirrors");
  assert.equal(TELEGRAM_LIMIT, 4000);
  assert.equal(TELEGRAM_COALESCE_MS, 750, "the window both transports share");
  assert.equal(TELEGRAM_ALLOWLIST_ENV, "TELEGRAM_ALLOWED_CHAT_IDS");
});

test("a paste that Telegram split into updates reads as one prompt", () => {
  assert.deepEqual(coalesceTexts(["line one", "line two"]), "line one\nline two");
  assert.deepEqual(coalesceTexts(["  spaced  ", "", "  "]), "spaced", "blank updates are dropped, not joined");
  assert.equal(coalesceTexts([]), "", "an empty window is an empty prompt, never a crash");
  assert.equal(coalesceTexts(), "");
});

test("a reply chunks on the boundaries a reader would break on, and loses nothing", () => {
  assert.deepEqual(chunkReply("short"), ["short"]);
  assert.deepEqual(chunkReply(""), []);
  const joined = chunkReply("a\n\nb\nc", 4);
  assert.deepEqual(joined, ["a", "b\nc"], "a blank line first, then a line");
  const hard = "x".repeat(10_000);
  const chunks = chunkReply(hard, TELEGRAM_LIMIT);
  assert.equal(chunks.join(""), hard, "nothing is dropped, not even a hard split");
  for (const chunk of chunks) assert.ok(chunk.length <= TELEGRAM_LIMIT, "every chunk is sendable");
});

test("a hard split never cuts a UTF-16 surrogate pair", () => {
  const loneSurrogate = (chunk) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(chunk);
  const emoji = "a" + "😀".repeat(2500);
  const chunks = chunkReply(emoji, 4000);
  assert.equal(chunks.join(""), emoji, "nothing is dropped");
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 4000, "every chunk is sendable");
    assert.equal(loneSurrogate(chunk), false, "a chunk never contains a lone surrogate");
  }
  let state = 43 >>> 0;
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const units = ["a", "Z", "0", " ", "-", "é", "中", "😀", "🚀", "👩‍💻"];
  for (let i = 0; i < 200; i += 1) {
    const length = 1 + Math.floor(rng() * 500);
    let sample = "";
    for (let j = 0; j < length; j += 1) sample += units[Math.floor(rng() * units.length)];
    const limit = 2 + Math.floor(rng() * 30);
    const parts = chunkReply(sample, limit);
    assert.equal(parts.join(""), sample, "property: all text survives");
    assert.ok(parts.length >= 1, "property: non-empty reply has a chunk");
    for (const part of parts) {
      assert.ok(part.length <= limit, `property: chunk ${part.length} <= ${limit}`);
      assert.equal(loneSurrogate(part), false, "property: no lone surrogates");
    }
  }
});

test("the secret check and the allowlist both fail closed", () => {
  const long = "a".repeat(64);
  assert.equal(sameSecret(long, long), true);
  assert.equal(sameSecret(long, long.slice(0, 63)), false, "a truncated secret is refused");
  assert.equal(sameSecret("", "x"), false);
  assert.deepEqual(allowlistFromEnv(" 1, 2,,3 "), ["1", "2", "3"]);
  assert.equal(chatAllowed([], "1"), false, "an unset allowlist allows nobody");
  assert.equal(chatAllowed(["1", "2"], "1"), true);
  assert.equal(chatAllowed(["1", "2"], "3"), false);
  assert.equal(chatAllowed(["1", "2"], ""), false, "an update without a chat is refused");
  assert.ok(telegramStatus({ sessions: [{ id: "tg:42" }], jobs: planJobs([{ id: "a", repo: "avante", title: "one" }]) }).includes("0 of 1 verified · 1 queued"), "a queued job is not called verified");
  assert.ok(telegramStatus({ pins: [{ consumer: "clipfarm", revision: `${"a".repeat(39)}b` }] }).includes("clipfarm: aaaaaaaaaaa"), "pins print short");
});

test("the absorption gate refuses an unlicensed source and closes only on evidence", () => {
  assert.deepEqual(ABSORB_STAGES, ["inspect", "license", "distill", "verify"]);
  assert.deepEqual(ABSORB_TARGETS, ["repo", "agent", "app"]);
  for (const id of PERMISSIVE_LICENSES) assert.equal(licenseAccepted(id), true, `${id} is on the list`);
  assert.equal(licenseAccepted("GPL-3.0"), false, "a copyleft source is refused, not reviewed");
  const sha = "a".repeat(40);
  const record = absorbRecord({ source: "anomalyco/rune", kind: "agent", license: "MIT", commit: sha, url: "https://github.com/anomalyco/rune" });
  assert.equal(record.stages.length, 4, "the record walks the four stages");
  assert.equal(record.notice, "THIRD_PARTY_NOTICES.md", "attribution has a destination");
  assert.match(noticeEntry(record), /— MIT — upstream https:\/\/github\.com\/anomalyco\/rune @ a{40}/);
  assert.throws(() => absorbRecord({ source: "x", license: "GPL-3.0", commit: sha }), /not on the permissive list/, "a licence outside the list is a refusal");
  assert.throws(() => absorbRecord({ source: "x", license: "MIT", commit: "short" }), /40-character/, "a short sha is refused, the way a pin is");
  assert.throws(() => absorbRecord({ source: "", license: "MIT", commit: sha }), /source is required/);

  const clean = verifyBeforeClose({ golden: true, cargo: true, tsc: true, primitiveBlocks: 0, downscales: 0 });
  assert.deepEqual(clean, { ok: true, reasons: [] }, "a clean session closes");
  const dirty = verifyBeforeClose({ golden: false, cargo: true, tsc: false, primitiveBlocks: 2, downscales: 1 });
  assert.equal(dirty.ok, false, "every check has to be true before close");
  assert.match(dirty.reasons.join(" | "), /golden fixtures did not run/);
  assert.match(dirty.reasons.join(" | "), /2 primitive-block fallback/);
  assert.match(dirty.reasons.join(" | "), /1 downscaled asset/);
  const plan = absorbPlan("anomalyco/rune", { kind: "agent" });
  assert.equal(plan.stages[3].stage, "verify", "the fourth stage is the gate");
  assert.match(plan.stages[2].ask, /into the Rust core/, "a repo or agent port names the Rust core");
  assert.match(absorbPlan("a tool", { kind: "app" }).stages[2].ask, /discard the framework/, "an app absorption names what it discards");
});

test("the self-review gate stays red while a blocker is open and clears when it is resolved", () => {
  assert.deepEqual(REVIEW_SEVERITIES, ["blocker", "important", "nit"]);
  const findings = [
    { severity: "blocker", summary: "off-by-one drops the last sector", file: "procgen.js", line: 88 },
    { severity: "important", summary: "no test for the negative-coordinate floor" },
    { severity: "nit", summary: "rename the local" },
    { severity: "rumour", summary: "an unranked note" }, // an unknown severity reads as a nit, never a pass
  ];
  const red = reviewGate(findings);
  assert.equal(red.ok, false, "an open blocker holds the gate red");
  assert.equal(red.counts.blocker, 1);
  assert.equal(red.counts.nit, 2, "an unknown severity is counted as a nit, not dropped");
  assert.match(red.reasons[0], /blocker: off-by-one drops the last sector \(procgen\.js:88\)/);
  assert.match(renderReview(red), /review: 1 blocker, 1 important, 2 nits — 1 open/);

  const fixed = reviewGate(findings.map((finding) => (finding.severity === "blocker" ? { ...finding, resolved: true } : finding)));
  assert.equal(fixed.ok, true, "resolving the blocker clears the gate; a nit never blocked");
  assert.equal(fixed.resolved, 1);
  assert.match(renderReview(fixed), /clear \(1 resolved\)/);

  const strict = reviewGate(findings, { blockOn: ["blocker", "important"] });
  assert.equal(strict.ok, false, "a strict pass blocks on important too");
  assert.equal(strict.blocking.length, 2);
});

test("closeGate is done only when the checks ran and the review left nothing blocking", () => {
  const notReady = closeGate({
    verify: { golden: false, cargo: true, tsc: true },
    review: [{ severity: "blocker", summary: "a crash on empty input" }],
  });
  assert.equal(notReady.ok, false);
  assert.match(notReady.reasons.join(" | "), /golden fixtures did not run/, "the build half reports its own reason");
  assert.match(notReady.reasons.join(" | "), /blocker: a crash on empty input/, "and the review half reports its own");

  const done = closeGate({
    verify: { golden: true, cargo: true, tsc: true },
    review: [{ severity: "nit", summary: "spacing" }, { severity: "blocker", summary: "fixed", resolved: true }],
  });
  assert.equal(done.ok, true, "checks green and no open blocker — done");
  assert.deepEqual(done.reasons, []);
  assert.equal(closeGate().ok, false, "no checks ran, so an empty gate is not done — the build half is still red");
});

test("a reply is read from every shape a provider sends", () => {
  const content = (value) => ({ choices: [{ message: { content: value } }] });
  assert.equal(replyText(content("the answer")), "the answer");
  assert.equal(replyText(content([{ text: "two " }, { text: "parts" }])), "two parts", "a content array is joined");
  assert.equal(replyText({ output_text: "the responses api" }), "the responses api", "output_text is an answer");
  assert.equal(
    replyText({ output: [{ content: [{ type: "output_text", text: "from output" }] }] }),
    "from output",
    "a bare Responses API output is an answer"
  );
  assert.equal(
    replyText({ choices: [{ message: { content: "", reasoning_content: "the thinking lane" } }] }),
    "the thinking lane",
    "reasoning_content answers when content is empty"
  );
  assert.equal(replyText({ choices: [{ message: { reasoning: "the reasoning field" } }] }), "the reasoning field");
  assert.equal(replyText({ reasoning: "at the top level" }), "at the top level");
  assert.equal(
    replyText({ choices: [{ message: { content: "the answer", reasoning_content: "the trace" } }] }),
    "the answer",
    "content wins; reasoning is a fallback, never a replacement"
  );
  assert.equal(replyText({ candidates: [{ content: { parts: [{ text: "gemini shape" }] } }] }), "gemini shape");
  assert.equal(replyText({}), "");
  assert.equal(replyText(null), "");
  assert.equal(replyText({ choices: [{ message: { content: "   " } }] }), "", "whitespace is not an answer");
});

/* -------------------------------------------------------------------------
   The ad gate and the honest model report (Andy's items 4 and 3).
   ------------------------------------------------------------------------- */

test("the sponsor footer is hidden until a real network is wired", () => {
  // No flag: nothing is drawn, on any surface.
  assert.equal(adsLive({}), false);
  assert.equal(adsLive({ AVANTE_ADS_LIVE: "1" }), false);
  assert.equal(adsEnabled({}, {}), false);
  assert.equal(sponsorCard({}), null);

  // The flag is the only way on, and a real card comes back.
  assert.equal(sponsorCard({ env: { AVANTE_ADS_LIVE: "true" } }).sponsored, true);
  // The reader can still turn the slot off.
  assert.equal(sponsorCard({ env: { AVANTE_ADS_LIVE: "true" }, settings: { ads: false } }), null);
  // A tool, a HUD or a gameplay screen never carries one, whatever the flag says.
  for (const surface of NO_AD_SURFACES) {
    assert.equal(sponsorCard({ env: { AVANTE_ADS_LIVE: "true" }, surface }), null, `${surface} carried a card`);
  }
  // The terminal and the bot are the two that may.
  for (const surface of ["terminal", "telegram"]) {
    assert.ok(sponsorCard({ env: { AVANTE_ADS_LIVE: "true" }, surface }), `${surface} did not carry a card`);
  }
});

test("the money line has exactly two forms", () => {
  assert.equal(moneyLine(null), MONEY_FREE);
  assert.equal(moneyLine(undefined), MONEY_FREE);
  assert.equal(moneyLine({ ok: false, reason: "unreachable" }), MONEY_FREE);
  assert.equal(moneyLine({ limitRemaining: null }), MONEY_FREE);
  assert.equal(moneyLine(0), "$0.00 left");
  assert.equal(moneyLine(2.5), "$2.50 left");
  assert.equal(moneyLine({ limitRemaining: 1.234 }), "$1.23 left");
});

test("the model report names what answered, or says nothing answered", () => {
  const answered = modelReport({
    answered: { model: "meta/muse-ember-1.1:free", lane: "openrouter", ms: 1359 },
    money: null,
    paidMode: { on: false, reason: "no-limit" },
  });
  assert.match(answered[0], /meta\/muse-ember-1\.1:free/);
  assert.match(answered[0], /1359 ms/);
  assert.equal(answered[1], "Money: Free $0 tier.");
  assert.match(answered[2], /off \(no-limit\)/);

  // No answer: no model name is invented, and no paid lane is claimed.
  const empty = modelReport({ money: null, paidMode: { on: false, reason: "flag-off" } });
  assert.match(empty[0], /no model id to name/);
  assert.doesNotMatch(empty.join(" "), /\$[0-9]+\.[0-9]{2} left/, "no balance is printed");
  assert.match(empty[2], /off/);
});

test("a funded key is the only way the report says a paid lane is on", () => {
  const on = modelReport({ answered: { model: "z-ai/glm-5.3-flash", lane: "openrouter", ms: 900 }, money: { limitRemaining: 4 }, paidMode: { on: true, reason: "funded" } });
  assert.match(on[1], /\$4\.00 left/);
  assert.match(on[2], /on \(funded\)/);
  // Paid Mode off with a paid-looking model id never prints "on".
  const off = modelReport({ answered: { model: "z-ai/glm-5.3-flash", lane: "openrouter", ms: 900 }, money: null, paidMode: { on: false, reason: "below-reserve" } });
  assert.match(off[2], /off \(below-reserve\)/);
  assert.equal(off[1], "Money: Free $0 tier.");
});

test("the /status brief carries the model report when it has one", () => {
  const brief = statusBrief({
    engine: { head: "bc8ba49", subject: "the paid gate" },
    model: { model: "meta/muse-ember-1.1:free", lane: "openrouter", ms: 1359 },
    money: null,
    paidMode: { on: false, reason: "no-limit" },
  });
  assert.match(brief, /Answered by meta\/muse-ember-1\.1:free on openrouter, 1359 ms\./);
  assert.match(brief, /Money: Free \$0 tier\./);
  assert.match(brief, /Paid lanes: off \(no-limit\)\. Free lanes only\./);
  // With no model in the context, the brief says nothing about a model.
  const plain = statusBrief({ engine: { head: "bc8ba49" } });
  assert.doesNotMatch(plain, /Answered by/);
  assert.doesNotMatch(plain, /Money:/);
});

test("the manager is Ava, and the old name still answers", () => {
  assert.equal(MANAGER_NAME, "Ava");
  // A live command that stops working is the worst outcome of a rename, so the
  // old name resolves at the door and never reaches a handler.
  assert.equal(resolveCommandName("buffy"), "ava");
  assert.equal(resolveCommandName("BUFFY"), "ava");
  assert.equal(resolveCommandName("ava"), "ava");
  assert.equal(resolveCommandName("status"), "status");

  const oldName = parseTelegramCommand("/buffy tighten the cuts");
  assert.equal(oldName.command, "ava");
  assert.equal(oldName.known, true, "/buffy is still a known command");
  assert.equal(oldName.arg, "tighten the cuts");

  const newName = parseTelegramCommand("/ava tighten the cuts");
  assert.equal(newName.command, "ava");
  assert.equal(newName.known, true);

  // The list names both, and the alias says what it is.
  const alias = TELEGRAM_COMMANDS.find((entry) => entry.id === "buffy");
  assert.equal(alias.aliasOf, "ava");
  assert.match(alias.summary, /old name/i);
  // The composer's slash list carries the same pair.
  assert.ok(SLASH_COMMANDS.some((entry) => entry.id === "ava"));
  assert.ok(SLASH_COMMANDS.some((entry) => entry.id === "buffy" && entry.aliasOf === "ava"));
});

// R-638: supported hand-made IDs can follow numeric journal IDs. They are not
// sequence resets, and retrying an earlier numeric ID must still be a no-op.
const R638_DAY = "2026-12-29";
const R638_CASES = [1, 3, 12, 37].flatMap((count) =>
  [1, 2, 5].flatMap((opaqueCount) =>
    [false, true].map((folded) => ({ count, opaqueCount, folded })),
  ),
);
const r638Id = (number) => `t-${String(number).padStart(6, "0")}`;
const r638Turn = (text, id) => ({
  day: R638_DAY, who: "andy", role: "user", text, ...(id ? { id } : {}),
});
function r638Fixture(thread, { count, opaqueCount, folded }) {
  let journal = "";
  const expected = [];
  for (let i = 1; i <= count; i += 1) {
    const turn = r638Turn(`ordinary turn ${i} — 한글`);
    const out = thread.appendTurn(journal, turn);
    assert.equal(out.id, r638Id(i));
    journal = out.text;
    expected.push({ kind: "turn", id: r638Id(i), ...turn });
  }
  for (let i = 1; i <= opaqueCount; i += 1) {
    const turn = r638Turn(`imported turn ${i}`, `legacy-imported-${i}`);
    const out = thread.appendTurn(journal, turn);
    assert.equal(out.created, true);
    journal = out.text;
    expected.push({ kind: "turn", ...turn });
  }
  if (folded) {
    const out = thread.foldThread(journal, { keep: 1, day: R638_DAY });
    assert.equal(out.created, true);
    assert.ok(out.text.startsWith(journal));
    journal = out.text;
  }
  assert.deepEqual(thread.readBack(journal), expected);
  return { journal, expected };
}
function r638MapStore() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
  };
}

for (const [label, root] of [["SDK", "avante-engine-sdk"], ["embedded", "avante-embedded"]]) {
  const thread = await import(`../packages/${root}/src/thread.js`);
  const { createAgentSession: makeSession } = await import(`../packages/${root}/src/ai-cli.js`);

  test(`R-638 ${label}: numeric allocation continues past trailing opaque turns and folds`, () => {
    for (const fixture of R638_CASES) {
      const { journal, expected } = r638Fixture(thread, fixture);
      const next = r638Id(fixture.count + 1);
      assert.equal(thread.lastTurnId(journal), fixture.count);
      assert.equal(thread.nextTurnId(journal), next);
      const turn = r638Turn("a new ordinary turn");
      const out = thread.appendTurn(journal, turn);
      assert.equal(out.id, next);
      assert.equal(out.created, true);
      assert.equal(out.text, journal + thread.renderTurn({ ...turn, id: next }) + "\n");
      assert.deepEqual(thread.readBack(out.text), [...expected, { kind: "turn", id: next, ...turn }]);
      assert.equal(new Set(thread.readBack(out.text).map((turn) => turn.id)).size, expected.length + 1);
      assert.deepEqual(thread.readBack(journal), expected);
    }
  });

  test(`R-638 ${label}: both numeric and opaque retries preserve the journal byte for byte`, () => {
    for (const fixture of R638_CASES) {
      const { journal, expected } = r638Fixture(thread, fixture);
      for (const turn of [expected[0], expected[fixture.count - 1], expected.at(-1)]) {
        assert.deepEqual(thread.appendTurn(journal, turn), { text: journal, id: turn.id, created: false });
      }
      assert.deepEqual(thread.readBack(journal), expected);
    }
  });

  test(`R-638 ${label}: mixed appendTurns batches keep unique IDs and omit duplicate retries`, () => {
    for (const fixture of R638_CASES) {
      const { journal, expected } = r638Fixture(thread, fixture);
      const a = r638Turn("first new turn");
      const opaque = r638Turn("new imported turn", "legacy-extra");
      const b = r638Turn("second new turn");
      const nextA = r638Id(fixture.count + 1);
      const nextB = r638Id(fixture.count + 2);
      const updated = thread.appendTurns(journal, [expected[0], expected.at(-1), a, opaque, b]);
      assert.equal(updated, journal + [
        thread.renderTurn({ ...a, id: nextA }),
        thread.renderTurn(opaque),
        thread.renderTurn({ ...b, id: nextB }),
      ].join("\n") + "\n");
      assert.deepEqual(thread.readBack(updated), [
        ...expected,
        { kind: "turn", id: nextA, ...a },
        { kind: "turn", ...opaque },
        { kind: "turn", id: nextB, ...b },
      ]);
      assert.equal(thread.nextTurnId(updated), r638Id(fixture.count + 3));
    }
  });

  test(`R-638 ${label}: persisted agent sessions restart without duplicate numeric IDs`, () => {
    for (const fixture of R638_CASES) {
      const { journal, expected } = r638Fixture(thread, fixture);
      const store = r638MapStore();
      const key = "r638-journal";
      const options = { store, key, day: R638_DAY };
      // The session can load an existing folded journal as well as construct
      // its own append-only journal from ordinary and imported turns.
      if (fixture.folded) store.setItem(key, JSON.stringify({ journal, ads: false, turn: 7 }));
      const initial = makeSession(options);
      if (!fixture.folded) initial.append(expected);
      initial.setAds(false).save();
      assert.equal(initial.journal, journal);
      const restarted = makeSession(options);
      assert.equal(restarted.journal, journal);
      restarted.append([expected[0], expected.at(-1)]).save();
      assert.equal(restarted.journal, journal);
      const turn = r638Turn("new turn after restart");
      const next = r638Id(fixture.count + 1);
      restarted.append(turn).save();
      const after = makeSession(options);
      assert.equal(after.journal, journal + thread.renderTurn({ ...turn, id: next }) + "\n");
      assert.deepEqual(after.rows, [...expected, { kind: "turn", id: next, ...turn }]);
      assert.equal(new Set(after.rows.map((turn) => turn.id)).size, after.rows.length);
      assert.equal(after.ads, false);
    }
  });

  test(`R-638 ${label}: legacy saved rows import and resume with the original ID sequence`, () => {
    for (const fixture of R638_CASES) {
      const { expected } = r638Fixture(thread, fixture);
      const store = r638MapStore();
      const key = "r638-legacy";
      store.setItem(key, JSON.stringify({ rows: expected, ads: false, turn: 7 }));
      const options = { store, key, day: R638_DAY };
      const migrated = makeSession(options);
      assert.deepEqual(migrated.rows, expected);
      const original = migrated.journal;
      migrated.save();
      const resumed = makeSession(options);
      assert.equal(resumed.journal, original);
      assert.equal(resumed.turn, 7);
      resumed.append([expected[0], expected.at(-1)]).save();
      assert.equal(resumed.journal, original);
      const turn = r638Turn("new turn after legacy import");
      const next = r638Id(fixture.count + 1);
      resumed.append(turn).save();
      const after = makeSession(options);
      assert.equal(after.journal, original + thread.renderTurn({ ...turn, id: next }) + "\n");
      assert.deepEqual(after.rows, [...expected, { kind: "turn", id: next, ...turn }]);
      assert.equal(after.ads, false);
    }
  });

  test(`R-638 ${label}: canonical-only, opaque-only, forward jumps and existing folds stay unchanged`, () => {
    for (const fixture of R638_CASES) {
      let ordinary = "";
      for (let i = 1; i <= fixture.count; i += 1) {
        ordinary = thread.appendTurn(ordinary, r638Turn(`ordinary ${i}`)).text;
      }
      if (fixture.folded) ordinary = thread.foldThread(ordinary, { keep: 1, day: R638_DAY }).text;
      assert.equal(thread.lastTurnId(ordinary), fixture.count);
      assert.equal(thread.nextTurnId(ordinary), r638Id(fixture.count + 1));
      assert.equal(thread.appendTurn(ordinary, r638Turn("retry", r638Id(1))).created, false);
      let opaque = "";
      for (let i = 1; i <= fixture.opaqueCount; i += 1) {
        opaque = thread.appendTurn(opaque, r638Turn(`imported ${i}`, `opaque-${i}`)).text;
      }
      if (fixture.folded) opaque = thread.foldThread(opaque, { keep: 1, day: R638_DAY }).text;
      assert.equal(thread.lastTurnId(opaque), 0);
      assert.equal(thread.appendTurn(opaque, r638Turn("first numeric")).id, r638Id(1));
      assert.equal(thread.appendTurn(opaque, r638Turn("retry", "opaque-1")).text, opaque);
      const { journal } = r638Fixture(thread, fixture);
      const jump = thread.appendTurn(journal, r638Turn("higher explicit ID", r638Id(99)));
      assert.equal(jump.created, true);
      assert.equal(thread.lastTurnId(jump.text), 99);
      assert.equal(thread.nextTurnId(jump.text), r638Id(100));
      assert.equal(thread.appendTurn(jump.text, r638Turn("retry", r638Id(99))).text, jump.text);
      assert.ok(jump.text.startsWith(journal));
    }
  });
}

// R-645: the ranking remains diagnostic, but a recommendation requires
// successful syntax and a positive score under the existing weights.
const R645_CASES = [false, true].flatMap((ok) =>
  [false, true].flatMap((complete) =>
    [0, 1, 2, 3, 4, 5].map((todos) => ({ ok, complete, todos })),
  ),
);
const r645Score = ({ ok, complete, todos }) => 2 * Number(ok) + Number(complete) - todos;
function r645Candidate(fixture, id) {
  return Object.freeze({ id, ...fixture });
}
function r645PairInputs() {
  return R645_CASES.flatMap((first, i) => R645_CASES.flatMap((second, j) =>
    i === j ? [] : [Object.freeze([
      r645Candidate(first, "b"),
      r645Candidate(second, "a"),
    ])],
  ));
}
function r645ExpectedBest(ranked) {
  // Successful syntax alone is worth two points, completeness one more.
  // The recommendation threshold is strictly above zero after TODOs.
  return ranked.find(({ ok, complete, todos }) => ok && todos < (complete ? 3 : 2)) ?? null;
}

for (const [label, root] of [["SDK", "avante-engine-sdk"], ["embedded", "avante-embedded"]]) {
  const { judgeCandidates: judge } = await import(`../packages/${root}/src/ai-cli.js`);

  test(`R-645 ${label}: singleton recommendations require positive successful syntax`, () => {
    const wrong = [];
    for (const [index, fixture] of R645_CASES.entries()) {
      const candidate = r645Candidate(fixture, "only");
      const eligible = fixture.ok && fixture.todos < (fixture.complete ? 3 : 2);
      const out = judge(Object.freeze([candidate]));
      if (out.best !== (eligible ? candidate : null) ||
          out.reason !== (eligible ? "verified" : "no verifiable candidate")) {
        wrong.push({ index, fixture, best: out.best?.id ?? null, reason: out.reason });
      }
      assert.equal(out.ranked.length, 1);
      assert.equal(out.ranked[0], candidate);
    }
    assert.equal(wrong.length, 0, JSON.stringify(wrong));
  });

  test(`R-645 ${label}: ordered pair recommendations choose the first eligible ranked candidate`, () => {
    const wrong = [];
    const inputs = r645PairInputs();
    assert.equal(inputs.length, 552);
    for (const [index, candidates] of inputs.entries()) {
      const ranked = [...candidates].sort((a, b) =>
        r645Score(b) - r645Score(a) || a.id.localeCompare(b.id));
      const expected = r645ExpectedBest(ranked);
      const out = judge(candidates);
      if (out.best !== expected || out.reason !== (expected ? "verified" : "no verifiable candidate")) {
        wrong.push({ index, expected: expected?.id ?? null, actual: out.best?.id ?? null,
          reason: out.reason });
      }
    }
    assert.equal(wrong.length, 0, JSON.stringify(wrong.slice(0, 5)));
  });

  test(`R-645 ${label}: every ranked diagnostic retains original records and score and ID order`, () => {
    for (const candidates of r645PairInputs()) {
      const before = JSON.stringify(candidates);
      const ranked = [...candidates].sort((a, b) =>
        r645Score(b) - r645Score(a) || a.id.localeCompare(b.id));
      const out = judge(candidates);
      assert.notEqual(out.ranked, candidates);
      assert.equal(out.ranked.length, ranked.length);
      ranked.forEach((candidate, i) => assert.equal(out.ranked[i], candidate));
      assert.equal(JSON.stringify(candidates), before);
    }
  });

  test(`R-645 ${label}: failed complete candidate cannot win a tied valid partial score`, () => {
    const failed = r645Candidate({ ok: false, complete: true, todos: 0 }, "a");
    const valid = r645Candidate({ ok: true, complete: false, todos: 1 }, "b");
    const out = judge(Object.freeze([valid, failed]));
    assert.equal(out.ranked[0], failed, "retain the full original diagnostic order");
    assert.equal(out.ranked[1], valid);
    assert.equal(out.best, valid);
    assert.equal(out.reason, "verified");
  });

  test(`R-645 ${label}: no eligible recommendation differs from empty input`, () => {
    assert.deepEqual(judge(), { best: null, ranked: [], reason: "empty" });
    assert.deepEqual(judge([]), { best: null, ranked: [], reason: "empty" });
    const failed = r645Candidate({ ok: false, complete: true, todos: 0 }, "a");
    const nonpositive = r645Candidate({ ok: true, complete: false, todos: 2 }, "b");
    const out = judge(Object.freeze([nonpositive, failed]));
    assert.deepEqual(out.ranked, [failed, nonpositive]);
    assert.equal(out.best, null);
    assert.equal(out.reason, "no verifiable candidate");
  });

  test(`R-645 ${label}: positive eligible weights, TODO penalties and ID ties stay unchanged`, () => {
    let pairs = 0;
    for (const candidates of r645PairInputs()) {
      if (!candidates.every(({ ok, complete, todos }) => ok && todos < (complete ? 3 : 2))) continue;
      const expected = [...candidates].sort((a, b) =>
        r645Score(b) - r645Score(a) || a.id.localeCompare(b.id));
      const out = judge(candidates);
      assert.equal(out.best, expected[0]);
      assert.equal(out.reason, "verified");
      pairs++;
    }
    assert.equal(pairs, 20);
    const valid = r645Candidate({ ok: true, complete: false, todos: 1 }, "a");
    const sameScore = r645Candidate({ ok: true, complete: true, todos: 2 }, "b");
    const best = r645Candidate({ ok: true, complete: true, todos: 0 }, "c");
    assert.equal(judge([sameScore, valid]).best, valid);
    const out = judge([sameScore, valid, best]);
    assert.equal(out.best, best);
    assert.deepEqual(out.ranked, [best, valid, sameScore]);
  });
}
