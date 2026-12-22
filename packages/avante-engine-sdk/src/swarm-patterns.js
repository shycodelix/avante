/* ---------------------------------------------------------------------------
   Pattern map over wholly vendored Freebuff and Freemilk parts.

   Source trees live untouched under `vendor/freebuff` (Apache-2.0, commit
   503f89ba972e323f738608ec6e0d9be67bb01032) and `vendor/freemilk-bridge` (MIT,
   commit 5b62c7651d9e609a70ce6b9c27ec5f5278008008). This module only names
   which Avante surface each pattern informs and routes workstreams to disjoint
   branches and files; no vendor source is copied into MIT code.
   --------------------------------------------------------------------------- */

import { normalize } from "node:path";

export const SWARM_PATTERNS = Object.freeze([
  Object.freeze({
    id: "freebuff-subagent-routing",
    kind: "routing",
    vendor: "vendor/freebuff/agents",
    surface: "packages/avante-engine-sdk/src/skills.js",
    pattern: "Named subagent definitions and delegated work roles mapped onto the skill router.",
  }),
  Object.freeze({
    id: "freebuff-context-index",
    kind: "indexing",
    vendor: "vendor/freebuff/packages/code-map",
    surface: "packages/avante-engine-sdk/src/knowledge.js",
    pattern: "Repository code map and symbol index feeding the local knowledge index.",
  }),
  Object.freeze({
    id: "freebuff-tool-mcp-pipeline",
    kind: "tools-mcp",
    vendor: "vendor/freebuff/packages/agent-runtime",
    surface: "packages/avante-engine-sdk/src/fcc.js",
    pattern: "Tool executor, stream parser and MCP config/allowlist mapped onto the tool pipeline.",
  }),
  Object.freeze({
    id: "freemilk-preview-run-pool",
    kind: "preview-run",
    vendor: "vendor/freemilk-bridge/bridge.py",
    surface: "packages/avante-engine-sdk/src/worker-host.js",
    pattern: "Account pool, health failover and request loop mapped onto preview/run workers.",
  }),
  Object.freeze({
    id: "freemilk-capture-workflow",
    kind: "git-workflow",
    vendor: "vendor/freemilk-bridge/capture_ingest.py",
    surface: "packages/avante-engine-sdk/src/night-runner.js",
    pattern: "Redacted capture ingest, checklist and private-file writes mapped onto night-run automation.",
  }),
]);

export function swarmPatternFor(kind) {
  return SWARM_PATTERNS.find((entry) => entry.kind === kind) || null;
}

/** Normalize a workstream list and refuse duplicate files or branches. */
export function planSwarm(workstreams = []) {
  const routes = [];
  const seenFiles = new Map();
  const seenBranches = new Set();
  for (const item of workstreams) {
    if (!item || typeof item.id !== "string" || !item.id.trim()) {
      return { ok: false, error: "swarm: each workstream needs an id", routes: [] };
    }
    const branch = String(item.branch || "").trim();
    if (!branch) return { ok: false, error: `swarm: ${item.id} needs a branch`, routes: [] };
    if (seenBranches.has(branch)) return { ok: false, error: `swarm: branch ${branch} is used twice`, routes: [] };
    seenBranches.add(branch);
    const files = [];
    for (const raw of item.files || []) {
      const file = normalize(String(raw)).replace(/^([/\\])+/, "").split("\\").join("/");
      if (!file || file.startsWith("..")) return { ok: false, error: `swarm: ${item.id} has an unsafe file ${raw}`, routes: [] };
      if (seenFiles.has(file)) {
        return { ok: false, error: `swarm: ${file} is owned by ${seenFiles.get(file)} and ${item.id}`, routes: [] };
      }
      seenFiles.set(file, item.id);
      files.push(file);
    }
    routes.push({ id: item.id, repo: item.repo || "", branch, files });
  }
  return { ok: true, error: "", routes };
}
