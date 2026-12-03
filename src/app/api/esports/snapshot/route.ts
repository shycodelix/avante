import { jsonWithEtag } from "@/lib/esports/etag";
import { getAggregateView } from "@/lib/esports/snapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Public, conditional snapshot feed.
 *
 * The same bytes the pages render, behind a strong ETag: a client that already
 * has the current revision gets a 304 with no body. The edge may hold it for 30
 * seconds and serve it stale for five minutes, which is the live tier from
 * ADR 0005. An unavailable snapshot answers 503 rather than pretending to be an
 * empty dataset.
 */
export async function GET(request: Request) {
  const view = await getAggregateView();
  const snapshot = view.snapshot;

  const body = {
    generatedAt: snapshot?.generatedAt ?? "",
    fetchedAt: view.fetchedAt,
    stale: view.stale,
    degraded: view.degraded,
    source: view.source,
    complete: snapshot?.complete ?? false,
    counts: {
      fixtures: snapshot?.fixtures.length ?? 0,
      live: snapshot?.live.length ?? 0,
      stats: snapshot?.stats.length ?? 0,
      circuits: snapshot?.standings.length ?? 0,
    },
    providers: snapshot?.providers ?? [],
    fixtures: snapshot?.fixtures ?? [],
    standings: snapshot?.standings ?? [],
    stats: snapshot?.stats ?? [],
  };

  return jsonWithEtag(request, body, {
    maxAge: 30,
    staleWhileRevalidate: 300,
    status: snapshot ? 200 : 503,
  });
}
