#!/usr/bin/env node
/* site-min build: copy the page (and nothing else) into dist/, so what ships
   is exactly what `index.html` imports — the engine packages by relative
   path, no bundler, no install. CI runs this and then asserts the page
   mounts (scripts/test-site-min.mjs). */
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "dist");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
cpSync(join(HERE, "index.html"), join(DIST, "index.html"));
console.log(`site-min: built ${DIST}/index.html`);
