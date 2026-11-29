import { cn } from "@/lib/cn";
import type { LiveBoard } from "@/lib/esports/types";
import { formatDate, formatTime } from "@/lib/format";

/**
 * Honest freshness stamp.
 *
 * The one thing a live board must never do is imply it is fresher than it is.
 * When every provider failed, this says so and names the fallback instead of
 * showing a stale score with a green dot next to it.
 */
export function DataFreshness({
  board,
  className,
}: {
  board: LiveBoard;
  className?: string;
}) {
  const live = board.health.filter((entry) => entry.ok && entry.id !== "seed");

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
        {board.degraded ? "Curated fixture set" : "Live feeds"}
      </span>
      <span aria-hidden>·</span>
      <span className="tnum">
        Updated {formatDate(board.generatedAt)} {formatTime(board.generatedAt)} PHT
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
