#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   capture-sandbox — the Core 4 gate, shot where Chromium can draw.

   Serves examples/sandbox-space (which serves the SDK it imports), opens it
   at 390 and 1440, DPR 2, and asserts the data-only rule fired in the page:
   the HUD must say `buoy.reached` fired `buoy-lights`. A blank or rule-less
   frame fails — the capture is the proof, not a picture of one. Runs in CI
   (the `captures` job) on SwiftShader; locally it needs Playwright's chromium.
   --------------------------------------------------------------------------- */

import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)); // scripts/
const ROOT = join(HERE, "..");
const SPACE = join(ROOT, "examples/sandbox-space");
const OUT = join(ROOT, "qa/captures");
const PORT = Number(process.env.CAPTURE_PORT || 4311);

const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css" };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(String(req.url || "/").split("?")[0]));
  const candidates = path.startsWith("/packages/") || path.startsWith("/vendor/")
    ? [join(ROOT, path)]
    : [join(SPACE, path === "/" ? "index.html" : path)];
  for (const candidate of candidates) {
    try {
      const body = await readFile(candidate);
      res.writeHead(200, { "content-type": TYPES[extname(candidate)] || "application/octet-stream" });
      res.end(body);
      return;
    } catch { /* next candidate */ }
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found");
});
await new Promise((resolve) => server.listen(PORT, "127.0.0.1", resolve));

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--disable-dev-shm-usage"],
});

const facts = [];
try {
  for (const [name, width, height] of [["sandbox-390", 390, 844], ["sandbox-1440", 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text().slice(0, 200)); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => document.title.includes("rule fired"), null, { timeout: 30000 }).catch(() => {});
    const hud = await page.evaluate(() => document.getElementById("hud")?.textContent || "");
    const fired = hud.includes("buoy.reached") && hud.includes("buoy-lights");
    await mkdir(OUT, { recursive: true });
    const file = join(OUT, `${name}.png`);
    await page.screenshot({ path: file, timeout: 120000 });
    const bytes = (await stat(file)).size;
    facts.push({ name, width, height, dpr: 2, fired, hud: hud.trim(), bytes, errors: errors.slice(0, 4) });
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

for (const fact of facts) console.log(`capture-sandbox ${fact.fired ? "ok" : "FAILED"}: ${JSON.stringify(fact)}`);
process.exit(facts.length === 2 && facts.every((f) => f.fired && f.bytes > 5000) ? 0 : 1);
