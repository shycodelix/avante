#!/usr/bin/env node
/**
 * Secret preflight.
 *
 * Prints which environment variables a deployment needs, and whether each one is
 * present — never the value. Run before a deploy, or in CI with `--strict` to
 * fail when a required group is incomplete.
 *
 * Optional groups degrade honestly: without a PandaScore token the board shows
 * Dota 2 only, without KV the cache is process-local, and without a sync secret
 * the manual endpoint answers 503.
 */

const GROUPS = [
  {
    name: "Scores provider",
    required: true,
    vars: ["PANDASCORE_TOKEN"],
    consequence: "only providers that need no token (OpenDota) contribute fixtures",
  },
  {
    name: "Shared cache",
    required: false,
    vars: ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
    consequence: "the cache stays per-instance instead of shared across regions",
  },
  {
    name: "Rust aggregator",
    required: false,
    vars: ["ESPORTS_AGGREGATOR_URL"],
    consequence: "the TypeScript fallback runs in Node instead of the Rust function",
  },
  {
    name: "Sync authorisation",
    required: false,
    vars: ["CRON_SECRET", "ESPORTS_SYNC_SECRET"],
    consequence: "manual sync and cron return 503",
  },
  {
    name: "Alerting",
    required: false,
    vars: ["ESPORTS_ALERT_WEBHOOK"],
    consequence: "failed syncs are only visible in the health endpoint",
  },
];

const strict = process.argv.includes("--strict");
let missingRequired = false;

for (const group of GROUPS) {
  const present = group.vars.filter((name) => Boolean(process.env[name]?.trim()));
  const complete = present.length === group.vars.length;
  const marker = complete ? "✓" : group.required ? "✗" : "○";

  console.log(`${marker} ${group.name.padEnd(20)} ${present.length}/${group.vars.length} set`);

  if (!complete) {
    console.log(`    missing: ${group.vars.filter((name) => !present.includes(name)).join(", ")}`);
    console.log(`    effect:  ${group.consequence}`);
    if (group.required) missingRequired = true;
  }
}

console.log("\nValues are never printed. Set secrets in the hosting dashboard, not in a file.");

if (strict && missingRequired) {
  console.error("\npreflight failed: a required secret group is incomplete.");
  process.exit(1);
}
