/**
 * VLR team-match extractor.
 *
 * VLR's team match list is server-rendered cards. This parser reads only what the
 * card states — event, stage, both clubs, both scores and the printed date/time —
 * and returns `null` for a date it cannot read rather than inventing one. The
 * parsed rows feed the opponent/result surfaces; they are not merged into the
 * aggregated snapshot, which stays on the API providers with team id contracts.
 */

export type VlrMatchStatus = "live" | "upcoming" | "completed";

export interface VlrMatch {
  id: string;
  url: string;
  event: string;
  stage: string;
  status: VlrMatchStatus;
  /** The date exactly as printed, e.g. `2026/12/04`. */
  dateLabel?: string;
  /** Printed start time, e.g. `10:00`. Kept as text because VLR omits a zone. */
  timeLabel?: string;
  home: { name: string; score: number | null };
  away: { name: string; score: number | null };
}

const BASE = "https://www.vlr.gg";

function text(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function read(chunk: string, pattern: RegExp): string | undefined {
  const raw = chunk.match(pattern)?.[1];
  return raw === undefined ? undefined : text(raw);
}

function statusOf(anchor: string): VlrMatchStatus {
  if (/match-item--live|mod-live/i.test(anchor)) return "live";
  if (/match-item--completed|mod-completed|mod-finished/i.test(anchor)) return "completed";
  return "upcoming";
}

export function parseVlrMatches(html: string): VlrMatch[] {
  const anchors =
    /<a\b[^>]*href="(\/\d+\/[^"]+)"[^>]*class="[^"]*wf-module-item[^"]*match-item[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  const matches: VlrMatch[] = [];

  for (const match of html.matchAll(anchors)) {
    const href = match[1];
    const chunk = match[2];
    const id = href.match(/^\/(\d+)\//)?.[1];
    if (!id) continue;

    const names = [...chunk.matchAll(/match-item-vs-team-name[^>]*>([\s\S]*?)<\/div>/g)]
      .map((entry) => text(entry[1]))
      .filter(Boolean);
    if (names.length < 2) continue;

    const scores = [...chunk.matchAll(/match-item-vs-team-score[^>]*>([\s\S]*?)<\/div>/g)].map(
      (entry) => {
        const value = text(entry[1]);
        return /^\d+$/.test(value) ? Number.parseInt(value, 10) : null;
      },
    );

    const dateLabel = read(chunk, /match-item-date[^>]*>([\s\S]*?)<\/div>/);
    const timeLabel = read(chunk, /match-item-time[^>]*>([\s\S]*?)<\/div>/);

    matches.push({
      id,
      url: `${BASE}${href}`,
      event: read(chunk, /match-item-event[^>]*>([\s\S]*?)<\/div>/) || "Event unlisted",
      stage: read(chunk, /match-item-event-series[^>]*>([\s\S]*?)<\/div>/) || "",
      status: statusOf(match[0]),
      ...(dateLabel ? { dateLabel } : {}),
      ...(timeLabel ? { timeLabel } : {}),
      home: { name: names[0], score: scores[0] ?? null },
      away: { name: names[1], score: scores[1] ?? null },
    });
  }

  return matches;
}

/** VLR timestamp: `2026/12/04 10:00` in the site's own (unstated) zone. */
export function parseVlrTimestamp(value: string): string | null {
  const match = value.match(/(\d{4})\/(\d{2})\/(\d{2})\s+(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const iso = `${year}-${month}-${day}T${hour.padStart(2, "0")}:${minute}:00Z`;
  return Number.isFinite(Date.parse(iso)) ? iso : null;
}
