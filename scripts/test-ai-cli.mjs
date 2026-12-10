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
  adsEnabled,
  createAgentSession,
  parseSlash,
  SLASH_COMMANDS,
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
  assert.equal(adsEnabled({}), true, "the slot is on unless switched off");
  assert.equal(adsEnabled({ ads: false }), false);
});

test("the session keeps the newest rows, its settings, and survives a corrupt store", () => {
  const memory = new Map();
  const store = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const session = createAgentSession({ store, limit: 3 });
  session.append({ line: 1 }).append([{ line: 2 }, { line: 3 }, { line: 4 }]);
  assert.equal(session.rows.length, 3, "the session is a window, not a log file");
  session.setPermission("auto").setModel("qwen3-coder").setAds(false);
  assert.equal(session.setPermission("bypass").permission, "bypass");
  assert.equal(session.endTurn(), 1);
  session.save();

  const reloaded = createAgentSession({ store, limit: 3 });
  assert.equal(reloaded.permission, "bypass", "the mode survives a reload");
  assert.equal(reloaded.model, "qwen3-coder");
  assert.equal(reloaded.ads, false);
  assert.equal(reloaded.turn, 1);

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
