/**
 * Landmark, heading and card audit.
 *
 * Starts the built app (`next start`, providers disabled) and asserts, against
 * what each route actually serves, what the source-only checks cannot: one
 * `<h1>` per route, a labelled `<nav>` for every landmark, a parseable
 * JSON-LD block, exactly one `<main>`, a stated language, and a 1200×630 PNG
 * from every generated social card.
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

import { readdir, readFile } from "node:fs/promises";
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

/**
 * One representative URL per dynamic route, taken from the sitemap.
 *
 * The sampled paths come back too: a dynamic card route needs a live page for
 * its `[slug]`, and that is the same sample the page audit used.
 */
async function sampleDynamicRoutes(routes) {
  const dynamic = routes.filter((route) => route.includes("["));
  const samples = [];
  const paths = [];

  if (dynamic.length > 0) {
    const response = await fetch(`${BASE}/sitemap.xml`);
    const xml = response.ok ? await response.text() : "";
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    // Sitemap locations are absolute against the deployment's own host, so the
    // audit keeps only the path and serves it from the local server.
    paths.push(
      ...locs.flatMap((loc) => {
        try {
          return [new URL(loc).pathname];
        } catch {
          return [];
        }
      }),
    );

    for (const route of dynamic) {
      const prefix = route.replace(/\[[^\]]+\]/g, "");
      const hit = paths.find((pathname) => pathname.startsWith(prefix) && pathname !== prefix);
      if (hit) samples.push(`${BASE}${hit}`);
      else console.log(`note ${route}: no live sample in sitemap.xml, skipped`);
    }
  }

  return { urls: samples, paths };
}

async function audit(url) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    return { url, ok: false, problems: [`answered HTTP ${response.status}`], noindex: false };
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

  // A noindex page is not a shared link: it may ship no unfurl fields at all,
  // and the audit does not demand them.
  const robotsTag = /<meta[^>]*name=["']robots["'][^>]*>/i.exec(html)?.[0] ?? "";
  const noindex = /noindex/i.test(robotsTag);

  if (!noindex) {
    // Every indexed page is a shared link: without an `og:image` the unfurl
    // falls back to a bare link, and without `og:image:alt` the card has no
    // description.
    if (!/<meta[^>]+property=["']og:image["']/.test(html)) {
      problems.push("no og:image tag");
    }
    if (!/<meta[^>]+property=["']og:image:alt["']/.test(html)) {
      problems.push("no og:image:alt tag");
    }
    // The large-image card is what the platform's own preview uses; a page that
    // sets `og:image` but not its Twitter twin unfurls there without a picture.
    if (!/<meta[^>]+name=["']twitter:image["']/.test(html)) {
      problems.push("no twitter:image tag");
    }
    // A small card on a 1200×630 image letterboxes the mark; the large card is
    // what every page here is laid out for.
    const twitterCard = /<meta[^>]+name=["']twitter:card["'][^>]+content=["']([^"']+)["']/.exec(
      html,
    )?.[1];
    if (twitterCard !== "summary_large_image") {
      problems.push(`twitter:card is ${twitterCard ?? "missing"}, expected summary_large_image`);
    }
    // The headline an unfurl shows: without it a shared link prints the bare URL.
    if (!/<meta[^>]+property=["']og:title["']/.test(html)) {
      problems.push("no og:title tag");
    }
    // The address an unfurl claims: a page that inherits no `url` would otherwise
    // be shared as another page. Every page sets its own through `openGraphBase`.
    if (!/<meta[^>]+property=["']og:url["']/.test(html)) {
      problems.push("no og:url tag");
    }
    if (!/<meta[^>]+property=["']og:description["']/.test(html)) {
      problems.push("no og:description tag");
    }
    // `twitter:title` and `twitter:description` are deliberately not required:
    // X falls back to the Open Graph fields when they are absent, so a page is
    // only wrong when the `og:*` fields themselves are missing.
  }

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

  return { url, ok: problems.length === 0, problems, noindex };
}

/**
 * Every generated social card in the app tree.
 *
 * A card is a route of its own, so a generator that throws is a 500 no page
 * check sees: the shared link unfurls into an error page. Reading the tree
 * means a new card is audited without a list to keep in step.
 */
async function findCards(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await findCards(full)));
    else if (entry.name === "opengraph-image.tsx" || entry.name === "twitter-image.tsx") {
      found.push(full);
    }
  }

  return found;
}

async function cardUrls(paths) {
  const appDir = path.join(root, "src", "app");
  const urls = [];
  let skipped = 0;

  for (const file of await findCards(appDir)) {
    const segments = path
      .relative(appDir, path.dirname(file))
      .split(path.sep)
      .filter((segment) => segment && !/^\(.*\)$/.test(segment));
    const route = segments.length > 0 ? `/${segments.join("/")}` : "/";
    const name = path.basename(file, ".tsx");

    if (route.includes("[")) {
      const prefix = route.replace(/\[[^\]]+\]/g, "");
      const sample = paths.find((pathname) => pathname.startsWith(prefix) && pathname !== prefix);
      if (!sample) {
        console.log(`note ${route}/${name}: no live sample in sitemap.xml, skipped`);
        skipped += 1;
        continue;
      }
      urls.push(`${BASE}${sample}/${name}`);
      continue;
    }

    urls.push(`${BASE}${route === "/" ? "" : route}/${name}`);
  }

  return { urls, skipped };
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function auditCard(url) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    return { url, ok: false, problems: [`answered HTTP ${response.status}`] };
  }

  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("image/png")) {
    return {
      url,
      ok: false,
      problems: [`content type ${type || "missing"}, expected image/png`],
    };
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { url, ok: false, problems: ["not a PNG"] };
  }

  // The card's own header states its size: an unfurler crops to 1200×630, so a
  // different size is a letterboxed preview rather than the card designed here.
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const problems = [];
  if (width !== 1200 || height !== 630) {
    problems.push(`${width}×${height}, expected 1200×630`);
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

  const { urls: dynamicUrls, paths } = await sampleDynamicRoutes(routes);
  const urls = [
    ...routes.filter((route) => !route.includes("[")).map((route) => `${BASE}${route}`),
    ...dynamicUrls,
  ];
  const { urls: cards, skipped } = await cardUrls(paths);
  if (skipped > 0) {
    console.log(`note ${skipped} card(s) skipped: no live page in sitemap.xml`);
  }

  const results = [];
  for (const url of urls) results.push(await audit(url));
  for (const url of cards) results.push(await auditCard(url));

  const clean = results.filter((r) => r.ok).length;
  for (const result of results) {
    const suffix = result.problems.length > 0 ? ` — ${result.problems.join("; ")}` : "";
    console.log(`${result.ok ? "ok  " : "FAIL"} ${result.url}${suffix}`);
  }
  const exempt = results
    .slice(0, urls.length)
    .filter((result) => result.noindex === true).length;
  console.log(
    `\n${clean}/${results.length} clean: ${urls.length} pages (${urls.length - exempt} indexed, ${exempt} noindex), ` +
      `${cards.length} cards${skipped > 0 ? `, ${skipped} card(s) skipped for no live sample` : ""}.`,
  );

  failed = results.some((result) => !result.ok);
} finally {
  child.kill("SIGTERM");
}

if (failed) process.exit(1);
