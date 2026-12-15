#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The picker, live on the site (master brief section 22.4).

   `/model` on the bot read `MODEL_LANES` from the agent copy: four lanes and a
   pool table. Section 22 wants one source of truth, `registry/models.json`, on
   both surfaces, with Andy's three mode names and the separate effort dial.

   This pass ships that table and `policy.js` to the site, and answers `/model`
   from them: the list, `/model <id>` to pin, `/model auto`, `/model
   powerful|balanced|cheap` (the old names), and `/model low|balanced|high` for
   effort. A lane that is switched off, cooling or paid is refused with the
   reason, never swapped.

   Honest limit: the pin is stored per chat and reported by `/model` and
   `/status`; the shell worker (`sites-static/serve.js`) does not read it yet,
   so a pinned lane changes what the bot says it will use, not yet which lane
   answers a prompt. That is the next pass, and the README says so.

   Usage: node scripts/passes/site-model-picker.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet, ROOT } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const APINEX_STATUS = `async function apinexStatusLine() {
  const key = process.env.APINEX_API_KEY || "";
  const base = (process.env.APINEX_BASE_URL || "https://api.apinex.bond/v1").replace(/\\/+$/, "");
  if (!key) return "apinex: down (no APINEX key); would use free/glm-5.3-flash; turn continues on the next lane";
  try {
    const response = await fetch(base + "/models", { headers: { accept: "application/json", authorization: "Bearer " + key }, signal: AbortSignal.timeout(4000) });
    if (response.status === 429) return "apinex: up · would use free/glm-5.3-flash · allowance/rate limit spent; next lane used";
    if (!response.ok) return "apinex: down (HTTP " + response.status + ") · would use free/glm-5.3-flash";
    const left = response.headers.get("x-ratelimit-remaining") || response.headers.get("x-ratelimit-remaining-tokens") || "not reported";
    return "apinex: up · would use free/glm-5.3-flash · allowance left: " + left;
  } catch {
    return "apinex: down · would use free/glm-5.3-flash; next lane used";
  }
}

`;

const MODEL_CASE = `    case "model": {
      const answered = lastLane(prompt.chat.id);
      const money = await lastMoney();
      const header = \`\${modelReport({
        answered: answered
          ? { model: answered.model, lane: answered.lane, ms: answered.ms }
          : null,
        money: money.balance,
        paidMode: money.paid,
      }).join("\\n")}\\n\`;
      const key = telegramSessionKey(prompt.chat.id);
      const command = parseModelCommand(parsed.arg);
      if (command.action === "list") {
        const current = pins.get(key)?.model || null;
        return \`\${header}modes: \${MODES.map((mode) => mode.label).join(" · ")}\\neffort: Auto · Low · Balanced · High\\n\${modelListReply(MODEL_POLICY, { current, statusLines: [await apinexStatusLine()] })}\`;
      }
      if (command.action === "auto") {
        pins.delete(key);
        return \`\${header}automatic: the policy picks the lane per task, and nothing is pinned.\`;
      }
      if (command.action === "mode") {
        const mode = MODES.find((entry) => entry.id === command.mode);
        pins.set(key, { ...(pins.get(key) || {}), mode: command.mode });
        return \`\${header}mode: \${mode?.label || command.mode}\`;
      }
      if (command.action === "effort") {
        pins.set(key, { ...(pins.get(key) || {}), effort: command.effort });
        return \`\${header}effort: \${command.effort}\`;
      }
      const pick = pickLane(MODEL_POLICY, { mode: "manual", pinned: command.id, modelId: command.id });
      if (!pick.ok) return \`\${header}\${pick.reason}\`;
      pins.set(key, { ...(pins.get(key) || {}), model: pick.lane.id, mode: "manual" });
      return \`\${header}pinned \${pick.lane.id} · \${formatPick(pick)}\`;
    }
`;

const result = await publishPatchSet({
  name: "site-model-picker",
  slug: "model-policy-picker",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    mkdirSync(join(dir, "packages/avante-engine/registry"), { recursive: true });
    const policyJson = readFileSync(join(ROOT, "registry/models.json"), "utf8");
    writeFileSync(join(dir, "packages/avante-engine/registry/models.json"), policyJson);
    writeFileSync(
      join(dir, "packages/avante-engine/registry/models.js"),
      `/* The model policy, as a module: a bundler that cannot import JSON attributes\n   still reads this. Generated from registry/models.json. */\nexport default ${policyJson.trim()};\n`,
    );
    copyFileSync(join(ROOT, "packages/avante-engine-sdk/src/policy.js"), join(dir, "packages/avante-engine/src/policy.js"));

    const path = join(dir, "app/api/telegram/webhook/route.server.js");
    let text = readFileSync(path, "utf8");

    // One import line and the table it reads.
    text = text.replace(
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";',
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";\n' +
        'import {\n  MODES,\n  formatPick,\n  modelListReply,\n  parseModelCommand,\n  pickLane,\n} from "../../../../packages/avante-engine/src/policy.js";\n' +
        'import MODEL_POLICY from "../../../../packages/avante-engine/registry/models.js";',
    );

    // The pin table sits beside the lane table it qualifies.
    text = text.replace(
      "const lanes = new Map();\nconst LANE_LIMIT = 256;",
      "const lanes = new Map();\nconst LANE_LIMIT = 256;\n// The picker's state, per chat: a pinned lane, a mode and an effort. Section\n// 22.4 keeps this per chat, and `/model auto` and `/reset` clear it.\nconst pins = new Map();\nconst PIN_LIMIT = 256;\n\nfunction rememberPin(key, value) {\n  if (pins.size >= PIN_LIMIT) pins.delete(pins.keys().next().value);\n  pins.set(key, value);\n}",
    );

    text = text.replace("function rememberPin(key, value) {", `${APINEX_STATUS}\nfunction rememberPin(key, value) {`);

    const start = text.indexOf('    case "model": {');
    const end = text.indexOf('    case "status": {');
    if (start < 0 || end < 0 || end < start) throw new Error("the model case moved; read the route before cutting this patch");
    text = `${text.slice(0, start)}${MODEL_CASE}${text.slice(end)}`;

    // `/reset` clears the pin with the session, because a reset that keeps a
    // pin is not a reset.
    text = text.replace(
      "      chats.delete(telegramSessionKey(prompt.chat.id));\n      lanes.delete(telegramSessionKey(prompt.chat.id));\n      return \"Session cleared.\";",
      "      chats.delete(telegramSessionKey(prompt.chat.id));\n      lanes.delete(telegramSessionKey(prompt.chat.id));\n      pins.delete(telegramSessionKey(prompt.chat.id));\n      return \"Session cleared, and the pinned lane with it.\";",
    );

    writeFileSync(path, text);
  },
  gate: (dir) => {
    execFileSync(process.execPath, ["--check", "packages/avante-engine/src/policy.js"], { cwd: dir, stdio: "inherit" });
    const probe = `
      import { readFileSync } from "node:fs";
      import { pickLane, formatPick, parseModelCommand, modelListReply, MODES, EFFORTS } from "./packages/avante-engine/src/policy.js";
      const policy = (await import("./packages/avante-engine/registry/models.js")).default;
      if (MODES.length !== 3) throw new Error("the three modes are not there");
      if (EFFORTS.join(",") !== "Auto,Low,Balanced,High") throw new Error("the effort dial is wrong");
      const pick = pickLane(policy, { prompt: "fix lib/a.js", mode: "ensemble" });
      if (!pick.ok) throw new Error("the ensemble pick failed: " + pick.reason);
      const line = formatPick(pick);
      if (!/^model: .+ → check: .+ \\(Auto \\(Opus Ensemble\\), effort \\w+\\)$/.test(line)) throw new Error("the line is " + line);
      if (parseModelCommand("").action !== "list") throw new Error("empty /model is not the list");
      if (parseModelCommand("auto").action !== "auto") throw new Error("/model auto is not auto");
      if (!modelListReply(policy).includes("z-ai/glm-5.4")) throw new Error("the list has no lead lane");
      console.log("picker: " + line);
    `;
    execFileSync(process.execPath, ["--input-type=module", "-e", probe], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "The site's picker reads the engine's model policy",
    body:
      "`/model` now answers from `packages/avante-engine/registry/models.json` through\n" +
      "the same `policy.js` the engine tests. It lists every enabled lane with its\n" +
      "job and tier, pins one with `/model <id>`, clears the pin with `/model auto`,\n" +
      "sets Andy's mode with `/model powerful|balanced|cheap` (shown as `Auto (Opus\n" +
      "Ensemble)`, `Auto (Budget / Free-Only)`, `Manual <model_id>`), and sets the\n" +
      "separate effort with `/model low|balanced|high`.\n\n" +
      "A pinned lane that is switched off, paid without a funded balance, or not in\n" +
      "the table is refused with one line and the reason. `/reset` clears the pin.\n\n" +
      "**Honest limit:** the pin is stored per chat and reported by `/model`, but the\n" +
      "shell worker that answers a prompt does not read it yet. So the picker is the\n" +
      "site's own data and logic, but a pinned lane does not yet change which lane\n" +
      "answers. That wiring is the next pass.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
