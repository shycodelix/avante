"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

const STORAGE_KEY = "avante:followed-teams";

/**
 * Follow a team.
 *
 * The site has an account store, but following a team must work signed out and
 * on a static page, so the list lives on the reader's own device. Nothing is
 * sent anywhere and nothing claims to be synced: the label says where it is
 * kept, and a reader who clears site data starts clean.
 */
export function FollowTeamButton({ slug, name }: { slug: string; name: string }) {
  const [following, setFollowing] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
      setFollowing(Array.isArray(saved) && saved.includes(slug));
    } catch {
      setFollowing(false);
    }
  }, [slug]);

  function toggle() {
    const next = !following;
    setFollowing(next);

    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
      const list = Array.isArray(saved)
        ? saved.filter((entry): entry is string => typeof entry === "string" && entry !== slug)
        : [];
      if (next) list.push(slug);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Storage can be unavailable (private mode, a full disk). The button still
      // reflects the click for this page view rather than failing silently.
    }
  }

  if (following === undefined) {
    return (
      <span className="border border-bone/15 px-3 py-1.5 text-[11px] text-bone/40" aria-hidden>
        Follow
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={following}
      aria-label={following ? `Unfollow ${name}` : `Follow ${name}`}
      className={cn(
        "inline-flex items-center gap-2 border px-3 py-1.5 text-[11px] transition-colors",
        following
          ? "border-cobalt bg-cobalt/15 text-bone"
          : "border-bone/20 text-bone/75 hover:border-bone/45 hover:text-bone",
      )}
    >
      <span
        aria-hidden
        className={cn("h-1.5 w-1.5 rounded-full", following ? "bg-cobalt" : "bg-bone/40")}
      />
      {following ? "Following" : "Follow"}
    </button>
  );
}
