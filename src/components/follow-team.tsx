"use client";

import { useCallback, useSyncExternalStore } from "react";

import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/use-hydrated";

const STORAGE_KEY = "avante:followed-teams";
const CHANGE_EVENT = "avante:followed-teams-change";
let fallbackFollowed = new Set<string>();

/** Follow a team using only this reader's device; nothing is sent or synced. */
export function FollowTeamButton({ slug, name }: { slug: string; name: string }) {
  const hydrated = useHydrated();
  const following = useSyncExternalStore(
    subscribeFollowed,
    useCallback(() => readFollowedTeams().includes(slug), [slug]),
    getServerFollowing,
  );

  function toggle() {
    const next = !following;
    const list = readFollowedTeams().filter((entry) => entry !== slug);
    if (next) list.push(slug);
    fallbackFollowed = new Set(list);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Keep the state for this page view when browser storage is unavailable.
    }

    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  if (!hydrated) {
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

function subscribeFollowed(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readFollowedTeams(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((entry): entry is string => typeof entry === "string")
      : [];
  } catch {
    return [...fallbackFollowed];
  }
}

function getServerFollowing(): boolean {
  return false;
}
