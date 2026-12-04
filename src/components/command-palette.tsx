"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { useRouter } from "next/navigation";

import { getLenis } from "@/lib/lenis-store";
import { registerDismissLayer } from "@/lib/dismiss-stack";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useReturnFocus } from "@/lib/use-return-focus";
import type { SearchItem } from "@/lib/types";

/** The scorer's own signature; it arrives with the palette's first open. */
type FuzzyScore = (value: string, query: string) => number;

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
const SEARCH_GROUPS = new Set<SearchItem["group"]>([
  "Pages",
  "Teams",
  "Stories",
  "Tournaments",
  "Titles",
  "Authors",
]);

function isSearchItem(value: unknown): value is SearchItem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    item.id.length <= 200 &&
    typeof item.label === "string" &&
    item.label.length <= 200 &&
    typeof item.group === "string" &&
    SEARCH_GROUPS.has(item.group as SearchItem["group"]) &&
    typeof item.href === "string" &&
    item.href.startsWith("/") &&
    !item.href.startsWith("//") &&
    !item.href.includes("\\") &&
    (item.hint === undefined || typeof item.hint === "string") &&
    (item.badge === undefined || typeof item.badge === "string") &&
    // The crest is rendered beside the label, so a value that is not a
    // same-site path or an https URL is dropped rather than put in `src`.
    (item.logoUrl === undefined ||
      (typeof item.logoUrl === "string" &&
        item.logoUrl.length <= 500 &&
        !item.logoUrl.includes("\\") &&
        (item.logoUrl.startsWith("https://") ||
          (item.logoUrl.startsWith("/") && !item.logoUrl.startsWith("//")))))
  );
}

function parseSearchItems(payload: unknown): SearchItem[] | undefined {
  if (typeof payload !== "object" || payload === null || !("items" in payload)) {
    return undefined;
  }
  const items = (payload as { items?: unknown }).items;
  return Array.isArray(items) && items.every(isSearchItem) ? items : undefined;
}

function rank(item: SearchItem, needle: string, fuzzy: FuzzyScore | null): number {
  // Until the scorer chunk lands — the first ticks after the palette opens — a
  // plain substring match ranks, so results are never blocked on the download.
  const score = fuzzy
    ? (value: string) => fuzzy(value, needle)
    : (value: string) => (value.toLowerCase().includes(needle) ? 2 : -1);

  const label = score(item.label);
  if (label >= 0) return label;

  const badge = score(item.badge ?? "");
  if (badge >= 0) return 20 + badge;

  const hint = needle.length >= 3 ? score(item.hint ?? "") : -1;
  return hint >= 0 ? 40 + hint : 100;
}

const CommandPaletteDialog = dynamic(
  () => import("./command-palette-dialog").then((module) => module.CommandPaletteDialog),
  { ssr: false },
);

/**
 * Command palette — `⌘K` / `Ctrl K` to jump to any page, team, story,
 * tournament or title. Its modal UI is downloaded only the first time it opens.
 */
export function CommandPalette() {
  const router = useRouter();
  const mounted = useHydrated();
  const [open, setOpen] = useState(false);
  const [dialogReady, setDialogReady] = useState(false);
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [failure, setFailure] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Scoring is part of the palette's first open, not the eager chunk: the
  // module is fetched when the palette opens and the memo re-ranks on arrival.
  const [fuzzy, setFuzzy] = useState<FuzzyScore | null>(null);

  useEffect(() => {
    if (!open || fuzzy) return;
    let live = true;
    void import("@/lib/fuzzy-search").then((module) => {
      if (live) setFuzzy(() => module.fuzzyScore);
    });
    return () => {
      live = false;
    };
  }, [open, fuzzy]);

  const trigger = useRef<HTMLButtonElement>(null);
  useReturnFocus(open, trigger);
  // A prefetch that is already running, so hover, focus and open share one read.
  const inFlight = useRef(false);

  // Shown while the dialog chunk downloads: a dialog needs a way out even when
  // its UI has not arrived yet.
  const loadingPanel = useRef<HTMLDivElement>(null);
  useFocusTrap(open && !dialogReady, loadingPanel);

  const results = useMemo(() => {
    if (!items) return [];

    const needle = query.trim().toLowerCase();
    if (needle) {
      return items
        .map((item, index) => ({ item, index, score: rank(item, needle, fuzzy) }))
        .filter((entry) => entry.score < 100)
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
  }, [items, query, fuzzy]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  const show = useCallback(() => {
    setActive(0);
    setOpen(true);
  }, []);

  const go = useCallback(
    (item: SearchItem) => {
      close();
      router.push(item.href);
    },
    [close, router],
  );

  const handleDialogReady = useCallback(() => setDialogReady(true), []);

  const loadIndex = useCallback(() => {
    // One fetch, guarded: prefetching on hover, focus and open all funnel here.
    if (items !== null || failure || inFlight.current) return;
    inFlight.current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8_000);
    fetch("/api/search", { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((payload: unknown) => {
        const parsed = parseSearchItems(payload);
        if (!parsed) throw new Error("Invalid search index");
        setItems(parsed);
      })
      .catch(() => {
        setFailure(true);
      })
      .finally(() => {
        inFlight.current = false;
        window.clearTimeout(timeout);
      });
  }, [items, failure]);

  useEffect(() => {
    if (!open) return;
    loadIndex();
  }, [open, loadIndex]);

  useEffect(() => {
    if (!open) {
      getLenis()?.start();
      return;
    }

    getLenis()?.stop();
    return () => getLenis()?.start();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    return registerDismissLayer(close);
  }, [open, close]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        if (open) close();
        else show();
        return;
      }
      if (!open) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (results.length > 0) {
          setActive((index) => Math.min(index + 1, results.length - 1));
        }
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (results.length > 0) setActive((index) => Math.max(index - 1, 0));
        return;
      }
      if (
        event.key === "Home" ||
        event.key === "End" ||
        event.key === "PageUp" ||
        event.key === "PageDown"
      ) {
        if (results.length === 0) return;
        event.preventDefault();
        const lastIndex = results.length - 1;
        const page = 5;
        if (event.key === "Home") setActive(0);
        else if (event.key === "End") setActive(lastIndex);
        else if (event.key === "PageDown") {
          setActive((index) => Math.min(index + page, lastIndex));
        } else setActive((index) => Math.max(index - page, 0));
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
  }, [open, results, active, router, close, show, go]);

  return (
    <>
      <button
        type="button"
        ref={trigger}
        onClick={show}
        onMouseEnter={loadIndex}
        onFocus={loadIndex}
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
          ⌘K / Ctrl+K
        </kbd>
      </button>

      {mounted && open && !dialogReady && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Avante Esports"
          className="fixed inset-0 z-[90] flex items-start justify-center bg-ink/85 px-4 py-10 backdrop-blur-sm sm:py-16"
        >
          <div
            ref={loadingPanel}
            tabIndex={-1}
            className="w-full max-w-xl border border-bone/15 bg-ink-2 px-4 py-5 outline-none"
          >
            <p role="status" className="text-[12px] text-bone/55">
              Opening search…
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-3 border border-bone/15 px-2 py-1 text-[10px] text-bone/50 transition-colors hover:border-bone/40 hover:text-bone"
            >
              Esc — close
            </button>
          </div>
        </div>
      )}

      {mounted && (open || dialogReady) && (
        <CommandPaletteDialog
          open={open}
          active={active}
          failure={failure}
          loading={items === null}
          onActiveChange={setActive}
          onClose={close}
          onReady={handleDialogReady}
          onQueryChange={(value) => {
            setQuery(value);
            setActive(0);
          }}
          onRetry={() => setFailure(false)}
          onSelect={go}
          query={query}
          results={results}
        />
      )}
    </>
  );
}
