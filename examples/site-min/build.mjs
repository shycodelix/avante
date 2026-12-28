#!/usr/bin/env node
/* site-min build: copy the page (and nothing else) into dist/, so what ships
   is exactly what `index.html` imports — the engine packages by relative
   path, no bundler, no install. CI runs this and then asserts the page
   mounts (scripts/test-site-min.mjs). */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "dist");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
// dist/ is one level deeper than the source page, so package references move up one level.
const page = readFileSync(join(HERE, "index.html"), "utf8").replace(/(["'])\.\.\/\.\.\/packages\//g, "$1../../../packages/");
writeFileSync(join(DIST, "index.html"), page);
console.log(`site-min: built ${DIST}/index.html`);
