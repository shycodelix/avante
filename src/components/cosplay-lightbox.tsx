"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/lib/cn";
import { tileGradient } from "@/lib/tile-gradients";
import type { CosplayEntry } from "@/lib/types";

export interface CosplayLightboxProps {
  entries: CosplayEntry[];
  activeIndex: number | null;
  onClose: () => void;
  onStep: (direction: 1 | -1) => void;
}

/**
 * Full-screen cosplay viewer.
 *
 * Loaded on demand: it is the only thing on the site that needs framer-motion, so
 * keeping it in its own chunk by `next/dynamic` removes that library from the
 * /cosplay first load. The grid renders and is clickable without it.
 */
export function CosplayLightbox({
  entries,
  activeIndex,
  onClose,
  onStep,
}: CosplayLightboxProps) {
  const active = activeIndex === null ? null : entries[activeIndex];

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/95 p-4 backdrop-blur-md sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${active.name} as ${active.character}`}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="grid max-h-full w-full max-w-5xl grid-cols-1 overflow-y-auto border border-bone/15 bg-ink-2 md:grid-cols-[1.3fr_1fr]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative min-h-[320px] bg-ink-3 md:min-h-[520px]">
              {active.image ? (
                <Image
                  src={active.image}
                  alt={active.imageAlt ?? `${active.name} as ${active.character}`}
                  fill
                  sizes="(min-width: 768px) 60vw, 100vw"
                  className="object-cover object-[50%_24%]"
                />
              ) : (
                <div
                  className="flex h-full min-h-[320px] flex-col justify-end p-8"
                  style={{ background: tileGradient(activeIndex ?? 0) }}
                >
                  <span className="font-display text-5xl leading-none tracking-tight text-bone/81">
                    {active.character}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <p className="text-[10px] text-bone/59">{active.franchise}</p>
                <button
                  type="button"
                  onClick={onClose}
                  autoFocus
                  className="border border-bone/20 px-2 py-1 text-[10px] text-bone/75 transition-colors hover:border-bone/50 hover:text-bone"
                >
                  Close
                </button>
              </div>

              <h2 className="display-lg mt-8">{active.character}</h2>
              <p className="mt-2 text-sm text-bone/69">Cosplay by {active.name}</p>

              <dl className="mt-8 space-y-3 border-t border-bone/10 pt-5 text-[12px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-bone/59">Photography</dt>
                  <dd className="text-right text-bone/78">{active.photographer}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-bone/59">Build</dt>
                  <dd className="text-right text-bone/78">{active.builder}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-bone/59">Based in</dt>
                  <dd className="text-right text-bone/78">{active.location}</dd>
                </div>
              </dl>

              {active.quote && (
                <blockquote className="mt-6 border-l border-chrome pl-4 text-[13px] leading-relaxed text-bone/75">
                  “{active.quote}”
                </blockquote>
              )}

              <ul className="mt-6 flex flex-wrap gap-1.5">
                {active.tags.map((tag) => (
                  <li
                    key={tag}
                    className="border border-bone/15 px-2 py-0.5 text-[10px] text-bone/63"
                  >
                    {tag}
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex items-center justify-between gap-3 pt-8">
                <button
                  type="button"
                  onClick={() => onStep(-1)}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center border border-bone/20 text-bone/69",
                    "transition-colors hover:border-bone/50 hover:text-bone",
                  )}
                  aria-label="Previous cosplay"
                >
                  ←
                </button>
                <span className="text-[10px] text-bone/57 tnum">
                  {(activeIndex ?? 0) + 1} / {entries.length}
                </span>
                <button
                  type="button"
                  onClick={() => onStep(1)}
                  className="flex h-9 w-9 items-center justify-center border border-bone/20 text-bone/69 transition-colors hover:border-bone/50 hover:text-bone"
                  aria-label="Next cosplay"
                >
                  →
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default CosplayLightbox;
