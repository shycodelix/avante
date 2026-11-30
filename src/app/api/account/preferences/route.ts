import { NextResponse, type NextRequest } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { toSessionUser, updateUser, type UserPatch } from "@/lib/auth/store";
import { titles } from "@/data/catalogue";
import type { TitleId } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Upper bounds so a crafted body cannot grow a profile without limit. */
const LIMITS = { favoriteGames: 24, followedTeams: 100, bookmarkedArticles: 300 } as const;

const TITLE_IDS = new Set<string>(titles.map((title) => title.id));

function strings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const cleaned = value.filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "");
  return Array.from(new Set(cleaned));
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
}

/**
 * `POST /api/account/preferences`
 *
 * Toggles are idempotent per call: the client sends the item it wants flipped and
 * renders whatever comes back, so two tabs cannot disagree about the result.
 */
export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to save favourites, follows and bookmarks." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const patch: UserPatch = {};
  const action = typeof body.action === "string" ? body.action : undefined;

  if (action === "toggle-bookmark") {
    const slug = typeof body.articleSlug === "string" ? body.articleSlug.trim() : "";
    if (!slug) return NextResponse.json({ error: "articleSlug is required" }, { status: 400 });
    patch.bookmarkedArticles = toggle(user.bookmarkedArticles, slug).slice(
      0,
      LIMITS.bookmarkedArticles,
    );
  } else if (action === "toggle-follow") {
    const teamId = typeof body.teamId === "string" ? body.teamId.trim() : "";
    if (!teamId) return NextResponse.json({ error: "teamId is required" }, { status: 400 });
    patch.followedTeams = toggle(user.followedTeams, teamId).slice(0, LIMITS.followedTeams);
  } else if (action === "toggle-favorite") {
    const titleId = typeof body.titleId === "string" ? body.titleId : "";
    if (!TITLE_IDS.has(titleId)) {
      return NextResponse.json({ error: "Unknown title" }, { status: 400 });
    }
    patch.favoriteGames = toggle(user.favoriteGames, titleId).slice(0, LIMITS.favoriteGames) as TitleId[];
  } else if (action === "set") {
    const favoriteGames = strings(body.favoriteGames)?.filter((id) => TITLE_IDS.has(id));
    const followedTeams = strings(body.followedTeams);
    const bookmarkedArticles = strings(body.bookmarkedArticles);

    if (favoriteGames) {
      patch.favoriteGames = favoriteGames.slice(0, LIMITS.favoriteGames) as TitleId[];
    }
    if (followedTeams) patch.followedTeams = followedTeams.slice(0, LIMITS.followedTeams);
    if (bookmarkedArticles) {
      patch.bookmarkedArticles = bookmarkedArticles.slice(0, LIMITS.bookmarkedArticles);
    }
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const updated = await updateUser(user.id, patch);
  if (!updated) {
    return NextResponse.json(
      { error: "That account is no longer stored. Sign in again." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { user: toSessionUser(updated) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
