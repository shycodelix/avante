import { cn } from "@/lib/cn";
import type { CreatorProfile } from "@/lib/types";

/**
 * Creator / leadership card for the agency roster.
 *
 * No follower counts. Numbers that were not verified at publication are worse
 * than no numbers: they age badly and they are the first thing a partner checks.
 * The card leads with what the person actually makes.
 */
export function CreatorCard({ creator }: { creator: CreatorProfile }) {
  const initials = creator.handle.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase();

  return (
    <article className="group flex flex-col border border-bone/10 bg-ink-2 p-5 transition-colors hover:border-bone/25">
      <header className="flex items-start justify-between gap-3">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center border font-display text-[13px] font-bold tracking-tight"
          style={{
            color: creator.accent,
            borderColor: `color-mix(in srgb, ${creator.accent} 45%, transparent)`,
            backgroundColor: `color-mix(in srgb, ${creator.accent} 12%, transparent)`,
          }}
        >
          {initials}
        </span>
        <span
          className={cn(
            "text-[9px] uppercase tracking-[0.1em]",
            creator.kind === "leadership" ? "text-cobalt" : "text-bone/30",
          )}
        >
          {creator.kind === "leadership" ? "Leadership" : "Roster"}
        </span>
      </header>

      <h3 className="mt-4 font-display text-lg leading-none tracking-[-0.03em] text-bone">
        {creator.handle}
      </h3>
      <p className="mt-1 text-[10px] text-bone/40">{creator.role}</p>

      <p className="mt-3 text-[12px] leading-relaxed text-bone/55">{creator.bio}</p>

      <dl className="mt-auto space-y-2 border-t border-bone/10 pt-3 text-[10px]">
        <div className="flex gap-2">
          <dt className="w-14 shrink-0 text-bone/30">Focus</dt>
          <dd className="text-bone/60">{creator.focus}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-14 shrink-0 text-bone/30">Channels</dt>
          <dd className="text-bone/60">{creator.channels.join(" · ")}</dd>
        </div>
      </dl>
    </article>
  );
}
