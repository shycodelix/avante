/**
 * The loading state every provider-backed route shows while its fetches run.
 *
 * One shared skeleton instead of a different spinner per route: the reader
 * learns one shape, and a slow provider can never leave a route blank. It is
 * inert markup — no client JS — so it paints even while the data is in flight.
 */
export function RouteSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <header className="relative overflow-hidden border-b border-bone/10">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" aria-hidden />
        <div className="wrap relative pb-10 pt-10 md:pb-16 md:pt-16">
          <div className="flex items-center gap-2 text-[11px] text-bone/50">
            <span className="h-1.5 w-1.5 animate-pulse bg-cobalt" aria-hidden />
            {label}
          </div>
          <div className="mt-5 h-12 w-64 max-w-full animate-pulse bg-bone/10" aria-hidden />
          <div className="mt-5 h-4 w-full max-w-xl animate-pulse bg-bone/5" aria-hidden />
        </div>
      </header>

      <div className="wrap py-12 md:py-16" aria-hidden>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="border border-bone/10 bg-ink-2 p-5">
              <div className="h-3 w-20 animate-pulse bg-bone/10" />
              <div className="mt-4 h-5 w-3/4 animate-pulse bg-bone/10" />
              <div className="mt-3 h-3 w-1/2 animate-pulse bg-bone/5" />
              <div className="mt-6 h-3 w-24 animate-pulse bg-bone/5" />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading — live data is being fetched from the providers.</span>
      </div>
    </div>
  );
}
