/* ---------------------------------------------------------------------------
   consumer-import-gate — Part C.

   A consumer build fails when:
   1. a file reaches past a package's public entry (a raw-internal import:
      `@avante/engine-sdk/src/policy.js`, `packages/.../crates/...`, or a deep
      relative path into another package's src), or
   2. two spellings of one package appear (a duplicated package copy:
      `@shy/avante-engine-sdk` beside `@avante/engine-sdk`).

   The public entries are the `exports` keys of each package.json under
   packages/. This module is pure: callers walk their tree and hand it files.
   --------------------------------------------------------------------------- */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** Package name to its public export keys, read from every package manifest under packages/. */
export function publicEntries(root) {
  const entries = new Map();
  const base = join(root, "packages");
  let dirs = [];
  try { dirs = readdirSync(base); } catch { return entries; }
  for (const dir of dirs) {
    const manifest = join(base, dir, "package.json");
    try {
      const pkg = JSON.parse(readFileSync(manifest, "utf8"));
      const keys = pkg.exports && typeof pkg.exports === "object" ? Object.keys(pkg.exports) : ["."];
      entries.set(pkg.name, new Set(keys.map((key) => (key === "." ? "." : key.replace(/^\.\//, "")))));
    } catch { /* a folder without a manifest is not a package */ }
  }
  return entries;
}

const IMPORT_RE = /(?:from\s+|import\s+|require\s*\(|import\s*\()\s*["']([^"']+)["']/g;

/** Every import specifier in one source file. */
export function importSpecifiers(source) {
  const found = [];
  for (const match of String(source).matchAll(IMPORT_RE)) found.push(match[1]);
  return found;
}

/**
 * One package, two spellings: `@shy/avante-engine-sdk` and
 * `@avante/engine-sdk` name the same package. The canonical key is the
 * longest known package tail the spelling matches by suffix (`engine-sdk`
 * is the tail of `avante-engine-sdk`), so both spellings land in one bucket
 * and a second scope for the same package reads as a duplicate copy.
 */
function canonicalPackage(spec, entries) {
  const scoped = /^@([^/]+)\/(.+)$/.exec(spec);
  const match = scoped || /^([^@/][^/]*)\/(.+)$/.exec(spec);
  if (!match) return null;
  const tail = match[2].split("/")[0];
  const full = scoped ? `@${match[1]}/${tail}` : `${match[1]}/${tail}`;
  const known = [...entries.keys()]
    .map((key) => key.split("/").pop())
    .filter((name) => name === tail || (tail.includes("-") && (name.endsWith(`-${tail}`) || tail.endsWith(`-${name}`))))
    .sort((a, b) => b.length - a.length)[0];
  return known || full;
}

function subpathOf(spec) {
  const bare = spec.replace(/^@[^/]+\//, "");
  const tail = bare.split("/").slice(1).join("/");
  return tail || ".";
}

/**
 * Check files: `[{ file, source }]`.
 * Returns `{ rawInternal, duplicate, problems }` — booleans for the gate,
 * problems for the log. `entries` comes from `publicEntries(root)`.
 */
export function assertConsumerImports(files, { entries = new Map(), root = ".", label = "consumer" } = {}) {
  const problems = [];
  const spellings = new Map(); // canonical tail -> Set of spellings seen
  for (const { file, source } of files) {
    for (const spec of importSpecifiers(source)) {
      // Raw engine internals: anything under crates/ is never a public entry.
      if (/(^|\/)crates\//.test(spec)) {
        problems.push(`${file}: raw-internal import "${spec}" reaches into the Rust crate`);
        continue;
      }
      const scoped = /^(@[^/]+\/[^/]+)(.*)$/.exec(spec);
      if (!scoped) {
        // Relative deep path into a sibling package's src: `../../packages/x/src/y`.
        const deep = /\.\.\/\.\.\/packages\/([^/]+)\/src\/(.+)$/.exec(spec);
        if (deep) {
          const name = [...entries.keys()].find((key) => key.endsWith(`/${deep[1]}`)) || deep[1];
          const allowed = entries.get(name);
          const sub = deep[2].replace(/\.(js|ts|mjs|cjs)$/, "");
          if (allowed && !allowed.has(sub) && sub !== "index") {
            problems.push(`${file}: raw-internal import "${spec}" reaches past ${name}'s public entry`);
          }
        }
        continue;
      }
      const [, name, rest] = scoped;
      const tail = canonicalPackage(spec, entries);
      if (tail) {
        if (!spellings.has(tail)) spellings.set(tail, new Set());
        spellings.get(tail).add(name);
      }
      const allowed = entries.get(name);
      if (!allowed) {
        // Unknown scoped spelling of a known package tail: a deep src/ path
        // past the public entry is still a raw-internal import, whatever the
        // scope says. `@avante/engine-sdk/src/policy.js` must fail even
        // though the package publishes as `@shy/avante-engine-sdk`. The tail
        // comparison is suffix-based (`engine-sdk` is the tail of
        // `avante-engine-sdk`), because the plant's spelling drops the prefix.
        const knownTail = [...entries.keys()].some((key) => {
          const known = key.split("/").pop();
          return known === tail || (tail.includes("-") && (known.endsWith(`-${tail}`) || tail.endsWith(`-${known}`)));
        });
        if (knownTail && /^\/src\//.test(rest)) {
          problems.push(`${file}: raw-internal import "${spec}" reaches past ${name}'s public entry`);
        }
        continue;
      }
      const sub = subpathOf(spec);
      if (!allowed.has(sub)) {
        problems.push(`${file}: raw-internal import "${spec}" reaches past ${name}'s public entry (public: ${[...allowed].join(", ") || "."})`);
      }
    }
  }
  let duplicate = false;
  for (const [tail, names] of spellings) {
    if (names.size > 1) {
      duplicate = true;
      problems.push(`${label}: duplicated package "${tail}" imported as ${[...names].join(" and ")}`);
    }
  }
  return { rawInternal: problems.some((p) => p.includes("raw-internal")), duplicate, problems };
}

/** Walk a consumer tree (skipping node_modules/.next/out) into `{file, source}` rows. */
export function walkConsumerFiles(dir) {
  const SKIP = /^(node_modules|\.next|out|\.git|target|dist|build)$/;
  const files = [];
  const walk = (current) => {
    let names = [];
    try { names = readdirSync(current); } catch { return; }
    for (const name of names) {
      if (SKIP.test(name)) continue;
      const full = join(current, name);
      let stat;
      try { stat = statSync(full); } catch { continue; }
      if (stat.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(name) && stat.size < 600_000) {
        files.push({ file: full, source: readFileSync(full, "utf8") });
      }
    }
  };
  walk(dir);
  return files;
}
