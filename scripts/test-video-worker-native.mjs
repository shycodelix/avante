/* R-669. The video worker as people run it: separate processes, real renders, a real
   kill. Needs the locked vendored Clipfarm build and FFmpeg. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { currentWorker, takeWorker } from "./lib/video-worker.mjs";

const clipfarm = process.env.R667_CLIPFARM_BIN ? resolve(process.env.R667_CLIPFARM_BIN) : "";
assert.ok(clipfarm && existsSync(clipfarm), "set R667_CLIPFARM_BIN to the locked vendored Clipfarm build");
const script = join(dirname(fileURLToPath(import.meta.url)), "ava-video.mjs");
const root = realpathSync(mkdtempSync(join(tmpdir(), "video-worker-")));
const footage = join(root, "footage.mp4");
execFileSync(process.env.CLIPFARM_FFMPEG || "ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=1280x720:r=30:d=40", "-f", "lavfi", "-i", "sine=d=40", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", footage]);
test.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }));

let homes = 0;
const newHome = () => join(root, `home-${homes += 1}`);
function ava(home, ...args) {
  const child = spawn(process.execPath, [script, ...args], { env: { ...process.env, AVANTE_VIDEO_HOME: home, CLIPFARM_BIN: clipfarm }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (chunk) => { out += chunk; });
  child.stderr.on("data", (chunk) => { out += chunk; });
  return { child, done: new Promise((finish) => child.on("close", (code) => finish({ code, out }))) };
}
const jobs = (home) => { try { return JSON.parse(readFileSync(join(home, "jobs.json"), "utf8")).jobs; } catch { return []; } };
async function rendering(home) {
  for (let turn = 0; turn < 400; turn += 1) {
    const job = jobs(home).at(-1);
    if (job?.status === "running" && job.progress >= 15) return job;
    await new Promise((next) => setTimeout(next, 25));
  }
  throw new Error("the job never started rendering");
}
const LONG = ["say", "cut 0:01 to 0:39 in high quality and clean up the audio", "--attach", footage];

test("three commands at once take turns and none loses its work", { timeout: 90000 }, async () => {
  const home = newHome();
  const results = await Promise.all([1, 2, 3].map((n) => ava(home, "say", `cut 0:0${n} to 0:0${n + 3}`, "--attach", footage).done));
  assert.deepEqual(results.map(({ code }) => code), [0, 0, 0], results.map(({ out }) => out).join("\n"));
  assert.deepEqual(jobs(home).map(({ id, status }) => [id, status]), [["vid-1", "done"], ["vid-2", "done"], ["vid-3", "done"]]);
  assert.equal(new Set(jobs(home).map(({ request }) => request.direction.said)).size, 3);
  assert.equal(JSON.parse(readFileSync(join(home, "edits.json"), "utf8")).edits.length, 3);
  assert.equal(readdirSync(join(home, "out")).length, 3);
  assert.equal(existsSync(join(home, "worker.lock")), false);
});

test("a killed job is closed honestly and only runs again when asked", { timeout: 90000 }, async () => {
  const home = newHome(), run = ava(home, ...LONG);
  await rendering(home);
  run.child.kill("SIGKILL");
  await run.done;
  assert.equal(jobs(home)[0].status, "running", "the crash left the list out of date");
  const status = await ava(home, "status").done;
  assert.match(status.out, /vid-1 · failed/);
  assert.match(jobs(home)[0].error, /interrupted: .*Nothing was delivered/);
  assert.equal(existsSync(join(home, "out")), false);
  assert.equal(jobs(home).length, 1, "nothing was started again on its own");
  const again = await ava(home, "retry").done;
  assert.equal(again.code, 0, again.out);
  assert.deepEqual(jobs(home).map(({ status: now }) => now), ["failed", "done"]);
  assert.equal(jobs(home)[1].receipt.files[0].frames, 1140);
  assert.equal((await ava(home, "retry", "vid-2").done).code, 2, "a finished job is not rendered twice");
});

test("a job can be cancelled from another window", { timeout: 90000 }, async () => {
  const home = newHome(), run = ava(home, ...LONG);
  await rendering(home);
  assert.match((await ava(home, "status").done).out, /vid-1 · running/, "looking does not wait or disturb it");
  const cancel = await ava(home, "cancel").done;
  assert.match(cancel.out, /vid-1 is cancelled/);
  assert.equal(cancel.code, 0);
  assert.notEqual((await run.done).code, 0);
  assert.equal(jobs(home)[0].status, "cancelled");
  assert.equal(existsSync(join(home, "out")), false);
  assert.equal(existsSync(join(home, "edits.json")), false, "a cancelled edit is not a version");
  assert.deepEqual(readdirSync(home).filter((name) => /^stop-|lock/.test(name)), []);
});

test("Ctrl+C stops the render cleanly", { timeout: 90000, skip: process.platform === "win32" ? "Windows cannot send an interrupt to another process" : false }, async () => {
  const home = newHome(), run = ava(home, ...LONG);
  await rendering(home);
  run.child.kill("SIGINT");
  assert.notEqual((await run.done).code, 0);
  assert.equal(jobs(home)[0].status, "cancelled");
  assert.deepEqual(readdirSync(join(home, "work")), []);
  assert.equal(existsSync(join(home, "worker.lock")), false);
});

test("a dead worker's lock is cleared and a live one's is not", { timeout: 30000 }, async () => {
  const home = newHome();
  mkdirSync(home);
  const gone = spawn(process.execPath, ["-e", ""]);
  await new Promise((finish) => gone.on("close", finish));
  writeFileSync(join(home, "worker.lock"), JSON.stringify({ pid: gone.pid, id: "old" }));
  assert.equal(currentWorker(home), null);
  // Many waiters find the same dead lock; exactly one at a time gets in.
  let inside = 0, most = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    const worker = await takeWorker(home);
    most = Math.max(most, inside += 1);
    await new Promise((next) => setTimeout(next, 20));
    inside -= 1;
    worker.release();
  }));
  assert.equal(most, 1);
  const held = await takeWorker(home);
  await assert.rejects(takeWorker(home, { waitMs: 300 }), /still running/);
  utimesSync(join(home, "worker.lock"), new Date(0), new Date(0));
  assert.equal(currentWorker(home), null, "a lock nobody has touched for a quarter of an hour is forgotten");
  held.release();
  assert.equal(existsSync(join(home, "worker.lock")), false);
});
