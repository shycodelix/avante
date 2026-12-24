#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   verify-live-deploy — answer "is this live deployment the expected commit?"
   from public HTTP only. No Vercel token, no Vercel API, no secret.

     node scripts/verify-live-deploy.mjs <url> <expected-commit> [options]

   It reads the deployment response headers and the public build marker
   (/build.json by default: commit, builtAt, optional engine pin). With an
   engine.lock.json in the current directory, or --lock <file>, it also checks
   the marker's engine pin against the local lock. A missing marker or a
   missing commit never passes. The verified line always names the live commit
   and the expected commit.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT_RE = /^[0-9a-f]{7,40}$/;

const norm = (value) => String(value ?? "").trim().toLowerCase();
const isCommit = (value) => COMMIT_RE.test(value);
const commitMatches = (live, expected) =>
  isCommit(live) && isCommit(expected) && (live === expected || (expected.length < 40 && live.startsWith(expected)));

/** Read an engine.lock.json revision. Returns "" when absent or unusable. */
export function readLockRevision(file) {
  if (!file || !existsSync(file)) return "";
  try {
    const lock = JSON.parse(readFileSync(file, "utf8"));
    const revision = norm(lock?.revision);
    return isCommit(revision) ? revision : "";
  } catch {
    return "";
  }
}

/** Pull only the deployment-identifying headers. No cookies or auth values. */
export function deploymentHeaders(headers) {
  const pick = (name) => String(headers?.get?.(name) ?? "").trim();
  return {
    xVercelId: pick("x-vercel-id"),
    xVercelCache: pick("x-vercel-cache"),
    age: pick("age"),
    cacheControl: pick("cache-control"),
    date: pick("date"),
  };
}

/**
 * Verify one live URL against the expected commit, using only public HTTP.
 * Returns { ok, liveCommit, expectedCommit, marker, headers, reason }.
 */
export async function verifyLiveDeploy({
  url,
  expected,
  marker = "/build.json",
  lock = "",
  lockRevision = "",
  fetchImpl = globalThis.fetch,
  timeoutMs = 15000,
} = {}) {
  const expectedCommit = norm(expected);
  if (!isCommit(expectedCommit)) {
    return { ok: false, liveCommit: "", expectedCommit, reason: "expected commit is not a hex commit id" };
  }
  let base;
  try {
    base = new URL(url);
  } catch {
    return { ok: false, liveCommit: "", expectedCommit, reason: "invalid live URL" };
  }
  if (!/^https?:$/.test(base.protocol)) {
    return { ok: false, liveCommit: "", expectedCommit, reason: "live URL must be http or https" };
  }
  if (typeof fetchImpl !== "function") {
    return { ok: false, liveCommit: "", expectedCommit, reason: "fetch is unavailable" };
  }
  const markerUrl = new URL(marker, base);
  let headers = {};
  let pageStatus = 0;
  try {
    const response = await fetchImpl(base, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    pageStatus = response.status;
    headers = deploymentHeaders(response.headers);
    await response.body?.cancel?.().catch(() => {});
  } catch (error) {
    return {
      ok: false,
      liveCommit: "",
      expectedCommit,
      headers,
      reason: `live page request failed: ${error?.message || error}`,
    };
  }

  let markerResponse;
  try {
    markerResponse = await fetchImpl(markerUrl, {
      method: "GET",
      redirect: "follow",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return {
      ok: false,
      liveCommit: "",
      expectedCommit,
      headers,
      reason: `marker request failed: ${error?.message || error}`,
    };
  }
  if (!markerResponse.ok) {
    return {
      ok: false,
      liveCommit: "",
      expectedCommit,
      headers,
      reason: `no build marker at ${markerUrl.pathname} (HTTP ${markerResponse.status})`,
    };
  }
  let markerBody;
  try {
    markerBody = await markerResponse.json();
  } catch {
    return {
      ok: false,
      liveCommit: "",
      expectedCommit,
      headers,
      reason: `build marker at ${markerUrl.pathname} is not JSON`,
    };
  }
  const liveCommit = norm(markerBody?.commit);
  const builtAt = typeof markerBody?.builtAt === "string" ? markerBody.builtAt.trim() : "";
  const engine = norm(markerBody?.engine);
  if (!isCommit(liveCommit) || liveCommit.length !== 40) {
    return {
      ok: false,
      liveCommit: "",
      expectedCommit,
      marker: markerBody,
      headers,
      reason: `build marker at ${markerUrl.pathname} has no full commit SHA`,
    };
  }
  if (!commitMatches(liveCommit, expectedCommit)) {
    return {
      ok: false,
      liveCommit,
      expectedCommit,
      marker: markerBody,
      headers,
      reason: `live commit ${liveCommit} expected ${expectedCommit}`,
    };
  }

  const lockFile = lock ? resolve(lock) : "";
  const expectedEngine = lockFile ? readLockRevision(lockFile) : norm(lockRevision);
  if (lockFile && !expectedEngine) {
    return {
      ok: false,
      liveCommit,
      expectedCommit,
      marker: markerBody,
      headers,
      reason: `format error in ${lockFile}: expected commit ${expectedCommit}`,
    };
  }
  if (expectedEngine) {
    if (!isCommit(engine) || engine.length !== 40) {
      return {
        ok: false,
        liveCommit,
        expectedCommit,
        marker: markerBody,
        headers,
        reason: `build marker has no engine pin; expected ${expectedEngine} (live commit ${liveCommit}, expected ${expectedCommit})`,
      };
    }
    if (engine !== expectedEngine) {
      return {
        ok: false,
        liveCommit,
        expectedCommit,
        marker: markerBody,
        headers,
        reason: `engine pin ${engine} expected ${expectedEngine} (live commit ${liveCommit}, expected ${expectedCommit})`,
      };
    }
  }

  return {
    ok: true,
    liveCommit,
    expectedCommit,
    marker: markerBody,
    builtAt,
    engine,
    headers,
    pageStatus,
  };
}

export function formatResult(result) {
  const expected = result.expectedCommit || "(none)";
  if (result.ok) {
    const lines = [
      `verified: live commit ${result.liveCommit} matches expected ${result.expectedCommit}`,
    ];
    if (result.builtAt) lines.push(`marker: builtAt ${result.builtAt}${result.engine ? `, engine ${result.engine}` : ""}`);
    const h = result.headers || {};
    lines.push(
      `headers: x-vercel-id=${h.xVercelId || "(none)"} x-vercel-cache=${h.xVercelCache || "(none)"} ` +
        `age=${h.age || "(none)"} cache-control=${h.cacheControl || "(none)"}`,
    );
    return lines.join("\n");
  }
  const live = result.liveCommit || "(missing)";
  const reason = result.reason || "verification failed";
  const detail = reason.includes("live commit") ? reason : `live commit ${live} expected ${expected}; ${reason}`;
  return `not matching: ${detail}`;
}

async function main(argv = process.argv.slice(2)) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--marker") flags.marker = argv[++i];
    else if (arg === "--lock") flags.lock = argv[++i];
    else if (arg === "--timeout") flags.timeoutMs = Number(argv[++i]);
    else if (arg.startsWith("--")) {
      console.error(`verify-live-deploy: unknown option ${arg}`);
      return 2;
    } else positional.push(arg);
  }
  const [url, expected] = positional;
  if (!url || !expected) {
    console.error("usage: node scripts/verify-live-deploy.mjs <url> <expected-commit> [--marker /build.json] [--lock engine.lock.json]");
    return 2;
  }
  const lock = flags.lock || (existsSync("engine.lock.json") ? "engine.lock.json" : "");
  const result = await verifyLiveDeploy({
    url,
    expected,
    marker: flags.marker || "/build.json",
    lock,
    timeoutMs: Number.isFinite(flags.timeoutMs) && flags.timeoutMs > 0 ? flags.timeoutMs : 15000,
  });
  console.log(formatResult(result));
  return result.ok ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().then((code) => process.exit(code));
}
