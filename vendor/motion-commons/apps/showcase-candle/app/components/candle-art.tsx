/**
 * Original vector drawings for WICK / 06: a large labelled hero jar, a pinned
 * cutaway and the scroll-driven burn study. All artwork is hand-authored SVG —
 * no photographs, external images or borrowed illustrations.
 */

const SCENT_DOTS = [
  [196, 158],
  [230, 184],
  [210, 214],
  [244, 236],
  [188, 244],
  [226, 268],
] as const;

const FLAME_OUTER = "M0 -96 C 34 -66, 34 -22, 0 0 C -34 -22, -34 -66, 0 -96 Z";
const FLAME_INNER = "M0 -62 C 16 -44, 16 -16, 0 0 C -16 -16, -16 -44, 0 -62 Z";

export function HeroCandle() {
  return (
    <svg
      className="hero-candle"
      viewBox="0 0 520 560"
      role="img"
      aria-label="Wick 06 soy candle: ivory jar, wax, cotton wick, flame and scent particles with measurement lines"
    >
      <g className="hero-candle__frame" aria-hidden="true">
        <rect x="18" y="18" width="484" height="524" />
        <line x1="18" y1="62" x2="502" y2="62" />
        <line x1="18" y1="500" x2="502" y2="500" />
      </g>
      <text className="hero-candle__note" x="34" y="46">
        FIG. 06 — JAR / WAX / FLAME
      </text>
      <text className="hero-candle__note" x="34" y="522">
        220 G · Ø 85 MM · 45 HRS
      </text>

      <g className="hero-candle__scent" aria-hidden="true">
        {SCENT_DOTS.map(([cx, cy], index) => (
          <g key={index}>
            <circle cx={cx} cy={cy} r="4" />
            <line x1={cx} y1={cy - 8} x2={cx} y2={cy - 24} />
          </g>
        ))}
      </g>

      <rect className="hero-candle__jar" x="150" y="180" width="220" height="300" rx="16" />
      <line className="hero-candle__rim" x1="150" y1="180" x2="370" y2="180" />
      <rect className="hero-candle__wax" x="158" y="232" width="204" height="240" rx="8" />
      <line className="hero-candle__pool" x1="158" y1="232" x2="362" y2="232" />
      <path className="hero-candle__pool-ring" d="M186 234 Q 260 246, 334 234" />
      <line className="hero-candle__wick" x1="260" y1="232" x2="260" y2="202" />
      <g className="hero-candle__flame" transform="translate(260 200) scale(1.35)">
        <path className="hero-candle__flame-outer" d={FLAME_OUTER} />
        <path className="hero-candle__flame-inner" d={FLAME_INNER} />
      </g>

      <text className="hero-candle__stamp" x="260" y="380" textAnchor="middle">
        06
      </text>
      <text className="hero-candle__note" x="260" y="408" textAnchor="middle">
        POUR NUMBER
      </text>

      <g className="hero-candle__measure" aria-hidden="true">
        <line x1="398" y1="180" x2="398" y2="480" />
        <line x1="390" y1="180" x2="406" y2="180" />
        <line x1="390" y1="480" x2="406" y2="480" />
        <line x1="150" y1="516" x2="370" y2="516" />
        <line x1="150" y1="508" x2="150" y2="524" />
        <line x1="370" y1="508" x2="370" y2="524" />
      </g>
      <text className="hero-candle__note" x="414" y="336" transform="rotate(90 414 336)" textAnchor="middle">
        85 MM
      </text>
    </svg>
  );
}

/** Pinned anatomy cutaway. Each layer can be highlighted without dimming text. */
export function JarDiagram({
  waxOn,
  wickOn,
  scentOn,
  active,
}: {
  waxOn: number;
  wickOn: number;
  scentOn: number;
  active: number;
}) {
  return (
    <svg
      className="jar-diagram"
      viewBox="0 0 360 460"
      role="img"
      aria-label="Cutaway of the jar showing wax, wick and scent layers"
    >
      <g className="jar-diagram__grid" aria-hidden="true">
        {Array.from({ length: 7 }, (_, index) => (
          <line key={index} x1="20" y1={40 + index * 64} x2="340" y2={40 + index * 64} />
        ))}
      </g>
      <rect className="jar-diagram__jar" x="80" y="90" width="200" height="330" rx="12" />
      <g style={{ opacity: waxOn }}>
        <rect
          className={active === 0 ? "jar-diagram__wax jar-diagram__wax--active" : "jar-diagram__wax"}
          x="88"
          y="204"
          width="184"
          height="208"
        />
        <line className="jar-diagram__surface" x1="88" y1="204" x2="272" y2="204" />
      </g>
      <g style={{ opacity: wickOn }}>
        <line
          className={active === 1 ? "jar-diagram__wick jar-diagram__wick--active" : "jar-diagram__wick"}
          x1="180"
          y1="204"
          x2="180"
          y2="128"
        />
        <g transform="translate(180 124) scale(0.34)">
          <path className="jar-diagram__flame" d={FLAME_OUTER} />
          <path className="jar-diagram__flame-core" d={FLAME_INNER} />
        </g>
      </g>
      <g style={{ opacity: scentOn }}>
        {SCENT_DOTS.map(([cx, cy], index) => (
          <circle
            className={
              active === 2 ? "jar-diagram__scent jar-diagram__scent--active" : "jar-diagram__scent"
            }
            key={index}
            cx={cx / 1.25 + 32}
            cy={cy / 1.6 + 66}
            r="4"
          />
        ))}
        <path className="jar-diagram__scent-trail" d="M120 190 Q 180 160, 240 190" />
      </g>
      <g className="jar-diagram__measure" aria-hidden="true">
        <line x1="308" y1="90" x2="308" y2="420" />
        <line x1="300" y1="90" x2="316" y2="90" />
        <line x1="300" y1="420" x2="316" y2="420" />
      </g>
      <text className="jar-diagram__note" x="322" y="260" transform="rotate(90 322 260)" textAnchor="middle">
        85 MM
      </text>
      <text className="jar-diagram__note" x="20" y="34">
        CUT / 06
      </text>
      <text className="jar-diagram__note" x="20" y="448">
        SOY BLEND · 220 G
      </text>
    </svg>
  );
}

/** Four-station pour diagram: warm, dose, pour, cure. */
export function PourDiagram() {
  const stations = [
    { x: 90, title: "WARM", note: "SOY / 62°C" },
    { x: 270, title: "DOSE", note: "8% OIL" },
    { x: 450, title: "POUR", note: "120 JARS" },
    { x: 630, title: "CURE", note: "10 DAYS" },
  ] as const;

  return (
    <svg
      className="pour-diagram"
      viewBox="0 0 720 300"
      role="img"
      aria-label="Pour process: warm soy at 62 degrees, dose oil at eight percent, pour 120 jars, cure for ten days"
    >
      <line className="pour-diagram__rail" x1="40" y1="168" x2="680" y2="168" />
      {stations.map((station, index) => (
        <g key={station.title}>
          <line className="pour-diagram__tick" x1={station.x} y1="152" x2={station.x} y2="184" />
          <circle className="pour-diagram__node" cx={station.x} cy="168" r="10" />
          {index === 0 && (
            <g className="pour-diagram__pot">
              <path d="M48 88 H132 L124 148 H56 Z" />
              <line x1="90" y1="88" x2="90" y2="58" />
              <circle cx="90" cy="50" r="10" />
              <line x1="100" y1="50" x2="128" y2="50" />
            </g>
          )}
          {index === 1 && (
            <g className="pour-diagram__dropper">
              <rect x="242" y="70" width="56" height="68" rx="4" />
              <line x1="270" y1="138" x2="270" y2="164" />
              <circle cx="270" cy="168" r="5" />
            </g>
          )}
          {index === 2 && (
            <g className="pour-diagram__jars">
              <rect x="410" y="100" width="34" height="56" rx="4" />
              <rect x="450" y="86" width="34" height="70" rx="4" />
              <rect x="490" y="72" width="34" height="84" rx="4" />
            </g>
          )}
          {index === 3 && (
            <g className="pour-diagram__cure">
              {Array.from({ length: 10 }, (_, day) => (
                <line key={day} x1={592 + day * 8} y1={96} x2={592 + day * 8} y2={140} />
              ))}
              <rect x="584" y="88" width="92" height="56" rx="4" />
            </g>
          )}
          <text className="pour-diagram__title" x={station.x} y="228" textAnchor="middle">
            {station.title}
          </text>
          <text className="pour-diagram__note" x={station.x} y="258" textAnchor="middle">
            {station.note}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Scroll-driven burn: a 220 g jar drops from first light to hour 45. */
export function BurnCandle({
  wax,
  stretch,
  lean,
  size,
}: {
  /** 0 = full jar, 1 = burned to the last centimetre. */
  wax: number;
  stretch: number;
  lean: number;
  size: number;
}) {
  const top = 88 + wax * 300;
  const wickTop = top - 30;

  return (
    <svg
      className="burn-candle"
      viewBox="0 -60 320 480"
      role="img"
      aria-label="Candle burning down, with wax level, wick and flame driven by scroll"
    >
      <g className="burn-candle__ticks" aria-hidden="true">
        {[0, 15, 30, 45].map((hour) => {
          const y = 88 + (hour / 45) * 300;
          return (
            <g key={hour}>
              <line x1="34" y1={y} x2="52" y2={y} />
              <text x="28" y={y + 4} textAnchor="end">
                {hour}
              </text>
            </g>
          );
        })}
      </g>
      <rect className="burn-candle__jar" x="60" y="80" width="200" height="320" rx="14" />
      <line className="burn-candle__rim" x1="60" y1="80" x2="260" y2="80" />
      <rect className="burn-candle__wax" x="68" y={top} width="184" height={392 - top} rx="6" />
      <line className="burn-candle__pool" x1="68" y1={top} x2="252" y2={top} />
      <line className="burn-candle__wick" x1="160" y1={top} x2="160" y2={wickTop} />
      <g
        transform={`translate(160 ${wickTop}) rotate(${lean}) scale(${size} ${size * stretch})`}
      >
        <path className="burn-candle__flame" d={FLAME_OUTER} />
        <path className="burn-candle__flame-core" d={FLAME_INNER} />
      </g>
      <text className="burn-candle__label" x="160" y="374" textAnchor="middle">
        WICK / 06
      </text>
    </svg>
  );
}
