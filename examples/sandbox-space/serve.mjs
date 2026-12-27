#!/usr/bin/env node
/* Serve the sandbox example (and the SDK it imports) for captures and local play.
   No dependency: Node's http only. Usage: node examples/sandbox-space/serve.mjs [port] */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)); // examples/sandbox-space
const ROOT = join(HERE, "..", ".."); // repo root (the SDK lives under it)
const PORT = Number(process.argv[2] || 4310);

const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css" };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(String(req.url || "/").split("?")[0]));
  const candidates =
    path.startsWith("/packages/") || path.startsWith("/vendor/")
      ? [join(ROOT, path)]
      : [join(HERE, path === "/" ? "index.html" : path), join(HERE, path, "index.html")];
  for (const candidate of candidates) {
    try {
      const body = await readFile(candidate);
      res.writeHead(200, { "content-type": TYPES[extname(candidate)] || "application/octet-stream" });
      res.end(body);
      return;
    } catch { /* try the next candidate */ }
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found");
}).listen(PORT, "127.0.0.1", () => console.log(`sandbox-space: http://127.0.0.1:${PORT}/`));
