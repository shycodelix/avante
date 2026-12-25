"use client";

import { PinnedSection, clamp } from "@motion-commons/motion";
import type { CSSProperties } from "react";

const chapters = [
  {
    id: "approach",
    number: "01",
    title: "APPROACH",
    tag: "EXISTING WALL — 1912",
    headline: "Survey the fabric that already stands.",
    body: "Brick courses, pier centres and the roof line are measured before any intervention is drawn. What survives decides the rest.",
    dim: "12.60 M WIDTH",
  },
  {
    id: "threshold",
    number: "02",
    title: "THRESHOLD",
    tag: "NEW THRESHOLD — 2025",
    headline: "Cut one clear opening. Keep the rest.",
    body: "The new threshold is a single amber lintel and a measured clearance. Circulation turns on that decision, not on demolition.",
    dim: "2.40 M CLEAR",
  },
  {
    id: "interior",
    number: "03",
    title: "INTERIOR",
    tag: "INTERIOR GRID",
    headline: "Then draw the life that fits inside.",
    body: "Bay spacing, daylight and the floor slab follow the retained structure. The interior is fitted to the building, never the other way around.",
    dim: "GRID B / 6.00 M",
  },
] as const;

/* Crisp white line drawings with dimensions — measured on the sheet. */
function ElevationPlane() {
  const courses = Array.from({ length: 13 }, (_, i) => 56 + i * 16);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect x="2" y="2" width="396" height="296" fill="var(--ink)" stroke="var(--concrete)" strokeWidth="1.4" />
      <rect x="40" y="46" width="320" height="220" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="1.6" />
      <g stroke="var(--concrete)" strokeWidth="0.7" opacity="0.55">
        {courses.map((y) => (
          <path key={y} d={`M40 ${y}H360`} />
        ))}
      </g>
      <path d="M28 46H372" stroke="var(--concrete)" strokeWidth="1.8" />
      <path d="M28 40V52M372 40V52" stroke="var(--concrete)" strokeWidth="1.2" />
      {[96, 240].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 266V150a44 44 0 0 1 88 0v116Z`}
            fill="var(--ink)"
            stroke="var(--concrete)"
            strokeWidth="1.6"
          />
          <path d={`M${x + 44} 108V266`} stroke="var(--concrete)" strokeWidth="0.9" opacity="0.7" />
          <path d={`M${x} 196H${x + 88}`} stroke="var(--concrete)" strokeWidth="0.9" opacity="0.7" />
        </g>
      ))}
      <g stroke="var(--concrete)" strokeWidth="1">
        <path d="M40 282V288M360 282V288M40 285H360" />
        <path d="M40 285l7 -3v6zM360 285l-7 -3v6z" fill="var(--concrete)" />
      </g>
      <text x="200" y="278" textAnchor="middle" fill="var(--amber)" fontSize="12" fontFamily="var(--font-mono)">
        12.60 M
      </text>
      <text x="48" y="30" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.9">
        ELEVATION — EXISTING WALL
      </text>
    </svg>
  );
}

function ThresholdPlane() {
  const hatch = Array.from({ length: 12 }, (_, i) => 56 + i * 14);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect x="2" y="2" width="396" height="296" fill="var(--ink)" stroke="var(--concrete)" strokeWidth="1.6" />
      <path d="M72 36H108V264H72Z" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="2" />
      <path d="M292 36H328V264H292Z" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="2" />
      <g stroke="var(--concrete)" strokeWidth="1" opacity="0.85">
        {hatch.map((y) => (
          <g key={y}>
            <path d={`M72 ${y}H108`} />
            <path d={`M292 ${y}H328`} />
          </g>
        ))}
      </g>
      <path d="M60 36H340V54H60Z" fill="var(--ink-2)" stroke="var(--amber)" strokeWidth="2" />
      <path d="M108 264L200 118" stroke="var(--concrete)" strokeWidth="2.6" />
      <path d="M112 258L196 126" stroke="var(--concrete)" strokeWidth="1.4" opacity="0.9" />
      <circle cx="200" cy="118" r="8" fill="none" stroke="var(--amber)" strokeWidth="2" />
      <path d="M196 264H292V276H196Z" fill="var(--amber)" />
      <path d="M56 264H344" stroke="var(--concrete)" strokeWidth="2" />
      <g stroke="var(--concrete)" strokeWidth="1.2" opacity="0.9">
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M${60 + i * 16} 264l-9 10`} />
        ))}
      </g>
      <g stroke="var(--concrete)" strokeWidth="1.3">
        <path d="M44 54H54M44 264H54M49 54V264" />
        <path d="M49 54l-3 7h6zM49 264l-3 -7h6z" fill="var(--concrete)" />
      </g>
      <text
        x="36"
        y="162"
        textAnchor="middle"
        fill="var(--amber)"
        fontSize="12"
        fontFamily="var(--font-mono)"
        transform="rotate(-90 36 162)"
      >
        2.40 M
      </text>
      <text x="72" y="28" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)">
        THRESHOLD SECTION
      </text>
    </svg>
  );
}

function InteriorPlane() {
  const bays = [100, 200, 300];
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect x="2" y="2" width="396" height="296" fill="var(--ink)" stroke="var(--concrete)" strokeWidth="1.4" />
      {bays.map((x) => (
        <g key={x}>
          <path d={`M${x - 8} 72V248`} stroke="var(--concrete)" strokeWidth="1.6" />
          <path d={`M${x + 8} 72V248`} stroke="var(--concrete)" strokeWidth="1.6" />
          <g stroke="var(--concrete)" strokeWidth="0.7" opacity="0.45">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d={`M${x - 8} ${80 + i * 14}H${x + 8}`} />
            ))}
          </g>
        </g>
      ))}
      {[72, 160, 248].map((y) => (
        <path
          key={y}
          d={`M40 ${y}H360V${y + 8}H40Z`}
          fill="var(--ink-2)"
          stroke="var(--concrete)"
          strokeWidth="1.3"
        />
      ))}
      <g stroke="var(--amber)" strokeWidth="1.3" fill="none">
        <path d="M56 72L140 24M344 72L260 24" />
        <path d="M140 24H260" />
        <path d="M80 56H320" />
      </g>
      <g stroke="var(--concrete)" strokeWidth="0.9" opacity="0.8">
        <path d="M40 28H360M40 28V260" />
        {bays.map((x) => (
          <path key={`t${x}`} d={`M${x} 24V32`} />
        ))}
      </g>
      <text x="200" y="22" textAnchor="middle" fill="var(--amber)" fontSize="12" fontFamily="var(--font-mono)">
        GRID B / 6.00 M
      </text>
      <text x="40" y="284" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.9">
        INTERIOR BAY
      </text>
    </svg>
  );
}

function PlaneArt({ id }: { id: (typeof chapters)[number]["id"] }) {
  if (id === "approach") return <ElevationPlane />;
  if (id === "threshold") return <ThresholdPlane />;
  return <InteriorPlane />;
}

/**
 * Three measured drawings on a clean pin. Only one plate is visible at a time —
 * outgoing opacity hits zero before the next fades in. Labels stay ≥11px.
 */
export function ApproachScene() {
  return (
    <PinnedSection
      className="approach"
      stageClassName="approach__stage"
      length="70vh"
      start="top"
      end="bottom"
    >
      {(progress) => {
        const p = clamp(progress);
        /* First drawing is on screen at pin entry; hard exclusive hand-offs. */
        const active = Math.min(
          chapters.length - 1,
          Math.floor(Math.min(p * chapters.length, chapters.length - 0.001)),
        );
        const countVal = Math.max(1, Math.round(p * 100));

        return (
          <div className="scene">
            <div className="scene__top">
              <span className="scene__eyebrow">AXIS / SECTION AA — MOVEMENT STUDY</span>
              <span className="scene__counter">{String(countVal).padStart(3, "0")}</span>
            </div>

            <div className="scene__grid">
              <div className="scene__drawings" aria-hidden="true">
                {chapters.map((chapter, index) => {
                  const isActive = index === active;
                  const style: CSSProperties = {
                    opacity: isActive ? 1 : 0,
                    visibility: isActive ? "visible" : "hidden",
                    pointerEvents: isActive ? "auto" : "none",
                  };
                  return (
                    <div className="scene__drawing" key={chapter.id} style={style}>
                      <div className="scene__sheet">
                        <PlaneArt id={chapter.id} />
                      </div>
                      <span className="scene__plane-tag">
                        {chapter.number} / {chapter.tag}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="scene__copy" aria-live="polite">
                {chapters.map((chapter, index) => {
                  const isActive = index === active;
                  const style: CSSProperties = {
                    opacity: isActive ? 1 : 0,
                    visibility: isActive ? "visible" : "hidden",
                    pointerEvents: isActive ? "auto" : "none",
                  };
                  return (
                    <article className="scene__panel" key={chapter.id} style={style} aria-hidden={!isActive}>
                      <span className="scene__panel-eyebrow">
                        {chapter.number} / {chapter.title}
                      </span>
                      <h3>{chapter.headline}</h3>
                      <p>{chapter.body}</p>
                      <span className="scene__panel-dim">{chapter.dim}</span>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="scene__bottom">
              <div className="scene__chapters">
                {chapters.map((chapter, index) => (
                  <span
                    key={chapter.id}
                    className={index === active ? "scene__chapter is-active" : "scene__chapter"}
                    aria-current={index === active ? "true" : undefined}
                  >
                    {`${chapter.number} / ${chapter.title}`}
                  </span>
                ))}
              </div>
              <div className="scene__progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})`, transformOrigin: "left" }} />
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
