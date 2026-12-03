import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Enter draft mode and open a preview.
 *
 * `GET /api/draft?secret=<DRAFT_SECRET>&slug=<slug>`
 *
 * Draft mode sets an http-only bypass cookie; `/preview/[slug]` refuses to
 * render without it. The secret is separate from `REVALIDATE_SECRET` so a link
 * shared with an editor cannot also flush production caches.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.DRAFT_SECRET;

  if (!secret) {
    return new Response("Draft preview is not configured (DRAFT_SECRET is unset).", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const url = new URL(request.url);
  if (url.searchParams.get("secret") !== secret) {
    return new Response("Invalid draft secret.", {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const slug = url.searchParams.get("slug");
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return new Response("Invalid slug.", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  (await draftMode()).enable();

  // The preview route is dynamic, so the redirect target is always fresh.
  redirect(slug ? `/preview/${slug}` : "/preview");
}
