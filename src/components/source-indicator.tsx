import { cn } from "@/lib/cn";

/**
 * Source and credibility indicator for the transfer wire.
 *
 * Three pips rather than a percentage: a rumour is not "40% true", it is
 * unverified, and the UI should not imply otherwise. The byline sits next to it
 * so a reader can see who is behind the claim.
 */
const LEVELS = {
  high: { filled: 3, label: "High confidence", tone: "text-bone/80" },
  medium: { filled: 2, label: "Medium confidence", tone: "text-bone/60" },
  low: { filled: 1, label: "Unverified", tone: "text-bone/45" },
} as const;

export type Credibility = keyof typeof LEVELS;

export function SourceIndicator({
  credibility,
  reportedBy,
  sources,
  className,
}: {
  credibility: Credibility;
  reportedBy: string;
  sources?: string[];
  className?: string;
}) {
  const level = LEVELS[credibility];

  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        className="flex items-end gap-[2px]"
        aria-hidden
      >
        {[0, 1, 2].map((pip) => (
          <span
            key={pip}
            className={cn(
              "w-[3px]",
              pip === 0 && "h-1.5",
              pip === 1 && "h-2.5",
              pip === 2 && "h-3.5",
              pip < level.filled ? "bg-bone/70" : "bg-bone/15",
            )}
          />
        ))}
      </span>
      <span className="min-w-0 leading-tight">
        <span className={cn("block text-[10px]", level.tone)}>{level.label}</span>
        <span className="block truncate text-[9px] text-bone/30">
          {reportedBy}
          {sources && sources.length > 0 ? ` + ${sources.length} more` : ""}
        </span>
      </span>
    </span>
  );
}
