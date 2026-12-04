"use client";

import { TeamBadge } from "@/components/team-badge";
import { teamById, titles } from "@/data/catalogue";
import { providerName } from "@/lib/account";
import { cn } from "@/lib/cn";
import type { SessionUser, Team, TitleId } from "@/lib/types";

function followedTeam(teamId: string): Team {
  const known = teamById.get(teamId);
  if (known) return known;
  return {
    id: teamId,
    name: teamId,
    short: teamId.slice(0, 3).toUpperCase(),
    titleId: "valorant",
    region: "Global",
    accent: "#6b7280",
  };
}

/**
 * The signed-in drawer's preference rows — the identity line, favourite
 * titles, followed teams and the saved-stories count with its sign-out
 * control. The drawer keeps the session state, the portal and the focus trap;
 * these rows only print what the reader has and post the toggle they were
 * tapped for.
 */
export function AccountPreferences({
  user,
  pending,
  onPatch,
  onSignOut,
}: {
  user: SessionUser;
  pending: boolean;
  onPatch: (body: Record<string, unknown>) => Promise<void> | void;
  onSignOut: () => Promise<void> | void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 border-b border-bone/10 pb-4">
        <span className="flex h-9 w-9 items-center justify-center bg-cobalt text-[11px] font-bold text-ink">
          {user.name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? "")
            .join("")}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] text-bone">{user.email}</p>
          <p className="text-[11px] text-bone/40">
            Signed in with {providerName(user.provider)}
          </p>
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
          Your titles
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {titles.slice(0, 10).map((title) => {
            const active = user.favoriteGames.includes(title.id as TitleId);
            return (
              <button
                key={title.id}
                type="button"
                disabled={pending}
                aria-pressed={active}
                onClick={() => onPatch({ action: "toggle-favorite", titleId: title.id })}
                className={cn(
                  "border px-2 py-1 text-[11px] transition-colors disabled:opacity-50",
                  active
                    ? "border-cobalt bg-cobalt/20 text-bone"
                    : "border-bone/15 text-bone/55 hover:border-bone/40 hover:text-bone",
                )}
              >
                {title.short}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
          Following · {user.followedTeams.length}
        </p>
        {user.followedTeams.length === 0 ? (
          <p className="mt-2 text-[12px] text-bone/45">
            No teams yet. Follow one from the matches board.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {user.followedTeams.map((teamId) => {
              const team = followedTeam(teamId);
              return (
                <li
                  key={teamId}
                  className="flex items-center justify-between gap-3 text-[12px]"
                >
                  <span className="flex min-w-0 items-center gap-2 text-bone/70">
                    <TeamBadge team={team} size="sm" />
                    <span className="truncate">{team.name}</span>
                  </span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => onPatch({ action: "toggle-follow", teamId })}
                    className="shrink-0 text-[11px] text-bone/40 transition-colors hover:text-live"
                  >
                    Unfollow
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bone/10 pt-4">
        <p className="text-[11px] text-bone/40">
          {user.bookmarkedArticles.length} saved{" "}
          {user.bookmarkedArticles.length === 1 ? "story" : "stories"}
        </p>
        <button
          type="button"
          onClick={() => onSignOut()}
          disabled={pending}
          className="border border-bone/15 px-2.5 py-1 text-[11px] text-bone/60 transition-colors hover:border-live/50 hover:text-bone disabled:opacity-50"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
