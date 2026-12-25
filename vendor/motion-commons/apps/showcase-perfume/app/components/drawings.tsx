"use client";

import { useId, type CSSProperties } from "react";

/**
 * Every illustration here is drawn from scratch in SVG: flacons, a formula
 * ledger, a neck seal and a dry-down study. No images, icons or borrowed art
 * are used; all texture is flat dots, rules and repeated hatch strokes.
 */

function Grid({ id, width, height }: { id: string; width: number; height: number }) {
  return (
    <defs>
      <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.7" className="p-dot" />
      </pattern>
      <clipPath id={`${id}-glass`}>
        <path d="M156 158q-46 18 -52 72v202q0 18 18 18h216q18 0 18 -18V230q-6 -54 -52 -72Z" />
      </clipPath>
      <rect id={`${id}-size`} width={width} height={height} />
    </defs>
  );
}

function Reg({ x, y }: { x: number; y: number }) {
  return (
    <g className="p-reg">
      <circle cx={x} cy={y} r="6" />
      <path d={`M${x - 12} ${y}h6 M${x + 6} ${y}h6 M${x} ${y - 12}v6 M${x} ${y + 6}v6`} />
    </g>
  );
}

function HDim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g className="p-dim">
      <path d={`M${x1} ${y - 5}v10 M${x2} ${y - 5}v10 M${x1} ${y}H${x2}`} />
      <path d={`M${x1} ${y}l7 -3v6z M${x2} ${y}l-7 -3v6z`} className="p-dim-fill" />
      <text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function VDim({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  const mid = (y1 + y2) / 2;
  return (
    <g className="p-dim">
      <path d={`M${x - 5} ${y1}h10 M${x - 5} ${y2}h10 M${x} ${y1}V${y2}`} />
      <path d={`M${x} ${y1}l-3 7h6z M${x} ${y2}l-3 -7h6z`} className="p-dim-fill" />
      <text x={x - 10} y={mid} textAnchor="middle" transform={`rotate(-90 ${x - 10} ${mid})`}>
        {label}
      </text>
    </g>
  );
}

function Leader({
  x1,
  y1,
  x2,
  y2,
  label,
  anchor = "start",
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  anchor?: "start" | "end";
}) {
  return (
    <g className="p-leader">
      <path d={`M${x1} ${y1}L${x2} ${y2}`} />
      <circle cx={x1} cy={y1} r="2.2" />
      <text x={x2 + (anchor === "end" ? -6 : 6)} y={y2 + 4} textAnchor={anchor}>
        {label}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Shared flacon geometry                                               */
/* ------------------------------------------------------------------ */

function FlaconBody({ clip }: { clip?: string }) {
  return (
    <g>
      {/* Cap, sprayer and threaded collar */}
      <rect x="224" y="34" width="32" height="18" className="p-solid" />
      <rect x="216" y="48" width="48" height="16" className="p-brass" />
      <rect x="196" y="62" width="88" height="66" className="p-ivory-fill" />
      <path d="M200 68h80 M200 72h80" className="p-thin" />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <path key={index} d={`M${202 + index * 14} 62v66`} className="p-hatch" opacity="0.7" />
      ))}
      <rect x="212" y="128" width="56" height="32" className="p-glass" />
      {[0, 1, 2].map((index) => (
        <path key={index} d={`M212 ${136 + index * 8}h56`} className="p-thin" />
      ))}

      {/* Glass shoulders and body, drawn as two outlines */}
      <path d="M156 158q-46 18 -52 72v202q0 18 18 18h216q18 0 18 -18V230q-6 -54 -52 -72Z" className="p-glass" />
      <path d="M165 166q-40 18 -44 66v196q0 10 10 10h178q10 0 10 -10V232q-4 -48 -44 -66Z" className="p-thin" />

      {/* Liquid is a flat solid clipped to the inside of the glass */}
      <g clipPath={clip ? `url(#${clip})` : undefined}>
        <rect x="104" y="250" width="232" height="200" className="p-liquid" />
        <path d="M104 250h232 M104 258h232" className="p-accent-line" opacity="0.6" />
      </g>

      {/* Edge highlights and facet marks — strokes, never gradients */}
      <path d="M114 236v190 M120 236v186 M326 236v190" className="p-highlight" />
      <path d="M126 176q-22 14 -26 46 M314 176q22 14 26 46" className="p-highlight" opacity="0.7" />
      <path d="M138 426l16 -16 M306 426l-16 -16" className="p-thin" />

      {/* Paper label with real typography */}
      <rect x="168" y="270" width="144" height="122" className="p-label-paper" />
      <path d="M176 278h128 M176 384h128" className="p-thin" />
      <text className="p-label-title" x="240" y="322" textAnchor="middle">NOIR</text>
      <text className="p-label-num" x="240" y="354" textAnchor="middle">/ 07</text>
      <text className="p-label" x="240" y="376" textAnchor="middle">50 ML · 22% · BATCH 07</text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Hero — a full flacon study                                          */
/* ------------------------------------------------------------------ */

export function HeroFlacon() {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className="hero-flacon"
      viewBox="0 0 520 500"
      role="img"
      aria-label="Measured drawing of the Noir 07 flacon: turned cap, sprayer, threaded collar, heavy glass, paper label and liquid level, with dimensions."
      style={{ "--clip": `${id}-glass` } as CSSProperties}
    >
      <Grid id={id} width={520} height={500} />
      <rect width="520" height="500" fill={`url(#${id})`} />
      <Reg x={24} y={24} />
      <Reg x={496} y={24} />
      <Reg x={24} y={476} />
      <Reg x={496} y={476} />
      <text className="p-label" x="32" y="54">FIG. 01 — FLACON / 50 ML</text>
      <text className="p-label" x="488" y="54" textAnchor="end">SCALE 1:1 / BATCH 07</text>
      <path className="p-center" d="M260 70V470 M70 446H450" />

      <g transform="translate(0 -8)">
        <FlaconBody clip={`${id}-glass`} />
      </g>

      <Leader x1={260} y1={46} x2={410} y2={92} label="TURNED CAP" anchor="end" />
      <Leader x1={322} y1={158} x2={420} y2={180} label="HEAVY GLASS" anchor="end" />
      <Leader x1={312} y1={330} x2={424} y2={338} label="PAPER LABEL" anchor="end" />
      <HDim x1={104} x2={356} y={462} label="62 MM / HAND-FILLED" />
      <VDim x={78} y1={152} y2={446} label="118 MM" />
      <text className="p-label" x="30" y="468">NOIR / 07 — ATELIER</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Pinned dry-down flacon — liquid level follows scroll                 */
/* ------------------------------------------------------------------ */

export function DryFlacon({ progress }: { progress: number }) {
  const id = useId().replace(/:/g, "");
  const top = 412 - (24 + progress * 208);
  return (
    <svg
      className="dry-flacon"
      viewBox="0 0 300 480"
      role="img"
      aria-label="Flacon whose liquid level rises through Top, Heart and Base movements as the page scrolls."
      style={{ "--clip": `${id}-glass` } as CSSProperties}
    >
      <Grid id={id} width={300} height={480} />
      <rect width="300" height="480" fill={`url(#${id})`} />
      <Reg x={18} y={18} />
      <Reg x={282} y={18} />
      <Reg x={18} y={462} />
      <Reg x={282} y={462} />
      <text className="p-label" x="24" y="44">FIG. 02 / DRY DOWN</text>

      {/*
        Full flacon inside the frame — prior translate(-100) scale(0.5) clipped
        the left edge so NOIR read as OIR. Center at readable size.
      */}
      <g transform="translate(12 38) scale(0.62)">
        <rect x="224" y="34" width="32" height="18" className="p-solid" />
        <rect x="216" y="48" width="48" height="16" className="p-brass" />
        <rect x="196" y="62" width="88" height="66" className="p-ivory-fill" />
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <path key={index} d={`M${202 + index * 14} 62v66`} className="p-hatch" opacity="0.7" />
        ))}
        <rect x="212" y="128" width="56" height="32" className="p-glass" />
        <path d="M156 158q-46 18 -52 72v202q0 18 18 18h216q18 0 18 -18V230q-6 -54 -52 -72Z" className="p-glass" />
        <path d="M165 166q-40 18 -44 66v196q0 10 10 10h178q10 0 10 -10V232q-4 -48 -44 -66Z" className="p-thin" />
        <g clipPath={`url(#${id}-glass)`}>
          <rect x="104" y={top} width="232" height={446 - top} className="p-liquid" />
          <path d={`M104 ${top}h232 M104 ${top + 8}h232`} className="p-accent-line" opacity="0.7" />
        </g>
        <path d="M114 236v190 M326 236v190" className="p-highlight" />
        <rect x="168" y="270" width="144" height="122" className="p-label-paper" />
        <text className="p-label-title" x="240" y="322" textAnchor="middle">NOIR</text>
        <text className="p-label-num" x="240" y="354" textAnchor="middle">/ 07</text>
        <text className="p-label" x="240" y="376" textAnchor="middle">50 ML · 22% · BATCH 07</text>
      </g>

      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((index) => (
        <g key={index}>
          <path d={`M22 ${92 + index * 28}h12`} className="p-thin" />
          <path d={`M266 ${92 + index * 28}h12`} className="p-thin" />
        </g>
      ))}
      <text className="p-label" x="150" y="458" textAnchor="middle">12 HOURS ON SKIN</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Three product plates                                                */
/* ------------------------------------------------------------------ */

function BottlePlate({ clip }: { clip: string }) {
  return (
    <g>
      {/* Keep the full flacon inside the plate — no cap poking the prior section. */}
      <g transform="translate(-36 8) scale(0.72)">
        <FlaconBody clip={clip} />
      </g>
      <text className="p-label" x="26" y="40">FIG. 03 / 50 ML CLEAR GLASS</text>
      <text className="p-label" x="334" y="40" textAnchor="end">1:1</text>
      <Leader x1={236} y1={128} x2={318} y2={88} label="SPRAYER" anchor="end" />
      <Leader x1={268} y1={318} x2={340} y2={352} label="LABEL / 07" />
    </g>
  );
}

function FormulaPlate({ clip }: { clip: string }) {
  void clip;
  const ingredients = [
    { name: "BERGAMOT", value: "32", width: 168, note: "00:00 — 00:12" },
    { name: "IRIS", value: "28", width: 148, note: "00:12 — 04:00" },
    { name: "CEDAR", value: "24", width: 126, note: "04:00 — 12:00" },
    { name: "LABDANUM", value: "16", width: 84, note: "FIXATIVE" },
  ];
  return (
    <g>
      <text className="p-label" x="26" y="40">FIG. 04 / FORMULA LEDGER</text>
      <text className="p-label" x="334" y="40" textAnchor="end">BATCH 07</text>
      <text className="p-big" x="26" y="132">22%</text>
      <text className="p-label" x="164" y="120">EAU DE PARFUM</text>
      <text className="p-label" x="164" y="136">ONE STRENGTH ONLY</text>
      <path d="M26 152h308" className="p-line" />
      {ingredients.map((item, index) => {
        const y = 186 + index * 62;
        return (
          <g key={item.name}>
            <text className="p-label" x="26" y={y - 12}>{item.name}</text>
            <text className="p-label" x="334" y={y - 12} textAnchor="end">{item.value}%</text>
            <rect x="26" y={y} width={item.width} height="12" className={index === 1 ? "p-bar-active" : "p-bar"} />
            <path d={`M${26 + item.width} ${y - 4}v20`} className="p-thin" />
            <text className="p-caption" x="26" y={y + 30}>{item.note}</text>
            <path d={`M26 ${y + 40}H334`} className="p-thin" />
          </g>
        );
      })}
      <text className="p-caption" x="26" y="446">MACERATED 6 WEEKS / FILTERED ONCE / NEVER CHILLED</text>
    </g>
  );
}

function SealPlate({ clip }: { clip: string }) {
  void clip;
  return (
    <g>
      <text className="p-label" x="26" y="40">FIG. 05 / NECK SEAL</text>
      <text className="p-label" x="334" y="40" textAnchor="end">200 BOTTLES</text>
      <path className="p-center" d="M180 70V362 M40 216H320" />
      <circle cx="180" cy="216" r="112" className="p-seal-ring" />
      <circle cx="180" cy="216" r="96" className="p-seal-inner" />
      {Array.from({ length: 24 }, (_, index) => {
        const angle = (index / 24) * Math.PI * 2;
        const x1 = 180 + Math.cos(angle) * 96;
        const y1 = 216 + Math.sin(angle) * 96;
        const x2 = 180 + Math.cos(angle) * 106;
        const y2 = 216 + Math.sin(angle) * 106;
        return <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} className="p-hatch" />;
      })}
      <text className="p-seal-top" x="180" y="166" textAnchor="middle">BATCH</text>
      <text className="p-seal-num" x="180" y="246" textAnchor="middle">07</text>
      <text className="p-seal-top" x="180" y="278" textAnchor="middle">SEALED</text>
      <path d="M180 112v16 M180 304v16 M76 216h16 M268 216h16" className="p-line" />
      <path d="M26 364h308 M26 364v56 M334 364v56 M26 420h308" className="p-line" />
      {[0, 1, 2].map((index) => (
        <path key={index} d={`M${26 + (index + 1) * 77} 364v56`} className="p-thin" />
      ))}
      <text className="p-caption" x="38" y="396">FILLED BY HAND</text>
      <text className="p-caption" x="115" y="396">STAMPED AT NECK</text>
      <text className="p-caption" x="192" y="396">CARD FOLDED INSIDE</text>
      <text className="p-caption" x="269" y="396">NO REPRESSING</text>
      <text className="p-caption" x="38" y="412">RECORD / NOIR 07 / MAY 2026</text>
    </g>
  );
}

const art = {
  bottle: BottlePlate,
  formula: FormulaPlate,
  seal: SealPlate,
} as const;

export type PlateKind = keyof typeof art;

export function PlateArt({ kind }: { kind: PlateKind }) {
  const id = useId().replace(/:/g, "");
  const Art = art[kind];
  return (
    <svg
      className="plate-art"
      viewBox="0 0 360 470"
      role="img"
      aria-label={`Measured product drawing: ${kind} study for batch 07.`}
      style={{ "--clip": `${id}-glass` } as CSSProperties}
    >
      <Grid id={id} width={360} height={470} />
      <rect width="360" height="470" fill={`url(#${id})`} />
      <Reg x={18} y={18} />
      <Reg x={342} y={18} />
      <Reg x={18} y={452} />
      <Reg x={342} y={452} />
      <Art clip={`${id}-glass`} />
    </svg>
  );
}
