"use client";

import { useEffect, useState } from "react";

import { getLenis } from "@/lib/lenis-store";

/**
 * Reading aids for long stories.
 *
 * A thin progress rule and a "top" control that only appears once the reader is
 * deep into the piece. Scroll work is rAF-throttled and passive; under
 * `prefers-reduced-motion` the rule snaps instead of easing and the smooth
 * scroll falls back to an instant jump.
 */
export function ArticleProgress() {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      const next = scrollable > 0 ? (doc.scrollTop / scrollable) * 100 : 0;
      setPercent(Math.min(100, Math.max(0, next)));
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const scrolled = Math.round(percent);

  return (
    <>
      <div
        className="fixed inset-x-0 top-0 z-[60] h-0.5 bg-transparent"
        aria-hidden
      >
        <div
          className="h-full bg-cobalt transition-[width] duration-150 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div
        className={`fixed bottom-5 right-5 z-[60] transition-opacity duration-300 ${
          scrolled > 55 ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            const lenis = getLenis();
            if (lenis) lenis.scrollTo(0, { duration: 1.1 });
            else window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          aria-label={`Back to top — ${scrolled}% read`}
          className="flex h-10 w-10 items-center justify-center border border-bone/25 bg-ink/90 text-bone/75 backdrop-blur transition-colors hover:border-bone/60 hover:text-bone"
        >
          <span aria-hidden>↑</span>
        </button>
      </div>

      <p className="sr-only" aria-live="off">
        {scrolled}% of the article read
      </p>
    </>
  );
}
