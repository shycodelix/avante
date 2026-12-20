// node scripts/quay/bench.mjs <clean Shy checkout with npm ci> > result.json
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import assert from "node:assert/strict";
import { ids } from "./contract.mjs";

const site = resolve(process.argv[2]);
const require = createRequire(join(site, "package.json"));
const {chromium} = require("playwright");
const git = (...args) => execFileSync("git",args,{cwd:site,encoding:"utf8"}).trim();
assert.equal(git("status","--porcelain","--untracked-files=no"), "", "dirty site");
const kanda = join(site,"lib/penthouse");
const {KANDA_REUSED} = await import(pathToFileURL(join(kanda,"kanda-assets.js")));
const {assets} = JSON.parse(await readFile(new URL("../../registry/absorb-ledger.json", import.meta.url)));
const cars = ids.map(id => KANDA_REUSED.find(m=>m.id===id).url);
const {outputFiles} = await require("esbuild").build({
  entryPoints:[fileURLToPath(new URL("scene.mjs",import.meta.url))], bundle:true, write:false,
  alias:{kanda}, nodePaths:[join(site,"node_modules")],
});
const server = createServer(async (req,res) => {
  if (req.url === "/") return res.writeHead(200,{"Content-Type":"text/html"}).end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>');
  const file = resolve(site,"public","."+req.url);
  if (file.startsWith(join(site,"public/assets") + "/")) {
    try { const bytes = await readFile(file); res.setHeader("Content-Length",bytes.length); return res.end(bytes); }
    catch { /* missing assets must fail the run */ }
  }
  res.writeHead(404).end();
});
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const origin = "http://127.0.0.1:"+server.address().port;
  const page = await browser.newPage();
  await page.goto(origin);
  const cold = await page.evaluate(async urls => Promise.all(urls.map(async url => {
    const response = await fetch(url,{cache:"no-store"});
    if (!response.ok) throw Error(url);
    const bytes = await response.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256",bytes);
    const [timing] = performance.getEntriesByName(response.url);
    return {url, sha256:Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join(""),
      bytes:bytes.byteLength,transfer:timing.transferSize,ms:timing.duration,start:timing.startTime,end:timing.responseEnd};
  })), cars);
  await page.close();
  for (const row of cold) {
    assert(row.transfer > 0 && row.bytes > 0);
    const asset = assets.find(a=>a.name === ids[cars.indexOf(row.url)]);
    assert.equal(asset.licence, "CC0-1.0");
    assert.equal(row.url, asset.path);
    assert.equal(row.sha256, asset.sha256);
    assert.equal(row.bytes, asset.bytes);
  }
  const count = +(process.env.FRAMES || 30), warm = +(process.env.WARM || 6);
  assert(Number.isInteger(count) && count>0 && Number.isInteger(warm) && warm>0);
  const result = {site: git("rev-parse","HEAD"), browser:browser.version(), count, warm, cold, profiles:{}};
  for (const [width,height] of [[390,844],[1440,900]]) {
    const p = await browser.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:width===390,isMobile:width===390});
    p.on("console",m=>{ if (m.type()==="log" || m.type()==="error") console.error(width,m.text().slice(0,420)); });
    p.on("pageerror",e=>console.error(e.message));
    await p.goto(origin);
    await p.addScriptTag({content:outputFiles[0].text});
    result.profiles[width] = await p.evaluate(([n,w])=>window.benchQuay(n,w),[count,warm]);
    await p.close();
  }
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
  server.close();
}
