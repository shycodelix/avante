/* Shared datasource gate used by check-avante.mjs (normal full check) and the
   standalone check-datasources.mjs CLI (focused mode). It verifies the three
   data packages exist, their exported contracts import cleanly, and the normal
   gate executes this validator instead of checking for a filename string. */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PACKAGES = ["datasource", "feed", "esports"];

function stripComments(source) {
  return String(source || "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

async function importPackage(name, file, problems) {
  try {
    return await import(pathToFileURL(file).href);
  } catch (error) {
    problems.push(`${name}: import failed: ${error.message}`);
    return null;
  }
}

export async function validateDatasources(root = process.cwd()) {
  const problems = [];
  const present = new Set();
  for (const name of PACKAGES) {
    const dir = path.join(root, "packages", name);
    if (!existsSync(path.join(dir, "index.js"))) {
      problems.push(`${name}: index.js missing`);
      continue;
    }
    present.add(name);
    if (!existsSync(path.join(dir, "package.json"))) problems.push(`${name}: package.json missing`);
  }

  if (present.has("datasource")) {
    const ds = await importPackage("datasource", path.join(root, "packages/datasource/index.js"), problems);
    if (ds && typeof ds.hasRenderableRows !== "function") problems.push("datasource: hasRenderableRows missing");
  }
  if (present.has("feed")) {
    const feed = await importPackage("feed", path.join(root, "packages/feed/index.js"), problems);
    if (feed) for (const name of ["parseFeed", "dedupeFeed", "classifyFeedItem"]) {
      if (typeof feed[name] !== "function") problems.push(`feed: ${name} missing`);
    }
  }
  if (present.has("esports")) {
    const esports = await importPackage("esports", path.join(root, "packages/esports/index.js"), problems);
    if (esports) for (const name of ["normaliseMatch", "resolveConflict", "teamCode"]) {
      if (typeof esports[name] !== "function") problems.push(`esports: ${name} missing`);
    }
  }

  const checkPath = path.join(root, "scripts/check-avante.mjs");
  if (!existsSync(checkPath)) {
    problems.push("scripts/check-avante.mjs is missing");
  } else {
    const code = stripComments(readFileSync(checkPath, "utf8"));
    const imports = /import\s*\{[^}]*\bvalidateDatasources\b[^}]*\}\s*from\s*["'][^"']*datasource-gate\.mjs["']/.test(code);
    const calls = /\bawait\s+validateDatasources\s*\(/.test(code);
    if (!imports || !calls) problems.push("check-avante.mjs does not call validateDatasources from datasource-gate.mjs");
  }
  return { problems };
}

export { PACKAGES };
