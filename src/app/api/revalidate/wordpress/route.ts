import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

/**
 * `POST /api/revalidate/wordpress` — the WordPress publish webhook.
 *
 * WordPress calls this when a post is published, updated or deleted, so the
 * newsroom refreshes immediately instead of waiting out its ISR window. The
 * secret comes from `WORDPRESS_WEBHOOK_SECRET`, as an `X-Webhook-Secret`
 * header, a bearer token or a `?token=` parameter. Nothing is revalidated
 * without it, and a deployment without the variable answers 503 rather than
 * serving a hook that anyone could fire.
 */
export const dynamic = "force-dynamic";

function authorised(request: NextRequest): boolean {
  const secret = process.env.WORDPRESS_WEBHOOK_SECRET?.trim();
  if (!secret) return false;

  const header = request.headers.get("x-webhook-secret")?.trim();
  const bearer = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  const query = request.nextUrl.searchParams.get("token")?.trim();

  return [header, bearer, query].some((given) => given === secret);
}

export async function POST(request: NextRequest) {
  if (!process.env.WORDPRESS_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json(
      {
        error: "WordPress revalidation is not configured",
        hint: "Set WORDPRESS_WEBHOOK_SECRET, then set the same value on the webhook in WordPress.",
      },
      { status: 503 },
    );
  }

  if (!authorised(request)) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }

  let slug: string | undefined;
  try {
    const body = (await request.json()) as { slug?: unknown; post?: { slug?: unknown } };
    const value = typeof body.slug === "string" ? body.slug : body.post?.slug;
    if (typeof value === "string" && value.trim()) slug = value.trim();
  } catch {
    // A webhook without a JSON body still refreshes the desk's lists.
  }

  revalidatePath("/");
  revalidatePath("/news");
  if (slug) revalidatePath(`/news/${slug}`);
  // The CMS reads use `next: { tags: ["wordpress:posts"] }`.
  revalidateTag("wordpress:posts", "max");

  return NextResponse.json({
    revalidated: true,
    paths: slug ? ["/", "/news", `/news/${slug}`] : ["/", "/news"],
    checkedAt: new Date().toISOString(),
  });
}
