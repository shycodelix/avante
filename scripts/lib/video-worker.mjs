/* ---------------------------------------------------------------------------
   One video worker per home folder.

   Every command is its own process, and two of them used to pick the same job
   number, share a work folder and overwrite each other's job list. A command
   that renders or changes saved edits now holds `worker.lock` while it runs and
   the next one waits. Nothing keeps running in the background.
   --------------------------------------------------------------------------- */

import { randomUUID } from "node:crypto";
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";

const HEARTBEAT_MS = 2000;
// Hashing a very large video blocks the heartbeat for minutes, so a live process
// keeps its lock. The limit only matters when Windows has reused a dead one's id.
const FORGOTTEN_MS = 15 * 60 * 1000;
const BUSY = new Set(["EPERM", "EBUSY", "EACCES"]);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const lockPath = (home) => join(home, "worker.lock");
const stopPath = (home, jobId) => join(home, `stop-${String(jobId).replace(/[^\w-]/g, "")}`);

/** Swap a finished file into place. Windows refuses while somebody reads it. */
export function replaceFile(temporary, path) {
  const file = openSync(temporary, "r+");
  try { fsyncSync(file); } finally { closeSync(file); }
  for (let attempt = 0; ; attempt += 1) {
    try { renameSync(temporary, path); return; }
    catch (error) {
      if (!BUSY.has(error?.code) || attempt >= 40) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
}

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (error) { return error?.code === "EPERM"; }
}

/** The worker now holding this folder, or null. A dead one does not count. */
export function currentWorker(home) {
  try {
    const holder = JSON.parse(readFileSync(lockPath(home), "utf8"));
    return Number.isInteger(holder.pid) && alive(holder.pid) && Date.now() - statSync(lockPath(home)).mtimeMs < FORGOTTEN_MS ? holder : null;
  } catch (error) {
    // Half-written means somebody is taking it this instant.
    if (error instanceof SyntaxError || BUSY.has(error?.code)) { try { return Date.now() - statSync(lockPath(home)).mtimeMs < 5000 ? { pid: 0, id: "" } : null; } catch { return null; } }
    return null;
  }
}

function create(path, text) {
  try { const file = openSync(path, "wx", 0o600); try { writeSync(file, text); } finally { closeSync(file); } return true; }
  catch (error) { if (error?.code === "EEXIST" || BUSY.has(error?.code)) return false; throw error; }
}

/** Remove a dead worker's lock. The guard stops two waiters both doing it. */
function clearDead(home) {
  const guard = `${lockPath(home)}.clearing`;
  if (!create(guard, "")) {
    try { if (Date.now() - statSync(guard).mtimeMs > 2000) rmSync(guard, { force: true }); } catch { /* the other waiter finished */ }
    return;
  }
  try { if (existsSync(lockPath(home)) && !currentWorker(home)) rmSync(lockPath(home), { force: true }); }
  catch (error) { if (!BUSY.has(error?.code)) throw error; }
  finally { rmSync(guard, { force: true }); }
}

/** Wait for the folder, then hold it until `release()`. */
export async function takeWorker(home, { waitMs = 60 * 60 * 1000, onWait = null } = {}) {
  mkdirSync(home, { recursive: true });
  const id = randomUUID(), path = lockPath(home), giveUp = Date.now() + waitMs;
  for (let told = false; !create(path, JSON.stringify({ pid: process.pid, id })); ) {
    if (!currentWorker(home)) clearDead(home);
    else if (!told) { told = true; onWait?.(); }
    if (Date.now() > giveUp) throw new Error("another video job is still running; try again when it is done, or cancel it");
    await pause(100);
  }
  const beat = setInterval(() => { try { utimesSync(path, new Date(), new Date()); } catch { /* the next beat will do */ } }, HEARTBEAT_MS);
  beat.unref();
  return {
    release() {
      clearInterval(beat);
      try { if (JSON.parse(readFileSync(path, "utf8")).id === id) rmSync(path, { force: true }); } catch { /* already gone */ }
    },
  };
}

export const INTERRUPTED = "interrupted: Ava closed before this finished. Nothing was delivered and the video is unchanged";

/**
 * Call while holding the folder: with no other worker alive, a job still marked
 * running belongs to one that died. It is closed honestly, never re-run unasked.
 * Save the result before clearing anything up, so dying here changes nothing.
 */
export function closeInterrupted(jobs, { home, now = () => Date.now(), delivered = () => null, takeBack = () => null }) {
  const closed = [], finished = [];
  const next = jobs.map((job) => {
    if (job.status !== "running") return job;
    // Its files were handed over and that was written down; only the word "done" is missing.
    const handed = delivered(job.delivery, job);
    clearStop(home, job.id);
    if (handed) {
      finished.push(job.id);
      const note = `${handed.edit ? `${handed.edit}; ` : ""}Ava closed just after delivering this`;
      return { ...job, status: "done", progress: 100, statusLine: "done", outputs: handed.files, output: handed.files[0]?.path ?? "", finishedAt: now(), note, logs: [...(job.logs ?? []), `job ${job.id} done: found delivered after a restart`] };
    }
    closed.push(job.id);
    const { kept = [], stuck = [] } = (job.delivery && takeBack(job.delivery, { explain: true })) || {};
    const what = [
      kept.length ? `You had already renamed or moved ${kept.join(", ")}, so it was left alone, but it does not count as an edit` : "",
      stuck.length ? `${stuck.join(", ")} is open in another program; it does not count as an edit and is removed once it is closed` : "",
    ].filter(Boolean).join(". ");
    const error = `${what ? `interrupted: Ava closed before this finished. ${what}` : INTERRUPTED}; say "retry ${job.id}" to run it again`;
    return { ...job, status: "failed", error, finishedAt: now(), logs: [...(job.logs ?? []), `job ${job.id} failed: ${error}`] };
  });
  return { jobs: next, closed, finished };
}

/** What the person asked for, without what preparing it had worked out. */
export function requestAgain(job) {
  const { sourceInfo, editId, base, selected, render, label, cutPlan, ...request } = job.request ?? {};
  return { ...request, ...(label === "approved plan" ? { cutPlan } : {}) };
}

/* Another window asks a running job to stop by leaving a note beside the list. */
export function askToStop(home, jobId) { writeFileSync(stopPath(home, jobId), ""); }
export function stopAsked(home, jobId) { return existsSync(stopPath(home, jobId)); }
export function clearStop(home, jobId) { try { rmSync(stopPath(home, jobId), { force: true }); } catch { /* it only stops this id */ } }
