/**
 * Route inventory.
 *
 * Prints every page route in `src/app` with its rendering mode and metadata
 * source, in route order. It reads the page sources directly, so it stays
 * correct as routes move — the point is to review caching and SEO behaviour
 * without opening twenty files, not to replace reading them.
 *
 * `node scripts/routes-inventory.mjs`
 */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appDir = path.join(root, "src", "app");

async function findPages(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await findPages(full)));
    else if (entry.name === "page.tsx") found.push(full);
  }

  return found;
}

function routeOf(file) {
  const relative = path.relative(appDir, path.dirname(file));
  if (!relative) return "/";

  const segments = relative
    .split(path.sep)
    // Route groups change layout nesting, not the URL.
    .filter((segment) => !/^\(.*\)$/.test(segment));

  return `/${segments.join("/")}`;
}

function describe(source) {
  const forcedDynamic = /export const dynamic\s*=\s*["']force-dynamic["']/.test(source);
  const revalidate = Number(/export const revalidate\s*=\s*(\d+)/.exec(source)?.[1]);
  const staticParams = /export (?:async )?function generateStaticParams/.test(source);
  // A page that reads `searchParams` renders per request however it declares
  // its window; the window it declares is still worth printing beside it.
  const readsParams = /\bsearchParams\b/.test(source);
  const declared =
    Number.isFinite(revalidate) && revalidate > 0 ? `ISR ${revalidate}s` : null;

  const rendering = forcedDynamic
    ? "Dynamic"
    : readsParams
      ? declared
        ? `Dynamic (params) · declared ${declared}`
        : "Dynamic (params)"
      : (declared ?? (staticParams ? "SSG" : "ISR (default)"));

  const metadata = /export (?:async )?function generateMetadata/.test(source)
    ? "generated"
    : /export const metadata\b/.test(source)
      ? "static"
      : "—";

  return { rendering, metadata };
}

const files = await findPages(appDir);
const routes = [];

for (const file of files) {
  const source = await readFile(file, "utf8");
  routes.push({ route: routeOf(file), ...describe(source) });
}

routes.sort((a, b) => a.route.localeCompare(b.route));

if (process.argv.includes("--check")) {
  let doc = "";
  try {
    doc = await readFile(path.join(root, "docs", "routes.md"), "utf8");
  } catch {
    console.error("docs/routes.md is missing; run `npm run inventory` and write the index.");
    process.exit(1);
  }

  const missing = routes.filter((entry) => !doc.includes(`\`${entry.route}\``));
  if (missing.length > 0) {
    for (const entry of missing) {
      console.error(`FAIL route not listed in docs/routes.md: ${entry.route}`);
    }
    process.exit(1);
  }

  console.log(`docs/routes.md lists all ${routes.length} page routes.`);
  process.exit(0);
}

console.log(`# Route inventory (${routes.length} pages)\n`);
console.log("| Route | Rendering | Metadata |");
console.log("| --- | --- | --- |");
for (const entry of routes) {
  console.log(`| \`${entry.route}\` | ${entry.rendering} | ${entry.metadata} |`);
}
