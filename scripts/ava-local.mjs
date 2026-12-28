#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-local — the local model lane: probe, picker, route, ask.

     node scripts/ava-local.mjs status
     node scripts/ava-local.mjs picker [--effort Medium] [--current local-qwen4-basalt]
     node scripts/ava-local.mjs route "fix the typo in README.md"
     node scripts/ava-local.mjs ask "what is 2+2?" [--lane local-qwen4-basalt]

   The local lane runs on the person's own computer, never in the cloud, and
   never needs a card or cloud key. Probe is GET <baseUrl>/models with a short
   timeout; when it fails the line is `local lane off` and `ask` falls through
   to the free FCC lanes at once. Untested on Shy's PC while the server is
   absent (docs/ava-local-models.md).
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  LOCAL_LANE_DEFAULT,
  createLocalLaneClient,
  lanePickLine,
  machineChipRow,
  modelPicker,
  probeLocalLane,
  routeJob,
  sendRow,
  validateLocalLanes,
} from "../packages/avante-engine-sdk/src/local-lane.js";
import { pickLane } from "../packages/avante-engine-sdk/src/policy.js";
import { createFccClient, validateFccConfig } from "../packages/avante-engine-sdk/src/fcc.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadLocalLanes(root = ROOT) {
  const doc = validateLocalLanes(JSON.parse(readFileSync(join(root, "registry/local-lanes.json"), "utf8")));
  return doc.lanes;
}

function loadPolicy(root = ROOT) {
  return JSON.parse(readFileSync(join(root, "registry/models.json"), "utf8"));
}

function flag(argv, name) {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return undefined;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : true;
}

function freeLaneFallback(root) {
  const config = validateFccConfig(JSON.parse(readFileSync(join(root, "registry/fcc.json"), "utf8")));
  const secrets = {};
  for (const provider of config.secrets.providers) {
    const value = process.env[provider.env];
    if (value) secrets[provider.id] = [value];
  }
  const client = createFccClient({ config, secrets, env: process.env });
  return async (request) => {
    const result = await client.turn({ prompt: request.prompt, messages: request.messages, system: request.system, endpoint: "chat", task: "default", maxTokens: 800 });
    if (!result.ok) return { ok: false, line: result.line || "no free lane answered" };
    return { ok: true, text: result.text, model: result.model, line: `free lane: ${result.line}` };
  };
}

export async function localCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log, stderr = console.error, transport = null } = {}) {
  const [verb = "status", ...rest] = argv;
  const lanes = loadLocalLanes(root);
  if (verb === "status" || verb === "probe") {
    for (const lane of lanes) {
      const probe = await probeLocalLane(lane, { transport });
      stdout(`${lane.id}: ${probe.ok ? `up — ${probe.models.length} model${probe.models.length === 1 ? "" : "s"} at ${lane.baseUrl}` : "local lane off"}${probe.reason && !probe.ok ? ` (${probe.reason})` : ""}`);
      stdout(`  ${lane.name} — local — ${lane.hint} — ${lane.effort} — context ${lane.contextLength} — vision ${lane.vision ? "yes" : "no"} — runs on the person's own computer; no card or cloud key`);
    }
    return 0;
  }
  if (verb === "picker") {
    const picker = modelPicker({ lanes, policy: loadPolicy(root), current: flag(rest, "current") || LOCAL_LANE_DEFAULT.id, effort: flag(rest, "effort") || "Auto" });
    for (const line of picker.lines) stdout(line);
    stdout(`send: ${picker.sendRow}`);
    const machines = machineChipRow({});
    stdout(`machines: ${machines.row}`);
    return 0;
  }
  if (verb === "route") {
    const prompt = rest.filter((word) => !word.startsWith("--")).join(" ");
    const layer = createLocalLaneClient({ lanes, transport });
    const routed = routeJob(prompt, { lanes });
    stdout(routed.line);
    const pick = pickLane(loadPolicy(root), { prompt, mode: "budget" });
    stdout(`lane picker: ${lanePickLine(pick, { lanes })}`);
    const localEntry = pickerEntryForRoute(lanes, routed);
    stdout(`send: ${sendRow(localEntry)}`);
    void layer;
    return 0;
  }
  if (verb === "ask") {
    const laneAt = rest.indexOf("--lane");
    let laneId = "";
    if (laneAt >= 0) {
      const value = rest[laneAt + 1];
      if (!value || value.startsWith("--")) {
        stderr('usage: ava-local ask "prompt" [--lane id]');
        return 2;
      }
      laneId = value;
    }
    const prompt = rest.filter((word, index) => !word.startsWith("--") && rest[index - 1] !== "--lane").join(" ");
    if (!prompt.trim()) {
      stderr('usage: ava-local ask "prompt" [--lane id]');
      return 2;
    }
    const client = createLocalLaneClient({
      lanes,
      transport,
      fallback: freeLaneFallback(root),
    });
    const result = await client.ask({ prompt, laneId: laneId || null });
    stdout(result.line || "");
    if (result.text) stdout(result.text);
    return result.ok || result.fellThrough ? (result.ok ? 0 : 1) : 1;
  }
  stderr("usage: ava-local status | picker [--effort Medium] [--current id] | route <prompt> | ask \"prompt\" [--lane id]");
  return 2;
}

function pickerEntryForRoute(lanes, routed) {
  const lane = routed.lanes[0] || lanes[0] || LOCAL_LANE_DEFAULT;
  return {
    name: lane.name,
    tag: "local",
    hint: lane.hint,
    effort: lane.effort,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  localCli().then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-local: ${error?.message || error}`);
    process.exit(1);
  });
}
