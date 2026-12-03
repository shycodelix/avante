import { cn } from "@/lib/cn";

/**
 * Loading placeholders.
 *
 * Server pages stream, so a route-level `loading.tsx` renders while the snapshot
 * is read. The shapes mirror the real cards and table rows — same borders, same
 * rhythm — so the swap does not move the page. Marked `aria-busy` and hidden from
 * assistive tech, with one live status message instead.
 */
export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block animate-pulse bg-bone/[0.07]", className)}
    />
  );
}

function SkeletonCard() {
  return (
    <div className="border border-bone/10 bg-ink-2 p-5">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-2.5 w-16" />
        <SkeletonBlock className="h-2.5 w-10" />
      </div>
      <SkeletonBlock className="mt-5 h-5 w-3/4" />
      <SkeletonBlock className="mt-2 h-3 w-1/2" />
      <div className="mt-6 grid grid-cols-3 gap-3">
        <SkeletonBlock className="h-3" />
        <SkeletonBlock className="h-3" />
        <SkeletonBlock className="h-3" />
      </div>
    </div>
  );
}

export function PageSkeleton({
  title,
  rows = 6,
}: {
  title: string;
  rows?: number;
}) {
  return (
    <div className="wrap py-16 md:py-24" aria-busy="true">
      <span className="sr-only" role="status">
        Loading {title}…
      </span>
      <SkeletonBlock className="h-2.5 w-20" />
      <SkeletonBlock className="mt-5 h-12 w-2/3 max-w-xl" />
      <SkeletonBlock className="mt-4 h-3 w-1/2 max-w-md" />

      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>

      <div className="mt-10 border border-bone/10 p-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-bone/8 py-3 last:border-0">
            <SkeletonBlock className="h-3 w-5" />
            <SkeletonBlock className="h-3 w-8" />
            <SkeletonBlock className="h-3 flex-1" />
            <SkeletonBlock className="h-3 w-10" />
            <SkeletonBlock className="hidden h-3 w-16 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
