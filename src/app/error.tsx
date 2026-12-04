"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * The boundary a failed render falls into — a provider throwing inside a server
 * component, a payload the normalizers never expected. `reset()` retries the
 * segment; the shell above it (header, ticker, footer) is untouched.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="wrap py-16 md:py-24">
      <p className="flex items-center gap-2 text-[11px] text-bone/50">
        <span className="h-1.5 w-1.5 bg-cobalt" aria-hidden />
        Something broke
      </p>
      <h1 className="display-xl mt-5 max-w-[18ch]">This page could not be rendered</h1>
      <p className="mt-5 max-w-2xl text-sm leading-relaxed text-bone/55">
        An upstream source or an unexpected payload took the segment down. Retry first — most
        provider faults are momentary. If it keeps happening, write to{" "}
        <a
          href="mailto:avanteesports@gmail.com"
          className="text-bone underline decoration-bone/25 underline-offset-4 transition-colors hover:decoration-cobalt"
        >
          avanteesports@gmail.com
        </a>
        {error.digest ? (
          <>
            {" "}
            with the reference{" "}
            <span className="tnum text-bone/70">{error.digest}</span>
          </>
        ) : null}
        .
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="border border-bone/20 px-4 py-2 text-[12px] text-bone transition-colors hover:border-cobalt"
        >
          Try again
        </button>
        <Link
          href="/status"
          className="text-[12px] text-bone/55 underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
        >
          Check the feeds on /status
        </Link>
      </div>
    </div>
  );
}
