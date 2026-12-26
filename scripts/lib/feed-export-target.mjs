/* Node-only write boundary. Protect named Ava state, not an OS sandbox.
   Stable filesystem checks include relocated protected directory roots and
   known file referents; they do not recursively follow arbitrary symlink graphs. */
import { closeSync, constants, fstatSync, ftruncateSync, lstatSync, openSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from "node:path";

const PRIVATE_DIRS = [
  "memory", "plans", ".internal", ".git",
  // These live subroots can be relocated independently of their parent.
  "memory/threads", "memory/sources", "memory/workspots", "memory/handoffs", "memory/reports",
  ".internal/TASKS", ".internal/ORDERS", ".internal/RECEIPTS",
];
const PRIVATE_FILES = [
  "docs/andrew-rules.md", "status.json", "avante.manifest.json", "package.json", "package-lock.json", ".env",
  // Known live files may themselves be relocated by symlinks. A write directly
  // to a referent must not corrupt the active journal or schedule.
  "memory/auth.jsonl", "memory/watchers.jsonl", "memory/knowledge-index.json", "memory/chats.jsonl",
  "memory/feeds.jsonl", "memory/facts.jsonl", "memory/shops.jsonl", "memory/self-improve.jsonl",
  "memory/improve-queue.jsonl", "memory/lessons.jsonl", "memory/reminders.jsonl", "memory/projects.jsonl",
  "memory/settings.json", "memory/andy.md", "memory/rules.md", "memory/decisions.md", "memory/lessons.md",
  "plans/jobs.json", "plans/orders.json", "plans/nightly-queue.md",
  ".internal/SCHEDULE.json", ".internal/SYNC_LEDGER.md", ".internal/BUDGET.md", ".internal/AGENT_MEMORY.md",
];

function inspect(path) {
  try { return lstatSync(path, { bigint: true }); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
}

// Resolve the deepest existing ancestor, even for an absent protected path.
// ENOENT from lstat is the only absence signal; an unresolved existing link,
// inaccessible path, or non-directory ancestor fails closed.
function canonical(path) {
  if (inspect(path)) return realpathSync.native(path);
  const parent = dirname(path);
  if (parent === path) throw new Error("cannot resolve export protection path");
  return join(canonical(parent), basename(path));
}

function comparable(path) {
  // Conservative matching on platforms commonly using case-insensitive paths.
  // Windows also folds ordinary trailing-dot/space aliases for comparison only.
  if (process.platform === "win32") return path.split(sep).map(part => part.replace(/[. ]+$/, "").toLowerCase()).join(sep);
  if (process.platform === "darwin") return path.toLowerCase();
  return path;
}

const relativeTo = (parent, path) => relative(comparable(parent), comparable(path));
function within(path, parent) {
  const rel = relativeTo(parent, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}
const samePath = (a, b) => relativeTo(a, b) === "";
const isEnv = name => {
  const value = comparable(name);
  return value === ".env" || value.startsWith(".env.");
};

function spellings(path) {
  // Keep the original name, the name through a canonical parent (including
  // absent files), and the existing referent for a relocated protected link.
  return new Set([path, join(canonical(dirname(path)), basename(path)), canonical(path)]);
}

function rejectProtected(targets, roots) {
  for (const root of roots) {
    const rootNames = new Set([root, canonical(root)]);
    for (const rootName of rootNames) {
      if (targets.some(path => {
        const rel = relativeTo(rootName, path);
        return !rel.includes(sep) && isEnv(rel);
      })) throw new Error("protected feed export destination");
    }
    // Only inspect root filenames, never file contents or recursive state.
    const envNames = inspect(root) ? readdirSync(root).filter(isEnv) : [];
    for (const name of PRIVATE_DIRS) {
      const aliases = spellings(join(root, name));
      if (targets.some(path => [...aliases].some(alias => within(path, alias)))) throw new Error("protected feed export destination");
    }
    for (const name of new Set([...PRIVATE_FILES, ...envNames])) {
      const aliases = spellings(join(root, name));
      if (targets.some(path => [...aliases].some(alias => samePath(path, alias)))) throw new Error("protected feed export destination");
    }
  }
}

function safeRegular(st) {
  return st?.isFile() && st.nlink === 1n;
}
const sameFile = (a, b) => safeRegular(a) && safeRegular(b) && a.dev === b.dev && a.ino === b.ino;

/** Preserve ordinary wx semantics and verify any forced existing file before truncation. */
export function writeFeedExport(output, content, { root, defaultRoot, force }) {
  const target = resolve(output); // same CWD-relative semantics as the existing CLI
  // Windows drive letters live in the root; a colon in a remaining component
  // can address an alternate stream, not an ordinary dedicated export file.
  if (process.platform === "win32" && target.slice(parse(target).root.length).includes(":")) {
    throw new Error("unsafe feed export target: alternate data streams are not allowed");
  }
  const existing = inspect(target);
  if (existing && !safeRegular(existing)) throw new Error("unsafe feed export target: need a regular file with one link, not a symlink");
  const parent = realpathSync.native(dirname(target)); // no implicit directory creation
  const targets = [target, join(parent, basename(target))];
  if (existing) targets.push(realpathSync.native(target));
  rejectProtected(targets, new Set([resolve(root), resolve(defaultRoot)]));

  // New targets are always exclusive, even when force was supplied. Existing
  // ordinary no-force exports retain the original EEXIST refusal.
  if (!existing || !force) {
    writeFileSync(target, content, { encoding: "utf8", flag: "wx" });
    return;
  }
  // Never open with O_TRUNC. Confirm the opened file is the same single-linked
  // regular file we inspected, then truncate/write via its descriptor.
  const fd = openSync(target, constants.O_WRONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    if (!sameFile(existing, fstatSync(fd, { bigint: true })) || !sameFile(existing, inspect(target))) {
      throw new Error("unsafe feed export target: file changed before write");
    }
    ftruncateSync(fd, 0);
    writeFileSync(fd, content, { encoding: "utf8" });
  } finally { closeSync(fd); }
}
