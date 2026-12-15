/* AVA.EXE — the static desktop preview for the parity view model.
   All data below is sample data; the layout and rules come from
   `packages/avante-engine-sdk/src/ava-desktop.js`. No network, no key. */

import { DESKTOP_TABS, desktopView } from "../../packages/avante-engine-sdk/src/ava-desktop.js";
import { VIDEO_SKILL_BOT } from "../../packages/avante-engine-sdk/src/video-edit.js";

const NOW = Date.parse("2026-12-16T12:00:00+08:00");

const SESSIONS = [
  { id: "desk", title: "This desk", pinned: true, updatedAt: NOW - 4 * 60000, active: true },
  { id: "ava-parity", title: "Ava parity pass", project: "avante", chat: "main", updatedAt: NOW - 2 * 3600000 },
  { id: "shop-card", title: "Shop approval card", project: "avante", chat: "shop", updatedAt: NOW - 26 * 3600000 },
  { id: "site-brief", title: "Site brief", project: "shycodelix-site", updatedAt: NOW - 3 * 86400000 },
  { id: "video-editing", title: "Video editing — clipfarm", project: "clipfarm", chat: "video", updatedAt: NOW - 5 * 60000 },
  { id: "tg", title: "@avanteenginebot", kind: "telegram", updatedAt: NOW - 12 * 60000 },
];

const JOBS = [
  { id: "morning", title: "Morning look", schedule: "0 8 * * *", lastRun: "2026-12-16 08:00" },
  { id: "watch-tests", title: "Report a red test", schedule: "*/30 * * * *", paused: true },
];

const BOTS = [
  { id: "ava", name: "Ava", handle: "@ava", scope: "Everything on this desk", model: "local-qwen4" },
  { id: "ava-ops", name: "AvaOps", handle: "@avaops", scope: "Ops, run of show, broadcast", model: "glm-5.4" },
  VIDEO_SKILL_BOT,
];

const LANES = [
  { id: "local-qwen4", name: "Qwen4 35B A3B (local)", type: "local", hint: "light", effort: "Medium", enabled: true },
  { id: "glm-5.4", display: "GLM 5.4", roles: ["code-lead"], tier: "free", enabled: true },
  { id: "deepseek-v4.1", display: "DeepSeek V4.1", roles: ["deep-read"], tier: "free", enabled: true },
];

const STATUS = {
  engine: { name: "avante-engine", version: "0.4.0", pid: 4242, up: true },
  cache: { entries: 128, hitRate: 0.62, bytes: 48210 },
};

const DIFF = {
  kind: "diff",
  title: "src/ava-voice.js",
  path: "src/ava-voice.js",
  additions: 2,
  deletions: 1,
  summary: "+2 −1",
  patch: [
    "@@ -1,3 +1,4 @@",
    " keep this line",
    "+added: acknowledge first",
    "+added: no narration",
    "-removed: catchphrase opener",
  ].join("\n"),
};

let tab = "sessions";
let query = "";
let pick = "local-qwen4";

const $ = (id) => document.getElementById(id);

function render() {
  const view = desktopView({
    tab,
    query,
    sessions: SESSIONS,
    jobs: JOBS,
    bots: BOTS,
    lanes: LANES,
    currentModel: pick,
    status: STATUS,
    diff: DIFF,
    now: NOW,
  });

  $("tabs").replaceChildren(...view.tabs.map((entry) => {
    const button = document.createElement("button");
    button.type = "button";
    button.role = "tab";
    button.textContent = entry.label;
    button.setAttribute("aria-selected", String(entry.active));
    button.addEventListener("click", () => {
      tab = entry.id;
      render();
    });
    return button;
  }));

  const rail = $("rail");
  rail.replaceChildren();
  if (!view.rail.length) {
    const empty = document.createElement("p");
    empty.textContent = query ? "No session matches that search." : "No sessions yet.";
    rail.append(empty);
  }
  for (const group of view.rail) {
    const box = document.createElement("div");
    box.className = "rail-group";
    const head = document.createElement("h3");
    head.textContent = group.label;
    box.append(head);
    for (const row of group.rows) {
      const item = document.createElement("div");
      item.className = "rail-row";
      if (row.active) item.dataset.active = "true";
      const title = document.createElement("span");
      title.textContent = row.title;
      title.title = [row.project, row.chat, row.kind].filter(Boolean).join(" · ");
      const age = document.createElement("span");
      age.className = "age";
      age.textContent = row.stopped ? "stopped" : row.age;
      item.append(title, age);
      box.append(item);
    }
    rail.append(box);
  }

  const cron = $("cron");
  cron.replaceChildren(...view.cron.map((job) => {
    const li = document.createElement("li");
    li.textContent = `${job.title} — ${job.schedule} — ${job.state}`;
    return li;
  }));

  const picker = $("model-picker");
  picker.replaceChildren(...view.picker.rows.map((row) => {
    const option = document.createElement("option");
    option.value = row.id;
    option.selected = row.current;
    option.textContent = row.line;
    return option;
  }));
  picker.onchange = () => {
    pick = picker.value;
    render();
  };
  $("send-row").textContent = view.picker.sendRow;

  const diff = $("diff");
  diff.replaceChildren();
  if (view.diff) {
    const summary = document.createElement("p");
    summary.className = "ava-sendrow";
    summary.textContent = `${view.diff.title} — ${view.diff.summary}`;
    const pre = document.createElement("pre");
    pre.className = "ava-diff";
    for (const line of String(view.diff.patch || "").split("\n")) {
      const span = document.createElement("span");
      span.className = line.startsWith("+") ? "add" : line.startsWith("-") ? "del" : "meta";
      span.textContent = `${line}\n`;
      pre.append(span);
    }
    diff.append(summary, pre);
  }

  const status = $("status");
  status.replaceChildren(...view.status.rows.map((row) => {
    const li = document.createElement("li");
    li.className = `status-${row.state}`;
    li.textContent = `${row.label}: ${row.value}`;
    return li;
  }));

  const bots = $("bots");
  bots.replaceChildren(...view.bots.map((bot) => {
    const li = document.createElement("li");
    li.textContent = `${bot.name} (${bot.handle}) — ${bot.scope}${bot.model ? ` · ${bot.model}` : ""}`;
    return li;
  }));
  $("bots-panel").hidden = view.tab !== "bots";
  document.querySelector(".wbar span").textContent = `AVA.EXE — ${DESKTOP_TABS.find((entry) => entry.id === view.tab)?.label || "SESSIONS"}`;
}

const search = $("session-search");
search.addEventListener("input", () => {
  query = search.value;
  render();
});

render();
