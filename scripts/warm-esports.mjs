#!/usr/bin/env node
/**
 * Deploy warm-up.
 *
 * Calls the sync endpoint once after a deployment so the first visitor does not
 * pay for a cold aggregation. Reads SITE_URL, and the shared secret from
 * ESPORTS_SYNC_SECRET (falling back to CRON_SECRET). Never prints the secret.
 *
 *   SITE_URL=https://avanteesports.vercel.app npm run warm:esports
 *   npm run warm:esports -- --cron
 */

const base = (process.env.SITE_URL ?? "https://avanteesports.vercel.app").replace(/\/+$/, "");
const secret = process.env.ESPORTS_SYNC_SECRET ?? process.env.CRON_SECRET;
const cron = process.argv.includes("--cron");
const path = cron ? "/api/cron/esports-sync" : "/api/esports/sync";

if (!secret) {
  console.error("No ESPORTS_SYNC_SECRET or CRON_SECRET set; refusing to call a protected endpoint.");
  process.exit(1);
}

const url = `${base}${path}`;
console.log(`Warming ${url} …`);

try {
  const response = await fetch(url, {
    method: cron ? "GET" : "POST",
    headers: { authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(120_000),
  });

  const body = await response.text();
  console.log(`HTTP ${response.status}`);
  console.log(body.slice(0, 4_000));

  if (!response.ok) process.exit(1);
} catch (error) {
  console.error(`Warm-up failed: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
