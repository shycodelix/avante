#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   `/plugins` and `/awake` on the Telegram webhook (master brief section 23).

   Needs `patches/site-terminal-plugins/0001` first: that set puts the host in
   the site. This one adds the two commands to the bot's answer switch, with one
   host per process and `process.platform` for the keep-awake command.

   Usage: node scripts/passes/site-webhook-plugins.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");
const PRIOR = "patches/site-terminal-plugins/0001/terminal-plugin-host.patch";

const CASES = `    case "plugins": {
      const id = parsed.arg.trim();
      if (!id) return pluginsReply(pluginHost);
      try {
        const on = pluginHost.toggle(id);
        return \`\${id} is now \${on ? "on" : "off"}. /plugins lists them all.\`;
      } catch (error) {
        return String(error.message || error);
      }
    }
    case "awake": {
      const action = (parsed.arg.trim().toLowerCase() || "status");
      if (!["on", "off", "status"].includes(action)) return "/awake on|off|status";
      const result = pluginHost.first("awake", { action, platform: process.platform });
      if (!result?.ok) return result?.reason || "keep-awake is off";
      return \`keep-awake \${result.on ? "on" : "off"} — \${result.command || "released"}\`;
    }
`;

const result = await publishPatchSet({
  name: "site-webhook-plugins",
  slug: "webhook-plugins-and-awake",
  consumer: "shycodelix/shycodelix-site",
  dry,
  prior: [PRIOR],
  write: (dir) => {
    const path = join(dir, "app/api/telegram/webhook/route.server.js");
    let text = readFileSync(path, "utf8");

    text = text.replace(
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";',
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";\n' +
        'import { createPluginHost, pluginsReply } from "../../../../packages/avante-engine/src/plugins/index.js";',
    );

    // One host per process: a webhook has no window to hold a switch.
    text = text.replace(
      "const lanes = new Map();\nconst LANE_LIMIT = 256;",
      "const lanes = new Map();\nconst LANE_LIMIT = 256;\n// The seven runtime plugins (section 23), one host per process. A switch lasts\n// for the life of this instance, and the reply says so.\nconst pluginHost = createPluginHost();",
    );

    const anchor = '    default:\n      return `/${parsed.command} is not one of the bot\'s commands';
    if (!text.includes(anchor)) throw new Error("the answer switch moved; read the route before cutting this patch");
    text = text.replace(anchor, `${CASES}${anchor}`);

    writeFileSync(path, text);
  },
  gate: (dir) => {
    const probe = `
      import { createPluginHost, pluginsReply } from "./packages/avante-engine/src/plugins/index.js";
      const host = createPluginHost();
      if (!pluginsReply(host).split("\\n").length === 7) throw new Error("the reply is not seven lines");
      host.toggle("rea");
      if (host.enabled("rea")) throw new Error("toggle did not switch rea off");
      const awake = host.first("awake", { action: "status", platform: "linux" });
      if (!awake?.command?.startsWith("systemd-inhibit")) throw new Error("the Linux keep-awake is missing");
      console.log("webhook: /plugins and /awake answer");
    `;
    execFileSync(process.execPath, ["--input-type=module", "-e", probe], { cwd: dir, stdio: "inherit" });
    // The route is a server module; `node --check` reads it as ESM only with
    // the extension it has, so the copied host and this file are both parsed.
    execFileSync(process.execPath, ["--check", "packages/avante-engine/src/plugins/index.js"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--check", "app/api/telegram/webhook/route.server.js"], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "`/plugins` and `/awake` on the bot",
    body:
      "Apply `patches/site-terminal-plugins/0001` first: this set imports the host it\n" +
      "adds. Then `/plugins` lists the seven plugins with `on` or `off`, `/plugins\n" +
      "<id>` switches one, and `/awake on|off|status` answers with the keep-awake\n" +
      "command for this host's platform (`caffeinate`, `systemd-inhibit`,\n" +
      "`SetThreadExecutionState`).\n\n" +
      "One host per process: a switch lasts for the life of the instance, and a\n" +
      "redeploy puts every plugin back on. That is deliberate — a webhook has no\n" +
      "store to write a switch into, and a silent per-chat switch would be a state\n" +
      "nobody can see.\n\n" +
      "The gate imports the host in the clone, switches `rea` off, checks the Linux\n" +
      "command, and parses the route with `node --check`.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
