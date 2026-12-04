"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/lib/cn";
import { COMMAND_EVENT } from "@/lib/events";
import { getLenis } from "@/lib/lenis-store";
import { searchEntries, type SearchEntry } from "@/lib/search";

/**
 * Global command palette.
 *
 * Opens on Cmd/Ctrl + K or the header's search button, which dispatches
 * {@link COMMAND_EVENT} so the palette stays the only owner of its own state.
 * Loaded with `next/dynamic`, so the search index and framer-motion animation
 * are not part of the initial route bundle.
 */
export function CommandPalette({ index }: { index: SearchEntry[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Read once at mount instead of in an effect: the palette is client-only
  // (`ssr: false`), so there is no server render for this to disagree with.
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = window.localStorage.getItem("avante:recent-jumps");
      if (!stored) return [];
      const parsed: unknown = JSON.parse(stored);
      return Array.isArray(parsed)
        ? parsed.filter((value): value is string => typeof value === "string")
        : [];
    } catch {
      return [];
    }
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);

  const recent = useMemo(
    () =>
      recentIds
        .map((id) => index.find((entry) => entry.id === id))
        .filter((entry): entry is SearchEntry => Boolean(entry)),
    [index, recentIds],
  );

  const results = useMemo(() => {
    if (query.trim().length > 0) return searchEntries(index, query);
    // Empty query: the last few jumps are almost always the right guess.
    return recent.length > 0 ? recent : index.slice(0, 8);
  }, [index, query, recent]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
    restoreFocus.current?.focus();
    getLenis()?.start();
  }, []);

  const go = useCallback(
    (href: string, id?: string) => {
      close();
      if (id) {
        const next = [id, ...recentIds.filter((entry) => entry !== id)].slice(0, 5);
        setRecentIds(next);
        try {
          window.localStorage.setItem("avante:recent-jumps", JSON.stringify(next));
        } catch {
          // Private mode: recents are a convenience, not state to depend on.
        }
      }
      router.push(href);
    },
    [close, recentIds, router],
  );

  // Global shortcut + header button.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => {
      restoreFocus.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };

    // `/` opens too, unless the reader is already typing somewhere.
    const onSlash = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (target?.isContentEditable) return;
      event.preventDefault();
      onOpen();
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("keydown", onSlash);
    window.addEventListener(COMMAND_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keydown", onSlash);
      window.removeEventListener(COMMAND_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    restoreFocus.current = document.activeElement as HTMLElement | null;
    getLenis()?.stop();
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (results.length === 0 ? 0 : (current + 1) % results.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) =>
        results.length === 0 ? 0 : (current - 1 + results.length) % results.length,
      );
      return;
    }
    if (event.key === "Enter") {
      const target = results[active];
      if (target) {
        event.preventDefault();
        go(target.href, target.id);
      }
    }
  };

  // Keep the active row inside the scrollable list.
  useEffect(() => {
    const row = listRef.current?.children[active] as HTMLElement | undefined;
    row?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          role="presentation"
          onKeyDown={onKeyDown}
        >
          <button
            type="button"
            aria-label="Close search"
            className="absolute inset-0 cursor-default bg-ink/80 backdrop-blur-sm"
            onClick={close}
            tabIndex={-1}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search Avante Esports"
            initial={{ opacity: 0, y: -12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-xl border border-bone/20 bg-ink-2 shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center gap-3 border-b border-bone/10 px-4">
              <span className="text-[11px] text-chrome-text" aria-hidden>
                ⌘
              </span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                placeholder="Search stories, matches, leagues…"
                aria-label="Search query"
                aria-controls="command-results"
                aria-activedescendant={
                  results[active] ? `command-option-${results[active].id}` : undefined
                }
                autoComplete="off"
                spellCheck={false}
                className="h-14 w-full bg-transparent text-[14px] text-bone placeholder:text-bone/69 focus:outline-none"
              />
              <kbd className="hidden shrink-0 border border-bone/20 px-1.5 py-0.5 text-[10px] text-bone/69 sm:block">
                esc
              </kbd>
            </div>

            <p className="sr-only" aria-live="polite">
              {results.length} results
            </p>

            {query.trim().length === 0 && recent.length > 0 && (
              <p className="border-b border-bone/10 px-4 py-2 text-[10px] uppercase tracking-wide text-bone/60">
                Recent
              </p>
            )}

            <ul
              id="command-results"
              ref={listRef}
              role="listbox"
              aria-label="Results"
              className="max-h-[52vh] overflow-y-auto py-1"
              data-lenis-prevent
            >
              {results.length === 0 && (
                <li className="px-4 py-6 text-[13px] text-bone/69">
                  No matches for “{query}”. Try a team, a title or a section.
                </li>
              )}
              {results.map((entry, position) => (
                <li
                  key={entry.id}
                  id={`command-option-${entry.id}`}
                  role="option"
                  aria-selected={position === active}
                >
                  <button
                    type="button"
                    onClick={() => go(entry.href, entry.id)}
                    onMouseMove={() => setActive(position)}
                    className={cn(
                      "flex w-full items-baseline justify-between gap-4 border-l-2 px-4 py-2.5 text-left transition-colors",
                      position === active
                        ? "border-chrome bg-bone/[0.07]"
                        : "border-transparent",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-bone">
                        {entry.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-bone/72">
                        {entry.meta}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-bone/69">
                      {entry.kind}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between gap-3 border-t border-bone/10 px-4 py-2 text-[10px] text-bone/69">
              <span>↑ ↓ to move · ↵ to open</span>
              <span>{index.length} indexed</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default CommandPalette;
