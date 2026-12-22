import { mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export function statePaths(root, loopName) {
  const base = path.join(root, ".agent-loop");
  return {
    base,
    control: path.join(base, "control", `${loopName}.json`),
    lock: path.join(base, "locks", `${loopName}.lock`),
    runs: path.join(base, "runs", loopName)
  };
}

export async function ensureControl(root, loopName, config, now = new Date()) {
  const paths = statePaths(root, loopName);
  await mkdir(paths.runs, { recursive: true });
  try {
    return JSON.parse(await readFile(paths.control, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const startsInFixMode = config.initialLevel === "L2";
  const control = {
    loop: loopName,
    level: startsInFixMode ? "L2" : "L1",
    reportOnlySince: now.toISOString(),
    reportOnlyDays: config.reportOnlyDays,
    promotedAt: startsInFixMode ? now.toISOString() : null,
    approvedBy: startsInFixMode ? "project-config" : null
  };
  await writeJsonAtomic(paths.control, control);
  return control;
}

export async function promote(root, loopName, config, approvedBy, now = new Date()) {
  const control = await ensureControl(root, loopName, config, now);
  if (control.level === "L2") return control;
  const requiredMs = control.reportOnlyDays * 24 * 60 * 60 * 1_000;
  const elapsed = now.getTime() - new Date(control.reportOnlySince).getTime();
  if (elapsed < requiredMs) {
    const remainingHours = Math.ceil((requiredMs - elapsed) / 3_600_000);
    throw new Error(`'${loopName}' must remain in L1 for ${control.reportOnlyDays} day(s); ${remainingHours} hour(s) remain`);
  }
  if (!approvedBy?.trim()) throw new Error("--approved-by is required");
  const next = {
    ...control,
    level: "L2",
    promotedAt: now.toISOString(),
    approvedBy: approvedBy.trim()
  };
  await writeJsonAtomic(statePaths(root, loopName).control, next);
  return next;
}

export async function acquireLock(root, loopName, staleLockMs) {
  const paths = statePaths(root, loopName);
  await mkdir(path.dirname(paths.lock), { recursive: true });
  try {
    const handle = await open(paths.lock, "wx");
    await handle.writeFile(JSON.stringify({ pid: process.pid, createdAt: new Date().toISOString() }));
    await handle.close();
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const details = await stat(paths.lock);
    if (Date.now() - details.mtimeMs <= staleLockMs) throw new Error(`another '${loopName}' run holds the lock`);
    await rm(paths.lock, { force: true });
    return acquireLock(root, loopName, staleLockMs);
  }
  return async () => rm(paths.lock, { force: true });
}

export async function createRunDirectory(root, loopName, runId) {
  const directory = path.join(statePaths(root, loopName).runs, runId);
  await mkdir(directory, { recursive: true });
  return directory;
}

export async function writeJsonAtomic(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temporary, file);
}

export async function writeRunArtifacts(directory, state, report, patch = null) {
  await writeJsonAtomic(path.join(directory, "run.json"), state);
  await writeFile(path.join(directory, "report.md"), `${report.trim()}\n`, "utf8");
  if (patch) await writeFile(path.join(directory, "change.patch"), patch, "utf8");
}
