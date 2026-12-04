import { cn } from "@/lib/cn";
import type { LiveBoard } from "@/lib/esports/types";
import { formatCountdown, formatDate, formatTime } from "@/lib/format";

/**
 * Honest freshness stamp.
 *
 * The one thing a live board must never do is imply it is fresher than it is.
 * When no provider returned data, this says so instead of implying that a
 * cached or placeholder fixture is live.
 *
 * The visible figure is a relative age — "Updated 4m ago" answers the question
 * a reader actually has — with the exact PHT timestamp kept in `title` for
 * anyone who needs the instant.
 */
export function DataFreshness({
  board,
  className,
}: {
  board: LiveBoard;
  className?: string;
}) {
  const live = board.health.filter((entry) => entry.ok);
  const absolute = `Updated ${formatDate(board.generatedAt)} ${formatTime(board.generatedAt)} PHT`;
  const relative = formatCountdown(board.generatedAt, new Date().toISOString());

  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-bone/35",
        className,
      )}
    >
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "h-1 w-1 rounded-full",
            board.degraded ? "bg-bone/40" : "bg-cobalt",
          )}
          aria-hidden
        />
        {board.degraded ? "No provider data" : "Live feeds"}
      </span>
      <span aria-hidden>·</span>
      <span className="tnum" title={absolute}>
        Updated {relative}
      </span>
      {live.length > 0 && (
        <>
          <span aria-hidden>·</span>
          <span>{live.map((entry) => entry.id).join(" + ")}</span>
        </>
      )}
    </p>
  );
}
