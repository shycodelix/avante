import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const METRICS = new Set(["CLS", "FCP", "INP", "LCP", "TTFB"]);
const RATINGS = new Set(["good", "needs-improvement", "poor"]);

/** Receive a privacy-minimal Web Vitals sample for the host's request logs. */
export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 1_024) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 1_024) {
      await reader.cancel();
      return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    }
    chunks.push(value);
  }

  let payload: unknown;
  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return NextResponse.json({ error: "Invalid metric" }, { status: 400 });
  }

  const sample = payload as Record<string, unknown>;
  const maxValue = sample.name === "CLS" ? 10 : 60_000;
  if (
    typeof sample.name !== "string" ||
    !METRICS.has(sample.name) ||
    typeof sample.value !== "number" ||
    !Number.isFinite(sample.value) ||
    sample.value < 0 ||
    sample.value > maxValue ||
    typeof sample.rating !== "string" ||
    !RATINGS.has(sample.rating) ||
    typeof sample.path !== "string" ||
    !sample.path.startsWith("/") ||
    sample.path.startsWith("//") ||
    sample.path.includes("?") ||
    sample.path.length > 160
  ) {
    return NextResponse.json({ error: "Invalid metric" }, { status: 400 });
  }

  console.info(
    "web-vital",
    JSON.stringify({
      name: sample.name,
      value: sample.value,
      rating: sample.rating,
      path: sample.path,
      at: new Date().toISOString(),
    }),
  );

  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
