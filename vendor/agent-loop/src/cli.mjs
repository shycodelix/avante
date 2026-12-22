import path from "node:path";
import { loadConfig, resolveLoop } from "./config.mjs";
import { diagnoseProject } from "./doctor.mjs";
import { initializeProject } from "./init.mjs";
import { runLoop } from "./runner.mjs";
import { ensureControl, promote, statePaths } from "./storage.mjs";

export async function main(args, root = process.cwd()) {
  const command = args[0] ?? "help";
  root = path.resolve(root);
  try {
    if (["help", "--help", "-h"].includes(command)) {
      printHelp();
      return 0;
    }
    if (command === "init") {
      const result = await initializeProject(root, { force: args.includes("--force") });
      console.log(`Created ${result.configFile} with ${result.checks.length} detected check(s).`);
      return 0;
    }

    const loaded = await loadConfig(root, option(args, "--config"));
    const requestedLoop = positional(args.slice(1));
    const resolved = resolveLoop(loaded.config, requestedLoop);

    if (command === "doctor") {
      const diagnosis = await diagnoseProject(root, loaded, resolved);
      console.log(JSON.stringify(diagnosis, null, 2));
      return diagnosis.ok ? 0 : 1;
    }
    if (command === "status") {
      const control = await ensureControl(root, resolved.name, resolved.engineConfig, new Date());
      console.log(JSON.stringify({
        loop: resolved.name,
        ...control,
        runsDirectory: statePaths(root, resolved.name).runs
      }, null, 2));
      return 0;
    }
    if (command === "promote") {
      const approvedBy = option(args, "--approved-by");
      const control = await promote(root, resolved.name, resolved.engineConfig, approvedBy);
      console.log(`Promoted '${resolved.name}' to ${control.level}; approved by ${control.approvedBy}.`);
      return 0;
    }
    if (command === "run") {
      const agentOverride = option(args, "--agent");
      if (agentOverride && !["claude", "codex"].includes(agentOverride)) throw new Error("--agent must be claude or codex");
      const result = await runLoop({
        root,
        loopName: resolved.name,
        config: resolved.engineConfig,
        agentOverride
      });
      console.log(`${result.state.status}: ${result.artifactDirectory}`);
      return ["healthy", "reported", "fixed"].includes(result.state.status) ? 0 : 1;
    }
    throw new Error(`unknown command: ${command}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

function option(args, name) {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1];
}

function positional(args) {
  for (let index = 0; index < args.length; index++) {
    if (["--agent", "--approved-by", "--config"].includes(args[index])) { index++; continue; }
    if (!args[index].startsWith("-")) return args[index];
  }
  return null;
}

function printHelp() {
  console.log(`Usage:
  agent-loop init [--force]
  agent-loop doctor [loop] [--config file]
  agent-loop run [loop] [--agent claude|codex]
  agent-loop status [loop]
  agent-loop promote [loop] --approved-by <name>`);
}
