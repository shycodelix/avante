import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[60vh] flex-col justify-center py-20">
      <p className="flex items-center gap-2 text-[11px] text-bone/75">
        <span className="h-1.5 w-1.5 bg-cobalt" aria-hidden />
        404 — nothing filed here
      </p>
      <h1 className="display-lg mt-4 max-w-[20ch]">
        That link doesn&apos;t lead anywhere.
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-bone/75">
        The story may have moved, or the address was mistyped. The newsroom and
        the match tracker are the two doors worth trying.
      </p>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[12px]">
        <Link
          href="/news"
          className="border-b border-bone/25 pb-1 text-bone/84 transition-colors hover:border-cobalt hover:text-bone"
        >
          Open the newsroom
        </Link>
        <Link
          href="/matches"
          className="border-b border-bone/25 pb-1 text-bone/84 transition-colors hover:border-cobalt hover:text-bone"
        >
          Today&apos;s matches
        </Link>
        <Link
          href="/"
          className="border-b border-bone/25 pb-1 text-bone/84 transition-colors hover:border-cobalt hover:text-bone"
        >
          Back to the studio
        </Link>
      </div>
    </div>
  );
}
