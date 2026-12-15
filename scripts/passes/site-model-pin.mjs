#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The pinned lane changes the answer (master brief section 22.4).

   `/model <id>` stored a pin and reported it; the worker that answers never
   read it. A store and a report is not a picker. This set carries the picker
   itself and the wire that makes it real:

     app/api/telegram/webhook/route.server.js  `/model` reads the engine policy;
                                                the pinned lane rides with the
                                                question
     lib/ask.js                                 sends `model` when it is pinned
     sites-static/serve.js                      the shell asks that lane, skips
                                                the answer cache, and names it
     packages/avante-engine/registry/, policy.js  the table and the pick

   Supersedes `patches/site-model-picker/0001`, which did not land.

   Usage: node scripts/passes/site-model-pin.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
        rememberPin(key, { ...(pins.get(key) || {}), mode: command.mode });
        return \`\${header}mode: \${mode?.label || command.mode}\`;
      }
      if (command.action === "effort") {
        rememberPin(key, { ...(pins.get(key) || {}), effort: command.effort });
        return \`\${header}effort: \${command.effort}\`;
      }
      const pick = pickLane(MODEL_POLICY, { mode: "manual", pinned: command.id, modelId: command.id });
      if (!pick.ok) return \`\${header}\${pick.reason}\`;
      rememberPin(key, { ...(pins.get(key) || {}), model: pick.lane.id, mode: "manual" });
      return \`\${header}pinned \${pick.lane.id} · \${formatPick(pick)} · the next prompt asks it\`;
    }
`;

const TEST = `#!/usr/bin/env node
/* The pinned lane answers (section 22.4).

   A local fake provider records the model it was asked for, and the worker's
   own /api/shell is called with a pin. The reply must be the pinned lane's
   answer, the response must name it, and the fake must have been asked for it.
   The unpinned call must use the shell's own model. A pin with no key must
   refuse in words, never fall back to a different lane. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

const asked = [];
const server = createServer((request, response) => {
  let raw = "";
  request.on("data", (chunk) => { raw += chunk; });
  request.on("end", () => {
    let body = {};
    try { body = JSON.parse(raw || "{}"); } catch {}
    asked.push(body.model);
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "answered by " + body.model } }] }));
  });
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
// The fake provider must not hold the test process open after the last test.
server.unref();

const worker = (await import("../sites-static/serve.js")).default;
const env = {
  OPENAI_API_KEY: "test-key",
  OPENAI_BASE_URL: "http://127.0.0.1:" + port + "/v1",
  SHELL_MODEL: "shell-default-model",
};

const call = (body, bindings = env) =>
  worker
    .fetch(
      new Request("http://site.test/api/shell", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      bindings,
    )
    .then((res) => res.json());

test("a pinned lane is the lane that answers, and the reply names it", async () => {
  const askedBefore = asked.length;
  const out = await call({ question: "pin test one", model: "z-ai/glm-5.4" });
  assert.equal(out.model, "z-ai/glm-5.4", "the response names the pinned lane");
  assert.equal(out.pinned, "z-ai/glm-5.4");
  assert.equal(out.reply, "answered by z-ai/glm-5.4");
  assert.deepEqual(asked.slice(askedBefore), ["z-ai/glm-5.4"], "the provider was asked for the pin");
});

test("with no pin the shell's own lane answers", async () => {
  const askedBefore = asked.length;
  const out = await call({ question: "pin test two" });
  assert.equal(out.model, "shell-default-model");
  assert.equal(out.pinned, null);
  assert.deepEqual(asked.slice(askedBefore), ["shell-default-model"]);
});

test("a pin is not served from the answer cache", async () => {
  const first = await call({ question: "pin test three" });
  assert.equal(first.model, "shell-default-model");
  const second = await call({ question: "pin test three", model: "deepseek/deepseek-v4.1-flash-1017" });
  assert.equal(second.source, "model", "a cached answer would have ignored the pin");
  assert.equal(second.model, "deepseek/deepseek-v4.1-flash-1017");
});

test("a pin with no keyed lane refuses in words, never swaps lanes", async () => {
  const out = await call({ question: "pin test four", model: "z-ai/glm-5.4" }, {});
  assert.equal(out.pinned, "z-ai/glm-5.4");
  assert.match(out.reply, /no keyed lane/);
});
`;

const result = await publishPatchSet({
  name: "site-model-pin",
  slug: "pinned-lane-answers",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    const policyJson = readFileSync(join(ROOT, "registry/models.json"), "utf8");
    mkdirSync(join(dir, "packages/avante-engine/registry"), { recursive: true });
    writeFileSync(join(dir, "packages/avante-engine/registry/models.json"), policyJson);
    writeFileSync(
      join(dir, "packages/avante-engine/registry/models.js"),
      `/* The model policy as a module. Generated from registry/models.json. */\nexport default ${policyJson.trim()};\n`,
    );
    writeFileSync(join(dir, "packages/avante-engine/src/policy.js"), readFileSync(join(ROOT, "packages/avante-engine-sdk/src/policy.js")));

    // 1. The bot's picker.
    const webhook = join(dir, "app/api/telegram/webhook/route.server.js");
    let text = readFileSync(webhook, "utf8");
    text = text.replace(
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";',
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";\n' +
        'import {\n  MODES,\n  formatPick,\n  modelListReply,\n  parseModelCommand,\n  pickLane,\n} from "../../../../packages/avante-engine/src/policy.js";\n' +
        'import MODEL_POLICY from "../../../../packages/avante-engine/registry/models.js";',
    );
    text = text.replace(
      "const lanes = new Map();\nconst LANE_LIMIT = 256;",
      "const lanes = new Map();\nconst LANE_LIMIT = 256;\n// The picker's state, per chat: a pinned lane, a mode and an effort. `/model\n// auto` and `/reset` clear it, and the pin rides with the next prompt.\nconst pins = new Map();\nconst PIN_LIMIT = 256;\n\nfunction rememberPin(key, value) {\n  if (pins.size >= PIN_LIMIT) pins.delete(pins.keys().next().value);\n  pins.set(key, value);\n}\n\nfunction pinnedLane(chatId) {\n  return pins.get(telegramSessionKey(chatId))?.model || \"\";\n}",
    );
    text = text.replace("function pinnedLane(chatId) {", `${APINEX_STATUS}\nfunction pinnedLane(chatId) {`);
    const start = text.indexOf('    case "model": {');
    const end = text.indexOf('    case "status": {');
    if (start < 0 || end < 0 || end < start) throw new Error("the model case moved; read the route before cutting this patch");
    text = `${text.slice(0, start)}${MODEL_CASE}${text.slice(end)}`;
    text = text.replace(
      "      chats.delete(telegramSessionKey(prompt.chat.id));\n      lanes.delete(telegramSessionKey(prompt.chat.id));",
      "      chats.delete(telegramSessionKey(prompt.chat.id));\n      lanes.delete(telegramSessionKey(prompt.chat.id));\n      pins.delete(telegramSessionKey(prompt.chat.id));",
    );
    // The pin rides with the question the shell is asked.
    text = text.replace(
      "    const out = await askShell(askText, {\n      fetchImpl: (url, init) => fetch(new URL(\"/api/shell\", request.url), init),\n    });",
      "    const out = await askShell(askText, {\n      fetchImpl: (url, init) => fetch(new URL(\"/api/shell\", request.url), init),\n      model: pinnedLane(chatId),\n    });",
    );
    writeFileSync(webhook, text);

    // 2. The client sends it.
    const ask = join(dir, "lib/ask.js");
    let askText = readFileSync(ask, "utf8");
    askText = askText.replace("      body: JSON.stringify({ question }),", "      body: JSON.stringify({ question, ...(options.model ? { model: options.model } : {}) }),");
    writeFileSync(ask, askText);

    // 3. The worker asks that lane.
    const serve = join(dir, "sites-static/serve.js");
    let worker = readFileSync(serve, "utf8");
    worker = worker.replace(
      "  const previous = cachedAnswer(question);\n  if (previous) return json({ reply: previous.reply, source: \"cache\", cachedAt: previous.cachedAt });",
      "  // The picker's pin: a lane asked for by hand is asked, and never served\n  // from the answer cache, because a cached line belongs to another lane.\n  const pinned = typeof body.model === \"string\" ? body.model.trim().slice(0, 120) : \"\";\n  const previous = pinned ? null : cachedAnswer(question);\n  if (previous) return json({ reply: previous.reply, source: \"cache\", cachedAt: previous.cachedAt });",
    );
    worker = worker.replace(
      "  const lanes = lanesFor(env, messages);\n  const debug = request.headers.get(\"x-shell-debug\") === \"1\";",
      "  const lanes = lanesFor(env, messages);\n  if (pinned) {\n    for (const lane of lanes) {\n      lane.model = pinned;\n      lane.label = `pinned · ${pinned}`;\n      if (lane.body) lane.body.model = pinned;\n    }\n  }\n  const debug = request.headers.get(\"x-shell-debug\") === \"1\";",
    );
    worker = worker.replace(
      "  for (const lane of lanes) {\n    for (let attempt = 0; attempt < (lane.keyed ? 2 : 1); attempt++) {",
      "  if (pinned && !lanes.length) {\n    return json({\n      reply: `The pinned lane ${pinned} cannot answer: this host has no keyed lane configured (OPENAI_API_KEY / OPENAI_BASE_URL). /model auto clears the pin.`,\n      source: \"facts\",\n      pinned,\n    });\n  }\n\n  for (const lane of lanes) {\n    for (let attempt = 0; attempt < (lane.keyed ? 2 : 1); attempt++) {",
    );
    worker = worker.replace(
      "        rememberAnswer(question, out.reply, cachedAt);",
      "        if (!pinned) rememberAnswer(question, out.reply, cachedAt);",
    );
    worker = worker.replace(
      "        return json({ reply: out.reply, source: \"model\", cachedAt, lane: lane.label, model: lane.model, ...(debug ? { trace } : {}) });",
      "        return json({ reply: out.reply, source: \"model\", cachedAt, lane: lane.label, model: lane.model, pinned: pinned || null, ...(debug ? { trace } : {}) });",
    );
    writeFileSync(serve, worker);

    writeFileSync(join(dir, "scripts/test-pin-answer.mjs"), TEST);
  },
  gate: (dir) => {
    for (const file of ["sites-static/serve.js", "lib/ask.js", "packages/avante-engine/src/policy.js"]) {
      execFileSync(process.execPath, ["--check", file], { cwd: dir, stdio: "inherit" });
    }
    execFileSync(process.execPath, ["--test", "scripts/test-pin-answer.mjs"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--check", "app/api/telegram/webhook/route.server.js"], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "The pinned lane is the lane that answers",
    body:
      "`/model <id>` pins a lane; from this set the next prompt asks it. The pin rides\n" +
      "from the webhook to `/api/shell` as `model`, the worker asks that model on its\n" +
      "configured endpoint, skips the answer cache (a cached line belongs to another\n" +
      "lane), and names the lane in the reply. `/model auto` and `/reset` clear it.\n\n" +
      "A pin with no keyed lane on the host refuses in words and never swaps in\n" +
      "another lane. A pin for a model the provider rejects comes back as that\n" +
      "provider's own error, not as a silent rotation.\n\n" +
      "The gate runs `scripts/test-pin-answer.mjs` against a local fake provider:\n" +
      "the fake records the model it is asked for, and four tests prove the pin\n" +
      "answers, names itself, is not cached, and refuses when no key exists.\n\n" +
      "Supersedes `patches/site-model-picker/0001`, which did not land.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
