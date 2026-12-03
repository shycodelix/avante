#!/usr/bin/env node
/**
 * Browserless accessibility audit.
 *
 * Crawls every URL in `sitemap.xml` of a running build and checks the rules that
 * are decidable from the server-rendered HTML alone:
 *
 *   - `<html lang>` is present
 *   - exactly one `<h1>`, and heading levels never skip
 *   - every `<img>` has an `alt` attribute (empty is valid: decorative)
 *   - every `<a>` has an accessible name (text, aria-label or an alt'd image)
 *   - every `<button>` has an accessible name or an aria-label
 *   - no positive `tabindex`, which breaks natural focus order
 *   - a skip link exists and targets `#main`
 *
 * Rules that need layout or computed style (contrast, focus visibility, tap
 * targets) are not checked here; they need a real browser.
 *
 *   npm run build && npx next start -p 3000
 *   BASE_URL=http://127.0.0.1:3000 npm run audit:a11y
 */
const BASE_URL = (process.env.BASE_URL ?? "http://127.0.0.1:3000").replace(/\/+$/, "");

const MAX_PAGES = Number(process.env.A11Y_MAX_PAGES ?? 60);

function decode(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

/** Text content of an element, with tags stripped and entities decoded. */
function textOf(html) {
  return decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function accessibleName(attrs, inner) {
  const aria = attrs.match(/\baria-label\s*=\s*"([^"]*)"/i)?.[1];
  if (aria && aria.trim()) return aria.trim();

  const labelledBy = attrs.match(/\baria-labelledby\s*=\s*"([^"]*)"/i)?.[1];
  if (labelledBy && labelledBy.trim()) return labelledBy.trim();

  const title = attrs.match(/\btitle\s*=\s*"([^"]*)"/i)?.[1];
  if (title && title.trim()) return title.trim();

  const imageAlt = inner.match(/<img\b[^>]*\balt\s*=\s*"([^"]+)"/i)?.[1];
  if (imageAlt && imageAlt.trim()) return imageAlt.trim();

  return textOf(inner);
}

async function fetchText(path) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { accept: "text/html,application/xml" },
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
}

function auditDocument(path, html) {
  const issues = [];

  if (!/<html\b[^>]*\blang\s*=\s*"[^"]+"/i.test(html)) {
    issues.push("`<html>` has no lang attribute");
  }

  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
  const h1Count = headings.filter((match) => match[1] === "1").length;
  if (h1Count === 0) issues.push("no `<h1>` on the page");
  if (h1Count > 1) issues.push(`${h1Count} \`<h1>\` elements (expected one)`);

  let previous = 0;
  for (const match of headings) {
    const level = Number(match[1]);
    const label = textOf(match[2]).slice(0, 60);
    if (previous > 0 && level > previous + 1) {
      issues.push(`heading jumps h${previous} → h${level} (“${label}”)`);
    }
    previous = level;
  }

  for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
    if (!/\balt\s*=/i.test(match[1])) {
      issues.push(`<img> without alt (${match[1].slice(0, 80).trim()})`);
    }
  }

  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = match[1];
    if (/\baria-hidden\s*=\s*"true"/i.test(attrs)) continue;
    if (!accessibleName(attrs, match[2])) {
      issues.push(`link without an accessible name (${attrs.slice(0, 80).trim()})`);
    }
  }

  for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const attrs = match[1];
    const type = attrs.match(/\btype\s*=\s*"([^"]*)"/i)?.[1];
    if (type === "hidden") continue;
    if (!accessibleName(attrs, match[2])) {
      issues.push(`button without an accessible name (${attrs.slice(0, 80).trim()})`);
    }
  }

  for (const match of html.matchAll(/\btabindex\s*=\s*"(\d+)"/gi)) {
    if (Number(match[1]) > 0) issues.push(`positive tabindex="${match[1]}"`);
  }

  if (path === "/") {
    const hasSkipLink = /<a\b[^>]*href\s*=\s*"#main"/i.test(html) && /id="main"/.test(html);
    if (!hasSkipLink) issues.push("no skip link targeting #main");
  }

  return issues;
}

async function sitemapRoutes() {
  const xml = await fetchText("/sitemap.xml");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  return urls.map((url) => {
    const parsed = new URL(decode(url));
    return `${parsed.pathname}${parsed.search}`;
  });
}

let routes;
try {
  routes = await sitemapRoutes();
} catch (error) {
  console.error(`audit-a11y: cannot read ${BASE_URL}/sitemap.xml — ${error.message}`);
  console.error("Start a production build first: npx next start -p 3000");
  process.exit(1);
}

const selected = routes.slice(0, MAX_PAGES);
let failures = 0;

for (const route of selected) {
  try {
    const html = await fetchText(route);
    const issues = auditDocument(route, html);
    if (issues.length === 0) {
      console.log(`ok    ${route}`);
    } else {
      failures += 1;
      console.log(`FAIL  ${route}`);
      for (const issue of issues) console.log(`      - ${issue}`);
    }
  } catch (error) {
    failures += 1;
    console.log(`FAIL  ${route}  ${error.message}`);
  }
}

console.log(`\n${selected.length - failures}/${selected.length} routes clean`);

if (failures > 0) {
  console.error(`\n${failures} route(s) with accessibility issues.`);
  process.exit(1);
}
console.log("\nNo HTML-decidable accessibility issues found.");
