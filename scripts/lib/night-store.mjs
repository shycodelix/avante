/* ---------------------------------------------------------------------------
   The night store: one folder per task, its own local git repo, local
   checkpoints and a REPORT.md rewritten after every save. It never pushes,
   never adds a remote, never deploys or sends or spends: every git command
   goes through `nightActionAllowed` first.

   Pattern from erkamyaman/sleepytoken (MIT, commit ec811f54): TASK.md,
   GRILL.md, SPEC.md, NOTES.md, DONE.md, REPORT.md; checkpoint after every
   run, every 15 minutes of a long run and at 1% budget left; a fix to an
   existing repository lives in a local worktree branch `night/<date>-<slug>`
   and is never pushed.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";

import {
  NIGHT_TASK_FILES,
  assertNightSafe,
  nightActionAllowed,
  slugifyTask,
} from "../../packages/avante-engine-sdk/src/night-runner.js";

export { NIGHT_TASK_FILES };

/** Expand a leading ~ against HOME. */
export function expandHome(path, home = process.env.HOME || homedir()) {
  const text = String(path ?? "");
  if (text === "~") return home;
  if (text.startsWith("~/")) return join(home, text.slice(2));
  return text;
}

/** Run one git command in a folder; refuses any push/remote/deploy/send/spend. */
export function runGit(dir, args = [], { encoding = "utf8", git = null } = {}) {
  const list = Array.isArray(args) ? args.map(String) : [String(args)];
  if (list.some((arg) => /^(push|remote|deploy|publish)$/i.test(arg))) {
    throw new Error(`night store: git ${list[0]} is refused — night work never pushes or talks to a remote`);
  }
  const check = nightActionAllowed(`git ${list.join(" ")}`);
  if (!check.allowed) throw new Error(check.line);
  if (typeof git === "function") return git(dir, list);
  return execFileSync("git", ["-C", dir, ...list], { encoding, stdio: ["ignore", "pipe", "pipe"] });
}

export function createNightStore({
  out = "~/.avante/night",
  home = process.env.HOME || homedir(),
  now = () => Date.now(),
  git = null,
} = {}) {
  const root = resolve(expandHome(out, home));

  const ensureDir = (dir) => { mkdirSync(dir, { recursive: true }); return dir; };

  const store = {
    root,
    expand: (path) => resolve(expandHome(path, home)),
    nightDir(day) { return join(root, String(day || "night")); },
    taskDir(day, slug) { return join(store.nightDir(day), slugifyTask(slug)); },

    /** Create a task folder with its own local git repo and TASK.md. */
    initTask({ day, slug, taskMd = "", idea = "" }) {
      const dir = store.taskDir(day, slug);
      ensureDir(dir);
      const fresh = !existsSync(join(dir, ".git"));
      if (taskMd) writeFileSync(join(dir, "TASK.md"), taskMd, "utf8");
      if (fresh) {
        runGit(dir, ["init", "-q"], { git });
        runGit(dir, ["config", "user.name", "Ava night"], { git });
        runGit(dir, ["config", "user.email", "ava-night@localhost"], { git });
        runGit(dir, ["add", "-A"], { git });
        runGit(dir, ["commit", "-q", "-m", `night: start ${slugifyTask(slug)}`], { git });
      }
      return { dir, created: fresh, idea };
    },

    /** A local worktree branch for a fix to an existing repository; never pushed. */
    addWorktree({ repo, dir, branch, base = "HEAD" } = {}) {
      const repoDir = store.expand(repo);
      const workDir = store.expand(dir);
      const name = String(branch || "").trim();
      if (!name.startsWith("night/")) throw new Error("night store: a worktree branch must start with night/");
      if (!existsSync(repoDir)) throw new Error(`night store: repo ${repoDir} does not exist`);
      assertNightSafe(`git worktree add ${workDir}`);
      ensureDir(dirname(workDir));
      runGit(repoDir, ["worktree", "add", "-b", name, workDir, base], { git });
      return { repo: repoDir, dir: workDir, branch: name };
    },

    /** Write files, rewrite REPORT.md, then checkpoint in the task's local repo. */
    saveTask({ day = now(), dir = null, slug = null, files = {}, report = "", reason = "run", message = "" } = {}) {
      const target = dir || store.taskDir(day, slug || "night-task");
      ensureDir(target);
      const fresh = !existsSync(join(target, ".git"));
      if (fresh) {
        runGit(target, ["init", "-q"], { git });
        runGit(target, ["config", "user.name", "Ava night"], { git });
        runGit(target, ["config", "user.email", "ava-night@localhost"], { git });
      }
      for (const [name, text] of Object.entries(files || {})) {
        if (!NIGHT_TASK_FILES.includes(name) && !/^[\w.-]+\.(?:md|txt|json)$/.test(name)) continue;
        writeFileSync(join(target, name), String(text ?? ""), "utf8");
      }
      if (report) {
        writeFileSync(join(target, "REPORT.md"), String(report), "utf8");
        const nightReport = join(dirname(target), "REPORT.md");
        writeFileSync(nightReport, String(report), "utf8");
      }
      runGit(target, ["add", "-A"], { git });
      let committed = false;
      try {
        const status = runGit(target, ["status", "--porcelain"], { git }).trim();
        if (status) {
          runGit(target, ["commit", "-q", "-m", message || `night: checkpoint (${reason})`], { git });
          committed = true;
        }
      } catch {
        committed = false;
      }
      let sha = "";
      try { sha = runGit(target, ["rev-parse", "--short", "HEAD"], { git }).trim(); } catch { sha = ""; }
      return { dir: target, reason, committed, sha, reportPath: report ? join(target, "REPORT.md") : null };
    },

    /** The morning report at the night root, rewritten (never appended). */
    rewriteReport(day, text) {
      const dir = store.nightDir(day);
      ensureDir(dir);
      const path = join(dir, "REPORT.md");
      writeFileSync(path, String(text ?? ""), "utf8");
      return path;
    },

    /** Append one event to the night's events.jsonl for `replay`. */
    appendEvent(day, event) {
      const dir = store.nightDir(day);
      ensureDir(dir);
      const line = `${JSON.stringify({ at: new Date(now()).toISOString(), ...event })}\n`;
      const path = join(dir, "events.jsonl");
      writeFileSync(path, existsSync(path) ? `${readFileSync(path, "utf8")}${line}` : line, "utf8");
      return path;
    },

    /** Latest report text from the newest night folder. */
    latestReport() {
      if (!existsSync(root)) return "";
      const days = readdirSync(root).filter((name) => existsSync(join(root, name, "REPORT.md"))).sort();
      if (!days.length) return "";
      return readFileSync(join(root, days[days.length - 1], "REPORT.md"), "utf8");
    },

    /** Latest events for replay. */
    latestEvents() {
      if (!existsSync(root)) return [];
      const days = readdirSync(root).filter((name) => existsSync(join(root, name, "events.jsonl"))).sort();
      if (!days.length) return [];
      return readFileSync(join(root, days[days.length - 1], "events.jsonl"), "utf8")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => { try { return JSON.parse(line); } catch { return null; } })
        .filter(Boolean);
    },

    /** Task folders in a night, with whether DONE.md exists. */
    listTasks(day) {
      const dir = store.nightDir(day);
      if (!existsSync(dir)) return [];
      return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => ({
          slug: entry.name,
          dir: join(dir, entry.name),
          done: existsSync(join(dir, entry.name, "DONE.md")),
          hasNotes: existsSync(join(dir, entry.name, "NOTES.md")),
        }));
    },
  };
  return store;
}

/** Render events for `replay`: one readable line per event. */
export function replayLines(events = []) {
  return (Array.isArray(events) ? events : []).map((event) => {
    const time = String(event.at || "").slice(11, 19);
    const task = event.task ? ` ${event.task}` : "";
    const lane = event.lane ? ` [${event.lane}]` : "";
    if (event.type === "limit") return `${time} limit${lane}${task} — resets ${event.resetAt ? new Date(event.resetAt).toISOString() : "unknown"}${event.returnsBeforeWake ? " (before wake)" : ""}`;
    if (event.type === "save") return `${time} saved ${event.reason}${lane}${task}`;
    if (event.type === "run-start") return `${time} run${lane}${task} (cap ${Math.round((event.capMs || 0) / 60000)} min)`;
    if (event.type === "done") return `${time} done${lane}${task}`;
    if (event.type === "error") return `${time} error${lane}${task}: ${event.error}`;
    if (event.type === "lane-stopped") return `${time} stopped${lane} for the night after 3 failures`;
    if (event.type === "end") return `${time} night ended (${event.reason})`;
    return `${time} ${event.type || "event"}${lane}${task}`;
  });
}
