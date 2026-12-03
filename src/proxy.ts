import { NextResponse, type NextRequest } from "next/server";

/**
 * Draft-preview gate.
 *
 * `/preview/*` must never answer 200 to a reader without the draft cookie. The
 * page itself already refuses to render a draft without draft mode, but a
 * dynamic page that calls `notFound()` after streaming has begun keeps the 200
 * status it already sent — a soft 404. Rejecting at the edge restores a real
 * status code and keeps the preview surface out of crawlers entirely.
 *
 * `__prerender_bypass` is the cookie `draftMode().enable()` sets. Presence is
 * enough here; the page still calls `draftMode().isEnabled` before reading any
 * draft, so a forged cookie cannot expose content.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("__prerender_bypass")) {
    return NextResponse.next();
  }

  return new NextResponse("Preview not found.", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

export const config = {
  matcher: "/preview/:path*",
};
