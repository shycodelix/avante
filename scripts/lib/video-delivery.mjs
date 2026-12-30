/* ---------------------------------------------------------------------------
   Handing finished files over.

   A file is copied beside its destination, read back, flushed, and only then
   given its real name, so nobody ever sees half a video. The hidden copy stays
   until the job is saved as finished, and carries the exact name it was given:
   `.deliver-<delivery>~<number>~<name>`. A later process can therefore take
   back that file and no other. A file somebody has renamed is theirs.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { closeSync, constants, copyFileSync, existsSync, fsyncSync, linkSync, mkdirSync, openSync, readdirSync, readSync, renameSync, rmSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";

const NO_LINKS = new Set(["EPERM", "ENOTSUP", "EOPNOTSUPP", "ENOSYS", "EINVAL", "EISDIR", "UNKNOWN"]);

function digest(path, flush = false) {
  const file = openSync(path, flush ? "r+" : "r"), hash = createHash("sha256"), block = Buffer.allocUnsafe(1 << 20);
  try {
    for (let read; (read = readSync(file, block, 0, block.length, null)) > 0;) hash.update(block.subarray(0, read));
    if (flush) fsyncSync(file);
  } finally { closeSync(file); }
  return hash.digest("hex");
}

/** Windows refuses to remove a file somebody has open. False means it is still there. */
function removed(path, remove) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try { remove(path, { force: true }); return true; }
    catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); }
  }
  return false;
}

export function createDelivery(folder, { copy = copyFileSync, link = linkSync, remove = rmSync } = {}) {
  const hidden = (id, number, name = "") => join(folder, `.deliver-${id}~${number}~${name}`);
  const parts = (id = "") => (existsSync(folder) ? readdirSync(folder) : [])
    .map((file) => [file, /^\.deliver-([^~]+)~(\d+s?)~(.*)$/.exec(file)])
    .filter(([, found]) => found && (!id || found[1] === id))
    .map(([file, [, owner, number, name]]) => ({ path: join(folder, file), id: owner, number, name }));
  const delivery = {
    /** Every delivery that still has hidden copies here. */
    ids: () => [...new Set(parts().map(({ id }) => id))],
    /** Put one finished file in the folder under the first free name. */
    write({ id, jobId, name, from }) {
      mkdirSync(folder, { recursive: true });
      const number = parts(id).filter((part) => !part.number.endsWith("s")).length;
      let part = hidden(id, number);
      copy(from, part, constants.COPYFILE_EXCL);
      if (digest(part, true) !== digest(from)) throw new Error(`${basename(name)} did not copy correctly`);
      // Job numbers start again if the job list is ever cleared. A finished
      // video from before that is somebody's work, so it is never replaced.
      const wanted = `${jobId}-${basename(name)}`, extension = extname(wanted);
      for (let copyNumber = 1; copyNumber < 1000; copyNumber += 1) {
        const chosen = copyNumber === 1 ? wanted : `${wanted.slice(0, wanted.length - extension.length)} (${copyNumber})${extension}`;
        const destination = join(folder, chosen);
        if (existsSync(destination)) continue;
        // The name goes on the hidden copy first, so a crash after this line can be undone.
        renameSync(part, hidden(id, number, chosen));
        part = hidden(id, number, chosen);
        try { link(part, destination); return destination; }
        catch (error) {
          if (error?.code === "EEXIST" || existsSync(destination)) continue;
          if (!NO_LINKS.has(error?.code)) throw error;
        }
        // Some memory cards have no second names. Reserve the name with an empty
        // file, then swap a complete copy into it.
        const spare = hidden(id, `${number}s`);
        rmSync(spare, { force: true });
        copy(part, spare, constants.COPYFILE_EXCL);
        if (digest(spare, true) !== digest(part)) throw new Error(`${basename(name)} did not copy correctly`);
        try { closeSync(openSync(destination, "wx")); }
        catch (error) { if (error?.code === "EEXIST") continue; throw error; }
        renameSync(spare, destination);
        return destination;
      }
      throw new Error(`the output folder already has too many files named ${wanted}`);
    },
    /** The files are somebody's now: forget the hidden copies. */
    settle(id) { for (const part of parts(id)) removed(part.path, remove); },
    /**
     * This delivery did not happen: remove what it made and nothing else.
     * `kept` were renamed or moved by somebody; `stuck` are open in another program.
     * With `explain`, the hidden copy that shows a file was kept stays for `sweep`,
     * so dying before the answer is saved does not change the answer.
     */
    takeBack(id, { explain = false } = {}) {
      const kept = [], stuck = [];
      for (const part of parts(id)) {
        const mine = statSync(part.path, { bigint: true }), target = part.name && join(folder, part.name);
        const there = target && existsSync(target) ? statSync(target, { bigint: true }) : null;
        const same = there?.isFile() && (mine.nlink > 1n ? there.dev === mine.dev && there.ino === mine.ino
          : there.size === 0n || (there.size === mine.size && digest(target) === digest(part.path)));
        if (same && !removed(target, remove)) { stuck.push(part.name); continue; }
        if (!same && mine.nlink > 1n) {
          kept.push(readdirSync(folder).find((name) => { const file = statSync(join(folder, name), { bigint: true }); return join(folder, name) !== part.path && file.dev === mine.dev && file.ino === mine.ino; }) ?? part.name);
          if (explain) continue;
        }
        removed(part.path, remove);
      }
      return { kept, stuck };
    },
    /** Clear what earlier processes left, once the job list says how they ended. */
    sweep(jobs, delivered = () => null) {
      for (const id of delivery.ids()) {
        const job = jobs.find((entry) => entry.delivery === id);
        if (!job || job.status === "done" || delivered(id)) delivery.settle(id);
        else if (job.status !== "running") delivery.takeBack(id);
      }
    },
  };
  return delivery;
}
