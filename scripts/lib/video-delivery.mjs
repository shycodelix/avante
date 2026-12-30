/* ---------------------------------------------------------------------------
   Handing finished files over.

   A file is copied beside its destination, read back, flushed, and only then
   given its real name, so nobody ever sees half a video. The hidden copy stays
   until the edit is recorded: it is the same file under a second name, which is
   how a later process can tell a file this delivery made from one that merely
   looks the same, and take back only its own.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { closeSync, constants, copyFileSync, existsSync, fsyncSync, linkSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync } from "node:fs";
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

export function createDelivery(folder, { copy = copyFileSync } = {}) {
  const partsOf = (id) => id && existsSync(folder) ? readdirSync(folder).filter((name) => name.startsWith(`.deliver-${id}-`)).map((name) => join(folder, name)) : [];
  return {
    /** Put one finished file in the folder under the first free name. */
    write({ id, jobId, name, from }) {
      mkdirSync(folder, { recursive: true });
      const part = join(folder, `.deliver-${id}-${partsOf(id).length}`);
      copy(from, part, constants.COPYFILE_EXCL);
      if (digest(part, true) !== digest(from)) throw new Error(`${basename(name)} did not copy correctly`);
      // Job numbers start again if the job list is ever cleared. A finished
      // video from before that is somebody's work, so it is never replaced.
      const wanted = `${jobId}-${basename(name)}`, extension = extname(wanted);
      for (let copyNumber = 1; copyNumber < 1000; copyNumber += 1) {
        const destination = join(folder, copyNumber === 1 ? wanted : `${wanted.slice(0, wanted.length - extension.length)} (${copyNumber})${extension}`);
        try { linkSync(part, destination); return destination; }
        catch (error) {
          if (error?.code === "EEXIST" || existsSync(destination)) continue;
          if (!NO_LINKS.has(error?.code)) throw error;
          // Some memory cards have no second names. The copy is still never over another file.
          copyFileSync(part, destination, constants.COPYFILE_EXCL);
          return destination;
        }
      }
      throw new Error(`the output folder already has too many files named ${wanted}`);
    },
    /** The files are somebody's now: forget the hidden copies. */
    settle(id) { for (const part of partsOf(id)) rmSync(part, { force: true, maxRetries: 10, retryDelay: 50 }); },
    /** This delivery did not happen: remove what it made and nothing else. */
    takeBack(id) {
      const parts = partsOf(id), made = parts.map((part) => statSync(part, { bigint: true }));
      if (made.some(({ nlink }) => nlink > 1n)) {
        for (const name of readdirSync(folder)) {
          const path = join(folder, name), file = statSync(path, { bigint: true });
          if (file.isFile() && !parts.includes(path) && made.some(({ dev, ino }) => dev === file.dev && ino === file.ino)) rmSync(path, { force: true, maxRetries: 10, retryDelay: 50 });
        }
      }
      this.settle(id);
    },
  };
}
