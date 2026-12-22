"use client";

import { useEffect, useState } from "react";

/** Sticky reference list that follows the section currently in view.
 *  On narrow viewports it collapses into an "On this page" dropdown. */
export function DocsNav({ items }: { items: readonly (readonly [string, string])[] }) {
  const [active, setActive] = useState(items[0]?.[0] ?? "");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sections = items
      .map(([id]) => document.getElementById(id))
      .filter((node): node is HTMLElement => node !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) setActive(visible[0].target.id);
      },
      { rootMargin: "-92px 0px -62% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  const activeLabel = items.find(([id]) => id === active)?.[1] ?? "On this page";

  return (
    <aside className="docs__nav" aria-label="Effect reference">
      <button
        type="button"
        className="docs__nav-toggle"
        aria-expanded={open}
        aria-controls="docs-nav-list"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="docs__nav-label">On this page</span>
        <span className="docs__nav-current">{activeLabel}</span>
      </button>

      <div
        id="docs-nav-list"
        className={`docs__nav-list${open ? " is-open" : ""}`}
      >
        <span className="docs__nav-label docs__nav-label--desktop">Reference</span>
        {items.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className={active === id ? "is-active" : undefined}
            aria-current={active === id ? "location" : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </a>
        ))}
      </div>
    </aside>
  );
}
