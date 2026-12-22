"use client";

import { ScrollScrub } from "@motion-commons/motion";

const stages = ["SCROLL", "SCRUB", "REVEAL", "PIN", "REPEAT"];

/** A live, scroll-scrubbed composition built with the library's ScrollScrub. */
export function HeroDemo() {
  return (
    <div className="hero-demo">
      <div className="hero-demo__head">
        <span className="eyebrow">Live demo / ScrollScrub</span>
        <span className="hero-demo__hint">SCROLL THE PAGE — THE COMPOSITION FOLLOWS</span>
      </div>

      <ScrollScrub className="hero-demo__scrub" start="enter" end="exit">
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          const active = Math.min(stages.length - 1, Math.floor(p * stages.length));
          const markerX = 24 + p * 1152;
          const markerY = 88 - Math.sin(p * Math.PI * 2) * 48;
          const trail = Math.max(0.08, p);

          return (
            <div className="hero-demo__stage">
              <svg viewBox="0 0 1200 150" preserveAspectRatio="none" role="img" aria-label={`Library scroll progress ${Math.round(p * 100)} percent`}>
                {Array.from({ length: 25 }, (_, i) => (
                  <path key={i} d={`M${i * 50} 0 L${i * 50} 150`} stroke="currentColor" strokeWidth="1" opacity="0.1" />
                ))}
                <path d="M0 96 L1200 96" stroke="currentColor" strokeWidth="2" opacity="0.35" />
                <path
                  d={`M24 96 Q ${24 + trail * 400} ${96 - Math.sin(trail * Math.PI) * 36} ${24 + trail * 800} ${96 + Math.sin(trail * Math.PI * 1.4) * 20} T ${24 + trail * 1152} 96`}
                  fill="none"
                  style={{ stroke: "var(--signal)" }}
                  strokeWidth="2"
                  opacity="0.55"
                />

                {stages.map((_, i) => {
                  const x = 30 + i * 238;
                  const isOn = i <= active;
                  const h = 20 + [26, 52, 34, 64, 42][i];
                  return (
                    <g key={i}>
                      <rect
                        x={x}
                        y={96 - h}
                        width="180"
                        height={h}
                        style={{ fill: i === active ? "var(--signal)" : "currentColor" }}
                        opacity={i === active ? 1 : isOn ? 0.28 : 0.1}
                      />
                      {Array.from({ length: 4 }, (_, j) => (
                        <path
                          key={j}
                          d={`M${x + 18 + j * 44} ${96 - h + 10} L${x + 18 + j * 44} 88`}
                          style={{ stroke: "var(--bg)" }}
                          strokeWidth="2"
                          opacity={i === active ? 0.55 : 0}
                        />
                      ))}
                      <text x={x} y="126" style={{ fontFamily: "var(--font-mono), monospace" }} fontSize="15" letterSpacing="3" fill="currentColor" opacity={i === active ? 1 : 0.35}>
                        {String(i + 1).padStart(2, "0")}
                      </text>
                    </g>
                  );
                })}

                <path d={`M${markerX} ${markerY - 18} L${markerX} ${markerY + 18}`} style={{ stroke: "var(--signal)" }} strokeWidth="3" />
                <circle
                  cx={markerX}
                  cy={markerY}
                  r="8"
                  style={{ fill: "var(--bg)", stroke: "var(--signal)" }}
                  strokeWidth="3"
                />
              </svg>

              <div className="hero-demo__bar" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})` }} />
              </div>

              <div className="hero-demo__labels">
                {stages.map((stage, i) => (
                  <span key={stage} className={i === active ? "is-active" : ""} aria-hidden="true">
                    {stage}
                  </span>
                ))}
              </div>

              <span className="hero-demo__value" aria-hidden="true">
                {p.toFixed(2).replace(/^0/, "")}
              </span>
            </div>
          );
        }}
      </ScrollScrub>
    </div>
  );
}
