/**
 * Failure alerting.
 *
 * When `ESPORTS_ALERT_WEBHOOK` is set, a failed or degraded sync posts one short
 * message to it. The cooldown is process-local, which is enough to stop an hourly
 * cron with several failing providers from turning into a flood per instance.
 * No payload, token or upstream body is ever sent.
 */

export interface AlertDetails {
  source: string;
  error?: string;
  counts: { fixtures: number; live: number; stats: number; circuits: number };
  failedProviders: string[];
}

const COOLDOWN_MS = Number(process.env.ESPORTS_ALERT_COOLDOWN_MS ?? 30 * 60 * 1_000);

let lastSentAt = 0;

export function alertingConfigured(): boolean {
  return Boolean(process.env.ESPORTS_ALERT_WEBHOOK);
}

export async function notifyEsportsFailure(
  details: AlertDetails,
): Promise<"sent" | "skipped" | "failed"> {
  const webhook = process.env.ESPORTS_ALERT_WEBHOOK;
  if (!webhook) return "skipped";
  if (Date.now() - lastSentAt < COOLDOWN_MS) return "skipped";

  const lines = [
    "Avante esports sync failed",
    `source: ${details.source}`,
    `fixtures: ${details.counts.fixtures} · live: ${details.counts.live} · stats: ${details.counts.stats} · circuits: ${details.counts.circuits}`,
  ];
  if (details.failedProviders.length > 0) {
    lines.push(`providers: ${details.failedProviders.join(", ")}`);
  }
  if (details.error) lines.push(`error: ${details.error}`);

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: lines.join("\n") }),
      signal: AbortSignal.timeout(3_000),
      cache: "no-store",
    });
    if (!response.ok) return "failed";
    lastSentAt = Date.now();
    return "sent";
  } catch {
    return "failed";
  }
}

/** Test hook. */
export function resetAlertCooldown(): void {
  lastSentAt = 0;
}
