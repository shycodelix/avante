import { access } from "node:fs/promises";
import path from "node:path";
import { delimiter } from "node:path";
import { inspectRepository } from "./git.mjs";

export async function diagnoseProject(root, loaded, resolved) {
  const checks = [];
  checks.push(result("node", Number(process.versions.node.split(".")[0]) >= 20, `Node ${process.versions.node}; requires >=20`));
  checks.push(result("config", true, loaded.file));

  for (const name of [loaded.config.providers.primary, loaded.config.providers.fallback].filter(Boolean)) {
    const command = loaded.config.providers[name]?.command ?? name;
    checks.push(result(`provider:${name}`, await commandExists(command), command));
  }
  for (const check of resolved.loop.checks) {
    checks.push(result(`check:${check.name}`, await commandExists(check.command), [check.command, ...check.args].join(" ")));
  }

  const repository = await inspectRepository(root, resolved.engineConfig.limits);
  checks.push(result("git", repository.isGitRepository, repository.isGitRepository ? "repository detected" : "L1 works; L2 requires Git"));
  const primary = checks.find((item) => item.name === `provider:${loaded.config.providers.primary}`);
  const ok = checks.find((item) => item.name === "node").ok && primary.ok && checks.filter((item) => item.name.startsWith("check:")).every((item) => item.ok);
  return { ok, loop: resolved.name, checks };
}

function result(name, ok, detail) {
  return { name, ok, detail };
}

async function commandExists(command) {
  if (command.includes(path.sep)) {
    try { await access(command); return true; } catch { return false; }
  }
  for (const directory of (process.env.PATH ?? "").split(delimiter)) {
    if (!directory) continue;
    try { await access(path.join(directory, command)); return true; } catch {}
  }
  return false;
}
