import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * On-demand revalidation for the CMS webhook.
 *
 * Disabled unless `REVALIDATE_SECRET` exists, so a fork cannot revalidate on an
 * unauthenticated endpoint. Paths are allowlisted rather than trusted: a caller
 * with the secret still cannot flush arbitrary URLs.
 */
const STATIC_PATHS = [
  "/",
  "/news",
  "/matches",
  "/leagues",
  "/transfers",
  "/cosplay",
  "/events",
  "/gaming-tech",
] as const;

const ARTICLE_PATH = /^\/news\/[a-z0-9][a-z0-9-]{0,120}$/;

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function authorised(request: NextRequest, secret: string): boolean {
  const provided =
    request.headers.get("x-revalidate-secret") ??
    request.nextUrl.searchParams.get("secret") ??
    "";
  if (!provided) return false;
  return timingSafeEqual(digest(provided), digest(secret));
}

function noStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "cache-control": "no-store, max-age=0", "x-robots-tag": "noindex" },
  });
}

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;

  if (!secret) {
    return noStore(
      {
        ok: false,
        error: "revalidation disabled",
        hint: "Set REVALIDATE_SECRET to enable /api/revalidate.",
      },
      503,
    );
  }

  if (!authorised(request, secret)) {
    return noStore({ ok: false, error: "unauthorised" }, 401);
  }

  let payload: unknown = {};
  try {
    payload = await request.json();
  } catch {
    // An empty body means "refresh the hubs", which is the common webhook case.
  }

  if (payload !== null && typeof payload !== "object") {
    return noStore({ ok: false, error: "body must be a JSON object" }, 400);
  }

  const body = (payload ?? {}) as { paths?: unknown; tags?: unknown };

  const requested = Array.isArray(body.paths) ? body.paths : [...STATIC_PATHS];
  const paths = requested.filter(
    (path): path is string =>
      typeof path === "string" &&
      ((STATIC_PATHS as readonly string[]).includes(path) || ARTICLE_PATH.test(path)),
  );

  if (paths.length === 0) {
    return noStore({ ok: false, error: "no allowlisted paths in request" }, 400);
  }

  const tags = Array.isArray(body.tags)
    ? body.tags.filter((tag): tag is string => typeof tag === "string" && tag.length < 64)
    : [];

  const revalidated: string[] = [];
  for (const path of paths) {
    revalidatePath(path);
    revalidated.push(path);
  }
  for (const tag of tags) {
    // Next 16 requires an explicit cache-life profile; `max` flushes fully.
    revalidateTag(tag, "max");
  }

  return noStore({
    ok: true,
    revalidated,
    tags,
    now: new Date().toISOString(),
  });
}

export function GET() {
  return noStore({ ok: false, error: "method not allowed" }, 405);
}
