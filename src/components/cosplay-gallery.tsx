"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";

import { imageBlurProps } from "@/lib/images";
import { getLenis } from "@/lib/lenis-store";
import { tileGradient } from "@/lib/tile-gradients";
import type { CosplayEntry } from "@/lib/types";

/**
 * The viewer is split out so the grid — and the whole /cosplay first load — does
 * not carry framer-motion. It is fetched the first time a tile is opened.
 */
const CosplayLightbox = dynamic(
  () => import("@/components/cosplay-lightbox").then((mod) => mod.CosplayLightbox),
  { ssr: false },
);

export function CosplayGallery({ entries }: { entries: CosplayEntry[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const close = useCallback(() => setActiveIndex(null), []);
  const step = useCallback(
    (direction: 1 | -1) => {
      setActiveIndex((current) =>
        current === null
          ? current
          : (current + direction + entries.length) % entries.length,
      );
    },
    [entries.length],
  );

  useEffect(() => {
    if (activeIndex === null) {
      getLenis()?.start();
      document.body.style.overflow = "";
      return;
    }

    getLenis()?.stop();
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      getLenis()?.start();
    };
  }, [activeIndex, close, step]);

  return (
    <>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry, index) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              className="group relative block w-full overflow-hidden border border-bone/10 text-left transition-colors hover:border-bone/30"
            >
              {/* The accessible name is built from the tile's own text so it
                  always matches the visible label; this prefix adds the action. */}
              <span className="sr-only">Open this build: </span>
              <div className="relative aspect-[4/5] overflow-hidden bg-ink-2">
                {entry.image ? (
                  <Image
                    src={entry.image}
                    alt={entry.imageAlt ?? `${entry.name} as ${entry.character}`}
                    fill
                    sizes="(min-width: 1024px) 31vw, (min-width: 640px) 47vw, 100vw"
                    {...imageBlurProps(entry.image)}
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div
                    className="flex h-full flex-col justify-between p-5"
                    style={{ background: tileGradient(index) }}
                  >
                    <span className="text-[10px] text-bone/59">
                      {entry.franchise}
                    </span>
                    <div>
                      <span className="block break-words font-display text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[0.95] tracking-[-0.04em] text-bone/84">
                        {entry.character}
                      </span>
                      <span className="mt-2 block text-[11px] text-bone/61">
                        {entry.name} · {entry.location}
                      </span>
                    </div>
                  </div>
                )}

                {entry.image && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/70 to-transparent p-4 pt-10">
                    <p className="font-display text-lg leading-none tracking-tight text-bone">
                      {entry.character}
                    </p>
                    <p className="mt-1 text-[11px] text-bone/66">
                      {entry.name} · {entry.location}
                    </p>
                  </div>
                )}

                <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-bone/20 bg-ink/60 text-[11px] text-bone/75 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                  +
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {activeIndex !== null && (
        <CosplayLightbox
          entries={entries}
          activeIndex={activeIndex}
          onClose={close}
          onStep={step}
        />
      )}
    </>
  );
}
