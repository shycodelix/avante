import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import {
  MAX_REVALIDATE_PATHS,
  MAX_REVALIDATE_TAGS,
  parseRevalidate,
  revalidateAuthorised,
  revalidateConfigured,
} from "@/lib/revalidate";

/**
 * `POST /api/revalidate` — refresh chosen pages and cache tags on demand.
 *
 * The general sibling of the WordPress hook: a deploy step, a different CMS or
 * an operator can ask for `/news` and `wordpress:posts` to be rebuilt without a
 * new release. The secret is `REVALIDATE_SECRET`, falling back to
 * `WORDPRESS_WEBHOOK_SECRET`; without either the route answers 503 rather than
 * exposing a hook anyone could fire.
 *
 * Body:
 *   { "paths": ["/news", "/leagues"], "tags": ["wordpress:posts"] }
 *
 * `path` / `tag` are accepted as single values for a one-line webhook.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      configured: revalidateConfigured(),
      method: "POST",
      accepts: {
        paths: `same-site paths, up to ${MAX_REVALIDATE_PATHS}`,
        tags: `cache tags, up to ${MAX_REVALIDATE_TAGS}`,
        secret: ["X-Revalidate-Secret header", "Authorization: Bearer", "?token="],
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  if (!revalidateConfigured()) {
    return NextResponse.json(
      {
        error: "On-demand revalidation is not configured",
        hint: "Set REVALIDATE_SECRET (or WORDPRESS_WEBHOOK_SECRET) and send it with the request.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!revalidateAuthorised(request.headers, request.nextUrl.searchParams)) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body must be JSON: { \"paths\": [...], \"tags\": [...] }" },
      { status: 400 },
    );
  }

  const plan = parseRevalidate(body);
  if (!plan.ok) {
    return NextResponse.json({ error: plan.error }, { status: 400 });
  }

  for (const path of plan.paths) revalidatePath(path);
  for (const tag of plan.tags) revalidateTag(tag, "max");

  return NextResponse.json(
    {
      revalidated: true,
      paths: plan.paths,
      tags: plan.tags,
      checkedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
