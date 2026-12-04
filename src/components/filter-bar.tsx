import Link from "next/link";

import { cn } from "@/lib/cn";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterGroup {
  key: string;
  label: string;
  options: FilterOption[];
}

interface FilterBarProps {
  basePath: string;
  groups: FilterGroup[];
  current: Record<string, string | undefined>;
  /**
   * Removable parameters that are not a link group, such as the calendar's
   * `?day=` view: they get a chip of their own and join "Clear filters".
   */
  extraFilters?: { key: string; label: string }[];
  searchPlaceholder?: string;
  resultLabel?: string;
}

function hrefFor(
  basePath: string,
  current: Record<string, string | undefined>,
  key: string,
  value: string,
): string {
  const params = new URLSearchParams();
  for (const [name, raw] of Object.entries(current)) {
    if (!raw || name === key) continue;
    params.set(name, raw);
  }
  if (value !== "all") params.set(key, value);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

/**
 * Filters are plain links and the search is a native GET form, so every view is
 * shareable, crawlable and functional before hydration.
 */
export function FilterBar({
  basePath,
  groups,
  current,
  extraFilters,
  searchPlaceholder = "Search",
  resultLabel,
}: FilterBarProps) {
  const filterKeys = new Set([
    ...groups.map((group) => group.key),
    "q",
    ...(extraFilters ?? []).map((filter) => filter.key),
  ]);
  const hasFilters = Object.entries(current).some(
    ([key, value]) => filterKeys.has(key) && Boolean(value) && value !== "all",
  );

  // Clearing keeps any non-filter parameter (a tab, say) on the URL.
  const clearParams = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    if (!value || filterKeys.has(key)) continue;
    clearParams.set(key, value);
  }
  const clearQuery = clearParams.toString();
  const clearHref = clearQuery ? `${basePath}?${clearQuery}` : basePath;

  // One removable chip per active filter, so a reader can drop just the one
  // they changed rather than starting over.
  const chips: { key: string; label: string; value: string; href: string }[] = [];

  for (const group of groups) {
    const value = current[group.key];
    if (!value || value === "all") continue;
    const option = group.options.find((entry) => entry.value === value);
    chips.push({
      key: group.key,
      label: group.label,
      value: option?.label ?? value,
      href: hrefFor(basePath, current, group.key, "all"),
    });
  }

  for (const filter of extraFilters ?? []) {
    const value = current[filter.key];
    if (!value) continue;
    chips.push({
      key: filter.key,
      label: filter.label,
      value,
      href: hrefFor(basePath, current, filter.key, "all"),
    });
  }

  const query = current.q?.trim();
  if (query) {
    chips.push({
      key: "q",
      label: "Search",
      value: query,
      href: hrefFor(basePath, current, "q", "all"),
    });
  }

  return (
    <div className="border-b border-bone/10 bg-ink/90">
      <div className="wrap py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-3">
            {groups.map((group) => {
              const activeValue = current[group.key] ?? "all";
              return (
                <div
                  key={group.key}
                  className="flex items-start gap-3"
                >
                  <span className="mt-[5px] w-[62px] shrink-0 text-[10px] leading-tight text-bone/35">
                    {group.label}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {group.options.map((option) => {
                      const active = option.value === activeValue;
                      return (
                        <Link
                          key={option.value}
                          href={hrefFor(basePath, current, group.key, option.value)}
                          aria-current={active ? "true" : undefined}
                          className={cn(
                            "shrink-0 border px-2.5 py-1 text-[11px] transition-colors",
                            active
                              ? "border-bone bg-bone text-ink"
                              : "border-bone/15 text-bone/55 hover:border-bone/40 hover:text-bone",
                          )}
                        >
                          {option.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3 lg:w-[320px] lg:shrink-0">
            <form
              action={basePath}
              method="get"
              className="relative flex-1"
              role="search"
            >
              {Object.entries(current)
                .filter(([key, value]) => value && key !== "q")
                .map(([key, value]) => (
                  <input key={key} type="hidden" name={key} value={value} />
                ))}
              <input
                type="search"
                name="q"
                defaultValue={current.q ?? ""}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full border border-bone/15 bg-transparent py-2 pl-3 pr-16 text-[12px] text-bone placeholder:text-bone/30 focus:border-bone/40 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute inset-y-1 right-1 px-2.5 text-[11px] text-bone/55 transition-colors hover:text-bone"
              >
                Search
              </button>
            </form>
          </div>
        </div>

        {chips.length > 0 && (
          <ul
            // Entering the list of chips is the moment a reader wants to know
            // how many rows are left, so the count describes the list.
            aria-label="Active filters"
            aria-describedby={resultLabel ? "filter-result-count" : undefined}
            className="mt-3 flex flex-wrap items-center gap-1.5"
          >
            {chips.map((chip) => (
              <li key={chip.key}>
                <Link
                  href={chip.href}
                  aria-label={`Remove ${chip.label.toLowerCase()} filter: ${chip.value}`}
                  className="inline-flex items-center gap-1.5 border border-bone/15 px-2 py-1 text-[10px] text-bone/60 transition-colors hover:border-bone/40 hover:text-bone"
                >
                  <span className="text-bone/35">{chip.label}</span>
                  {chip.value}
                  <span aria-hidden>×</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {(resultLabel || hasFilters) && (
          // Announces the count when a filter changes, since the list itself
          // re-renders without moving focus.
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p
              id="filter-result-count"
              aria-live="polite"
              className="text-[11px] text-bone/35"
            >
              {resultLabel}
            </p>
            {hasFilters && (
              <Link
                href={clearHref}
                className="text-[11px] text-bone/55 underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
              >
                Clear filters
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
