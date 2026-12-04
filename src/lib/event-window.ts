/**
 * The calendar's date presets.
 *
 * A window is measured from the desk's reference instant rather than the
 * reader's clock, so a preset link shows the same dates on a phone in Manila and
 * on the server that rendered it. Both windows mean "from today on": an event
 * that has finished is not a place we will be next, and the default view (no
 * preset) still lists the whole calendar.
 */

export const EVENT_WINDOWS = ["month", "30d"] as const;

export type EventWindow = (typeof EVENT_WINDOWS)[number] | "all";

const DAY = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Manila",
});

/** The calendar day an instant falls on in the desk's own timezone. */
function manilaDay(iso: string): string | undefined {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : DAY.format(date);
}

export function inEventWindow(
  iso: string,
  referenceIso: string,
  window: EventWindow,
): boolean {
  if (window === "all") return true;

  const day = manilaDay(iso);
  const today = manilaDay(referenceIso);
  // An unparseable date is shown rather than silently dropped from the calendar.
  if (!day || !today) return true;
  if (day < today) return false;

  if (window === "month") return day.slice(0, 7) === today.slice(0, 7);

  const days =
    (Date.parse(`${day}T00:00:00.000Z`) - Date.parse(`${today}T00:00:00.000Z`)) /
    86_400_000;
  return days <= 30;
}
