#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-fcc — the Free Claude Code router, run by Ava on the engine.

     node scripts/ava-fcc.mjs status
     node scripts/ava-fcc.mjs doctor          # uv, python, deps, port, health
     node scripts/ava-fcc.mjs start | stop | restart
     node scripts/ava-fcc.mjs health
     node scripts/ava-fcc.mjs models
     node scripts/ava-fcc.mjs picker [--json]
     node scripts/ava-fcc.mjs test [model]        # endpoint + response time
     node scripts/ava-fcc.mjs turn "prompt" [--model m] [--endpoint messages|chat|responses|gemini] [--task coding|quick|default]
     node scripts/ava-fcc.mjs key list | key set <provider> --stdin | key remove <provider>
     node scripts/ava-fcc.mjs voice <audio-file>
     node scripts/ava-fcc.mjs check

   FCC is AGPL-3.0-only and runs as its own process at 127.0.0.1:8082. Keys live
   in ~/.avante/secrets/fcc.json (0600, outside the repo) and are never printed.
   The balanced preset in registry/models.json is never written by this CLI.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  createFccClient, fccBaseUrl, fccSecretValues, validateFccConfig,
} from "../packages/avante-engine-sdk/src/fcc.js";
import { redactText } from "../packages/avante-engine-sdk/src/apps.js";
import { createFccSecretStore, fccSecretStorePath } from "./lib/fcc-secret-store.mjs";
import { fccDoctor, fccLogTail, fccStatus, startFcc, stopFcc } from "./lib/fcc-runtime.mjs";
import { transcribeVoiceNote } from "./lib/fcc-voice.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadFccConfig(root = ROOT) {
  return validateFccConfig(JSON.parse(readFileSync(join(root, "registry/fcc.json"), "utf8")));
}

function flag(args, name) {
  const at = args.indexOf(`--${name}`);
  if (at < 0) return undefined;
  const next = args[at + 1];
  return next && !next.startsWith("--") ? next : true;
}

function freeArgs(args) {
  const takesValue = new Set(["--model", "--endpoint", "--task", "--json"]);
  const out = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith("--")) {
      if (takesValue.has(args[i])) i += 1;
      continue;
    }
    out.push(args[i]);
  }
  return out;
}

function runtime({ root = ROOT, env = process.env } = {}) {
  const config = loadFccConfig(root);
  const store = createFccSecretStore({ file: fccSecretStorePath(env), root });
  const secrets = store.all();
  const client = createFccClient({ config, secrets, env });
  return { config, store, secrets, client };
}

async function main(argv, { env = process.env, stdout = console.log, stderr = console.error } = {}) {
  const [verb = "status", ...rest] = argv;
  const json = rest.includes("--json");
  const root = ROOT;

  if (verb === "help" || verb === "--help" || verb === "-h") {
    stdout("usage: ava-fcc status | doctor | start | stop | restart | health | models | picker | test [model] | turn \"prompt\" | key list|set|remove | voice <file> | check");
    return 0;
  }

  if (verb === "check") {
    const faults = [];
    let config;
    try {
      config = loadFccConfig(root);
    } catch (error) {
      stderr(`ava-fcc: ${error.message}`);
      return 1;
    }
    const licence = readFileSync(join(root, config.vendor.path, "LICENSE"));
    const hash = createHash("sha256").update(licence).digest("hex");
    if (hash !== config.vendor.licenceSha256) faults.push(`vendor LICENSE hash changed: ${hash}`);
    if (!/AGPL-3\.0-only/.test(licence.toString("utf8").slice(0, 400))) faults.push("vendor LICENSE is not AGPL-3.0-only");
    const worker = readFileSync(join(root, config.vendor.path, "avante_voice_worker.py"), "utf8");
    if (!worker.includes("SPDX-License-Identifier: AGPL-3.0-only")) faults.push("voice worker lost its AGPL header");
    let storePath = "";
    try {
      const store = createFccSecretStore({ file: fccSecretStorePath(env), root });
      storePath = store.path;
      const values = fccSecretValues(store.all());
      if (env.APINEX_API_KEY) values.push(String(env.APINEX_API_KEY));
      for (const file of ["registry/fcc.json", "docs/absorb-fcc.md", "docs/apinex-lane.md", "registry/models.json"]) {
        const text = readFileSync(join(root, file), "utf8");
        if (values.some((value) => text.includes(value))) faults.push(`${file} holds a stored key value`);
      }
      const log = fccLogTail(env, 200);
      if (values.some((value) => log.includes(value))) faults.push("the FCC log holds a stored key value");
    } catch (error) {
      faults.push(String(error.message || error));
    }
    const models = JSON.parse(readFileSync(join(root, "registry/models.json"), "utf8"));
    if (!models.efforts?.some((effort) => effort.id === "Balanced")) faults.push("registry/models.json lost the Balanced effort");
    if (!models.modes?.some((mode) => mode.id === "ensemble")) faults.push("registry/models.json lost the ensemble mode");
    if (faults.length) {
      for (const fault of faults) stderr(`ava-fcc: ${fault}`);
      return 1;
    }
    stdout(`ava-fcc: ${config.routes.length} routes, ${config.localProviders.length} local servers, AGPL vendor intact, secrets outside the repo at ${storePath}`);
    return 0;
  }

  const { config, store, secrets, client } = runtime({ root, env });

  if (verb === "status" || verb === "health") {
    const status = await fccStatus(config, env);
    const apinex = await client.apinexStatus({ task: "coding" });
    if (json) {
      stdout(JSON.stringify({ ...status, apinex, keys: store.list() }, null, 2));
      return 0;
    }
    stdout(status.line);
    stdout(apinex.line);
    for (const row of store.list()) stdout(`key: ${row.id} (${row.keys})`);
    return 0;
  }

  if (verb === "doctor") {
    const report = await fccDoctor(config, { env, root });
    if (json) {
      stdout(JSON.stringify(report, null, 2));
      return report.ok ? 0 : 1;
    }
    for (const line of report.lines) stdout(line);
    return report.ok ? 0 : 1;
  }

  if (verb === "start") {
    const out = await startFcc(config, { secrets, env });
    stdout(out.line);
    return out.ok ? 0 : 1;
  }

  if (verb === "stop") {
    const out = stopFcc(config, env);
    stdout(out.line);
    return out.ok ? 0 : 1;
  }

  if (verb === "restart") {
    stopFcc(config, env);
    const out = await startFcc(config, { secrets, env });
    stdout(out.line);
    return out.ok ? 0 : 1;
  }

  if (verb === "models") {
    const out = await client.listRouterModels();
    if (json) {
      stdout(JSON.stringify(out, null, 2));
      return 0;
    }
    stdout(out.line);
    for (const model of out.models) stdout(`  ${model.id}${model.provider ? ` — ${model.provider}` : ""}`);
    return out.ok ? 0 : 1;
  }

  if (verb === "picker") {
    const picker = await client.picker();
    if (json) {
      stdout(JSON.stringify(picker, null, 2));
      return 0;
    }
    for (const line of picker.lines) stdout(line);
    return 0;
  }

  if (verb === "test") {
    const model = freeArgs(rest)[0] || null;
    const started = Date.now();
    const result = await client.turn({
      prompt: "Reply with the single word: ready",
      task: "quick",
      endpoint: "messages",
      model,
      maxTokens: 16,
    });
    const ms = Date.now() - started;
    if (json) {
      stdout(JSON.stringify({ ...result, ms }, null, 2));
      return result.ok ? 0 : 1;
    }
    if (!result.ok) {
      stdout(result.line);
      return 1;
    }
    stdout(`endpoint: ${result.endpointUrl}`);
    stdout(`model: ${result.model || "not named by router"}`);
    stdout(`response time: ${ms} ms`);
    stdout(`reply: ${result.text.slice(0, 120)}`);
    return 0;
  }

  if (verb === "turn") {
    const prompt = freeArgs(rest).join(" ").trim();
    if (!prompt) {
      stderr("ava-fcc: turn needs a prompt");
      return 2;
    }
    const endpoint = typeof flag(rest, "endpoint") === "string" ? flag(rest, "endpoint") : "messages";
    const task = typeof flag(rest, "task") === "string" ? flag(rest, "task") : null;
    const model = typeof flag(rest, "model") === "string" ? flag(rest, "model") : null;
    const result = await client.turn({ prompt, endpoint, task, model });
    if (json) {
      stdout(JSON.stringify(result, null, 2));
      return result.ok ? 0 : 1;
    }
    if (!result.ok) {
      stdout(result.line);
      return 1;
    }
    stdout(result.text);
    stdout(result.line);
    return 0;
  }

  if (verb === "key") {
    const [action = "list", provider] = freeArgs(rest);
    if (action === "list") {
      const rows = store.list();
      if (!rows.length) {
        stdout(`fcc: no keys stored; add one with: node scripts/ava-fcc.mjs key set openrouter --stdin`);
        return 0;
      }
      for (const row of rows) stdout(`${row.id}: ${row.keys} key${row.keys === 1 ? "" : "s"}`);
      return 0;
    }
    if (action === "set") {
      if (!provider) {
        stderr("ava-fcc: key set needs a provider id");
        return 2;
      }
      const known = config.secrets.providers.find((entry) => entry.id === provider);
      if (!known) {
        stderr(`ava-fcc: no provider ${provider}; providers: ${config.secrets.providers.map((entry) => entry.id).join(", ")}`);
        return 2;
      }
      const raw = readFileSync(0, "utf8").trim();
      if (!raw) {
        stderr(`ava-fcc: key set ${provider} needs the key on stdin; a key is never passed as an argument`);
        return 2;
      }
      const keys = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const out = store.set(provider, keys);
      stdout(`${provider}: ${out.keys} key${out.keys === 1 ? "" : "s"} stored outside the repo at ${out.path}`);
      return 0;
    }
    if (action === "remove") {
      if (!provider) {
        stderr("ava-fcc: key remove needs a provider id");
        return 2;
      }
      const out = store.remove(provider);
      stdout(out.removed ? `${provider}: key removed` : `${provider}: no key stored`);
      return 0;
    }
    stderr("ava-fcc: key needs list, set or remove");
    return 2;
  }

  if (verb === "voice") {
    const file = freeArgs(rest)[0];
    if (!file) {
      stderr("ava-fcc: voice needs an audio file");
      return 2;
    }
    const out = await transcribeVoiceNote(file, { env, root, secrets: fccSecretValues(secrets) });
    stdout(out.ok ? out.text : out.line);
    return out.ok ? 0 : 1;
  }

  stderr(`ava-fcc: unknown command ${verb}; try: status, doctor, start, stop, restart, health, models, picker, test, turn, key, voice, check`);
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-fcc: ${redactText(String(error?.message || error))}`);
    process.exit(1);
  });
}

export { main, runtime, fccBaseUrl };
