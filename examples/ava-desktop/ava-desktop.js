/* AVA.EXE — the static desktop preview for the parity view model.
   All data below is sample data; the layout and rules come from
   `packages/avante-engine-sdk/src/ava-desktop.js`. No network, no key. */

import { DESKTOP_TABS, desktopView, toggleCronJob } from "../../packages/avante-engine-sdk/src/ava-desktop.js";
import { VIDEO_SKILL_BOT } from "../../packages/avante-engine-sdk/src/video-edit.js";
import { attachEditorKeys, createClipEditor, editorView } from "../../packages/avante-engine-sdk/src/editor-shortcuts.js";

const NOW = Date.parse("2026-12-16T12:00:00+08:00");

const SESSIONS = [
  { id: "desk", title: "This desk", pinned: true, updatedAt: NOW - 4 * 60000, active: true, open: true },
  { id: "ava-parity", title: "Ava parity pass", project: "avante", chat: "main", updatedAt: NOW - 2 * 3600000, open: true },
  { id: "shop-card", title: "Shop approval card", project: "avante", chat: "shop", updatedAt: NOW - 26 * 3600000 },
  { id: "site-brief", title: "Site brief", project: "shycodelix-site", updatedAt: NOW - 3 * 86400000 },
  { id: "video-editing", title: "Video editing — clipfarm", project: "clipfarm", chat: "video", updatedAt: NOW - 5 * 60000 },
  { id: "tg", title: "@avanteenginebot", kind: "telegram", updatedAt: NOW - 12 * 60000 },
];

let JOBS = [
  { id: "morning", title: "Morning look", schedule: "0 8 * * *", lastRun: "2026-12-16 08:00" },
  { id: "watch-tests", title: "Report a red test", schedule: "*/30 * * * *", paused: true },
];

const BOTS = [
  { id: "ava", name: "Ava", handle: "@ava", scope: "Everything on this desk", model: "local-qwen4-basalt" },
  { id: "ava-ops", name: "AvaOps", handle: "@avaops", scope: "Ops, run of show, broadcast", model: "glm-5.4" },
  VIDEO_SKILL_BOT,
];

const LANES = [
  { id: "local-qwen4-basalt", name: "Qwen4 Basalt (local)", type: "local", hint: "fast code", effort: "Medium", enabled: true },
  { id: "glm-5.4", display: "GLM 5.4", roles: ["code-lead"], tier: "free", enabled: true },
  { id: "deepseek-v4.1", display: "DeepSeek V4.1", roles: ["deep-read"], tier: "free", enabled: true },
];

const STATUS = {
  engine: { name: "avante-engine", version: "0.4.0", pid: 4242, up: true },
  cache: { entries: 128, hitRate: 0.62, bytes: 48210 },
};

const RUNS = [
  { runId: "run-101", projectId: "avante", state: "succeeded", revision: 5, updatedAt: NOW - 2 * 60000 },
  { runId: "run-102", projectId: "avante", state: "leased", revision: 2, updatedAt: NOW - 2 * 60000, leaseExpiresAt: NOW - 60000 },
  { runId: "run-103", projectId: "avante", state: "leased", revision: 3, updatedAt: NOW - 30000, leaseExpiresAt: NOW + 120000, handoff: { from: "ava-chat", to: "codex-cloud" } },
  { runId: "run-104", projectId: "clipfarm", state: "succeeded", revision: 4, updatedAt: NOW - 2 * 3600000 },
];

const VIDEO_JOBS = [
  {
    id: "vid-1",
    kind: "edit",
    status: "done",
    metrics: { firstCutMs: 5200, firstCutKind: "cut", renderMs: 4000, outputSeconds: 30, renderMsPerMinute: 8000 },
    plan: {
      label: "refine",
      changed: 2,
      diffLines: ["cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9", "cut 4 removed"],
      undoDepth: 1,
      redoDepth: 0,
      undoLabel: "refine",
      redoLabel: "",
    },
  },
];

const ANSWER = [
  "Pinned one status bubble and removed the pin cleanly.",
  "- one bubble per tool call with a human intent line",
  "- final answer edits the same answer bubble",
  "Run `node --test scripts/test-ava-hermes.mjs` to prove the turn.",
].join("\n");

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

const CHANGES = [
  { path: "src/ava-voice.js", additions: 2, deletions: 1, patch: DIFF.patch },
  { path: "scripts/test-ava-hermes.mjs", additions: 18, deletions: 0, patch: "+test(\"a new case\");" },
];

const EDITOR_PLAN = {
  name: "Podcast",
  media: { duration: 120 },
  clips: [
    { id: "c1", start: 12.4, end: 18.0, title: "One", caption: "cap one", hashtags: ["a"], settings: { quality: "balanced" } },
    { id: "c2", start: 18.0, end: 24.0, title: "Two", caption: "cap two", hashtags: ["b"], settings: { quality: "balanced" } },
    { id: "c3", start: 31.0, end: 38.0, title: "Three", caption: "cap three", hashtags: ["c"], settings: { quality: "balanced" } },
  ],
};

const EDITOR = createClipEditor({
  plan: EDITOR_PLAN,
  onExport: ({ cutIndex, range }) => ({ ok: true, line: `export requested: cut ${cutIndex} ${range} (preview only; no renderer here)` }),
});

let tab = "sessions";
let query = "";
let pick = "local-qwen4-basalt";
let reviewing = false;
let fullAccess = true;

const $ = (id) => document.getElementById(id);

function animatePanels() {
  for (const node of document.querySelectorAll(".ava-card, .rail-group, #status-bar")) {
    node.classList.remove("panel-enter");
    // Force a layout read so every panel change replays the motion.
    void node.offsetWidth;
    node.classList.add("panel-enter");
  }
}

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
    changes: CHANGES,
    answer: ANSWER,
    fullAccess,
    machines: [],
    videoJobs: VIDEO_JOBS,
    runs: RUNS,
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

  $("shortcuts").replaceChildren(...view.shortcuts.map((shortcut) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = shortcut.label;
    button.addEventListener("click", () => {
      if (shortcut.label === "New session") {
        query = "";
        $("session-search").value = "";
      }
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
      const item = document.createElement("button");
      item.type = "button";
      item.className = "rail-row";
      if (row.active) item.dataset.active = "true";
      const title = document.createElement("span");
      title.textContent = row.title;
      title.title = [row.project, row.chat, row.kind].filter(Boolean).join(" · ");
      const age = document.createElement("span");
      age.className = "age";
      age.textContent = row.stopped ? "paused" : row.age;
      item.append(title, age);
      item.addEventListener("click", () => {
        for (const session of SESSIONS) session.active = session.id === row.id;
        render();
      });
      box.append(item);
    }
    rail.append(box);
  }

  $("session-tabs").replaceChildren(...view.sessionTabs.map((entry) => {
    const button = document.createElement("button");
    button.type = "button";
    button.role = "tab";
    button.className = "ava-session-tab";
    button.setAttribute("aria-selected", String(entry.active));
    button.textContent = entry.title;
    button.addEventListener("click", () => {
      for (const session of SESSIONS) session.active = session.id === entry.id;
      render();
    });
    return button;
  }));
  $("new-session-tab").textContent = view.newTab.label;

  const answer = $("answer");
  answer.replaceChildren();
  if (view.answer.headline) {
    const headline = document.createElement("h2");
    headline.textContent = view.answer.headline;
    answer.append(headline);
  }
  if (view.answer.bullets.length) {
    const list = document.createElement("ul");
    for (const text of view.answer.bullets) {
      const item = document.createElement("li");
      item.textContent = text;
      list.append(item);
    }
    answer.append(list);
  }
  for (const code of view.answer.inlineCode) {
    const inline = document.createElement("code");
    inline.textContent = code;
    answer.append(" ", inline);
  }

  $("prompt-input").placeholder = view.promptBar.placeholder;
  $("prompt-bar").onsubmit = (event) => {
    event.preventDefault();
    render();
  };
  $("full-access").checked = view.fullAccess.enabled;
  $("full-access").onchange = () => {
    fullAccess = $("full-access").checked;
    render();
  };
  $("machine-chips").replaceChildren(...view.machine.chips.map((chip) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = chip.connected ? chip.label : `${chip.label} (disconnected)`;
    button.setAttribute("aria-pressed", String(chip.selected));
    button.title = chip.line;
    return button;
  }));

  const continuity = $("continuity");
  continuity.replaceChildren(...view.continuity.rows.map((row) => {
    const li = document.createElement("li");
    li.className = `status-${row.status}`;
    li.dataset.state = row.status;
    li.textContent = row.line;
    if (row.handoff) li.title = row.handoff.line;
    return li;
  }));
  $("continuity-line").textContent = view.continuity.line;

  const changes = $("changes");
  changes.replaceChildren();
  if (view.changes) {
    const title = document.createElement("h2");
    title.textContent = view.changes.title;
    changes.append(title);
    for (const file of view.changes.files) {
      const row = document.createElement("div");
      row.className = "changed-file";
      const path = document.createElement("code");
      path.textContent = file.path;
      const delta = document.createElement("span");
      delta.textContent = file.delta;
      row.append(path, delta);
      changes.append(row);
    }
    const review = document.createElement("button");
    review.type = "button";
    review.className = "ava-review";
    review.textContent = view.changes.review.label;
    review.setAttribute("aria-expanded", String(reviewing));
    review.addEventListener("click", () => {
      reviewing = !reviewing;
      render();
    });
    changes.append(review);
    if (reviewing) {
      const diffView = document.createElement("div");
      diffView.className = "ava-diff-view";
      for (const file of view.changes.diffView) {
        const head = document.createElement("p");
        head.className = "ava-sendrow";
        head.textContent = `${file.path} — ${file.delta}`;
        const pre = document.createElement("pre");
        pre.className = "ava-diff";
        for (const line of file.lines) {
          const span = document.createElement("span");
          span.className = line.kind === "add" ? "add" : line.kind === "del" ? "del" : "meta";
          span.textContent = `${line.text}\n`;
          pre.append(span);
        }
        diffView.append(head, pre);
      }
      changes.append(diffView);
    }
  }

  const cron = $("cron");
  cron.replaceChildren(...view.cron.map((job) => {
    const li = document.createElement("li");
    li.className = "ava-cron-row";
    const text = document.createElement("span");
    text.textContent = job.line;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "ava-cron-toggle";
    toggle.textContent = job.toggleLabel;
    toggle.dataset.job = job.id;
    toggle.setAttribute("aria-pressed", String(job.paused));
    toggle.title = job.paused ? "Resume this cron job" : "Pause this cron job";
    toggle.addEventListener("click", () => {
      JOBS = toggleCronJob(JOBS, job.id);
      render();
    });
    li.append(text, toggle);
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
  const pipeline = $("pipeline");
  pipeline.replaceChildren(...view.pipeline.rows.map((row) => {
    const li = document.createElement("li");
    li.textContent = `${row.id} · ${row.kind} · ${row.status} — ${row.line}`;
    return li;
  }));
  $("pipeline-line").textContent = view.pipeline.line;
  $("pipeline-diff").replaceChildren(...view.pipeline.diffLines.map((line) => {
    const row = document.createElement("div");
    row.textContent = line;
    return row;
  }));
  $("editor-shortcuts").replaceChildren(...view.editorShortcuts.map((shortcut) => {
    const row = document.createElement("div");
    const keys = document.createElement("kbd");
    keys.textContent = shortcut.keys;
    const action = document.createElement("span");
    action.textContent = shortcut.action;
    row.append(keys, action);
    return row;
  }));
  renderEditor();
  $("status-bar").textContent = view.statusBar.line;
  document.querySelector(".ava-statusbar").title = view.fullAccess.status;

  const bots = $("bots");
  bots.replaceChildren(...view.bots.map((bot) => {
    const li = document.createElement("li");
    li.textContent = `${bot.name} (${bot.handle}) — ${bot.scope}${bot.model ? ` · ${bot.model}` : ""}`;
    return li;
  }));
  $("bots-panel").hidden = view.tab !== "bots";
  document.querySelector(".wbar span").textContent = `AVA.EXE — ${DESKTOP_TABS.find((entry) => entry.id === view.tab)?.label || "SESSIONS"}`;
  animatePanels();
}

function renderEditor() {
  if (!$("editor-line")) return;
  const state = EDITOR.snapshot();
  const view = editorView(state);
  $("editor-line").textContent = view.line;
  $("editor-transport").textContent = view.transportLine;
  $("editor-range").textContent = view.rangeLine;
  $("editor-undo").textContent = view.undoLine;
  $("editor-action").textContent = view.actionLine;
  $("editor-export").textContent = view.exportLine;
  $("editor-diff").replaceChildren(...view.diffLines.map((line) => {
    const row = document.createElement("div");
    row.textContent = line;
    return row;
  }));
  $("editor-cuts").replaceChildren(...state.cuts.map((cut) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `cut ${cut.index} · ${cut.range}`;
    button.setAttribute("aria-pressed", String(cut.index === state.cutIndex));
    button.addEventListener("click", () => {
      EDITOR.selectCut(cut.index);
      renderEditor();
    });
    return button;
  }));
}

attachEditorKeys(EDITOR, document, { onChange: () => renderEditor() });

setInterval(() => {
  if (EDITOR.tick()) renderEditor();
}, 100);

const search = $("session-search");
search.addEventListener("input", () => {
  query = search.value;
  render();
});

render();
