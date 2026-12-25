#!/usr/bin/env node
/**
 * Playwright smoke: after a full scroll, no ImageReveal / Reveal nodes above
 * the fold may remain data-state=hidden. Run against a static site root
 * (default: ./_site) that already includes the Pages artifact layout.
 *
 * Showcase/docs assets are built with basePath `/motion-commons/...`.
 * The smoke server maps that prefix onto SITE_ROOT so hydration JS resolves.
 *
 * Usage:
 *   SITE_ROOT=_site node scripts/image-reveal-smoke.mjs
 *   SITE_ROOT=_site SMOKE_PATHS=/motion-commons/showcase/pen/ node scripts/image-reveal-smoke.mjs
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const siteRoot = process.env.SITE_ROOT || "_site";
const basePath = (process.env.PAGES_BASE_PATH || "/motion-commons").replace(
  /\/$/,
  "",
);
const paths = (process.env.SMOKE_PATHS ||
  `${basePath}/showcase/pen/,${basePath}/showcase/watch/,${basePath}/showcase/car/,${basePath}/showcase/eyewear/,${basePath}/showcase/hotsauce/,${basePath}/docs`)
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
};

function resolveFile(urlPath) {
  let clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(
    /^(\.\.[/\\])+/,
    "",
  );
  if (clean.startsWith("/")) clean = clean.slice(1);

  // Map GitHub Pages basePath onto the assembled _site root.
  // e.g. motion-commons/showcase/watch/_next/... → showcase/watch/_next/...
  const prefix = basePath.replace(/^\//, "");
  if (clean === prefix) clean = "";
  else if (clean.startsWith(`${prefix}/`)) {
    clean = clean.slice(prefix.length + 1);
  }

  const candidates = [
    join(siteRoot, clean),
    join(siteRoot, clean, "index.html"),
    join(siteRoot, `${clean}.html`),
  ];
  for (const file of candidates) {
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

async function scrollPage(page, { stepRatio, pauseMs, settleMs }) {
  await page.evaluate(
    async ({ stepRatio, pauseMs, settleMs }) => {
      const step = Math.max(160, Math.floor(window.innerHeight * stepRatio));
      const max = Math.max(
        0,
        Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight,
        ) - window.innerHeight,
      );
      for (let y = 0; y <= max; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, pauseMs));
      }
      window.scrollTo(0, max);
      await new Promise((r) => setTimeout(r, settleMs));
    },
    { stepRatio, pauseMs, settleMs },
  );
}

async function waitForNoHiddenAboveFold(page, label) {
  try {
    await page.waitForFunction(
      () => {
        const nodes = document.querySelectorAll(".hf-image, .hf-reveal");
        if (nodes.length === 0) return true;
        // Hydration must have flipped at least one node; otherwise JS never loaded.
        const anyVisible = [...nodes].some(
          (el) => el.getAttribute("data-state") === "visible",
        );
        if (!anyVisible) return false;

        const vh = window.innerHeight;
        const hiddenAboveFold = [
          ...document.querySelectorAll(
            '.hf-image[data-state="hidden"], .hf-reveal[data-state="hidden"]',
          ),
        ].filter((el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.bottom > 0 &&
            rect.top < vh &&
            rect.width > 0 &&
            rect.height > 0
          );
        });
        return hiddenAboveFold.length === 0;
      },
      { timeout: 10000 },
    );
  } catch {
    const hidden = await page.evaluate(() => {
      const vh = window.innerHeight;
      const pick = (sel) =>
        [...document.querySelectorAll(sel)].filter((el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.bottom > 0 &&
            rect.top < vh &&
            rect.width > 0 &&
            rect.height > 0
          );
        });
      return {
        images: pick('.hf-image[data-state="hidden"]').length,
        reveals: pick('.hf-reveal[data-state="hidden"]').length,
        imageTotal: document.querySelectorAll(".hf-image").length,
        revealTotal: document.querySelectorAll(".hf-reveal").length,
        imageVisible: document.querySelectorAll(
          '.hf-image[data-state="visible"]',
        ).length,
        revealVisible: document.querySelectorAll(
          '.hf-reveal[data-state="visible"]',
        ).length,
      };
    });
    return `${label}: still hidden above fold — images=${hidden.images}/${hidden.imageTotal} (visible=${hidden.imageVisible}) reveals=${hidden.reveals}/${hidden.revealTotal} (visible=${hidden.revealVisible})`;
  }

  const counts = await page.evaluate(() => ({
    imageTotal: document.querySelectorAll(".hf-image").length,
    revealTotal: document.querySelectorAll(".hf-reveal").length,
    imageVisible: document.querySelectorAll('.hf-image[data-state="visible"]')
      .length,
    revealVisible: document.querySelectorAll(
      '.hf-reveal[data-state="visible"]',
    ).length,
  }));
  console.log(
    `${label} images ${counts.imageVisible}/${counts.imageTotal} visible, reveals ${counts.revealVisible}/${counts.revealTotal} visible`,
  );
  return null;
}

// #615: reveal content must be readable with JavaScript disabled.
async function checkNoJs(browser, origin, failures) {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });
  for (const path of [`${basePath}/`, `${basePath}/docs`]) {
    const page = await context.newPage();
    await page.goto(`${origin}${path}`, { waitUntil: "load", timeout: 60000 });
    const hidden = await page.evaluate(() => {
      const nodes = document.querySelectorAll(
        '.hf-reveal[data-state="hidden"], .hf-text--inView[data-state="hidden"] .hf-text__unit, .hf-image[data-state="hidden"] .hf-image__clip',
      );
      return [...nodes].filter((node) => {
        const style = getComputedStyle(node);
        return (
          style.opacity !== "1" ||
          style.visibility === "hidden" ||
          style.clipPath.startsWith("inset")
        );
      }).length;
    });
    if (hidden > 0) failures.push(`${path}: ${hidden} hidden nodes without JavaScript`);
    await page.close();
  }
  await context.close();
}

async function main() {
  if (!existsSync(siteRoot)) {
    console.error(`SITE_ROOT missing: ${siteRoot}`);
    process.exit(1);
  }

  const server = createServer((req, res) => {
    const file = resolveFile(req.url || "/");
    if (!file) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
    });
    createReadStream(file).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;

  // Playwright is an exact devDependency; CI never mutates the repo here.
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const failures = [];

  try {
    for (const path of paths) {
      const url = `${origin}${path.startsWith("/") ? path : `/${path}`}`;
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      let next404 = 0;
      page.on("response", (res) => {
        if (res.status() === 404 && res.url().includes("/_next/")) next404 += 1;
      });
      const response = await page.goto(url, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      if (!response || response.status() >= 400) {
        failures.push(`${path}: HTTP ${response?.status() ?? "no response"}`);
        await page.close();
        continue;
      }
      if (next404 > 0) {
        failures.push(
          `${path}: ${next404} /_next/ assets 404 (basePath mapping broken)`,
        );
        await page.close();
        continue;
      }

      await page.evaluate(() => new Promise((r) => setTimeout(r, 500)));
      await scrollPage(page, {
        stepRatio: 0.7,
        pauseMs: 100,
        settleMs: 2000,
      });

      const desktopFail = await waitForNoHiddenAboveFold(page, path);
      if (desktopFail) failures.push(desktopFail);

      await page.setViewportSize({ width: 390, height: 844 });
      await scrollPage(page, {
        stepRatio: 0.7,
        pauseMs: 80,
        settleMs: 2000,
      });
      const mobileFail = await waitForNoHiddenAboveFold(page, `${path} @390`);
      if (mobileFail) failures.push(mobileFail);

      await page.close();
    }

    await checkNoJs(browser, origin, failures);
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(
      "ImageReveal smoke FAILED:\n" + failures.map((f) => ` - ${f}`).join("\n"),
    );
    process.exit(1);
  }
  console.log("ImageReveal smoke passed for", paths.join(", "));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
