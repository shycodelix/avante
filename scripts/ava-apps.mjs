#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-apps — connected apps, run by Ava on the engine.

     node scripts/ava-apps.mjs status
     node scripts/ava-apps.mjs list [app]
     node scripts/ava-apps.mjs connect gmail --token-stdin
     node scripts/ava-apps.mjs disconnect gmail
     node scripts/ava-apps.mjs run gmail list_threads '{"query":"from:andy"}'
     node scripts/ava-apps.mjs run gmail send_message '{...}' --yes req-000001
     node scripts/ava-apps.mjs move gmail send_message '{...}' --phrase "send as is"
     node scripts/ava-apps.mjs yes req-000001 --as-is
     node scripts/ava-apps.mjs check

   Secrets go to the engine's secret store (~/.avante/secrets/apps.json) and are
   never printed. A write with no recorded yes prints the exact content that
   would go out and the confirmation id; nothing is sent until `yes` is recorded.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  createApps, parseAppJournal, secretLeaks, redactText, validateAppsRegistry,
} from "../packages/avante-engine-sdk/src/apps.js";
import { confirmationJournalPath, createFileJournal, createFileWorkspace, workspacePath } from "./lib/app-journal.mjs";
import { createSecretStore, secretStorePath } from "./lib/app-secret-store.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadRegistry(root = ROOT) {
  return validateAppsRegistry(JSON.parse(readFileSync(join(root, "registry/apps.json"), "utf8")));
}

function flag(args, name) {
  const at = args.indexOf(`--${name}`);
  if (at < 0) return undefined;
  const next = args[at + 1];
  return next && !next.startsWith("--") ? next : true;
}

function freeArgs(args) {
  const out = [];
  const takesValue = new Set(["--yes", "--phrase", "--from-env", "--expires-at", "--token-stdin"]);
  for (let i = 0; i < args.length; i += 1) {
    const part = args[i];
    if (part.startsWith("--")) {
      if (takesValue.has(part)) i += 1;
      continue;
    }
    out.push(part);
  }
  return out;
}

function parseJsonArg(raw) {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function printResult(result, { json = false } = {}) {
  if (json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }
  if (result.ok) {
    console.log(`${result.app} ${result.tool}: ok`);
    for (const notice of result.notices || []) console.log(`note: ${notice}`);
    console.log(JSON.stringify(result.data, null, 2));
    return;
  }
  console.log(result.error?.message || `${result.app || "app"} ${result.tool || ""} failed`);
  if (result.confirmation) {
    console.log(`confirmation: ${result.confirmation.id}`);
    if (result.error?.code === "needs_yes") {
      console.log(`record the yes: node scripts/ava-apps.mjs yes ${result.confirmation.id}`);
      console.log(`or run again with: --yes ${result.confirmation.id}`);
    }
  }
}

/** The real HTTP transport. Tokens ride in the header, never in the URL. */
export function createFetchTransport({ fetchImpl = globalThis.fetch, timeoutMs = 30000 } = {}) {
  return async function transport(request) {
    const response = await fetchImpl(request.url, {
      method: request.method,
      headers: request.headers,
      ...(request.body !== undefined ? { body: request.body } : {}),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const headers = Object.fromEntries(response.headers.entries());
    const contentType = headers["content-type"] || "";
    if (request.responseType === "binary") {
      const bytes = Buffer.from(await response.arrayBuffer());
      return { status: response.status, headers, contentType, base64: bytes.toString("base64") };
    }
    const body = await response.text();
    if (request.responseType === "text") return { status: response.status, headers, contentType, text: body };
    let json;
    try { json = JSON.parse(body); } catch { json = undefined; }
    return { status: response.status, headers, contentType, ...(json !== undefined ? { json } : {}), text: body };
  };
}

function runtime({ registry, root = ROOT, env = process.env, transport = null } = {}) {
  const doc = registry || loadRegistry(root);
  const secrets = createSecretStore({ file: secretStorePath(env), root });
  const journal = createFileJournal({ file: confirmationJournalPath(env) });
  const workspace = createFileWorkspace({ dir: workspacePath(env) });
  const apps = createApps({ registry: doc, secretStore: secrets, store: journal, transport, workspace });
  return { doc, secrets, journal, workspace, apps };
}

async function main(argv, { env = process.env, stdout = console.log } = {}) {
  const [verb = "status", ...rest] = argv;
  const json = rest.includes("--json");
  const root = ROOT;

  if (verb === "help" || verb === "--help" || verb === "-h") {
    stdout("usage: ava-apps status | list [app] | connect <app> --token-stdin | disconnect <app> | run <app> <tool> [json] [--yes <id> | --phrase \"…\"] | yes <id> [--as-is] | check");
    return 0;
  }

  if (verb === "check") {
    const faults = [];
    let doc;
    try {
      doc = loadRegistry(root);
    } catch (error) {
      faults.push(String(error.message || error));
      doc = null;
    }
    let secretValues = [];
    try {
      const file = secretStorePath(env);
      const secrets = createSecretStore({ file, root });
      const all = secrets.list();
      secretValues = Object.values(all).flatMap((secret) => [secret.token, secret.refreshToken].filter((value) => typeof value === "string" && value.length >= 4));
      for (const [app, secret] of Object.entries(all)) {
        if (!secret || !String(secret.token || "").trim()) faults.push(`secret store: ${app} has no token`);
      }
    } catch (error) {
      faults.push(String(error.message || error));
    }
    const { journal } = runtime({ registry: doc || { version: 1, apps: [] }, env });
    let events = 0;
    try {
      events = parseAppJournal(journal.read()).events.length;
    } catch (error) {
      faults.push(String(error.message || error));
    }
    for (const [name, text] of [
      ["confirmation journal", journal.read()],
      ["registry/apps.json", readFileSync(join(root, "registry/apps.json"), "utf8")],
    ]) {
      if (secretLeaks(text, secretValues).length) faults.push(`${name} holds a stored secret value`);
      if (/(?:gh[pousr]_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{10,}|sk-[A-Za-z0-9_-]{16,})/.test(text)) faults.push(`${name} holds a token-shaped value`);
    }
    if (faults.length) {
      for (const fault of faults) console.error(`ava-apps: ${fault}`);
      return 1;
    }
    stdout(`ava-apps: ${doc.apps.length} apps, ${events} confirmation event${events === 1 ? "" : "s"}, secrets outside the repo at ${secretStorePath(env)}`);
    return 0;
  }

  const { doc, secrets, apps } = runtime({ registry: null, env });
  if (verb === "status") {
    const rows = await apps.status();
    if (json) {
      stdout(JSON.stringify(rows, null, 2));
      return 0;
    }
    for (const row of rows) {
      stdout(`${row.line}${row.state === "ready" ? "" : `  connect: ${row.connect.command}`}`);
    }
    return 0;
  }

  if (verb === "list") {
    const which = freeArgs(rest)[0];
    const list = which ? apps.list().filter((app) => app.id === which) : apps.list();
    if (!list.length) {
      console.error(`ava-apps: no app named ${which}`);
      return 2;
    }
    if (json) {
      stdout(JSON.stringify(list, null, 2));
      return 0;
    }
    for (const app of list) {
      stdout(`${app.id} (${app.name}) — ${app.auth}`);
      for (const tool of app.readTools) stdout(`  read  ${tool.kind.padEnd(4)} ${tool.id} — ${tool.title}`);
      for (const tool of app.writeTools) stdout(`  write ${tool.kind} ${tool.id} — ${tool.title} (confirm: ${tool.confirm})`);
      if (!app.writeTools.length) stdout("  read-only for now");
    }
    return 0;
  }

  if (verb === "connect") {
    const appId = freeArgs(rest)[0];
    if (!doc.apps.some((app) => app.id === appId)) {
      console.error(`ava-apps: no app named ${appId}; apps: ${doc.apps.map((app) => app.id).join(", ")}`);
      return 2;
    }
    let token = "";
    const fromEnv = flag(rest, "from-env");
    if (typeof fromEnv === "string") token = String(env[fromEnv] || "").trim();
    else token = readFileSync(0, "utf8").trim();
    if (!token) {
      console.error(`ava-apps: connect ${appId} needs a token on stdin (pipe it in) or --from-env NAME; a token is never passed as an argument`);
      return 2;
    }
    const expiresAt = flag(rest, "expires-at");
    secrets.set(appId, { token, ...(typeof expiresAt === "string" ? { expiresAt } : {}) });
    stdout(`connected ${appId}; the token is in the engine secret store (not shown) at ${secrets.path}`);
    return 0;
  }

  if (verb === "disconnect") {
    const appId = freeArgs(rest)[0];
    if (!doc.apps.some((app) => app.id === appId)) {
      console.error(`ava-apps: no app named ${appId}`);
      return 2;
    }
    const out = secrets.remove(appId);
    stdout(out.removed ? `disconnected ${appId}` : `${appId} was not connected`);
    return 0;
  }

  if (verb === "yes") {
    const id = freeArgs(rest)[0];
    if (!id) {
      console.error("ava-apps: yes needs a confirmation id");
      return 2;
    }
    const phrase = rest.includes("--as-is") ? "send as is" : (typeof flag(rest, "phrase") === "string" ? flag(rest, "phrase") : "yes");
    const out = await apps.recordYes(id, { phrase, by: "user" });
    if (!out.ok) {
      console.error(`ava-apps: ${out.error.message}`);
      return 1;
    }
    stdout(`yes recorded for ${out.confirmation.id} (${out.confirmation.app} ${out.confirmation.tool})`);
    return 0;
  }

  if (verb === "move" || verb === "run") {
    // `move` is an alias of run kept out of the docs: one entry point.
    const parts = freeArgs(rest);
    const [appId, toolId, rawArgs] = parts;
    if (!appId || !toolId) {
      console.error(`ava-apps: run needs <app> <tool> [json args]`);
      return 2;
    }
    const args = parseJsonArg(rawArgs || "{}");
    if (!args) {
      console.error("ava-apps: the tool arguments must be one JSON object");
      return 2;
    }
    const app = doc.apps.find((entry) => entry.id === appId);
    if (!app) {
      console.error(`ava-apps: no app named ${appId}`);
      return 2;
    }
    const live = runtime({ registry: doc, env, transport: createFetchTransport() });
    const confirmationId = flag(rest, "yes");
    const phrase = flag(rest, "phrase");
    let result = await live.apps.run(appId, toolId, args, {
      ...(typeof confirmationId === "string" ? { confirmationId } : {}),
      ...(typeof phrase === "string" ? { yes: phrase } : {}),
    });
    result = await live.apps.downloadToWorkspace(result, args);
    printResult(result, { json });
    return result.ok || result.error?.code === "needs_yes" ? (result.ok ? 0 : 3) : 1;
  }

  console.error(`ava-apps: unknown command ${verb}; try: status, list, connect, disconnect, run, yes, check`);
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-apps: ${redactText(String(error?.message || error))}`);
    process.exit(1);
  });
}

export { main, runtime };
