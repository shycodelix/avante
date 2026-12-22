"use client";

import { useState } from "react";
import Link from "next/link";
import { ShowcaseThumb } from "./showcase-thumbnail";
import {
  CATEGORIES,
  countFor,
  featuredShowcases,
  showcases,
  type ShowcaseCategory,
  type ShowcaseEntry,
} from "./showcase-data";

type Filter = ShowcaseCategory | "All";

function ShowcaseCard({ entry, featured = false }: { entry: ShowcaseEntry; featured?: boolean }) {
  return (
    <Link className={`showcase${featured ? " showcase--featured" : ""}`} href={entry.href}>
      <ShowcaseThumb entry={entry} idSuffix={featured ? "-featured" : ""} />
      <div className="showcase__info">
        <div className="showcase__meta">
          <span className="showcase__number">{entry.number}</span>
          <span className="showcase__category">{entry.category}</span>
        </div>
        <h3 className="showcase__brand">{entry.brand}</h3>
        <p className="showcase__descriptor">{entry.descriptor}</p>
        <p className="showcase__copy">{entry.copy}</p>
        <span className="showcase__open" aria-hidden="true">OPEN SHOWCASE ↗</span>
      </div>
    </Link>
  );
}

export function ShowcaseGallery() {
  const [filter, setFilter] = useState<Filter>("All");
  const [showAll, setShowAll] = useState(false);
  const filtered = filter === "All"
    ? showcases
    : showcases.filter((entry) => entry.category === filter);
  // Featured eight first; full wall only after "show all" or a category pick.
  const shown = filter === "All" && !showAll
    ? featuredShowcases
    : filtered;

  return (
    <div className="gallery">
      <div className="filters filters--sticky" role="group" aria-label="Filter showcases by category">
        <button
          type="button"
          className={`filter${filter === "All" ? " filter--active" : ""}`}
          aria-pressed={filter === "All"}
          onClick={() => {
            setFilter("All");
            setShowAll(false);
          }}
        >
          All <span className="filter__count">{countFor("All")}</span>
        </button>
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className={`filter${filter === category ? " filter--active" : ""}`}
            aria-pressed={filter === category}
            onClick={() => {
              setFilter(category);
              setShowAll(true);
            }}
          >
            {category} <span className="filter__count">{countFor(category)}</span>
          </button>
        ))}
      </div>

      <p className="gallery__count" aria-live="polite">
        SHOWING {String(shown.length).padStart(2, "0")} / {String(showcases.length).padStart(2, "0")} SHOWCASES
        {filter === "All" && !showAll ? " · FEATURED EIGHT" : filter === "All" ? " · ALL" : ` · ${filter.toUpperCase()}`}
      </p>

      {filter === "All" ? (
        <div className="featured">
          <div className="featured__head">
            <span className="eyebrow">Featured / Start here</span>
            <p>Eight sites that show what the library can do. Every card opens the real showcase.</p>
          </div>
          <div className="featured__grid showcase-grid">
            {featuredShowcases.map((entry) => (
              <ShowcaseCard key={`featured-${entry.number}`} entry={entry} featured />
            ))}
          </div>
        </div>
      ) : null}

      {filter !== "All" || showAll ? (
        <div className={`showcase-grid${filter !== "All" ? " showcase-grid--filtered" : ""}`}>
          {(filter === "All" ? showcases : filtered).map((entry) => (
            <ShowcaseCard key={entry.number} entry={entry} />
          ))}
        </div>
      ) : (
        <div className="gallery__more">
          <button
            type="button"
            className="gallery__toggle"
            onClick={() => setShowAll(true)}
          >
            Show all {showcases.length} showcases
          </button>
          <p className="gallery__more-note">Or pick a category above to scan a shorter list.</p>
        </div>
      )}
    </div>
  );
}
