"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui-button";

/**
 * Route-level error boundary.
 *
 * Keeps the shell (header, footer) usable, shows the digest so a report can be
 * matched to a server log, and never leaks a stack trace to the visitor.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaced in the browser console and, on Vercel, in the function logs.
    console.error("[avante] route error", error);
  }, [error]);

  return (
    <div className="wrap flex min-h-[60vh] flex-col justify-center py-20">
      <p className="flex items-center gap-2 text-[11px] text-bone/75">
        <span className="h-1.5 w-1.5 bg-live" aria-hidden />
        Something broke on this desk
      </p>
      <h1 className="display-lg mt-4 max-w-[22ch]">This page failed to load.</h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-bone/75">
        The rest of the site is still up. Try again — if it keeps failing, the
        error has been logged and we can trace it.
      </p>
      {error.digest && (
        <p className="mt-3 text-[11px] text-bone/69">
          Reference <span className="text-bone/84 tnum">{error.digest}</span>
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button href="/" variant="ghost">
          Back to the studio
        </Button>
      </div>
    </div>
  );
}
