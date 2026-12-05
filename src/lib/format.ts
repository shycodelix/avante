/**
 * All dates are stored as ISO/UTC and rendered in the organisation's home
 * timezone. Pinning the timezone keeps server output and client hydration
 * identical — never format with the visitor's locale here.
 */
const TIME_ZONE = "Asia/Manila";
const LOCALE = "en-GB";

const dayMonth = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const weekdayDayMonth = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const dayMonthYear = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const monthYear = new Intl.DateTimeFormat(LOCALE, {
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const monthOnly = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  timeZone: TIME_ZONE,
});

const dayNumber = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  timeZone: TIME_ZONE,
});

const timeOnly = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TIME_ZONE,
});

export function formatDayMonth(iso: string): string {
  return dayMonth.format(new Date(iso));
}

export function formatDate(iso: string): string {
  return dayMonthYear.format(new Date(iso));
}

export function formatWeekday(iso: string): string {
  return weekdayDayMonth.format(new Date(iso));
}

export function formatMonth(iso: string): string {
  return monthYear.format(new Date(iso));
}

export function formatMonthShort(iso: string): string {
  return monthOnly.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return timeOnly.format(new Date(iso));
}

/** "Sun 22 Nov · 18:00" */
export function formatKickoff(iso: string): string {
  return `${weekdayDayMonth.format(new Date(iso))} · ${timeOnly.format(new Date(iso))}`;
}

/** "20–23 Nov 2026", measured in the desk's timezone, not the reader's. */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (startIso === endIso) return dayMonthYear.format(start);

  // Comparing in Manila, not UTC: 30 Nov 17:00–20:00 UTC is one day (1 Dec) on
  // the desk's clock, and UTC month arithmetic would print "30–1 Dec".
  if (dayNumber.format(start) === dayNumber.format(end)) return dayMonthYear.format(start);
  if (monthOnly.format(start) === monthOnly.format(end)) {
    return `${dayNumber.format(start)}–${dayMonthYear.format(end)}`;
  }
  return `${dayMonth.format(start)} – ${dayMonthYear.format(end)}`;
}

/**
 * The calendar's date column for an event: the big figure and the line under it.
 *
 * Event dates are plain calendar days, so they are read as UTC days. A range that
 * crosses a month names both months ("Nov – Dec 2") because the month heading
 * above the row only names the start: "30–2" would not say which 30 or which 2.
 */
export function eventDayParts(
  startDate: string,
  endDate: string,
): { figure: string; caption: string } {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const startDay = start.getUTCDate();

  if (startDate === endDate) {
    return { figure: String(startDay), caption: monthOnly.format(start) };
  }
  if (startDate.slice(0, 7) !== endDate.slice(0, 7)) {
    return {
      figure: String(startDay),
      caption: `${monthOnly.format(start)} – ${monthOnly.format(end)} ${end.getUTCDate()}`,
    };
  }
  return {
    figure: `${startDay}–${end.getUTCDate()}`,
    caption: monthOnly.format(start),
  };
}

export function formatDuration(minutes: number): string {
  return `${minutes} min read`;
}

/**
 * "in 2h 15m" / "40m ago" / "now".
 *
 * Takes an explicit reference instant rather than reading the clock, so the
 * server and the build agree on what "soon" means. The ticker measures against
 * `LiveBoard.generatedAt`, which is the read's own timestamp.
 */
export function formatCountdown(targetIso: string, fromIso: string): string {
  const delta = Date.parse(targetIso) - Date.parse(fromIso);
  if (!Number.isFinite(delta)) return "";

  const minutes = Math.round(Math.abs(delta) / 60_000);
  if (minutes < 1) return "now";

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  const span =
    days > 0
      ? `${days}d ${hours}h`
      : hours > 0
        ? `${hours}h ${mins}m`
        : `${mins}m`;

  return delta >= 0 ? `in ${span}` : `${span} ago`;
}

/** "2h 30m" from a minute count, used for series blocks. */
export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}
