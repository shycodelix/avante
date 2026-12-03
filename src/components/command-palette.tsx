"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/lib/cn";
import { getLenis } from "@/lib/lenis-store";
import type { SearchItem } from "@/lib/types";

/** A query narrows to the best matches; the unfiltered list shows each group. */
const MAX_RESULTS = 24;
const MAX_PER_GROUP: Record<SearchItem["group"], number> = {
  Pages: 16,
  Teams: 6,
  Stories: 6,
  Tournaments: 6,
  Titles: 6,
  Authors: 6,
};

/**
 * How well a row matches: label before badge before hint. Without this a single
 * letter filled the 24-row cut with whichever rows came first in the index, so
 * Stories and Titles never surfaced however well they matched.
 */
function rank(item: SearchItem, needle: string): number {
  const hit = (text: string) =>
    text === needle ? 0 : text.startsWith(needle) ? 1 : text.includes(needle) ? 2 : -1;

  const byLabel = hit(item.label.toLowerCase());
  if (byLabel >= 0) return byLabel;

  const byBadge = hit((item.badge ?? "").toLowerCase());
  if (byBadge >= 0) return 3 + byBadge;

  // Hints are only searched from three characters (see `results`).
  const byHint = needle.length >= 3 ? hit((item.hint ?? "").toLowerCase()) : -1;
  return byHint >= 0 ? 6 + byHint : 9;
}

/**
 * Command palette — `⌘K` / `Ctrl K` to jump to any page, team, story,
 * tournament or title.
 *
 * The index is read from `/api/search` the first time the palette opens rather
 * than with the page, because most sessions never search and the read costs a
 * provider round trip. The trigger sits in the header, which carries
 * `backdrop-blur`, so the dialog is portalled to `document.body`.
 */
export function CommandPalette() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [failure, setFailure] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [shortcut, setShortcut] = useState("⌘K");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    setShortcut(
      /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? "⌘K" : "Ctrl K",
    );
  }, []);

  const results = useMemo(() => {
    if (!items) return [];

    const needle = query.trim().toLowerCase();
    if (needle) {
      // Hints are only searched from three characters: "Team page" and
      // "Organisation, roster and work" made a one-letter query match nearly
      // every row, which reads as a broken filter.
      return items
        .map((item, index) => ({ item, index, score: rank(item, needle) }))
        .filter((entry) => entry.score < 9)
        .sort((a, b) => a.score - b.score || a.index - b.index)
        .slice(0, MAX_RESULTS)
        .map((entry) => entry.item);
    }

    const seen = new Map<string, number>();
    return items.filter((item) => {
      const count = seen.get(item.group) ?? 0;
      if (count >= MAX_PER_GROUP[item.group]) return false;
      seen.set(item.group, count + 1);
      return true;
    });
  }, [items, query]);

  function close() {
    setOpen(false);
    setQuery("");
  }

  useEffect(() => {
    if (!open || items !== null || failure) return;

    let live = true;
    fetch("/api/search", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((payload: { items?: SearchItem[] }) => {
        if (live) setItems(payload.items ?? []);
      })
      .catch(() => {
        if (live) setFailure(true);
      });

    return () => {
      live = false;
    };
  }, [open, items, failure]);

  useEffect(() => {
    setActive(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      getLenis()?.start();
      return;
    }

    getLenis()?.stop();
    input.current?.focus();
    return () => {
      getLenis()?.start();
    };
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        if (open) close();
        else setOpen(true);
        return;
      }
      if (!open) return;

      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((index) => Math.min(index + 1, results.length - 1));
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((index) => Math.max(index - 1, 0));
        return;
      }
      if (event.key === "Enter") {
        const choice = results[active];
        if (!choice) return;
        event.preventDefault();
        go(choice);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, active, router]);

  function go(item: SearchItem) {
    close();
    router.push(item.href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        className="flex h-11 w-11 shrink-0 items-center justify-center border border-bone/15 text-[11px] text-bone/60 transition-colors hover:border-bone/40 hover:text-bone sm:h-9 sm:w-auto sm:justify-start sm:gap-2 sm:px-2.5"
      >
        <svg viewBox="0 0 16 16" aria-hidden className="h-3.5 w-3.5">
          <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10.4 10.4 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden border border-bone/15 px-1 text-[9px] text-bone/40 lg:inline">
          {shortcut}
        </kbd>
      </button>

      {mounted &&
        createPortal(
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
                  if (event.target === event.currentTarget) close();
                }}
              >
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-xl border border-bone/15 bg-ink-2 shadow-2xl"
                >
                  <div className="flex items-center gap-3 border-b border-bone/10 px-4 py-3">
                    <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 shrink-0 text-bone/35">
                      <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <path d="M10.4 10.4 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                    <input
                      ref={input}
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      type="text"
                      role="combobox"
                      aria-expanded={results.length > 0}
                      aria-controls="command-results"
                      aria-autocomplete="list"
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
                      onClick={close}
                      className="shrink-0 border border-bone/15 px-2 py-1 text-[10px] text-bone/50 transition-colors hover:border-bone/40 hover:text-bone"
                    >
                      Esc
                    </button>
                  </div>

                  <div
                    id="command-results"
                    role="listbox"
                    aria-label="Results"
                    className="max-h-[55vh] overflow-y-auto py-1"
                  >
                    {failure ? (
                      <div className="px-4 py-6">
                        <p className="text-[12px] text-bone/60">
                          The index could not be read.
                        </p>
                        <button
                          type="button"
                          onClick={() => setFailure(false)}
                          className="mt-3 border border-bone/25 px-2.5 py-1 text-[11px] text-bone transition-colors hover:border-cobalt"
                        >
                          Try again
                        </button>
                      </div>
                    ) : items === null ? (
                      <p className="px-4 py-6 text-[12px] text-bone/45">Reading the index…</p>
                    ) : results.length === 0 ? (
                      <p className="px-4 py-6 text-[12px] text-bone/45">
                        Nothing matches “{query.trim()}”.
                      </p>
                    ) : (
                      results.map((item, index) => {
                        const startsGroup =
                          index === 0 || results[index - 1].group !== item.group;
                        const selected = index === active;
                        return (
                          <div key={item.id}>
                            {startsGroup && (
                              <p
                                role="presentation"
                                className="px-4 pb-1 pt-3 text-[10px] uppercase tracking-[0.12em] text-bone/30"
                              >
                                {item.group}
                              </p>
                            )}
                            <button
                              type="button"
                              id={`command-option-${index}`}
                              role="option"
                              aria-selected={selected}
                              tabIndex={-1}
                              onMouseEnter={() => setActive(index)}
                              onClick={() => go(item)}
                              className={cn(
                                "flex w-full items-center justify-between gap-4 border-l px-4 py-2 text-left transition-colors",
                                selected
                                  ? "border-cobalt bg-cobalt/10 text-bone"
                                  : "border-transparent text-bone/70 hover:bg-bone/5 hover:text-bone",
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                {item.badge && (
                                  <span className="shrink-0 border border-bone/15 px-1 py-0.5 text-[9px] leading-none text-bone/45">
                                    {item.badge}
                                  </span>
                                )}
                                <span className="truncate text-[13px]">{item.label}</span>
                              </span>
                              {item.hint && (
                                <span className="shrink-0 text-[10px] text-bone/35">
                                  {item.hint}
                                </span>
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-bone/10 px-4 py-2 text-[10px] text-bone/30">
                    <span>↑ ↓ to move · Enter to open</span>
                    <span className="hidden sm:inline">Esc to close</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
