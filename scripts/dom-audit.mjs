/**
 * Landmark and heading audit.
 *
 * Starts the built app (`next start`, providers disabled) and asserts, against
 * the HTML each route actually serves, what the source-only checks cannot: one
 * `<h1>` per route, and a labelled `<nav>` for every landmark.
 *
 * Static routes come from `docs/routes.md` — the same table the route inventory
 * guards — and the dynamic `[slug]` routes are sampled from `sitemap.xml`, one
 * representative URL each, so a template change is caught on a real page. A
 * dynamic route with no sample in the sitemap (an empty desk) is skipped with a
 * note rather than failed.
 *
 * Needs a build first: `npm run build && node scripts/dom-audit.mjs`. CI runs
 * it after the verify step, which has already built the app.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3179;
const BASE = `http://127.0.0.1:${PORT}`;
const START_TIMEOUT_MS = 90_000;

async function readRoutes() {
  const doc = await readFile(path.join(root, "docs", "routes.md"), "utf8");
  const routes = [];
  for (const match of doc.matchAll(/^\| `([^`]+)` \|/gm)) routes.push(match[1]);
  if (routes.length === 0) {
    console.error("docs/routes.md listed no routes; is the table intact?");
    process.exit(1);
  }
  return routes;
}

/** The built app, with providers off: the audit asserts markup, not data. */
function startServer() {
  return spawn(
    process.execPath,
    [
      path.join(root, "node_modules", "next", "dist", "bin", "next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(PORT),
    ],
    {
      cwd: root,
      env: { ...process.env, ESPORTS_LIVE: "0", NEXT_TELEMETRY_DISABLED: "1" },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
}

async function waitForServer(deadline) {
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE}/`);
      if (response.status < 500) return true;
    } catch {
      // Not up yet; poll again.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

/** One representative URL per dynamic route, taken from the sitemap. */
async function sampleDynamicRoutes(routes) {
  const dynamic = routes.filter((route) => route.includes("["));
  const samples = [];

  if (dynamic.length > 0) {
    const response = await fetch(`${BASE}/sitemap.xml`);
    const xml = response.ok ? await response.text() : "";
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    // Sitemap locations are absolute against the deployment's own host, so the
    // audit keeps only the path and serves it from the local server.
    const paths = locs.flatMap((loc) => {
      try {
        return [new URL(loc).pathname];
      } catch {
        return [];
      }
    });

    for (const route of dynamic) {
      const prefix = route.replace(/\[[^\]]+\]/g, "");
      const hit = paths.find((pathname) => pathname.startsWith(prefix) && pathname !== prefix);
      if (hit) samples.push(`${BASE}${hit}`);
      else console.log(`note ${route}: no live sample in sitemap.xml, skipped`);
    }
  }

  return samples;
}

async function audit(url) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    return { url, ok: false, problems: [`answered HTTP ${response.status}`] };
  }

  const html = await response.text();
  const problems = [];

  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1s !== 1) problems.push(`${h1s} <h1> elements`);

  for (const tag of html.match(/<nav\b[^>]*>/g) ?? []) {
    if (!/aria-label=/.test(tag)) {
      problems.push(`unlabelled <nav> ${tag.slice(0, 80)}`);
    }
  }

  // Exactly one main landmark, and the document element states its language:
  // the desk publishes en-PH, so the attribute must say so.
  const mains = html.match(/<main[\s>]/g)?.length ?? 0;
  if (mains !== 1) problems.push(`${mains} <main> elements`);
  const htmlTag = /<html\b[^>]*>/.exec(html)?.[0];
  const lang = /lang=["']([^"']+)["']/.exec(htmlTag ?? "")?.[1];
  if (!lang) problems.push("missing lang on <html>");
  else if (!/^en/i.test(lang)) problems.push(`<html lang> is not English: ${lang}`);

  // Every structured-data block the page ships must parse.
  for (const block of html.match(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/g,
  ) ?? []) {
    const body = block
      .replace(/^<script type="application\/ld\+json">/, "")
      .replace(/<\/script>$/, "");
    try {
      JSON.parse(body);
    } catch {
      problems.push("malformed JSON-LD block");
      break;
    }
  }

  return { url, ok: problems.length === 0, problems };
}

const routes = await readRoutes();
const child = startServer();
let failed = false;

try {
  if (!(await waitForServer(Date.now() + START_TIMEOUT_MS))) {
    console.error(`next start did not answer on :${PORT} in time; was the app built?`);
    process.exit(1);
  }

  const urls = [
    ...routes.filter((route) => !route.includes("[")).map((route) => `${BASE}${route}`),
    ...(await sampleDynamicRoutes(routes)),
  ];

  const results = [];
  for (const url of urls) results.push(await audit(url));

  for (const result of results) {
    const suffix = result.problems.length > 0 ? ` — ${result.problems.join("; ")}` : "";
    console.log(`${result.ok ? "ok  " : "FAIL"} ${result.url}${suffix}`);
  }
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} routes clean.`);

  failed = results.some((result) => !result.ok);
} finally {
  child.kill("SIGTERM");
}

if (failed) process.exit(1);
