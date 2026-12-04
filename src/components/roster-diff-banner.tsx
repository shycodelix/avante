import type { RosterChange } from "@/lib/esports/roster-diff";

/**
 * Roster change notice.
 *
 * Appears only when the latest sync moved a starter, substitute or inactive
 * player in or out, and names both directions. No change means no banner: an
 * unchanged roster is not news.
 */
export function RosterDiffBanner({
  change,
  syncedAt,
}: {
  change: RosterChange | undefined;
  syncedAt?: string;
}) {
  if (!change?.changed) return null;

  return (
    <div
      role="status"
      className="mt-6 flex flex-col gap-2 border border-chrome/35 bg-chrome/[0.08] px-4 py-3 text-[11px] text-bone/80 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="uppercase tracking-[0.12em] text-chrome-text">Roster update</span>
        {change.joined.length > 0 && (
          <span>
            In: <span className="text-bone">{change.joined.join(", ")}</span>
          </span>
        )}
        {change.left.length > 0 && (
          <span>
            Out: <span className="text-bone">{change.left.join(", ")}</span>
          </span>
        )}
      </span>
      {syncedAt && (
        <span className="shrink-0 text-[10px] text-bone/55">Compared with the previous sync</span>
      )}
    </div>
  );
}
