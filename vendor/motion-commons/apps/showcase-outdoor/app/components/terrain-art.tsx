/**
 * Stage-aware ridgeline drawing. Trailhead / ridge / camp each redraw the
 * ground plane with this trip's route, contour ticks and campsite marks —
 * not generic layered mountains.
 * Flat fills and rules only — no gradients or glow.
 */

const INK = "var(--ink)";
const ACCENT = "var(--accent)";
const SURFACE = "var(--surface)";
const MID = "#9a9584";
const BACK = "#c4bead";
const PLATE = "var(--plate)";

export type TerrainStage = "TRAILHEAD" | "RIDGE" | "CAMP";

/** Contour ticks for the FIELD / 12 day hike — elevation bands in metres. */
function ContourField({ stage }: { stage: TerrainStage }) {
  const bands =
    stage === "TRAILHEAD"
      ? [
          { y: 248, label: "620" },
          { y: 278, label: "680" },
          { y: 308, label: "740" },
          { y: 338, label: "800" },
        ]
      : stage === "RIDGE"
        ? [
            { y: 168, label: "1 140" },
            { y: 208, label: "1 220" },
            { y: 248, label: "1 280" },
            { y: 288, label: "1 340" },
          ]
        : [
            { y: 236, label: "910" },
            { y: 266, label: "940" },
            { y: 296, label: "980" },
            { y: 326, label: "1 010" },
          ];

  return (
    <g opacity="0.55">
      {bands.map((band) => (
        <g key={band.label}>
          <path
            d={`M40 ${band.y} C160 ${band.y - 8}, 320 ${band.y + 10}, 480 ${band.y - 4} S700 ${band.y + 6}, 760 ${band.y}`}
            fill="none"
            stroke={INK}
            strokeWidth="1"
            strokeDasharray="3 7"
          />
          <text
            x="48"
            y={band.y - 4}
            fill={INK}
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: "9px",
              letterSpacing: "0.08em",
            }}
          >
            {band.label} M
          </text>
        </g>
      ))}
    </g>
  );
}

/** The day's route: trailhead → ridge spine → camp 12. */
function RouteOverlay({ stage }: { stage: TerrainStage }) {
  const path =
    stage === "TRAILHEAD"
      ? "M118 348 C180 320, 240 350, 300 318 S400 340, 470 300 S560 280, 620 250"
      : stage === "RIDGE"
        ? "M90 340 C180 290, 260 310, 340 220 S460 180, 520 140 S620 160, 700 190"
        : "M80 350 C160 320, 240 340, 340 300 S480 290, 560 310 S660 300, 720 290";

  const markers =
    stage === "TRAILHEAD"
      ? [
          { x: 118, y: 348, label: "TH" },
          { x: 300, y: 318, label: "SW1" },
          { x: 470, y: 300, label: "SW2" },
        ]
      : stage === "RIDGE"
        ? [
            { x: 340, y: 220, label: "R1" },
            { x: 520, y: 140, label: "SPINE" },
            { x: 700, y: 190, label: "COL" },
          ]
        : [
            { x: 340, y: 300, label: "DROP" },
            { x: 560, y: 310, label: "CAMP" },
            { x: 720, y: 290, label: "WATER" },
          ];

  return (
    <g>
      <path d={path} fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
      <path
        d={path}
        fill="none"
        stroke={INK}
        strokeWidth="1"
        strokeDasharray="2 6"
        opacity="0.55"
      />
      {markers.map((mark) => (
        <g key={mark.label} transform={`translate(${mark.x} ${mark.y})`}>
          <circle r="7" fill={SURFACE} stroke={INK} strokeWidth="1.5" />
          <circle r="2.5" fill={ACCENT} />
          <text
            x="10"
            y="4"
            fill={INK}
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: "9px",
              letterSpacing: "0.1em",
              fontWeight: 700,
            }}
          >
            {mark.label}
          </text>
        </g>
      ))}
    </g>
  );
}

export function TerrainArt({
  stage = "TRAILHEAD",
  back = 0,
  mid = 0,
  front = 0,
  sun = 0,
  className,
}: {
  stage?: TerrainStage;
  back?: number;
  mid?: number;
  front?: number;
  sun?: number;
  className?: string;
}) {
  const sunY = stage === "CAMP" ? 118 : stage === "RIDGE" ? 72 : 88;
  const sunR = stage === "CAMP" ? 28 : 42;

  return (
    <div
      className={["terrain", className].filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      <svg className="terrain__svg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid meet">
        <rect width="800" height="420" fill={SURFACE} />

        <circle
          cx={stage === "TRAILHEAD" ? 620 : stage === "RIDGE" ? 520 : 140}
          cy={sunY}
          r={sunR}
          fill={ACCENT}
          transform={`translate(0 ${sun})`}
        />

        {/* Far plane — varies by stage */}
        <g transform={`translate(${(back / 100) * 800} 0)`}>
          {stage === "TRAILHEAD" ? (
            <path
              d="M-80 270 L80 230 L180 255 L300 190 L420 245 L560 175 L700 230 L880 200 V420 H-80 Z"
              fill={BACK}
            />
          ) : stage === "RIDGE" ? (
            <path
              d="M-80 220 L60 160 L160 210 L280 90 L400 180 L520 70 L640 160 L760 100 L880 150 V420 H-80 Z"
              fill={BACK}
            />
          ) : (
            <path
              d="M-80 250 L120 220 L260 245 L400 210 L560 240 L720 215 L880 235 V420 H-80 Z"
              fill={BACK}
            />
          )}
        </g>

        {/* Mid plane */}
        <g transform={`translate(${(mid / 100) * 800} 0)`}>
          {stage === "TRAILHEAD" ? (
            <path
              d="M-80 320 L100 280 L220 310 L360 250 L500 300 L660 270 L880 300 V420 H-80 Z"
              fill={MID}
            />
          ) : stage === "RIDGE" ? (
            <>
              <path
                d="M-80 300 L80 240 L200 280 L340 170 L480 250 L620 150 L760 230 L880 190 V420 H-80 Z"
                fill={MID}
              />
              <g transform="translate(470 198)">
                <line x1="0" y1="0" x2="0" y2="22" stroke={INK} strokeWidth="2" />
                <circle cx="0" cy="-4" r="4" fill={INK} />
              </g>
            </>
          ) : (
            <>
              <path
                d="M-80 310 L140 285 L300 305 L460 275 L620 300 L880 280 V420 H-80 Z"
                fill={MID}
              />
              {[180, 260, 620, 700].map((x) => (
                <g key={x}>
                  <line x1={x} y1="300" x2={x} y2="340" stroke={INK} strokeWidth="2" />
                  <path
                    d={`M${x} 250 L${x - 18} 300 L${x + 18} 300 Z`}
                    fill={INK}
                    opacity="0.55"
                  />
                </g>
              ))}
            </>
          )}
        </g>

        <ContourField stage={stage} />

        {/* Foreground + gear in scene */}
        <g transform={`translate(${(front / 100) * 800} 0)`}>
          {stage === "TRAILHEAD" ? (
            <>
              <path
                d="M-80 370 L100 330 L240 360 L400 300 L560 350 L720 320 L880 350 V420 H-80 Z"
                fill={INK}
              />
              <g transform="translate(96 292)">
                <rect x="0" y="8" width="36" height="52" fill={PLATE} stroke={ACCENT} strokeWidth="1.5" />
                <path d="M4 8 H32 L36 20 H0 Z" fill={ACCENT} />
                <rect x="12" y="28" width="12" height="8" fill={INK} />
              </g>
            </>
          ) : stage === "RIDGE" ? (
            <>
              <path
                d="M-80 360 L120 300 L280 340 L420 250 L580 320 L740 280 L880 310 V420 H-80 Z"
                fill={INK}
              />
              <line x1="620" y1="250" x2="640" y2="360" stroke={ACCENT} strokeWidth="2.5" />
              <line x1="648" y1="248" x2="668" y2="360" stroke={ACCENT} strokeWidth="2.5" />
            </>
          ) : (
            <>
              <path
                d="M-80 365 L160 340 L340 360 L520 335 L700 355 L880 340 V420 H-80 Z"
                fill={INK}
              />
              {/* Campsite footprint with guy-line stakes */}
              <g transform="translate(300 278)">
                <ellipse cx="90" cy="78" rx="110" ry="18" fill={SURFACE} opacity="0.35" />
                <path d="M0 70 L90 8 L180 70 Z" fill={PLATE} stroke={ACCENT} strokeWidth="2" />
                <line x1="90" y1="8" x2="90" y2="70" stroke={INK} strokeWidth="1.5" />
                <path d="M40 70 L90 30 L140 70" fill="none" stroke={INK} strokeWidth="1" opacity="0.5" />
                <line x1="-8" y1="70" x2="20" y2="58" stroke={ACCENT} strokeWidth="1.5" />
                <line x1="188" y1="70" x2="160" y2="58" stroke={ACCENT} strokeWidth="1.5" />
                <circle cx="-8" cy="70" r="3" fill={ACCENT} />
                <circle cx="188" cy="70" r="3" fill={ACCENT} />
                <text
                  x="90"
                  y="96"
                  textAnchor="middle"
                  fill={SURFACE}
                  style={{
                    fontFamily: "var(--font-mono), monospace",
                    fontSize: "10px",
                    letterSpacing: "0.12em",
                  }}
                >
                  CAMP 12 · KM 11.4
                </text>
              </g>
              <g transform="translate(520 330)">
                <rect x="0" y="10" width="28" height="18" fill={PLATE} stroke={ACCENT} strokeWidth="1.5" />
                <circle cx="14" cy="6" r="5" fill={ACCENT} />
              </g>
            </>
          )}
        </g>

        <RouteOverlay stage={stage} />

        <rect x="0" y="400" width="800" height="20" fill={INK} />
        <line x1="24" y1="392" x2="120" y2="392" stroke={ACCENT} strokeWidth="2" />
        <text
          x="24"
          y="414"
          fill={SURFACE}
          style={{ fontFamily: "var(--font-mono), monospace", fontSize: "11px", letterSpacing: "0.14em" }}
        >
          {stage} / FIELD 12 · ROUTE DAY 01
        </text>
      </svg>
    </div>
  );
}
