#!/usr/bin/env node
/* Pass 41 R-424: public live deployment verification without a Vercel token. */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { deploymentHeaders, formatResult, readLockRevision, verifyLiveDeploy } from "./verify-live-deploy.mjs";

const SCRIPT = fileURLToPath(new URL("./verify-live-deploy.mjs", import.meta.url));
const LIVE = "1111111111111111111111111111111111111111";
const EXPECTED = LIVE;
const OTHER = "2222222222222222222222222222222222222222";
const ENGINE = "3333333333333333333333333333333333333333";
const OTHER_ENGINE = "4444444444444444444444444444444444444444";

async function serverWith({ page = 200, marker = 200, body = { commit: LIVE, builtAt: "2026-12-23T23:50:00.000Z", engine: ENGINE } } = {}) {
  const server = createServer((request, response) => {
    if (request.url === "/build.json") {
      response.writeHead(marker, { "content-type": "application/json", "cache-control": "public, max-age=0" });
      response.end(typeof body === "string" ? body : JSON.stringify(body));
      return;
    }
    response.writeHead(page, {
      "content-type": "text/html",
      "x-vercel-id": "pdx1::test-123-abc",
      "x-vercel-cache": "PRERENDER",
      "age": "7",
      "cache-control": "public, max-age=0, must-revalidate",
    });
    response.end("<html>ok</html>");
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${server.address().port}/`;
  return { url, server };
}

const runCli = (args, env = {}) => {
  const clean = { ...process.env, ...env };
  delete clean.VERCEL_TOKEN;
  delete clean.VERCEL_API_TOKEN;
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], { env: clean });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
};

test("matching marker verifies and names both live and expected commits and headers", async () => {
  const { url, server } = await serverWith();
  try {
    const result = await verifyLiveDeploy({ url, expected: EXPECTED, lockRevision: ENGINE });
    assert.equal(result.ok, true);
    const text = formatResult(result);
    assert.match(text, /^verified:/);
    assert.ok(text.includes(LIVE) && text.includes(EXPECTED));
    assert.match(text, /x-vercel-id=pdx1::test-123-abc/);
    assert.match(text, /x-vercel-cache=PRERENDER/);
    assert.match(text, /age=7/);
    assert.equal(result.builtAt, "2026-12-23T23:50:00.000Z");
  } finally {
    server.close();
  }
});

test("mismatching marker exits non-zero and says not matching with both commits", async () => {
  const { url, server } = await serverWith({ body: { commit: OTHER, builtAt: "2026-12-23T23:50:00.000Z" } });
  try {
    const run = await runCli([url, EXPECTED]);
    assert.equal(run.status, 1);
    assert.match(run.stdout, /not matching:/);
    assert.ok(run.stdout.includes(OTHER) && run.stdout.includes(EXPECTED), run.stdout);
    assert.doesNotMatch(run.stdout, /verified:/);
  } finally {
    server.close();
  }
});

test("missing marker never reports success and names the expected commit", async () => {
  const { url, server } = await serverWith({ marker: 404, body: "Not found" });
  try {
    const run = await runCli([url, EXPECTED]);
    assert.equal(run.status, 1);
    assert.match(run.stdout, /not matching:/);
    assert.match(run.stdout, /no build marker|live commit \(missing\)/);
    assert.ok(run.stdout.includes(EXPECTED));
    assert.doesNotMatch(run.stdout, /verified:/);
  } finally {
    server.close();
  }
});

test("marker without a commit never passes", async () => {
  const { url, server } = await serverWith({ body: { builtAt: "2026-12-23T23:50:00.000Z" } });
  try {
    const result = await verifyLiveDeploy({ url, expected: EXPECTED });
    assert.equal(result.ok, false);
    assert.match(formatResult(result), /not matching:.*no full commit SHA/);
  } finally {
    server.close();
  }
});

test("local engine.lock.json is compared with the marker engine pin", async () => {
  const { url, server } = await serverWith({ body: { commit: LIVE, builtAt: "2026-12-23T23:50:00.000Z", engine: OTHER_ENGINE } });
  const dir = mkdtempSync(join(tmpdir(), "verify-live-lock-"));
  try {
    writeFileSync(join(dir, "engine.lock.json"), JSON.stringify({ repository: "shycodelix/avante", revision: ENGINE }));
    assert.equal(readLockRevision(join(dir, "engine.lock.json")), ENGINE);
    const run = await runCli([url, EXPECTED, "--lock", join(dir, "engine.lock.json")]);
    assert.equal(run.status, 1);
    assert.match(run.stdout, /not matching:.*engine pin/);
    assert.ok(run.stdout.includes(OTHER_ENGINE) && run.stdout.includes(ENGINE), run.stdout);
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the verifier needs no Vercel token and uses no Vercel API", async () => {
  const source = readFileSync(SCRIPT, "utf8");
  assert.doesNotMatch(source, /VERCEL_TOKEN|api\.vercel\.com/);
  const { url, server } = await serverWith();
  try {
    const run = await runCli([url, EXPECTED]);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /^verified:/m);
    assert.ok(run.stdout.includes(LIVE) && run.stdout.includes(EXPECTED));
  } finally {
    server.close();
  }
});

test("deploymentHeaders keeps only identifying header values", () => {
  const headers = deploymentHeaders({ get: (name) => ({ "x-vercel-id": "id1", age: "0" }[name] ?? "") });
  assert.equal(headers.xVercelId, "id1");
  assert.equal(headers.age, "0");
  assert.equal("authorization" in headers, false);
});
