/**
 * Route-level loading skeleton.
 *
 * Reserves the header's height so the first paint cannot shift the page, and is
 * marked `aria-busy` so assistive tech announces the wait instead of reading a
 * half-built layout.
 */
export default function Loading() {
  return (
    <div className="wrap py-16" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading this desk…</span>
      <div className="h-2 w-24 animate-pulse bg-bone/15" />
      <div className="mt-8 h-10 w-[min(28rem,78%)] animate-pulse bg-bone/10" />
      <div className="mt-4 h-10 w-[min(20rem,58%)] animate-pulse bg-bone/10" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="border border-bone/10">
            <div className="aspect-[16/10] animate-pulse bg-bone/5" />
            <div className="space-y-3 p-4">
              <div className="h-2 w-16 animate-pulse bg-bone/15" />
              <div className="h-4 w-4/5 animate-pulse bg-bone/10" />
              <div className="h-2 w-2/3 animate-pulse bg-bone/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
