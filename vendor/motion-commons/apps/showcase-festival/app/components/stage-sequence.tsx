"use client";

import { PinnedSection } from "@motion-commons/motion";

const STAGES = [
  {
    number: "01",
    name: "MAIN",
    headliner: "AURAL STATE",
    slot: "23:40 — 00:50",
    format: "Live / full system",
    note: "Seventy minutes of live electronics close the main field. The field clears at 01:00.",
  },
  {
    number: "02",
    name: "CONCRETE",
    headliner: "DRIFT INDEX",
    slot: "21:30 — 23:00",
    format: "Techno / four decks",
    note: "A warehouse room under the pier. No screens, no seating, four decks and a flat kick.",
  },
  {
    number: "03",
    name: "PIER",
    headliner: "SLOW SIGNAL",
    slot: "19:15 — 20:15",
    format: "Ambient / opening",
    note: "Sunset at the end of the pier. Standing only, capped at four hundred people.",
  },
] as const;

/** Original line drawings: truss + line arrays, warehouse decks, pier at dusk. */
function StageArtwork({ variant }: { variant: 0 | 1 | 2 }) {
  const dots = `stage-dots-${variant}`;
  const hatch = `stage-hatch-${variant}`;

  return (
    <svg
      className="stage-art"
      viewBox="0 0 560 430"
      role="img"
      aria-label={
        variant === 0
          ? "Main stage with hanging line arrays, spotlights and a crowd"
          : variant === 1
            ? "Concrete warehouse room with four turntables and overhead pipes"
            : "Pier stage at sunset with posts and rippling water"
      }
    >
      <defs>
        <pattern id={dots} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.2" fill="currentColor" opacity="0.4" />
        </pattern>
        <pattern
          id={hatch}
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="9" stroke="currentColor" strokeWidth="1.3" />
        </pattern>
      </defs>

      {variant === 0 && (
        <g>
          {/* Truss with cross bracing */}
          <line x1="30" y1="48" x2="530" y2="48" stroke="var(--paper)" strokeWidth="3" />
          <line x1="30" y1="70" x2="530" y2="70" stroke="var(--paper)" strokeWidth="3" />
          {Array.from({ length: 16 }, (_, i) => (
            <line
              key={i}
              x1={30 + i * 31.25}
              y1="48"
              x2={30 + (i + 1) * 31.25}
              y2="70"
              stroke="var(--paper)"
              strokeWidth="1.4"
            />
          ))}
          {/* Line arrays */}
          {[96, 142, 418, 464].map((x) => (
            <g key={x}>
              <line x1={x} y1="70" x2={x} y2="92" stroke="var(--paper)" strokeWidth="2" />
              {Array.from({ length: 4 }, (_, i) => (
                <rect
                  key={i}
                  x={x - 20}
                  y={92 + i * 22}
                  width="40"
                  height="18"
                  fill="var(--ink)"
                  stroke="var(--paper)"
                  strokeWidth="2"
                />
              ))}
              <circle cx={x} cy="179" r="5" fill="var(--vermilion)" />
            </g>
          ))}
          {/* Halftone disc behind the stage */}
          <g style={{ color: "var(--cobalt)" }}>
            <circle cx="280" cy="150" r="74" fill={`url(#${dots})`} />
          </g>
          <circle cx="280" cy="150" r="74" fill="none" stroke="var(--cobalt)" strokeWidth="3" />
          {/* Light beams as flat translucent geometry */}
          <path d="M232 70 L150 322 L258 322 Z" fill="var(--cobalt)" opacity="0.35" />
          <path d="M328 70 L410 322 L302 322 Z" fill="var(--vermilion)" opacity="0.3" />
          <circle cx="232" cy="72" r="7" fill="var(--paper)" />
          <circle cx="328" cy="72" r="7" fill="var(--paper)" />
          {/* Stage deck and front facade */}
          <rect x="90" y="324" width="380" height="16" fill="var(--vermilion)" />
          <g style={{ color: "var(--ink)" }}>
            <rect x="90" y="340" width="380" height="26" fill={`url(#${hatch})`} />
          </g>
          {/* Crowd silhouettes: heads and raised arms */}
          {Array.from({ length: 15 }, (_, i) => {
            const x = 58 + i * 32;
            return (
              <g key={i} stroke="var(--paper)" strokeWidth="2" fill="var(--ink)">
                <circle cx={x} cy={386 + (i % 3) * 6} r="9" />
                <path d={`M${x - 13} 430 q 13 -30 26 0`} fill="var(--ink)" stroke="none" />
                {i % 2 === 0 && (
                  <line
                    x1={x + 7}
                    y1={380 + (i % 3) * 6}
                    x2={x + 15}
                    y2={352 + (i % 3) * 6}
                    stroke="var(--paper)"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
        </g>
      )}

      {variant === 1 && (
        <g>
          {/* Warehouse shell */}
          <path
            d="M30 322 L30 150 Q280 20 530 150 L530 322"
            fill="none"
            stroke="var(--paper)"
            strokeWidth="3"
          />
          <g style={{ color: "var(--paper)" }}>
            <rect x="30" y="150" width="64" height="172" fill={`url(#${hatch})`} opacity="0.35" />
            <rect x="466" y="150" width="64" height="172" fill={`url(#${hatch})`} opacity="0.35" />
          </g>
          {/* Overhead pipes with joints */}
          {[96, 118].map((y) => (
            <g key={y}>
              <line x1="46" y1={y} x2="514" y2={y} stroke="var(--cobalt)" strokeWidth="3" />
              {[120, 240, 360, 480].map((x) => (
                <rect key={x} x={x} y={y - 6} width="10" height="12" fill="var(--vermilion)" />
              ))}
            </g>
          ))}
          {/* Four decks */}
          {[
            [130, 216],
            [250, 216],
            [370, 216],
            [490, 216],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <rect x={cx - 50} y={cy - 54} width="100" height="108" fill="var(--ink)" stroke="var(--paper)" strokeWidth="2" />
              <circle cx={cx} cy={cy} r="35" fill="none" stroke="var(--paper)" strokeWidth="2" />
              <circle cx={cx} cy={cy} r="22" fill="none" stroke="var(--cobalt)" strokeWidth="3" />
              <circle cx={cx} cy={cy} r="5" fill="var(--vermilion)" />
              <line x1={cx + 18} y1={cy - 30} x2={cx + 30} y2={cy + 12} stroke="var(--paper)" strokeWidth="3" />
              <rect x={cx - 36} y={cy + 38} width="72" height="7" fill="var(--vermilion)" />
            </g>
          ))}
          <line x1="30" y1="322" x2="530" y2="322" stroke="var(--paper)" strokeWidth="3" />
          {/* Concrete floor joints */}
          {[70, 180, 290, 400, 510].map((x) => (
            <line key={x} x1={x} y1="322" x2={x - 16} y2="430" stroke="var(--paper)" strokeWidth="1.4" />
          ))}
          <line x1="30" y1="376" x2="530" y2="376" stroke="var(--paper)" strokeWidth="1.4" />
        </g>
      )}

      {variant === 2 && (
        <g>
          {/* Sun and sky */}
          <g style={{ color: "var(--vermilion)" }}>
            <circle cx="404" cy="112" r="66" fill={`url(#${dots})`} />
          </g>
          <circle cx="404" cy="112" r="66" fill="none" stroke="var(--vermilion)" strokeWidth="3" />
          {[158, 176, 194, 212].map((y) => (
            <line key={y} x1="30" y1={y} x2="530" y2={y} stroke="var(--cobalt)" strokeWidth="1.6" />
          ))}
          {/* Distant crane */}
          <path d="M74 212 L74 110 L172 110 M74 124 L158 124 M158 110 L158 142" fill="none" stroke="var(--paper)" strokeWidth="3" />
          <line x1="100" y1="124" x2="100" y2="164" stroke="var(--paper)" strokeWidth="2" />
          {/* Pier deck and posts */}
          <rect x="30" y="254" width="500" height="18" fill="var(--vermilion)" />
          {[64, 154, 244, 334, 424, 514].map((x) => (
            <g key={x}>
              <rect x={x} y="272" width="14" height="96" fill="var(--paper)" />
              <line x1={x - 8} y1="272" x2={x + 22} y2="272" stroke="var(--paper)" strokeWidth="3" />
            </g>
          ))}
          {/* Water */}
          {[0, 1, 2, 3, 4].map((row) => (
            <path
              key={row}
              d={`M20 ${340 + row * 20} q 34 -10 68 0 t 68 0 t 68 0 t 68 0 t 68 0 t 68 0 t 68 0`}
              fill="none"
              stroke={row % 2 === 0 ? "var(--cobalt)" : "var(--paper)"}
              strokeWidth="1.8"
              opacity={row % 2 === 0 ? 1 : 0.5}
            />
          ))}
          {/* Performer at the end of the pier */}
          <circle cx="280" cy="230" r="10" fill="var(--paper)" />
          <path d="M280 240 L280 254 M268 254 L292 254" fill="none" stroke="var(--paper)" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

export function StageSequence() {
  return (
    <section className="stages" id="stages">
      <PinnedSection
        className="stages__pin"
        stageClassName="stages__stage"
        length="195vh"
      >
        {(progress) => {
          const p = Math.min(1, Math.max(0, progress));
          const index = Math.min(2, Math.floor(p * 3));
          const fade = 0.14;

          const layerOpacity = (i: number) => {
            const u = p * 3;
            const t = u - i;
            if (t < -fade) return 0;
            if (t < 0) return (t + fade) / fade;
            if (i === 2) return 1;
            if (t <= 1 - fade) return 1;
            if (t >= 1) return 0;
            return (1 - t) / fade;
          };

          return (
            <div className="stages__inner shell">
              <div className="stages__head">
                <span className="eyebrow">02 / Three stages</span>
                <span className="eyebrow">Scroll to move through the night</span>
              </div>

              <div className="stages__body">
                {/* Layers crossfade: outgoing reaches 0 as incoming rises. */}
                <div className="stages__layers">
                  {STAGES.map((item, i) => (
                    <div
                      key={item.number}
                      className={`stages__layer${i === index ? " is-active" : ""}`}
                      style={{
                        opacity: layerOpacity(i),
                        pointerEvents: i === index ? "auto" : "none",
                      }}
                      aria-hidden={i !== index}
                    >
                      <div className="stages__rail">
                        <span className="stages__number">{item.number}</span>
                        <span className="stages__rail-label">{item.name}</span>
                      </div>
                      <div className="stages__info">
                        <span className="stages__label">
                          STAGE {item.number} / {item.name}
                        </span>
                        <h2 className="stages__title">{item.headliner}</h2>
                        <p className="stages__note">{item.note}</p>
                        <span className="stages__slot">
                          {item.slot} · {item.format}
                        </span>
                      </div>
                      <div className="stages__art">
                        <StageArtwork variant={i as 0 | 1 | 2} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <nav className="stages__nav" aria-label="Stages">
                {STAGES.map((item, i) => (
                  <div
                    className={`stages__tab${i === index ? " is-active" : ""}`}
                    key={item.number}
                  >
                    <span className="stages__tab-num">{item.number}</span>
                    <span>{item.name}</span>
                    <span
                      className="stages__tab-fill"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, progress * 3 - i))})`, transformOrigin: "left",
                      }}
                    />
                  </div>
                ))}
              </nav>
            </div>
          );
        }}
      </PinnedSection>
    </section>
  );
}
