#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The seven plugins in the Desktop OS Terminal (master brief section 23).

   The host lives in the engine (`plugins/index.js`). This pass ships that
   folder into the site as the agent copy's neighbour and calls it from
   `components/Terminal.js`: `/plugins` lists every plugin and its state,
   `/plugins <id>` switches one, and `/awake on|off|status` drives `dsh-awake`
   with the browser lock.

   Usage: node scripts/passes/site-terminal-plugins.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet, ROOT } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const CASES = `      case "plugins": {
        const id = parsed.arg.trim();
        if (!id) {
          push(pluginsReply(pluginHost).split("\\n").map((line) => ({ k: line.startsWith("off") ? "warn" : "ok", t: line })));
          return;
        }
        try {
          const on = pluginHost.toggle(id);
          push([{ k: "ok", t: \`\${id} is now \${on ? "on" : "off"}. /plugins lists them all.\` }]);
        } catch (error) {
          push([{ k: "warn", t: String(error.message || error) }]);
        }
        return;
      }
      case "awake": {
        const action = (parsed.arg.trim().toLowerCase() || "status");
        if (!["on", "off", "status"].includes(action)) {
          push([{ k: "warn", t: "/awake on|off|status" }]);
          return;
        }
        const result = pluginHost.first("awake", { action, platform: "browser" });
        push([{ k: result?.ok ? "ok" : "warn", t: result?.ok ? \`keep-awake \${result.on ? "on" : "off"} — \${result.command || "released"}\` : (result?.reason || "keep-awake is off") }]);
        return;
      }
`;

const result = await publishPatchSet({
  name: "site-terminal-plugins",
  slug: "terminal-plugin-host",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    cpSync(join(ROOT, "packages/avante-engine-sdk/src/plugins"), join(dir, "packages/avante-engine/src/plugins"), { recursive: true });
    const path = join(dir, "components/Terminal.js");
    let text = readFileSync(path, "utf8");

    text = text.replace(
      '} from "../packages/avante-engine/src/agent";',
      '} from "../packages/avante-engine/src/agent";\nimport { createPluginHost, pluginsReply } from "../packages/avante-engine/src/plugins/index.js";',
    );

    text = text.replace(
      '  "help                    this list",',
      '  "help                    this list",\n' +
        '  "/plugins [id]           the seven runtime plugins; switch one by id",\n' +
        '  "/awake on|off|status    hold this tab awake for a long run",',
    );

    // The host is one per terminal, so a switch lasts as long as the window.
    text = text.replace(
      "const FILES = [",
      "// The seven runtime plugins (master brief section 23). The host is the\n// engine's; this desk prints it and switches one, and nothing else.\nconst pluginHost = createPluginHost();\n\nconst FILES = [",
    );

    const anchor = '      case "buffy":\n        buffy();\n        return;';
    if (!text.includes(anchor)) throw new Error("the slash switch moved; read the file before cutting this patch");
    text = text.replace(anchor, `${CASES}${anchor}`);

    text = text.replace(
      "`/${parsed.command} is not a slash command. The six are: ${SLASH_COMMANDS.map((entry) => `/${entry.id}`).join(\", \")}.`",
      "`/${parsed.command} is not a slash command. ${SLASH_COMMANDS.map((entry) => `/${entry.id}`).join(\", \")}.`",
    );

    writeFileSync(path, text);
  },
  gate: (dir) => {
    for (const file of ["index.js", "dsh-awake.js", "degeneration-guard.js"]) {
      execFileSync(process.execPath, ["--check", `packages/avante-engine/src/plugins/${file}`], { cwd: dir, stdio: "inherit" });
    }
    const probe = `
      import { createPluginHost, pluginsReply } from "./packages/avante-engine/src/plugins/index.js";
      const host = createPluginHost();
      if (host.list().length !== 7) throw new Error("the host did not load seven plugins");
      const awake = host.first("awake", { action: "on", platform: "browser" });
      if (!String(awake?.command || "").includes("wakeLock")) throw new Error("the browser lock is missing");
      host.disable("dsh-awake");
      if (host.enabled("dsh-awake")) throw new Error("a plugin could not be switched off");
      if (host.first("awake", { action: "status", platform: "browser" }) !== null) throw new Error("a switched-off plugin still answered");
      host.enable("dsh-awake");
      const lines = pluginsReply(host).split(String.fromCharCode(10));
      if (lines.length !== 7 || !lines.every((line) => /^(on |off )/.test(line))) throw new Error("the reply is not seven state lines");
      console.log("terminal: seven plugins, one switched off and back on");
    `;
    execFileSync(process.execPath, ["--input-type=module", "-e", probe], { cwd: dir, stdio: "inherit" });
    execFileSync("npx", ["--yes", "eslint@9.39.2", "components/Terminal.js"], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "The Desktop OS Terminal runs the seven plugins",
    body:
      "`packages/avante-engine/src/plugins/` is the engine's host, copied beside the\n" +
      "agent the terminal already reads. `/plugins` lists every plugin with `on` or\n" +
      "`off` and its hooks; `/plugins <id>` switches one; `/awake on|off|status`\n" +
      "drives `dsh-awake` with `navigator.wakeLock` for a tab.\n\n" +
      "The gate imports the copied host in the clone: seven plugins load, one is\n" +
      "switched off and proven not to answer, it comes back, and the browser lock is\n" +
      "named. `components/Terminal.js` passes eslint with the site's config.\n\n" +
      "Not seen in a browser: this pass has no Chromium, so the two new help lines\n" +
      "and the panel are the site's own capture.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
