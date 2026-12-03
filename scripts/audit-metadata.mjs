#!/usr/bin/env node
/**
 * Metadata parity audit.
 *
 * Crawls every route from the sitemap of a running build and asserts that the
 * canonical link, `og:image`, `twitter:image` and the NewsArticle JSON-LD `image`
 * all describe the same thing. This is the check that caught the eleven stories
 * shipping without a share image, made repeatable.
 *
 *   npm run build && npx next start -p 3000 &
 *   BASE_URL=http://127.0.0.1:3000 npm run audit:metadata
 */
const BASE_URL = (process.env.BASE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const CONCURRENCY = Number(process.env.AUDIT_CONCURRENCY ?? 4);

function meta(html, attr, key) {
  const re = new RegExp(`<meta[^>]+${attr}="${key}"[^>]+content="([^"]*)"`, "i");
  const direct = html.match(re);
  if (direct) return direct[1];
  const reversed = new RegExp(`<meta[^>]+content="([^"]*)"[^>]+${attr}="${key}"`, "i");
  return html.match(reversed)?.[1] ?? null;
}

function link(html, rel) {
  const re = new RegExp(`<link[^>]+rel="${rel}"[^>]+href="([^"]*)"`, "i");
  const direct = html.match(re);
  if (direct) return direct[1];
  const reversed = new RegExp(`<link[^>]+href="([^"]*)"[^>]+rel="${rel}"`, "i");
  return html.match(reversed)?.[1] ?? null;
}

function jsonLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block[1]);
      for (const node of Array.isArray(parsed) ? parsed : [parsed]) {
        if (node["@type"] === "NewsArticle") return node;
      }
    } catch {
      return { malformed: true };
    }
  }
  return null;
}

async function routesFromSitemap() {
  const response = await fetch(`${BASE_URL}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    match[1].replace(/^https?:\/\/[^/]+/, ""),
  );
}

async function audit(path) {
  const response = await fetch(`${BASE_URL}${path}`, { headers: { accept: "text/html" } });
  const html = await response.text();
  const problems = [];

  const canonical = link(html, "canonical");
  const ogUrl = meta(html, "property", "og:url");
  const ogImage = meta(html, "property", "og:image");
  const twitterImage = meta(html, "name", "twitter:image");
  const schema = jsonLd(html);

  if (response.status !== 200) problems.push(`HTTP ${response.status}`);
  if (!canonical) problems.push("missing canonical");
  if (canonical && !canonical.endsWith(path)) {
    problems.push(`canonical ${canonical} != ${path}`);
  }
  if (ogUrl && canonical && new URL(ogUrl).pathname !== new URL(canonical).pathname) {
    problems.push(`og:url ${ogUrl} != canonical ${canonical}`);
  }
  if (!ogImage) problems.push("missing og:image");
  if (ogImage && !twitterImage) problems.push("missing twitter:image");
  if (ogImage && twitterImage && ogImage !== twitterImage) {
    problems.push("og:image != twitter:image");
  }
  if (schema?.malformed) problems.push("malformed JSON-LD");
  if (schema && ogImage) {
    const schemaImage = Array.isArray(schema.image) ? schema.image[0] : schema.image;
    if (!schemaImage) problems.push("schema has no image");
    else {
      const a = new URL(schemaImage, BASE_URL);
      const b = new URL(ogImage, BASE_URL);
      if (a.pathname !== b.pathname) {
        problems.push(`schema image ${a.pathname} != og:image ${b.pathname}`);
      }
    }
  }

  return { path, problems };
}

const paths = await routesFromSitemap();
const results = [];
for (let i = 0; i < paths.length; i += CONCURRENCY) {
  const batch = paths.slice(i, i + CONCURRENCY);
  results.push(...(await Promise.all(batch.map(audit))));
}

const failing = results.filter((result) => result.problems.length > 0);
for (const result of results) {
  if (result.problems.length === 0) continue;
  console.error(`FAIL  ${result.path}`);
  for (const problem of result.problems) console.error(`      ${problem}`);
}

console.log(
  `\naudit-metadata: ${results.length - failing.length}/${results.length} routes clean against ${BASE_URL}`,
);
process.exit(failing.length === 0 ? 0 : 1);
