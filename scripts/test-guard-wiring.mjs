import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function guardScripts(root) {
  return readdirSync(join(root, "scripts"))
    .filter((name) => /^check-.*\.mjs$/.test(name) || name === "dead-export-sweep.mjs")
    .sort()
    .map((name) => `scripts/${name}`);
}

function reachableScripts(root) {
  const seeds = [];
  const parts = join(root, "scripts", "test-parts.mjs");
  if (existsSync(parts)) seeds.push(readFileSync(parts, "utf8"));
  const workflows = join(root, ".github", "workflows");
  if (existsSync(workflows)) {
    for (const name of readdirSync(workflows).filter((file) => file.endsWith(".yml"))) {
      seeds.push(readFileSync(join(workflows, name), "utf8"));
    }
  }
  const reachable = new Set();
  const queue = [];
  const add = (rel) => {
    if (existsSync(join(root, rel)) && !reachable.has(rel)) {
      reachable.add(rel);
      queue.push(rel);
    }
  };
  for (const text of seeds) {
    for (const match of text.matchAll(/scripts\/[\w.-]+\.mjs/g)) add(match[0]);
  }
  while (queue.length) {
    const rel = queue.pop();
    const source = readFileSync(join(root, rel), "utf8");
    for (const match of source.matchAll(/(?:from\s+|import\s*)["'](\.\.?\/[^"']+\.mjs)["']/g)) {
      add(normalize(join(dirname(rel), match[1])).split(sep).join("/"));
    }
  }
  return reachable;
}

export function unwiredGuards(root = ROOT) {
  const reachable = reachableScripts(root);
  return guardScripts(root).filter((script) => !reachable.has(script));
}

test("every guard script is reachable from npm test", () => {
  const parts = readFileSync(join(ROOT, "scripts", "test-parts.mjs"), "utf8");
  assert.match(parts, /scripts\/test-release\.mjs/, "test-release.mjs must run in npm test");
  assert.match(parts, /scripts\/test-clipfarm-sunset\.mjs/, "test-clipfarm-sunset.mjs must run in npm test");
  const licences = parts.split("\n").find((line) => line.includes('id: "guards-licences"'));
  assert.ok(licences, "guards-licences part is present");
  assert.match(licences, /"--media"/, "the test-parts licence gate must pass --media");

  const missing = unwiredGuards(ROOT);
  assert.deepEqual(missing, [], `guard scripts not reached by npm test or a workflow: ${missing.join(", ")}`);
});

test("counterexample: a temporary orphan guard script fails", () => {
  const root = mkdtempSync(join(tmpdir(), "guard-wiring-orphan-"));
  try {
    mkdirSync(join(root, "scripts"), { recursive: true });
    mkdirSync(join(root, ".github", "workflows"), { recursive: true });
    writeFileSync(join(root, "scripts", "test-parts.mjs"), "node scripts/check-wired.mjs\n");
    writeFileSync(join(root, "scripts", "check-wired.mjs"), "console.log('wired');\n");
    writeFileSync(join(root, "scripts", "check-orphan.mjs"), "console.log('orphan');\n");
    assert.deepEqual(unwiredGuards(root), ["scripts/check-orphan.mjs"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
