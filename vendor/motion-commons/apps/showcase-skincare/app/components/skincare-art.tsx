import type { CSSProperties } from "react";

type ArtProps = {
  className?: string;
  style?: CSSProperties;
};

/** A 30 ml dropper bottle: rubber bulb, collar, glass body, fill line and label. */
export function DropperBottle({ className, style }: ArtProps) {
  return (
    <svg
      className={["sc-art", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 320 420"
      role="img"
      aria-label="Drawing of the 30 ml serum dropper bottle with bulb, collar, glass body, fill line and batch label"
    >
      <rect x="120" y="18" width="80" height="62" rx="14" className="sc-accent-fill" />
      {Array.from({ length: 5 }, (_, i) => (
        <line key={i} x1="128" y1={32 + i * 10} x2="192" y2={32 + i * 10} className="sc-fine-invert" />
      ))}
      <rect x="112" y="80" width="96" height="24" className="sc-fill" />
      <rect x="112" y="80" width="96" height="24" className="sc-line" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={118 + i * 10} y1="84" x2={118 + i * 10} y2="100" className="sc-fine" />
      ))}
      <rect x="132" y="104" width="56" height="14" className="sc-fill" />
      <rect x="132" y="104" width="56" height="14" className="sc-line" />
      <path
        d="M116 122 C116 114 124 110 132 110 L188 110 C196 110 204 114 204 122 L204 344 C204 356 196 364 184 364 L136 364 C124 364 116 356 116 344 Z"
        className="sc-liquid"
      />
      <path
        d="M116 122 C116 114 124 110 132 110 L188 110 C196 110 204 114 204 122 L204 344 C204 356 196 364 184 364 L136 364 C124 364 116 356 116 344 Z"
        className="sc-line-strong"
      />
      <line x1="116" y1="196" x2="204" y2="196" className="sc-accent-line" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <line x1="122" y1={220 + i * 15} x2={i % 2 === 0 ? 134 : 130} y2={220 + i * 15} className="sc-fine" />
          <line x1="186" y1={220 + i * 15} x2={i % 2 === 0 ? 174 : 170} y2={220 + i * 15} className="sc-fine" />
        </g>
      ))}
      <rect x="130" y="232" width="60" height="88" className="sc-label-fill" />
      <rect x="130" y="232" width="60" height="88" className="sc-line" />
      <text x="160" y="266" textAnchor="middle" className="sc-display" fontSize="30">
        04
      </text>
      <line x1="138" y1="276" x2="182" y2="276" className="sc-accent-line" />
      <text x="160" y="296" textAnchor="middle" className="sc-label">
        SERUM
      </text>
      <text x="160" y="312" textAnchor="middle" className="sc-label">
        30 ML
      </text>
      <text x="160" y="394" textAnchor="middle" className="sc-label-accent">
        10% NIACINAMIDE
      </text>
    </svg>
  );
}

/** A 50 ml cream jar: ribbed screw lid, threads, glass body and batch label. */
export function CreamJar({ className, style }: ArtProps) {
  return (
    <svg
      className={["sc-art", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 320 420"
      role="img"
      aria-label="Drawing of the 50 ml cream jar with ribbed screw lid, thread, glass body and batch label"
    >
      <rect x="66" y="112" width="188" height="70" className="sc-accent-fill" />
      {Array.from({ length: 18 }, (_, i) => (
        <line key={i} x1={72 + i * 10} y1="118" x2={72 + i * 10} y2="176" className="sc-fine-invert" />
      ))}
      <line x1="66" y1="106" x2="254" y2="106" className="sc-line-strong" />
      <line x1="84" y1="186" x2="236" y2="186" className="sc-line" />
      <line x1="84" y1="194" x2="236" y2="194" className="sc-fine" />
      <path d="M84 196 L236 196 L228 348 C228 360 218 368 206 368 L114 368 C102 368 92 360 92 348 Z" className="sc-liquid" />
      <path d="M84 196 L236 196 L228 348 C228 360 218 368 206 368 L114 368 C102 368 92 360 92 348 Z" className="sc-line-strong" />
      <line x1="90" y1="240" x2="230" y2="240" className="sc-accent-line" />
      <rect x="112" y="256" width="96" height="82" className="sc-label-fill" />
      <rect x="112" y="256" width="96" height="82" className="sc-line" />
      <text x="160" y="292" textAnchor="middle" className="sc-display" fontSize="30">
        04
      </text>
      <text x="160" y="314" textAnchor="middle" className="sc-label">
        CREAM / 50 ML
      </text>
      <text x="160" y="330" textAnchor="middle" className="sc-label">
        BATCH 04-B
      </text>
      <text x="160" y="394" textAnchor="middle" className="sc-label-accent">
        5% PANTHENOL
      </text>
    </svg>
  );
}

/** A 75 ml mask tube: cap, shoulder, tapered body and crimped seal. */
export function MaskTube({ className, style }: ArtProps) {
  return (
    <svg
      className={["sc-art", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 320 420"
      role="img"
      aria-label="Drawing of the 75 ml mask tube with cap, shoulder, tapered body and crimped seal"
    >
      <rect x="132" y="32" width="56" height="42" className="sc-accent-fill" />
      {Array.from({ length: 5 }, (_, i) => (
        <line key={i} x1="138" y1={40 + i * 8} x2="182" y2={40 + i * 8} className="sc-fine-invert" />
      ))}
      <rect x="140" y="74" width="40" height="18" className="sc-fill" />
      <rect x="140" y="74" width="40" height="18" className="sc-line" />
      <path d="M140 92 L180 92 L206 122 L206 336 L114 336 L114 122 Z" className="sc-liquid" />
      <path d="M140 92 L180 92 L206 122 L206 336 L114 336 L114 122 Z" className="sc-line-strong" />
      <path d="M114 122 Q160 138 206 122" className="sc-fine" />
      <line x1="114" y1="212" x2="206" y2="212" className="sc-accent-line" />
      <rect x="126" y="232" width="68" height="80" className="sc-label-fill" />
      <rect x="126" y="232" width="68" height="80" className="sc-line" />
      <text x="160" y="268" textAnchor="middle" className="sc-display" fontSize="30">
        04
      </text>
      <text x="160" y="290" textAnchor="middle" className="sc-label">
        MASK
      </text>
      <text x="160" y="306" textAnchor="middle" className="sc-label">
        75 ML
      </text>
      <rect x="110" y="336" width="100" height="18" className="sc-fill" />
      <rect x="110" y="336" width="100" height="18" className="sc-line" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${114 + i * 11} 337 L${119 + i * 11} 353 L${124 + i * 11} 337`} className="sc-fine" />
      ))}
      <text x="160" y="392" textAnchor="middle" className="sc-label-accent">
        2% BETA-GLUCAN
      </text>
    </svg>
  );
}

/** Small illustrated step marks for the routine rail between chapters. */
export function StepMark({ kind }: { kind: "cleanse" | "treat" | "seal" }) {
  return (
    <svg className="sc-mark" viewBox="0 0 64 64" aria-hidden="true">
      {kind === "cleanse" && (
        <>
          <path d="M32 8 C32 8 14 30 14 42 A18 18 0 0 0 50 42 C50 30 32 8 32 8 Z" className="sc-mark-line" />
          <path d="M24 44 Q32 36 40 44" className="sc-mark-accent" />
          <line x1="20" y1="52" x2="44" y2="52" className="sc-mark-fine" />
        </>
      )}
      {kind === "treat" && (
        <>
          <rect x="24" y="10" width="16" height="14" className="sc-mark-accent" />
          <rect x="21" y="24" width="22" height="8" className="sc-mark-line" />
          <path d="M22 32 L42 32 L38 54 L26 54 Z" className="sc-mark-line" />
          <line x1="26" y1="42" x2="38" y2="42" className="sc-mark-fine" />
        </>
      )}
      {kind === "seal" && (
        <>
          <rect x="14" y="20" width="36" height="14" className="sc-mark-accent" />
          <path d="M18 34 L46 34 L43 54 L21 54 Z" className="sc-mark-line" />
          <path d="M24 44 Q32 38 40 44" className="sc-mark-fine" />
        </>
      )}
    </svg>
  );
}

/** A ruled batch scale that drifts behind each product plate. */
export function PlateRuler({ label }: { label: string }) {
  return (
    <svg className="sc-ruler" viewBox="0 0 320 30" aria-hidden="true">
      <line x1="0" y1="20" x2="320" y2="20" className="sc-ruler-line" />
      {Array.from({ length: 21 }, (_, i) => (
        <line key={i} x1={i * 16} y1={i % 5 === 0 ? 8 : 14} x2={i * 16} y2="20" className="sc-ruler-tick" />
      ))}
      <text x="4" y="8" className="sc-ruler-label">
        {label}
      </text>
    </svg>
  );
}

/** Faint laboratory grid used as section texture; rules and dots only. */
export function LabGrid({ className, style }: ArtProps) {
  return (
    <svg
      className={["sc-grid", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 13 }, (_, i) => (
        <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="700" className="sc-grid-line" />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 100} x2="1200" y2={i * 100} className="sc-grid-line" />
      ))}
      {[80, 160, 240].map((r) => (
        <circle key={r} cx="600" cy="350" r={r} className="sc-grid-ring" />
      ))}
      {Array.from({ length: 13 }, (_, i) =>
        Array.from({ length: 8 }, (_, j) => (
          <circle key={`${i}-${j}`} cx={i * 100} cy={j * 100} r="1.4" className="sc-grid-dot" />
        )),
      )}
    </svg>
  );
}
