import { readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", ".loop", ".agent-loop", ".repo-git", "node_modules"]);

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collect(fullPath));
    if (entry.isFile() && entry.name.endsWith(".mjs")) files.push(fullPath);
  }
  return files;
}

for (const file of await collect(root)) {
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, ["--check", file], { stdio: "inherit" });
    child.on("exit", (value) => resolve(value ?? 1));
    child.on("error", () => resolve(1));
  });
  if (code !== 0) process.exit(code);
}
