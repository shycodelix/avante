import test from "node:test";
import assert from "node:assert/strict";

import {
  applyJobCommand,
  jobCommand,
  jobsFrom,
} from "../packages/avante-engine-sdk/src/ai-cli.js";

const add = (schedule, prompt) => jobCommand(`/jobs add ${schedule} ${prompt}`);
const rm = (id) => jobCommand(`/jobs rm ${id}`);
const pause = (id) => jobCommand(`/jobs pause ${id}`);
const resume = (id) => jobCommand(`/jobs resume ${id}`);
const ids = (schedule) => schedule.jobs.map((job) => job.id);
const unique = (list) => new Set(list).size === list.length;
const smallestUnused = (schedule) => {
  const used = new Set(schedule.jobs.map((job) => job.id));
  let n = 1;
  while (used.has(String(n))) n += 1;
  return String(n);
};

test("R-525 removing a job never makes the next /jobs add reuse an existing id", () => {
  let schedule = { jobs: [] };
  for (let i = 0; i < 3; i += 1) schedule = applyJobCommand(schedule, add(i === 0 ? "0 8 * * *" : "15 6 * * *", `job ${i + 1}`)).schedule;
  assert.deepEqual(ids(schedule), ["1", "2", "3"]);
  const removed = applyJobCommand(schedule, rm("2"));
  assert.deepEqual(ids(removed.schedule), ["1", "3"]);
  const added = applyJobCommand(removed.schedule, add("0 9 * * *", "new middle job"));
  assert.equal(unique(ids(added.schedule)), true, "no duplicate id after removing the middle job");
  assert.equal(added.schedule.jobs.find((job) => job.prompt === "new middle job").id, "2");
  assert.match(added.reply, /^job 2 set:/);
  assert.equal(added.schedule.jobs.filter((job) => job.id === "3").length, 1, "job 3 is not duplicated");

  const removedFirst = applyJobCommand(schedule, rm("1"));
  const readded = applyJobCommand(removedFirst.schedule, add("0 10 * * *", "first again"));
  assert.equal(unique(ids(readded.schedule)), true);
  assert.equal(readded.schedule.jobs.find((job) => job.prompt === "first again").id, "1");
});

test("R-525 property: seeded add/remove/pause/resume commands keep ids unique and fill the smallest gap", () => {
  let seed = 525;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  let schedule = { jobs: [] };
  for (let step = 0; step < 200; step += 1) {
    const before = schedule;
    const currentIds = ids(before);
    const roll = random();
    let command;
    let kind = "add";
    if (!currentIds.length || roll < 0.45) {
      command = add("0 8 * * *", `job at step ${step}`);
    } else if (roll < 0.7) {
      const id = currentIds[Math.floor(random() * currentIds.length)];
      command = rm(id);
      kind = "rm";
    } else if (roll < 0.85) {
      command = pause(currentIds[Math.floor(random() * currentIds.length)]);
      kind = "pause";
    } else {
      command = resume(currentIds[Math.floor(random() * currentIds.length)]);
      kind = "resume";
    }
    const expectedNewId = kind === "add" ? smallestUnused(before) : null;
    const out = applyJobCommand(before, command);
    schedule = out.schedule;
    assert.deepEqual(before.jobs, before.jobs.map((job) => ({ ...job })), "input jobs are unchanged");
    assert.equal(ids(schedule).length, schedule.jobs.length);
    assert.equal(unique(ids(schedule)), true, `step ${step} kept every job id unique: ${ids(schedule).join(",")}`);
    for (const job of schedule.jobs) {
      assert.match(job.id, /^[1-9][0-9]*$/, "every id is a positive integer string");
      assert.equal(typeof job.cron, "string");
      assert.equal(typeof job.prompt, "string");
      assert.equal(typeof job.paused, "boolean");
      assert.equal(typeof job.lastRun, "string");
    }
    if (kind === "add") {
      const addedJob = schedule.jobs[schedule.jobs.length - 1];
      assert.equal(addedJob.id, expectedNewId, `step ${step} add picks the first unused positive id`);
      assert.match(out.reply, new RegExp(`^job ${expectedNewId} set:`));
    }
    if (kind === "rm") {
      assert.equal(schedule.jobs.length, before.jobs.length - 1, "remove drops exactly one job");
    }
    if (kind === "pause" || kind === "resume") {
      assert.equal(schedule.jobs.length, before.jobs.length, "pause/resume keeps the job count");
      assert.equal(ids(schedule).join(","), currentIds.join(","), "pause/resume keeps order");
    }
  }
});

test("R-525 non-sequential saved ids still get the first unused positive id", () => {
  const loaded = {
    jobs: jobsFrom({
      jobs: [
        { id: "10", cron: "0 8 * * *", prompt: "ten", paused: false, lastRun: "" },
        { id: "2", cron: "0 9 * * *", prompt: "two", paused: true, lastRun: "2026-12-26T00:00:00.000Z" },
      ],
    }),
  };
  const out = applyJobCommand(loaded, add("0 10 * * *", "new one"));
  assert.deepEqual(ids(out.schedule), ["10", "2", "1"]);
  assert.match(out.reply, /^job 1 set:/);
  const listed = applyJobCommand(out.schedule, jobCommand("/jobs"));
  assert.equal(listed.reply.split("\n").length, 3);
  assert.match(listed.reply, /^1 0 10 \* \* \* — new one$/m);
  assert.match(listed.reply, /^2 \(paused\) 0 9 \* \* \* — two$/m);
});
