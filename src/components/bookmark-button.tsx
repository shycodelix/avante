"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import type { SessionUser } from "@/lib/types";

interface SessionPayload {
  authenticated: boolean;
  user: SessionUser | null;
}

/**
 * Save a story to the reader's account.
 *
 * Signed-out readers get a link to the account panel instead of a dead button,
 * and the saved state is read once on mount so the page itself stays static.
 */
export function BookmarkButton({ slug, className }: { slug: string; className?: string }) {
  const [signedIn, setSignedIn] = useState<boolean | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string>();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", {
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: SessionPayload | null) => {
        if (!active) return;
        setSignedIn(Boolean(payload?.authenticated));
        setSaved(Boolean(payload?.user?.bookmarkedArticles.includes(slug)));
      })
      .catch(() => {
        if (active) setSignedIn(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function toggle() {
    setPending(true);
    setNote(undefined);
    try {
      const response = await fetch("/api/account/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle-bookmark", articleSlug: slug }),
        signal: AbortSignal.timeout(12_000),
      });
      const payload = (await response.json()) as { user?: SessionUser; error?: string };
      if (!response.ok || !payload.user) {
        setNote(payload.error ?? "Could not save that.");
        return;
      }
      setSaved(payload.user.bookmarkedArticles.includes(slug));
    } catch {
      setNote("The connection dropped. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (signedIn === undefined) {
    return (
      <span className={cn("text-[11px] text-bone/25", className)} aria-hidden>
        Save
      </span>
    );
  }

  if (!signedIn) {
    return (
      <Link
        href="/account"
        className={cn(
          "inline-flex items-center gap-1.5 border border-bone/15 px-2 py-1 text-[11px] text-bone/50 transition-colors hover:border-bone/40 hover:text-bone",
          className,
        )}
      >
        Sign in to save
      </Link>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={saved}
        className={cn(
          "inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] transition-colors disabled:opacity-50",
          saved
            ? "border-cobalt bg-cobalt/15 text-bone"
            : "border-bone/15 text-bone/55 hover:border-bone/40 hover:text-bone",
        )}
      >
        {saved ? "Saved" : "Save"}
      </button>
      {note && <span className="text-[10px] text-live/90">{note}</span>}
    </span>
  );
}
