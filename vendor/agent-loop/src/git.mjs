import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { runProcess } from "./process.mjs";

async function git(root, args, limits, processRunner = runProcess) {
  return processRunner("git", args, {
    cwd: root,
    timeoutMs: Math.min(limits.maxRunMs, 120_000),
    maxBytes: limits.maxLogBytes
  });
}

export async function inspectRepository(root, limits, processRunner = runProcess) {
  const inside = await git(root, ["rev-parse", "--is-inside-work-tree"], limits, processRunner);
  if (inside.exitCode !== 0 || inside.stdout.trim() !== "true") {
    return { isGitRepository: false, clean: false, status: "" };
  }
  const status = await git(root, ["status", "--porcelain", "--untracked-files=all"], limits, processRunner);
  return { isGitRepository: true, clean: status.exitCode === 0 && status.stdout.trim() === "", status: status.stdout };
}

export async function createIsolatedWorktree(root, limits, processRunner = runProcess) {
  const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "agent-loop-"));
  const worktree = path.join(temporaryRoot, "worktree");
  const added = await git(root, ["worktree", "add", "--detach", worktree, "HEAD"], limits, processRunner);
  if (added.exitCode !== 0) {
    await rm(temporaryRoot, { recursive: true, force: true });
    throw new Error(`unable to create isolated worktree: ${added.stderr || added.stdout}`);
  }
  let cleaned = false;
  return {
    path: worktree,
    async diff() {
      const intentToAdd = await git(worktree, ["add", "-N", "--", "."], limits, processRunner);
      if (intentToAdd.exitCode !== 0) throw new Error(`unable to inspect new files: ${intentToAdd.stderr}`);
      const result = await git(worktree, ["diff", "--binary", "HEAD", "--"], limits, processRunner);
      if (result.exitCode !== 0) throw new Error(`unable to read worktree diff: ${result.stderr}`);
      return result.stdout;
    },
    async changedFiles() {
      const intentToAdd = await git(worktree, ["add", "-N", "--", "."], limits, processRunner);
      if (intentToAdd.exitCode !== 0) throw new Error(`unable to inspect new files: ${intentToAdd.stderr}`);
      const result = await git(worktree, ["diff", "--name-only", "HEAD", "--"], limits, processRunner);
      if (result.exitCode !== 0) throw new Error(`unable to list changed files: ${result.stderr}`);
      return result.stdout.split("\n").map((file) => file.trim()).filter(Boolean);
    },
    async cleanup() {
      if (cleaned) return;
      cleaned = true;
      await git(root, ["worktree", "remove", "--force", worktree], limits, processRunner);
      await rm(temporaryRoot, { recursive: true, force: true });
    }
  };
}
