"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/lib/cn";
import { useFocusTrap } from "@/lib/use-focus-trap";
import type { SearchItem } from "@/lib/types";

/**
 * Consecutive results of the same group, keeping their position in the flat list
 * so the active index still maps to `command-option-{index}`.
 */
function groupResults(
  results: SearchItem[],
): { group: string; items: { item: SearchItem; index: number }[] }[] {
  const sections: { group: string; items: { item: SearchItem; index: number }[] }[] = [];

  results.forEach((item, index) => {
    const last = sections[sections.length - 1];
    if (last && last.group === item.group) last.items.push({ item, index });
    else sections.push({ group: item.group, items: [{ item, index }] });
  });

  return sections;
}

export function CommandPaletteDialog({
  active,
  failure,
  loading,
  onActiveChange,
  onClose,
  onQueryChange,
  onReady,
  onRetry,
  onSelect,
  open,
  query,
  results,
}: {
  active: number;
  failure: boolean;
  loading: boolean;
  onActiveChange: (index: number) => void;
  onClose: () => void;
  onQueryChange: (query: string) => void;
  onReady: () => void;
  onRetry: () => void;
  onSelect: (item: SearchItem) => void;
  open: boolean;
  query: string;
  results: SearchItem[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sections = groupResults(results);
  // Moving the highlight into another group is not carried by the option's name
  // alone, so the group is announced when the highlight changes group.
  const activeGroup = results[active]?.group;

  useFocusTrap(open, panel);

  useEffect(() => {
    onReady();
  }, [onReady]);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Keyboard moves can walk the highlight past the bottom of the list.
    document
      .getElementById(`command-option-${active}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search Avante Esports"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto overscroll-contain bg-ink/85 px-4 py-10 backdrop-blur-sm sm:py-16"
          data-lenis-prevent
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panel}
            tabIndex={-1}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-xl border border-bone/15 bg-ink-2 shadow-2xl outline-none"
          >
            <div className="flex items-center gap-3 border-b border-bone/10 px-4 py-3">
              <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 shrink-0 text-bone/35">
                <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M10.4 10.4 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <input
                ref={input}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                type="text"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls="command-results"
                aria-autocomplete="list"
                aria-describedby="command-hints"
                aria-activedescendant={
                  results[active] ? `command-option-${active}` : undefined
                }
                autoComplete="off"
                spellCheck={false}
                placeholder="Jump to a team, story, tournament or page"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-bone outline-none placeholder:text-bone/30"
              />
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 border border-bone/15 px-2 py-1 text-[10px] text-bone/50 transition-colors hover:border-bone/40 hover:text-bone"
              >
                Esc
              </button>
            </div>

            {/* One announcement per settled query: the list re-renders without
                moving focus, so the count is the only thing a screen reader gets. */}
            <p aria-live="polite" role="status" className="sr-only">
              {loading
                ? ""
                : results.length === 0
                  ? "No results"
                  : `${results.length} results${query.trim() ? ` for ${query.trim()}` : ""}`}
            </p>

            {/* Keyboard moves land on an option, not on the group heading above
                it: the group is announced only when the highlight crosses into
                another one. */}
            <p aria-live="polite" className="sr-only">
              {open && activeGroup ? activeGroup : ""}
            </p>

            <div
              id="command-results"
              role="listbox"
              aria-label="Results"
              className="max-h-[55vh] overflow-y-auto py-1"
            >
              {failure ? (
                <div className="px-4 py-6">
                  <p className="text-[12px] text-bone/60">The index could not be read.</p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-3 border border-bone/25 px-2.5 py-1 text-[11px] text-bone transition-colors hover:border-cobalt"
                  >
                    Try again
                  </button>
                </div>
              ) : loading ? (
                <p className="px-4 py-6 text-[12px] text-bone/45">Reading the index…</p>
              ) : results.length === 0 ? (
                <div className="px-4 py-6">
                  <p className="text-[12px] text-bone/60">
                    Nothing matches “{query.trim()}”.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/news?q=${encodeURIComponent(query.trim())}`}
                      onClick={onClose}
                      className="border border-bone/20 px-2.5 py-1 text-[11px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
                    >
                      Search the newsroom
                    </Link>
                    <Link
                      href="/teams"
                      onClick={onClose}
                      className="border border-bone/20 px-2.5 py-1 text-[11px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
                    >
                      Browse teams
                    </Link>
                  </div>
                </div>
              ) : (
                sections.map((section) => {
                  const headingId = `command-group-${section.group.toLowerCase().replace(/\s+/g, "-")}`;
                  return (
                    <div key={section.group} role="group" aria-labelledby={headingId}>
                      <p
                        id={headingId}
                        className="px-4 pb-1 pt-3 text-[10px] uppercase tracking-[0.12em] text-bone/30"
                      >
                        {section.group}
                      </p>
                      {section.items.map(({ item, index }) => {
                        const selected = index === active;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            id={`command-option-${index}`}
                            role="option"
                            aria-selected={selected}
                            aria-label={`${item.group}: ${item.label}`}
                            tabIndex={-1}
                            onMouseEnter={() => onActiveChange(index)}
                            onClick={() => onSelect(item)}
                            className={cn(
                              "flex w-full items-center justify-between gap-4 border-l px-4 py-2 text-left transition-colors",
                              selected
                                ? "border-cobalt bg-cobalt/10 text-bone"
                                : "border-transparent text-bone/70 hover:bg-bone/5 hover:text-bone",
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {item.logoUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.logoUrl}
                                  alt=""
                                  width={20}
                                  height={20}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-5 w-5 shrink-0 border border-bone/10 bg-ink-3 object-contain p-0.5"
                                />
                              )}
                              {item.badge && (
                                <span className="shrink-0 border border-bone/15 px-1 py-0.5 text-[9px] leading-none text-bone/45">
                                  {item.badge}
                                </span>
                              )}
                              <span className="truncate text-[13px]">{item.label}</span>
                            </span>
                            {item.hint && (
                              <span className="max-w-[45%] shrink-0 truncate text-[10px] text-bone/35">
                                {item.hint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            <div
              id="command-hints"
              className="flex items-center justify-between gap-3 border-t border-bone/10 px-4 py-2 text-[10px] text-bone/30"
            >
              <span>↑ ↓ to move · Home / End to jump · Enter to open</span>
              <span className="hidden sm:inline">Esc to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
