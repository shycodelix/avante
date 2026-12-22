export type PlanKind = "site" | "section" | "elevation";

/**
 * Original measured drawings for the three sheets. Every line, hatch, tick
 * and label is drawn here from scratch in SVG — no images, no borrowed plans.
 */
export function PlanArt({ kind }: { kind: PlanKind }) {
  if (kind === "site") {
    return (
      <svg
        className="plan-svg"
        viewBox="0 0 360 300"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Site plan: a bounded plot with a retained brick spine, a proposed volume, survey dimensions and the water edge to the west"
      >
        <rect width="360" height="300" fill="var(--sheet)" />
        <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.6">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={`gx-${i}`} x1={24 + i * 28} y1="24" x2={24 + i * 28} y2="258" />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`gy-${i}`} x1="24" y1={24 + i * 29} x2="340" y2={24 + i * 29} />
          ))}
        </g>
        <rect x="46" y="48" width="248" height="192" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <g fill="currentColor" fillOpacity="0.14">
          <rect x="46" y="48" width="72" height="192" />
        </g>
        <rect x="132" y="96" width="134" height="118" fill="var(--accent)" fillOpacity="0.06" />
        {Array.from({ length: 16 }, (_, i) => (
          <line
            key={`hatch-${i}`}
            x1="46"
            y1={48 + i * 13}
            x2="118"
            y2={48 + i * 13}
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="0.7"
          />
        ))}
        <rect x="132" y="96" width="134" height="118" fill="none" stroke="var(--accent)" strokeWidth="1.4" strokeDasharray="5 3" />
        {Array.from({ length: 7 }, (_, i) => (
          <line
            key={`prop-${i}`}
            x1={132 + i * 22}
            y1="96"
            x2={132 + i * 22}
            y2="214"
            stroke="var(--accent)"
            strokeOpacity="0.3"
            strokeWidth="0.6"
          />
        ))}
        <g stroke="currentColor" strokeWidth="1" fill="none">
          <line x1="46" y1="40" x2="294" y2="40" />
          <line x1="46" y1="35" x2="46" y2="45" />
          <line x1="294" y1="35" x2="294" y2="45" />
          <line x1="302" y1="48" x2="302" y2="240" />
          <line x1="297" y1="48" x2="307" y2="48" />
          <line x1="297" y1="240" x2="307" y2="240" />
        </g>
        <g fill="var(--accent)">
          <path d="M46 40 l6 -3 v6 Z" />
          <path d="M294 40 l-6 -3 v6 Z" />
          <path d="M302 48 l-3 6 h6 Z" />
          <path d="M302 240 l-3 -6 h6 Z" />
        </g>
        <text x="170" y="35" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="1" textAnchor="middle" fill="currentColor">
          42.8 M / STREET EDGE
        </text>
        <text x="312" y="148" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="1" fill="var(--accent)" transform="rotate(90 312 148)">
          18.2 M
        </text>
        {Array.from({ length: 5 }, (_, i) => (
          <path
            key={`water-${i}`}
            d={`M14 ${236 + i * 9} q 12 -5 24 0 t 24 0 t 24 0 t 24 0`}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="0.8"
          />
        ))}
        <text x="14" y="226" fontSize="8" fontFamily="var(--font-mono)" letterSpacing="1" fill="currentColor">
          WATER / WEST
        </text>
        <g stroke="currentColor" strokeWidth="1" fill="none">
          <line x1="326" y1="66" x2="326" y2="94" />
          <path d="M326 60 l-5 12 h10 Z" fill="currentColor" />
          <text x="326" y="106" fontSize="10" fontFamily="var(--font-mono)" textAnchor="middle" fill="currentColor">
            N
          </text>
        </g>
        <text x="46" y="272" fontSize="8" fontFamily="var(--font-mono)" letterSpacing="1.2" fill="var(--muted)">
          SURVEY 2025 / SITE 1:500
        </text>
      </svg>
    );
  }

  if (kind === "section") {
    return (
      <svg
        className="plan-svg"
        viewBox="0 0 360 300"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Typical floor section: four slabs, a service core, a stair, a 2.9 metre clear height and level annotations"
      >
        <rect width="360" height="300" fill="var(--sheet)" />
        <rect x="46" y="36" width="248" height="214" fill="none" stroke="currentColor" strokeWidth="1.6" />
        {[0, 1, 2, 3].map((i) => (
          <g key={`slab-${i}`}>
            <rect x="46" y={46 + i * 68} width="248" height="8" fill="currentColor" fillOpacity="0.82" />
            <line x1="46" y1={54 + i * 68} x2="294" y2={54 + i * 68} stroke="currentColor" strokeWidth="0.8" />
          </g>
        ))}
        <rect x="76" y="54" width="38" height="188" fill="none" stroke="currentColor" strokeWidth="1.2" />
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={`core-${i}`}
            x1="76"
            y1={58 + i * 16}
            x2="114"
            y2={58 + i * 16}
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="0.7"
          />
        ))}
        <g stroke="var(--accent)" strokeWidth="1.4" fill="none">
          <path d="M214 258 L214 226 L238 226 L238 198 L262 198 L262 170 L286 170" />
          {[0, 1, 2].map((i) => (
            <line key={`stair-${i}`} x1={214 + i * 24} y1={226 - i * 28} x2={214 + i * 24} y2={258 - i * 28} strokeOpacity="0.5" />
          ))}
        </g>
        <line x1="314" y1="36" x2="314" y2="250" stroke="currentColor" strokeWidth="1" />
        <line x1="309" y1="36" x2="319" y2="36" stroke="currentColor" />
        <line x1="309" y1="250" x2="319" y2="250" stroke="currentColor" />
        <text x="322" y="42" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="0.8" fill="var(--accent)">
          +8.70
        </text>
        <text x="322" y="252" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="0.8" fill="var(--accent)">
          ±0.00
        </text>
        <line x1="130" y1="120" x2="130" y2="188" stroke="var(--accent)" strokeWidth="1" />
        <line x1="125" y1="120" x2="135" y2="120" stroke="var(--accent)" />
        <line x1="125" y1="188" x2="135" y2="188" stroke="var(--accent)" />
        <text x="138" y="158" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="0.8" fill="var(--accent)">
          2.9 M CLEAR
        </text>
        <g stroke="currentColor" strokeWidth="0.9" fill="none" strokeOpacity="0.5">
          <rect x="150" y="222" width="46" height="28" />
          <path d="M150 222 l46 28 M196 222 l-46 28" />
          <circle cx="234" cy="238" r="10" />
        </g>
        <text x="46" y="272" fontSize="8" fontFamily="var(--font-mono)" letterSpacing="1.2" fill="var(--muted)">
          TYPICAL FLOOR / SECTION 1:100
        </text>
      </svg>
    );
  }

  return (
    <svg
      className="plan-svg"
      viewBox="0 0 360 300"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="West elevation: six retained bays, three new openings, an entrance and the street dimension line"
    >
      <rect width="360" height="300" fill="var(--sheet)" />
      <g>
        {Array.from({ length: 6 }, (_, i) => (
          <g key={`bay-${i}`}>
            <rect x={34 + i * 50} y="58" width="48" height="176" fill="none" stroke="currentColor" strokeWidth="1.3" />
            {[0, 1, 2].map((j) => (
              <line
                key={`bhd-${j}`}
                x1={34 + i * 50}
                y1={58 + j * 18}
                x2={82 + i * 50}
                y2={58 + j * 18}
                stroke="currentColor"
                strokeOpacity="0.25"
                strokeWidth="0.7"
              />
            ))}
          </g>
        ))}
      </g>
      {[1, 3, 4].map((i) => (
        <g key={`open-${i}`}>
          <rect x={38 + i * 50} y="96" width="40" height="72" fill="var(--sheet)" stroke="var(--accent)" strokeWidth="1.4" />
          <line x1={58 + i * 50} y1="96" x2={58 + i * 50} y2="168" stroke="var(--accent)" strokeWidth="0.8" />
          <line x1={38 + i * 50} y1="132" x2={78 + i * 50} y2="132" stroke="var(--accent)" strokeWidth="0.8" />
        </g>
      ))}
      <rect x="188" y="190" width="40" height="44" fill="var(--accent)" fillOpacity="0.85" />
      <line x1="188" y1="234" x2="228" y2="234" stroke="var(--accent)" strokeWidth="1.4" />
      <line x1="14" y1="234" x2="346" y2="234" stroke="currentColor" strokeWidth="1.6" />
      <line x1="14" y1="242" x2="346" y2="242" stroke="currentColor" strokeWidth="0.7" />
      <line x1="34" y1="46" x2="334" y2="46" stroke="currentColor" strokeWidth="1" />
      <line x1="34" y1="41" x2="34" y2="51" stroke="currentColor" />
      <line x1="334" y1="41" x2="334" y2="51" stroke="currentColor" />
      <text x="184" y="40" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="1" textAnchor="middle" fill="currentColor">
        42.8 M / STREET FACE
      </text>
      <g stroke="var(--accent)" strokeWidth="1" fill="none">
        <line x1="78" y1="96" x2="78" y2="168" />
        <line x1="74" y1="96" x2="82" y2="96" />
        <line x1="74" y1="168" x2="82" y2="168" />
      </g>
      <text x="86" y="136" fontSize="8" fontFamily="var(--font-mono)" letterSpacing="0.8" fill="var(--accent)">
        2.1 M
      </text>
      <text x="14" y="272" fontSize="8" fontFamily="var(--font-mono)" letterSpacing="1.2" fill="var(--muted)">
        WEST ELEVATION / 1:200
      </text>
    </svg>
  );
}
