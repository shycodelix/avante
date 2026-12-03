import { cn } from "@/lib/cn";
import { formatRelative } from "@/lib/format";

/**
 * "Synced 12m ago".
 *
 * Server-rendered on purpose: the timestamp is the render's own clock, so a
 * cached page states how old its snapshot actually is rather than how long the
 * visitor has had the tab open. A stale snapshot says so instead of pretending
 * to be current, and an empty string renders nothing at all.
 */
export function FreshnessBadge({
  fetchedAt,
  stale = false,
  source,
  now,
  className,
}: {
  fetchedAt: string;
  stale?: boolean;
  source?: string;
  /** Injectable clock, used by tests and by pages that pin their render time. */
  now?: number;
  className?: string;
}) {
  if (!fetchedAt || !Number.isFinite(Date.parse(fetchedAt))) return null;

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-[10px] text-bone/57", className)}
      title={
        stale
          ? "Serving the last verified snapshot while a refresh runs"
          : "Last successful aggregation"
      }
    >
      <span
        className={cn("h-1 w-1 rounded-full", stale ? "bg-cobalt" : "bg-bone/40")}
        aria-hidden
      />
      Synced {formatRelative(fetchedAt, now)}
      {stale ? " · refreshing" : ""}
      {source && source !== "cache" ? ` · ${source}` : ""}
    </span>
  );
}
