import Link from "next/link";

import { cn } from "@/lib/cn";

/**
 * The honest empty state.
 *
 * A route that has no verified upstream data does not render seeded filler and
 * does not 404: it says so plainly and offers the sections that do have data.
 */
export function EmptyState({
  title = "No verified data currently available for this section",
  description = "This desk publishes only data confirmed by an upstream source. It is empty right now, so it is hidden from navigation until a source answers.",
  links,
  className,
}: {
  title?: string;
  description?: string;
  links?: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border border-bone/12 bg-ink-2 p-8 md:p-12",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-bone/55">
        <span className="h-1.5 w-1.5 bg-chrome" aria-hidden />
        Nothing verified yet
      </p>
      <h2 className="mt-4 max-w-xl font-display text-[clamp(1.5rem,3vw,2.1rem)] leading-[1.06] tracking-[-0.035em] text-bone">
        {title}
      </h2>
      <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/66">{description}</p>

      {links && links.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-bone/10 pt-5 text-[12px]">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-bone/80 underline decoration-chrome decoration-2 underline-offset-4 transition-colors hover:text-bone"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
