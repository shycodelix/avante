#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   build-embedded — make `packages/avante-embedded/`: the engine a consumer can
   build from with the engine repo unreachable (master brief sections 20, 21.3).

   The package is a copy of the SDK source, its plugins, the vendor runtime
   files those modules import, and the documents a consumer needs offline:
   `AVA_MEMORY.md`, `ENGINE_CONTRACT.md`, `ROADMAP_LEDGER.md` and the design
   checklist the skills read. Vendor imports are rewritten from the repo path
   (`../../../vendor/`) to the packaged path (`../vendor/`), so every import
   resolves inside the copied tree. A manifest records a sha256 for every file,
   so `--check` catches a copy that went stale.

     node scripts/build-embedded.mjs [--out <dir>] [--revision <sha>] [--check]
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { basename, dirname, extname, join, posix, relative, resolve, sep } from "node:path";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SOURCE = join(ROOT, "packages/avante-engine-sdk/src");

/** The documents that travel with the code, so the copy knows the roadmap. */
export const DOCUMENTS = ["AVA_MEMORY.md", "ENGINE_CONTRACT.md", "ROADMAP_LEDGER.md", "docs/design-taste-tobi.md", "docs/andrew-rules.md"];

export const PACKAGE_NAME = "@avante/embedded";

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const posixPath = (path) => path.split(sep).join("/");

/** Every file under a directory, as `/`-separated relative paths, sorted. */
export function walk(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, base));
    else out.push(relative(base, full).split("\\").join("/"));
  }
  return out;
}

/** Static and dynamic string import specifiers in a JavaScript module. */
function importSpecifiers(text) {
  const specs = new Set();
  for (const match of text.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s+(?:[^;"'`]*?\s+from\s+)?["']([^"']+)["']/gm)) specs.add(match[1]);
  for (const match of text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) specs.add(match[1]);
  return [...specs];
}

/** Relative file paths read at runtime through new URL("...", import.meta.url). */
function runtimeUrlSpecifiers(text) {
  const specs = new Set();
  for (const match of text.matchAll(/\bnew\s+URL\s*\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g)) specs.add(match[1]);
  return [...specs];
}

function resolveImport(baseFile, spec) {
  if (!spec.startsWith(".")) return null;
  const target = resolve(dirname(baseFile), spec);
  const candidates = [target];
  if (!extname(target)) {
    candidates.push(`${target}.js`, `${target}.mjs`, `${target}.cjs`, `${target}.ts`, join(target, "index.js"));
  }
  for (const candidate of candidates) if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  return null;
}

/** Resolve a bare package specifier from vendor nested node_modules. */
function resolveBareVendor(baseFile, spec, vendorRoot) {
  if (!baseFile.startsWith(`${vendorRoot}${sep}`)) return null;
  if (!spec || spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("node:")) return null;
  const parts = spec.split("/");
  const packageName = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
  const subpath = spec.slice(packageName.length).replace(/^\//, "");
  let dir = dirname(baseFile);
  while (dir === vendorRoot || dir.startsWith(`${vendorRoot}${sep}`)) {
    const packageDir = join(dir, "node_modules", packageName);
    const packageJson = join(packageDir, "package.json");
    if (existsSync(packageJson) && statSync(packageJson).isFile()) {
      let main = "./index.js";
      try {
        const parsed = JSON.parse(readFileSync(packageJson, "utf8"));
        if (typeof parsed.main === "string" && parsed.main.trim()) main = parsed.main;
      } catch {
        // A malformed package.json falls through to the default entry name.
      }
      const target = resolve(packageDir, subpath || main);
      const candidates = [target];
      if (!extname(target)) candidates.push(`${target}.js`, join(target, "index.js"));
      for (const candidate of candidates) if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    }
    if (dir === vendorRoot) break;
    dir = dirname(dir);
  }
  return null;
}

/** Rewrite repo-root vendor imports to the vendor folder inside the package. */
export function rewriteVendorImports(text, relPath = "") {
  const here = posix.dirname(posix.join("src", relPath));
  const prefix = `${posix.relative(here, "vendor")}/`;
  return text.replace(/(["'])\.\.\/\.\.\/\.\.\/vendor\//g, (_match, quote) => `${quote}${prefix}`);
}

/** Vendor runtime files and licence records needed by the SDK, relative to repo root. */
export function vendorFiles(root = ROOT) {
  const rootAbs = resolve(root);
  const source = join(rootAbs, "packages/avante-engine-sdk/src");
  const vendorRoot = join(rootAbs, "vendor");
  const seen = new Set();
  const queue = [];
  const add = (file) => {
    if (file && !seen.has(file)) {
      seen.add(file);
      queue.push(file);
    }
  };
  const requireSpecifiers = (text) => [...text.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)].map((match) => match[1]);
  const addVendorTargets = (file) => {
    const text = readFileSync(file, "utf8");
    for (const spec of [...importSpecifiers(text), ...requireSpecifiers(text), ...runtimeUrlSpecifiers(text)]) {
      const target = resolveImport(file, spec) || resolveBareVendor(file, spec, vendorRoot);
      if (!target) continue;
      if (target.startsWith(`${vendorRoot}${sep}`)) add(target);
    }
  };
  for (const rel of walk(source)) {
    if (!/\.(?:js|mjs|cjs|ts)$/.test(rel)) continue;
    addVendorTargets(join(source, rel));
  }
  while (queue.length) {
    const file = queue.pop();
    if (!/\.(?:js|mjs|cjs|ts)$/.test(file)) continue;
    addVendorTargets(file);
  }
  const extras = new Set();
  const topDirs = new Set();
  const packageDirs = new Set();
  for (const file of seen) {
    const parts = relative(vendorRoot, file).split(sep);
    const top = join(vendorRoot, parts[0]);
    topDirs.add(top);
    let dir = dirname(file);
    while (true) {
      const pkg = join(dir, "package.json");
      if (existsSync(pkg)) {
        extras.add(pkg);
        packageDirs.add(dir);
      }
      if (dir === top) break;
      const parent = dirname(dir);
      if (parent === dir || !parent.startsWith(`${vendorRoot}${sep}`)) break;
      dir = parent;
    }
  }
  const metadata = /^(?:licen[cs]e|copying|notice|avante-provenance)(?:[.-]|$)/i;
  for (const top of new Set([...topDirs, ...packageDirs])) {
    if (!existsSync(top)) continue;
    for (const name of readdirSync(top)) {
      if (!metadata.test(name)) continue;
      const full = join(top, name);
      if (statSync(full).isFile()) extras.add(full);
    }
  }
  return [...seen, ...extras].map((file) => posixPath(relative(rootAbs, file))).sort();
}

function embeddedSource(root, rel) {
  const file = join(root, "packages/avante-engine-sdk/src", rel);
  const buffer = readFileSync(file);
  if (!/\.(?:js|mjs|cjs|ts)$/.test(rel)) return buffer;
  return Buffer.from(rewriteVendorImports(buffer.toString("utf8"), rel));
}

/** The digests of a built package, keyed by path from the package root. */
export function digests(dir) {
  const files = {};
  for (const path of walk(dir)) files[path] = sha256(readFileSync(join(dir, path)));
  return files;
}

/** Write the package into `out` and return its manifest. */
export function build({ out, revision = "unpinned", root = ROOT }) {
  const source = join(root, "packages/avante-engine-sdk/src");
  if (!existsSync(source)) throw new Error("packages/avante-engine-sdk/src is missing");
  const documents = {};
  for (const name of DOCUMENTS) {
    if (!existsSync(join(root, name))) throw new Error(`${name} is missing, so the copy would not know the roadmap`);
    documents[name] = readFileSync(join(root, name), "utf8");
  }

  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "src"), { recursive: true });
  mkdirSync(join(out, "docs"), { recursive: true });
  for (const rel of walk(source)) {
    const target = join(out, "src", rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, embeddedSource(root, rel));
  }
  for (const rel of vendorFiles(root)) {
    const target = join(out, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(root, rel)));
  }
  for (const [name, text] of Object.entries(documents)) writeFileSync(join(out, "docs", basename(name)), text);

  writeFileSync(
    join(out, "package.json"),
    `${JSON.stringify({
      name: PACKAGE_NAME,
      version: "0.1.0",
      private: true,
      type: "module",
      exports: { ".": "./src/index.js", "./plugins": "./src/plugins/index.js" },
      note: "Generated by scripts/build-embedded.mjs. A consumer builds from this copy, never from the engine repo.",
    }, null, 2)}\n`,
  );

  const files = digests(out);
  const manifest = {
    name: PACKAGE_NAME,
    format: 1,
    revision,
    source: "packages/avante-engine-sdk/src",
    vendor: "vendor",
    documents: DOCUMENTS,
    files,
  };
  writeFileSync(join(out, "embedded.manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

/** Compare a built package against the live source. Returns the faults. */
export function verify(out, root = ROOT) {
  const manifestPath = join(out, "embedded.manifest.json");
  if (!existsSync(manifestPath)) return ["embedded.manifest.json is missing; run the build"];
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const faults = [];
  for (const [path, digest] of Object.entries(manifest.files)) {
    const full = join(out, path);
    if (!existsSync(full)) faults.push(`${path} is in the manifest but not on disk`);
    else if (sha256(readFileSync(full)) !== digest) faults.push(`${path} changed after the build`);
  }
  const expected = new Map();
  for (const rel of walk(join(root, "packages/avante-engine-sdk/src"))) {
    expected.set(`src/${rel}`, sha256(embeddedSource(root, rel)));
  }
  for (const rel of vendorFiles(root)) expected.set(rel, sha256(readFileSync(join(root, rel))));
  for (const name of DOCUMENTS) expected.set(`docs/${basename(name)}`, sha256(readFileSync(join(root, name))));
  for (const [key, digest] of expected) {
    if (!(key in manifest.files)) faults.push(`${key} is new in the SDK and not in the copy`);
    else if (manifest.files[key] !== digest) faults.push(`${key} is stale; the SDK moved and the copy did not`);
  }
  for (const key of Object.keys(manifest.files)) {
    if (!expected.has(key) && /^(?:src|vendor|docs)\//.test(key)) faults.push(`${key} is in the manifest but no longer part of the copy`);
  }
  const listed = new Set([...Object.keys(manifest.files), "embedded.manifest.json"]);
  for (const path of walk(out)) {
    if (!listed.has(path)) faults.push(`${path} is on disk but not in the manifest (extra file)`);
  }
  return faults;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = process.argv.slice(2);
  const outFlag = args.indexOf("--out");
  const revFlag = args.indexOf("--revision");
  const out = outFlag >= 0 ? join(process.cwd(), args[outFlag + 1]) : join(ROOT, "packages/avante-embedded");
  const revision = revFlag >= 0 ? args[revFlag + 1] : process.env.AVANTE_REVISION || "unpinned";

  if (args.includes("--check")) {
    const faults = verify(out);
    if (faults.length) {
      console.error(`build-embedded: ${faults.length} fault(s)\n  ${faults.join("\n  ")}`);
      process.exit(1);
    }
    console.log(`build-embedded: ${out} matches the SDK source`);
  } else {
    const manifest = build({ out, revision });
    console.log(`build-embedded: wrote ${out} at ${manifest.revision} (${Object.keys(manifest.files).length} files)`);
  }
}
