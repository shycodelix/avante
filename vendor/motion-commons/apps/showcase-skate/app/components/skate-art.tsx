import type { CSSProperties } from "react";

type ArtProps = {
  className?: string;
  style?: CSSProperties;
};

const deckOutline =
  "M110 14 C150 14 174 42 171 84 L160 370 C157 414 136 444 110 446 C84 444 63 414 60 370 L49 84 C46 42 70 14 110 14 Z";

/** A technical drawing of the 8.0 deck: outline, grip, trucks, wheels, bolts and dimensions. */
export function BoardDrawing({
  variant = "grip",
  className,
  style,
}: ArtProps & { variant?: "grip" | "graphic" }) {
  const trucks = [128, 328];

  return (
    <svg
      className={["sk-art", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 220 470"
      role="img"
      aria-label="Technical drawing of a CURB 8.0 deck with trucks, wheels, mounting bolts and dimension lines"
    >
      <path d={deckOutline} className="sk-panel-fill" />
      <path d={deckOutline} className="sk-line-strong" />
      <path
        d="M110 24 C144 24 164 48 161 86 L150 368 C147 406 130 434 110 436 C90 434 73 406 70 368 L59 86 C56 48 76 24 110 24 Z"
        className="sk-fine"
      />

      {variant === "grip" &&
        Array.from({ length: 30 }, (_, i) => {
          const y = 96 + i * 9;
          return <line key={i} x1="64" y1={y} x2="156" y2={y - 24} className="sk-fine" />;
        })}

      {variant === "graphic" && (
        <>
          <path d="M58 138 L162 108 M58 196 L162 166" className="sk-line" />
          <path d="M58 300 L162 270 M58 352 L162 322" className="sk-accent-line" />
          <text x="110" y="250" textAnchor="middle" className="sk-display" fontSize="42">
            C
          </text>
          <text x="110" y="278" textAnchor="middle" className="sk-label-accent">
            / 08
          </text>
        </>
      )}

      {trucks.map((y) => (
        <g key={y}>
          <rect x="70" y={y - 17} width="80" height="34" className="sk-accent-fill" />
          <rect x="76" y={y - 13} width="68" height="26" className="sk-panel-fill" />
          <rect x="76" y={y - 13} width="68" height="26" className="sk-line" />
          <circle cx="110" cy={y} r="9" className="sk-panel-fill" />
          <circle cx="110" cy={y} r="9" className="sk-line" />
          <circle cx="110" cy={y} r="3" className="sk-accent-fill" />
          <path
            d={`M62 ${y - 7} L46 ${y - 17} L39 ${y} L46 ${y + 17} L62 ${y + 7}`}
            className="sk-panel-fill"
          />
          <path
            d={`M62 ${y - 7} L46 ${y - 17} L39 ${y} L46 ${y + 17} L62 ${y + 7}`}
            className="sk-line"
          />
          <path
            d={`M158 ${y - 7} L174 ${y - 17} L181 ${y} L174 ${y + 17} L158 ${y + 7}`}
            className="sk-panel-fill"
          />
          <path
            d={`M158 ${y - 7} L174 ${y - 17} L181 ${y} L174 ${y + 17} L158 ${y + 7}`}
            className="sk-line"
          />
          <circle cx="42" cy={y} r="13" className="sk-accent-fill" />
          <circle cx="178" cy={y} r="13" className="sk-accent-fill" />
          <circle cx="42" cy={y} r="13" className="sk-line" />
          <circle cx="178" cy={y} r="13" className="sk-line" />
          <circle cx="42" cy={y} r="7" className="sk-panel-fill" />
          <circle cx="178" cy={y} r="7" className="sk-panel-fill" />
          <circle cx="42" cy={y} r="7" className="sk-fine" />
          <circle cx="178" cy={y} r="7" className="sk-fine" />
          <circle cx="42" cy={y} r="2.5" className="sk-dim-fill" />
          <circle cx="178" cy={y} r="2.5" className="sk-dim-fill" />
          {[82, 102, 118, 138].map((x) => (
            <circle key={`${x}-${y}`} cx={x} cy={y - 11} r="2.2" className="sk-dim-fill" />
          ))}
          {[82, 102, 118, 138].map((x) => (
            <circle key={`b-${x}-${y}`} cx={x} cy={y + 11} r="2.2" className="sk-dim-fill" />
          ))}
        </g>
      ))}

      <line x1="24" y1="18" x2="24" y2="442" className="sk-fine" />
      <path d="M20 25 L24 16 L28 25 M20 435 L24 444 L28 435" className="sk-fine" />
      <text x="24" y="244" textAnchor="middle" className="sk-label-accent" transform="rotate(-90 24 244)">
        31.5 IN
      </text>
      <line x1="60" y1="458" x2="160" y2="458" className="sk-fine" />
      <path d="M67 454 L60 458 L67 462 M153 454 L160 458 L153 462" className="sk-fine" />
      <text x="110" y="468" textAnchor="middle" className="sk-label">
        8.0 IN / 7 PLY
      </text>
    </svg>
  );
}

/** A ledge with coping, grinding board, skater path, stipple and dimensions. */
export function LedgeDrawing() {
  return (
    <svg className="sk-art" viewBox="0 0 600 400" role="img" aria-label="Drawing of a four metre ledge with 18 centimetre coping, a boardslide path and skater line">
      <line x1="40" y1="330" x2="560" y2="330" className="sk-line" />
      {Array.from({ length: 26 }, (_, i) => (
        <line key={i} x1={44 + i * 20} y1={334} x2={30 + i * 20} y2={348} className="sk-fine" />
      ))}
      <path d="M120 150 L480 150 L480 330 L120 330 Z" className="sk-panel-fill" />
      <path d="M120 150 L480 150 L480 330 L120 330 Z" className="sk-line" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1="132" y1={172 + i * 14} x2="468" y2={172 + i * 14} className="sk-fine" />
      ))}
      <rect x="112" y="140" width="376" height="12" className="sk-accent-fill" />
      <line x1="112" y1="152" x2="488" y2="152" className="sk-accent-line" />

      {/* Approach + boardslide path */}
      <path d="M48 280 Q96 210 150 146" className="sk-accent-line" />
      <path d="M150 146 L450 146" className="sk-accent-line" />
      <path d="M450 146 Q500 170 540 250" className="sk-fine" />
      {[150, 230, 310, 390, 450].map((x) => (
        <circle key={x} cx={x} cy="146" r="3.5" className="sk-accent-fill" />
      ))}

      {/* Skater silhouette mid-slide */}
      <g transform="translate(292 78)">
        <circle cx="0" cy="0" r="10" className="sk-line" />
        <path d="M0 10 L-6 38 L8 38 Z" className="sk-line" />
        <path d="M-6 20 L-22 8 M8 20 L24 4" className="sk-fine" />
        <path d="M-4 38 L-14 58 M6 38 L16 56" className="sk-fine" />
      </g>
      <path d="M248 124 L360 124 L344 140 L248 140 Z" className="sk-line" />
      <circle cx="256" cy="133" r="4" className="sk-accent-fill" />
      <circle cx="336" cy="133" r="4" className="sk-accent-fill" />

      <line x1="500" y1="140" x2="500" y2="330" className="sk-fine" />
      <path d="M496 147 L500 138 L504 147 M496 323 L500 332 L504 323" className="sk-fine" />
      <text x="508" y="244" className="sk-label-accent" transform="rotate(-90 508 244)">
        18 CM
      </text>
      <line x1="120" y1="356" x2="480" y2="356" className="sk-fine" />
      <path d="M127 352 L120 356 L127 360 M473 352 L480 356 L473 360" className="sk-fine" />
      <text x="300" y="372" textAnchor="middle" className="sk-label">
        4 M OF COPING · BOARDSLIDE LINE
      </text>
    </svg>
  );
}

/** Six descending steps with handrail, skater flight path and drop dimension. */
export function StairDrawing() {
  return (
    <svg className="sk-art" viewBox="0 0 600 400" role="img" aria-label="Drawing of a six step stair set with handrail, ollie flight path and 1.2 metre drop">
      {Array.from({ length: 6 }, (_, i) => {
        const x = 70 + i * 78;
        const y = 110 + i * 34;
        return (
          <g key={i}>
            <rect x={x} y={y} width="78" height={330 - y} className="sk-panel-fill" />
            <path d={`M${x} ${y} L${x + 78} ${y} L${x + 78} 330`} className="sk-line" />
            <line x1={x + 8} y1={y + 14} x2={x + 70} y2={y + 14} className="sk-fine" />
          </g>
        );
      })}
      <path d="M96 92 L556 296" className="sk-accent-line" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={104 + i * 78} y1={99 + i * 34} x2={104 + i * 78} y2={110 + i * 34} className="sk-line" />
      ))}
      <path d="M540 296 L568 296 L568 306 L540 306 Z" className="sk-accent-fill" />

      {/* Ollie flight path over the set */}
      <path d="M54 118 Q180 40 320 70 Q440 100 520 280" className="sk-accent-line" />
      <path d="M54 118 Q180 56 320 88 Q440 118 520 280" className="sk-fine" />
      {[0.15, 0.35, 0.55, 0.75].map((t, i) => {
        const x = 54 + t * 466;
        const y = 118 - Math.sin(t * Math.PI) * 70 + t * 120;
        return <circle key={i} cx={x} cy={y} r="3.5" className="sk-accent-fill" />;
      })}

      {/* Skater in flight */}
      <g transform="translate(300 58)">
        <circle cx="0" cy="0" r="9" className="sk-line" />
        <path d="M0 9 L-8 34 L10 34 Z" className="sk-line" />
        <path d="M-8 18 L-28 6 M10 18 L30 2" className="sk-fine" />
        <path d="M-4 34 L-18 52 M8 34 L22 50" className="sk-fine" />
        <path d="M-16 56 L24 48" className="sk-accent-line" />
      </g>

      <line x1="40" y1="110" x2="40" y2="330" className="sk-fine" />
      <path d="M36 117 L40 108 L44 117 M36 323 L40 332 L44 323" className="sk-fine" />
      <text x="40" y="230" textAnchor="middle" className="sk-label-accent" transform="rotate(-90 40 230)">
        1.2 M DROP
      </text>
      <text x="300" y="370" textAnchor="middle" className="sk-label">
        06 STEPS / 78 CM TREAD · FLIGHT PATH
      </text>
    </svg>
  );
}

/** Bowl cross-section with coping, nine foot transition and depth dimension. */
export function BowlDrawing() {
  return (
    <svg className="sk-art" viewBox="0 0 600 400" role="img" aria-label="Cross-section drawing of a 2.4 metre deep bowl with nine foot transition and coping">
      <line x1="40" y1="88" x2="560" y2="88" className="sk-line" />
      {Array.from({ length: 25 }, (_, i) => (
        <line key={i} x1={48 + i * 21} y1={92} x2={36 + i * 21} y2={104} className="sk-fine" />
      ))}
      <path d="M90 88 C90 250 186 330 300 330 C414 330 510 250 510 88" className="sk-line-strong" />
      <path d="M118 88 C118 232 200 302 300 302 C400 302 482 232 482 88" className="sk-fine" />
      <path d="M146 88 C146 216 212 274 300 274 C388 274 454 216 454 88" className="sk-fine" />
      <rect x="84" y="82" width="18" height="8" className="sk-accent-fill" />
      <rect x="498" y="82" width="18" height="8" className="sk-accent-fill" />
      <path d="M210 154 Q300 106 390 154" className="sk-accent-line" />
      <path d="M250 154 Q300 130 350 154" className="sk-fine" />
      <line x1="546" y1="88" x2="546" y2="330" className="sk-fine" />
      <path d="M542 95 L546 86 L550 95 M542 323 L546 332 L550 323" className="sk-fine" />
      <text x="554" y="220" className="sk-label-accent" transform="rotate(-90 554 220)">
        2.4 M
      </text>
      <text x="300" y="360" textAnchor="middle" className="sk-label">
        9 FT TRANSITION / 2.4 M DEEP
      </text>
    </svg>
  );
}

/** Seven maple plies shown as an exploded section with glue lines. */
export function PlyDrawing() {
  return (
    <svg className="sk-art" viewBox="0 0 520 420" role="img" aria-label=" exploded section drawing of seven maple plies with a highlighted core ply and dimension bracket">
      {Array.from({ length: 7 }, (_, i) => {
        const y = 62 + i * 40;
        const inset = i === 3 ? 30 : 0;
        return (
          <g key={i}>
            <rect x={64 + inset} y={y} width={392 - inset * 2} height="36" className={i === 3 ? "sk-accent-fill" : "sk-panel-fill"} />
            <rect x={64 + inset} y={y} width={392 - inset * 2} height="36" className="sk-line" />
            <text x="46" y={y + 23} className="sk-label">
              0{i + 1}
            </text>
            {i < 6 && <line x1="64" y1={y + 38} x2="456" y2={y + 38} className="sk-fine" />}
          </g>
        );
      })}
      <line x1="486" y1="62" x2="486" y2="342" className="sk-fine" />
      <path d="M482 69 L486 60 L490 69 M482 335 L486 344 L490 335" className="sk-fine" />
      <text x="498" y="206" className="sk-label-accent" transform="rotate(-90 498 206)">
        7 SHEETS
      </text>
      <text x="260" y="392" textAnchor="middle" className="sk-label">
        8.0 × 31.5 IN / MAPLE
      </text>
    </svg>
  );
}

/** Wheel face on: tyre, sidewall, bearing core, radial ticks and diameter line. */
export function WheelDrawing() {
  return (
    <svg className="sk-art" viewBox="0 0 520 420" role="img" aria-label="Face-on drawing of a 52 millimetre 99a wheel with sidewall rings, bearing core and diameter dimension">
      <circle cx="260" cy="198" r="158" className="sk-panel-fill" />
      <circle cx="260" cy="198" r="158" className="sk-line-strong" />
      <circle cx="260" cy="198" r="142" className="sk-fine" />
      <circle cx="260" cy="198" r="110" className="sk-line" />
      <circle cx="260" cy="198" r="72" className="sk-fine" />
      <circle cx="260" cy="198" r="34" className="sk-accent-fill" />
      <circle cx="260" cy="198" r="18" className="sk-line" />
      <circle cx="260" cy="198" r="6" className="sk-panel-fill" />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        const inner = i % 3 === 0 ? 114 : 128;
        return (
          <line
            key={i}
            x1={260 + Math.cos(a) * inner}
            y1={198 + Math.sin(a) * inner}
            x2={260 + Math.cos(a) * 140}
            y2={198 + Math.sin(a) * 140}
            className="sk-fine"
          />
        );
      })}
      <line x1="102" y1="198" x2="418" y2="198" className="sk-accent-line" />
      <path d="M110 191 L102 198 L110 205 M410 191 L418 198 L410 205" className="sk-accent-line" />
      <text x="260" y="186" textAnchor="middle" className="sk-label-accent">
        52 MM
      </text>
      <text x="260" y="214" textAnchor="middle" className="sk-label">
        99A / HARD
      </text>
      <text x="260" y="392" textAnchor="middle" className="sk-label">
        SIDEWALL / CONTACT PATCH
      </text>
    </svg>
  );
}

/** Plan view plus a cut section showing the 14 mm concave. */
export function ConcaveDrawing() {
  return (
    <svg className="sk-art" viewBox="0 0 520 420" role="img" aria-label="Plan and section drawing of the deck showing 14 millimetre concave and medium kick">
      <path d="M260 26 C300 26 320 50 317 80 L305 246 C302 282 286 308 260 310 C234 308 218 282 215 246 L203 80 C200 50 220 26 260 26 Z" className="sk-panel-fill" />
      <path d="M260 26 C300 26 320 50 317 80 L305 246 C302 282 286 308 260 310 C234 308 218 282 215 246 L203 80 C200 50 220 26 260 26 Z" className="sk-line-strong" />
      {[225, 260, 295].map((x, i) => (
        <line key={x} x1={x} y1="44" x2={x + (x - 260) * 0.12} y2="292" className={i === 1 ? "sk-accent-line" : "sk-fine"} />
      ))}
      <line x1="260" y1="26" x2="260" y2="310" className="sk-fine" />
      <line x1="60" y1="170" x2="200" y2="170" className="sk-fine" />
      <line x1="320" y1="170" x2="460" y2="170" className="sk-fine" />
      <path d="M60 330 Q260 372 460 330" className="sk-line" />
      <path d="M60 342 Q260 390 460 342" className="sk-fine" />
      <line x1="60" y1="330" x2="460" y2="330" className="sk-fine" />
      <path d="M250 332 L260 366 L270 332" className="sk-accent-line" />
      <text x="260" y="318" textAnchor="middle" className="sk-label-accent">
        14 MM
      </text>
      <text x="260" y="408" textAnchor="middle" className="sk-label">
        SECTION A—A / MEDIUM KICK
      </text>
    </svg>
  );
}

/** Fine technical grid used as section texture, drawn entirely as vector rules. */
export function GridTexture({ className, style }: ArtProps) {
  return (
    <svg
      className={["sk-grid", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 16 }, (_, i) => (
        <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="800" className="sk-grid-line" />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 80} x2="1200" y2={i * 80} className="sk-grid-line" />
      ))}
      {Array.from({ length: 16 }, (_, i) =>
        Array.from({ length: 11 }, (_, j) => (
          <circle key={`${i}-${j}`} cx={i * 80} cy={j * 80} r="1.4" className="sk-grid-dot" />
        )),
      )}
    </svg>
  );
}

/** Small line icons for the three specification facts. */
export function SpecIcon({ kind }: { kind: "deck" | "wheel" | "box" }) {
  return (
    <svg className="sk-icon" viewBox="0 0 48 48" aria-hidden="true">
      {kind === "deck" && (
        <>
          <path d="M24 4 C30 4 34 9 33 16 L31 32 C30 39 27 44 24 44 C21 44 18 39 17 32 L15 16 C14 9 18 4 24 4 Z" className="sk-icon-line" />
          <line x1="18" y1="16" x2="30" y2="16" className="sk-icon-fine" />
          <line x1="18" y1="32" x2="30" y2="32" className="sk-icon-fine" />
        </>
      )}
      {kind === "wheel" && (
        <>
          <circle cx="24" cy="24" r="18" className="sk-icon-line" />
          <circle cx="24" cy="24" r="11" className="sk-icon-fine" />
          <circle cx="24" cy="24" r="4" className="sk-icon-accent" />
        </>
      )}
      {kind === "box" && (
        <>
          <path d="M8 16 L24 8 L40 16 L40 34 L24 42 L8 34 Z" className="sk-icon-line" />
          <path d="M8 16 L24 24 L40 16 M24 24 L24 42" className="sk-icon-fine" />
        </>
      )}
    </svg>
  );
}
