#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   bench-runner — Part E: real numbers, measured on the CI runner.

   Measures, in one headless Chromium (SwiftShader, DPR 2, native size):
   - cold start: navigation start to first fired rule (the sandbox gate).
   - idle memory: JS heap + process RSS after load, settled.
   - sandbox fps: requestAnimationFrame deltas over ~2 s in the page.

   Writes benches/runner-numbers.json and prints one line per measure. The
   docs publish these exact values; no estimate, no placeholder. Re-run in CI
   (the `numbers` job) whenever the sandbox or the SDK changes shape.
   --------------------------------------------------------------------------- */

import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { writeFileSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)); // scripts/
const ROOT = join(HERE, "..");
const SPACE = join(ROOT, "examples/sandbox-space");
const PORT = Number(process.env.BENCH_PORT || 4317);
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css" };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(String(req.url || "/").split("?")[0]));
  const candidates = path.startsWith("/packages/") || path.startsWith("/vendor/") ? [join(ROOT, path)] : [join(SPACE, path === "/" ? "index.html" : path)];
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

let numbers;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => document.title.includes("rule fired"), null, { timeout: 30000 });
  const coldStartMs = Date.now() - t0;

  // Idle memory: settle 1 s, then heap from the page and RSS from the process.
  await page.waitForTimeout(1000);
  const heap = await page.evaluate(() => {
    const m = performance.memory;
    return m ? { usedJSHeapSize: m.usedJSHeapSize, totalJSHeapSize: m.totalJSHeapSize } : null;
  });
  const rssBytes = Number((process.memoryUsage().rss) || 0);

  // Sandbox fps: rAF deltas over ~2 s inside the page. SwiftShader numbers are
  // software-renderer numbers and are published as exactly that.
  const fps = await page.evaluate(() => new Promise((resolve) => {
    const deltas = [];
    let last = performance.now();
    const tick = (now) => {
      deltas.push(now - last);
      last = now;
      if (deltas.length < 120) requestAnimationFrame(tick);
      else {
        deltas.sort((a, b) => a - b);
        const median = deltas[Math.floor(deltas.length / 2)] || 0;
        resolve(median > 0 ? Math.round(1000 / median) : 0);
      }
    };
    requestAnimationFrame(tick);
  }));

  numbers = {
    measuredAt: new Date().toISOString(),
    runner: process.platform,
    renderer: "SwiftShader (software), DPR 2, 1440x900",
    coldStartMs,
    idleHeapBytes: heap?.usedJSHeapSize ?? null,
    idleRssBytes: rssBytes,
    sandboxFps: fps,
  };
  await context.close();
} finally {
  await browser.close();
  server.close();
}

await mkdir(join(ROOT, "benches"), { recursive: true });
writeFileSync(join(ROOT, "benches/runner-numbers.json"), `${JSON.stringify(numbers, null, 2)}\n`);
console.log(`bench-runner: cold start ${numbers.coldStartMs}ms · idle heap ${numbers.idleHeapBytes} bytes · idle RSS ${numbers.idleRssBytes} bytes · sandbox ${numbers.sandboxFps} fps (SwiftShader, DPR 2)`);
