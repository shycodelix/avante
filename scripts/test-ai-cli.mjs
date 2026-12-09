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