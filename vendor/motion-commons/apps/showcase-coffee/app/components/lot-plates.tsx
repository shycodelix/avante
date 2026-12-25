"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";

const lots = [
  {
    index: "01",
    name: "KIENI",
    origin: "NYERI, KENYA",
    process: "WASHED / SL28, SL34",
    altitude: "1,800 M",
    date: "ROASTED 18.04",
    line: "BLACKCURRANT / CANE SUGAR",
    variant: "light",
  },
  {
    index: "02",
    name: "LA SOLEDAD",
    origin: "HUILA, COLOMBIA",
    process: "HONEY / CATURRA",
    altitude: "1,750 M",
    date: "ROASTED 21.04",
    line: "RED APPLE / CACAO NIB",
    variant: "dark",
  },
  {
    index: "03",
    name: "GUJI HALO",
    origin: "GUJI, ETHIOPIA",
    process: "NATURAL / 74110, 74112",
    altitude: "2,050 M",
    date: "ROASTED 24.04",
    line: "BLUEBERRY / DARK HONEY",
    variant: "rust",
  },
] as const;

/** Original bag elevation: gusset, crimp, valve, bean cluster, lot grid. */
function BagArt({ variant }: { variant: (typeof lots)[number]["variant"] }) {
  const ink = variant === "dark" ? "#f3ecdf" : "#241a14";
  return (
    <div className="bag__art" aria-hidden="true">
      <svg viewBox="0 0 240 200" fill="none" stroke="currentColor">
        {/* bag silhouette */}
        <path
          d="M48 28h144l18 18v118l-18 18H48l-18-18V46Z"
          strokeWidth="1.8"
          fill="currentColor"
          fillOpacity="0.08"
        />
        <path d="M48 28h144v14H48z" strokeWidth="1.2" />
        <path d="M40 46h160" strokeWidth="1" strokeOpacity="0.5" />
        {/* gusset folds */}
        <path d="M48 46l12 12v96l-12 12M192 46l-12 12v96l12 12" strokeWidth="1.2" strokeOpacity="0.7" />
        <path d="M72 46v120M168 46v120" strokeWidth="1" strokeDasharray="4 5" strokeOpacity="0.55" />
        {/* degassing valve */}
        <g strokeWidth="1.6">
          <circle cx="120" cy="88" r="18" />
          <circle cx="120" cy="88" r="10" />
          <path d="M112 88h16M120 80v16" />
          <circle cx="120" cy="88" r="3" fill="currentColor" stroke="none" />
        </g>
        {/* bean cluster */}
        <g fill="currentColor" stroke="none">
          {[
            [78, 118, -20],
            [102, 130, 14],
            [138, 124, -10],
            [164, 116, 22],
            [90, 142, 8],
            [150, 144, -16],
            [120, 136, 4],
          ].map(([cx, cy, angle], i) => (
            <g key={i} transform={`rotate(${angle} ${cx} ${cy})`}>
              <ellipse cx={cx} cy={cy} rx="10" ry="6.5" opacity={0.75} />
              <path
                d={`M${cx} ${cy - 5.5}c-3.2 3.2-3.2 8 0 11`}
                stroke={ink}
                strokeOpacity="0.85"
                strokeWidth="1"
                fill="none"
              />
            </g>
          ))}
        </g>
        {/* lot grid + dimension */}
        <g strokeWidth="1" strokeOpacity="0.55">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d={`M${58 + i * 16} 168v14`} />
          ))}
          <path d="M58 168h128" />
          <path d="M58 48h124M58 44v8M182 44v8" />
        </g>
        <text
          x="52"
          y="194"
          fill="currentColor"
          style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em" }}
        >
          {variant === "light" ? "LOT 01 / WASHED" : variant === "dark" ? "LOT 02 / HONEY" : "LOT 03 / NATURAL"}
        </text>
      </svg>
    </div>
  );
}

export function LotPlates() {
  return (
    <div className="lots__grid">
      {lots.map((lot) => (
        <article className="lot" key={lot.index}>
          <Parallax distance={48} className="lot__index">
            <span aria-hidden="true">{lot.index}</span>
          </Parallax>

          <ImageReveal direction="right" className="lot__reveal" duration={950}>
            <div className={`bag bag--${lot.variant}`}>
              <span className="bag__fold" aria-hidden="true" />
              <BagArt variant={lot.variant} />
              <div className="bag__label">
                <span className="bag__brand">SLOW BURN</span>
                <span className="bag__name">{lot.name}</span>
                <span className="bag__origin">{lot.origin}</span>
                <span className="bag__process">{lot.process}</span>
                <span className="bag__band" aria-hidden="true" />
                <span className="bag__alt">{lot.altitude}</span>
                <span className="bag__date">{lot.date}</span>
              </div>
            </div>
          </ImageReveal>

          <p className="lot__line">{lot.line}</p>
        </article>
      ))}
    </div>
  );
}
