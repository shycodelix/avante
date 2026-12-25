"use client";

import { useId, type CSSProperties } from "react";

/**
 * Every illustration in AUREL is drawn from scratch in SVG. No images, icon
 * sets or borrowed art are used — the ring and the three stone cuts share one
 * vocabulary of flat solids, hairline strokes, hatch texture and dimensioned
 * leader lines. Nothing here is sourced from a third party.
 */

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function Dots({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.7" className="draw-dot" />
      </pattern>
    </defs>
  );
}

function Reg({ x, y }: { x: number; y: number }) {
  return (
    <g className="draw-reg">
      <circle cx={x} cy={y} r="6" />
      <path d={`M${x - 12} ${y}h6 M${x + 6} ${y}h6 M${x} ${y - 12}v6 M${x} ${y + 6}v6`} />
    </g>
  );
}

function HMeasure({
  x1,
  x2,
  y,
  label,
  below = false,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
  below?: boolean;
}) {
  return (
    <g className="draw-measure">
      <path d={`M${x1} ${y - 5}v10 M${x2} ${y - 5}v10 M${x1} ${y}H${x2}`} />
      <path d={`M${x1} ${y}l7 -3v6z M${x2} ${y}l-7 -3v6z`} className="draw-measure-fill" />
      <text x={(x1 + x2) / 2} y={below ? y + 18 : y - 9} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function VMeasure({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  const mid = (y1 + y2) / 2;
  return (
    <g className="draw-measure">
      <path d={`M${x - 5} ${y1}h10 M${x - 5} ${y2}h10 M${x} ${y1}V${y2}`} />
      <path d={`M${x} ${y1}l-3 7h6z M${x} ${y2}l-3 -7h6z`} className="draw-measure-fill" />
      <text x={x + 12} y={mid} textAnchor="middle" transform={`rotate(90 ${x + 12} ${mid})`}>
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
  anchor?: "start" | "end" | "middle";
}) {
  return (
    <g className="draw-leader">
      <path d={`M${x1} ${y1}L${x2} ${y2}`} />
      <circle cx={x1} cy={y1} r="2.2" />
      <text x={x2 + (anchor === "end" ? -6 : 6)} y={y2 + 4} textAnchor={anchor}>
        {label}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Hero — a small, fully drawn band study                               */
/* ------------------------------------------------------------------ */

export function HeroRing() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="hero-ring" viewBox="0 0 320 140" role="img" aria-label="Section drawing of a four millimetre forged gold band with its inner radius dimensioned.">
      <Dots id={`hero-dots-${id}`} />
      <rect width="320" height="140" fill={`url(#hero-dots-${id})`} />
      <Reg x={18} y={18} />
      <Reg x={302} y={18} />
      <text className="draw-label" x="24" y="46">FIG. 01 — BAND / SECTION</text>
      <path className="draw-center" d="M20 96H300" />
      <ellipse cx="160" cy="98" rx="96" ry="30" fill="var(--brass)" stroke="var(--ivory)" strokeWidth="1.4" />
      <ellipse cx="160" cy="94" rx="82" ry="19" fill="var(--canvas)" stroke="var(--ivory)" strokeWidth="1" />
      <path d="M72 106q88 44 176 0" className="draw-contour" />
      <path d="M84 112q76 34 152 0" className="draw-contour" opacity="0.55" />
      {Array.from({ length: 13 }, (_, index) => {
        const x = 92 + index * 11;
        return <path key={x} d={`M${x} ${116 - Math.abs(6 - index) * 0.5}l5 7`} className="draw-hatch" />;
      })}
      <HMeasure x1={64} x2={256} y={56} label="Ø 18.4 MM" />
      <VMeasure x={272} y1={68} y2={128} label="4.0 MM" />
      <text className="draw-label" x="296" y="130" textAnchor="end">RECYCLED 18K</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Pinned setting — four cumulative layers in one technical frame       */
/* ------------------------------------------------------------------ */

function BandLayer() {
  return (
    <g>
      <ellipse cx="320" cy="300" rx="154" ry="64" fill="var(--brass)" stroke="var(--ivory)" strokeWidth="1.6" />
      <ellipse cx="320" cy="296" rx="133" ry="45" fill="var(--canvas)" stroke="var(--ivory)" strokeWidth="1.2" />
      <path d="M174 306a146 60 0 0 0 292 0" className="draw-contour" />
      <path d="M190 320q130 46 260 0 M214 332q106 34 212 0" className="draw-contour" opacity="0.6" />
      {Array.from({ length: 19 }, (_, index) => {
        const x = 196 + index * 13;
        const drop = 22 + Math.sin((index / 18) * Math.PI) * 24;
        return <path key={x} d={`M${x} ${334 + drop * 0.12}l6 8`} className="draw-hatch" />;
      })}
      <HMeasure x1={166} x2={474} y={392} label="4.0 MM BAND / FORGED ROUND" />
    </g>
  );
}

function ProngLayer() {
  return (
    <g>
      {[266, 298, 342, 374].map((x, index) => {
        const top = 136 + (index === 0 || index === 3 ? 10 : 0);
        return (
          <g key={x}>
            <path
              d={`M${x - 8} 254 L${x - 5} ${top + 10} Q${x} ${top} ${x + 5} ${top + 10} L${x + 8} 254 Z`}
              fill="var(--brass)"
              stroke="var(--ivory)"
              strokeWidth="1.3"
            />
            <circle cx={x} cy={top + 5} r="4" fill="var(--ivory)" stroke="var(--brass)" strokeWidth="1" />
            <path d={`M${x - 2} ${top + 20}v${210 - top}`} className="draw-contour" opacity="0.7" />
          </g>
        );
      })}
      <Leader x1={266} y1={214} x2={172} y2={168} label="TAPERED CLAW ×4" anchor="end" />
    </g>
  );
}

function GalleryLayer() {
  return (
    <g>
      <path d="M264 246h112v12H264Z" fill="var(--brass)" stroke="var(--ivory)" strokeWidth="1.3" />
      {[278, 306, 334, 362].map((x) => (
        <g key={x}>
          <path d={`M${x} 246v-34`} className="draw-line" />
          <circle cx={x} cy="210" r="3" fill="var(--ivory)" />
        </g>
      ))}
      <path d="M270 258q100 18 200 0" className="draw-contour" opacity="0.6" />
      <Leader x1={376} y1={252} x2={488} y2={222} label="OPEN GALLERY" />
    </g>
  );
}

function StoneLayer() {
  const outline = "288,108 352,108 380,136 380,200 352,228 288,228 260,200 260,136";
  const table = "298,136 342,136 358,152 358,184 342,200 298,200 282,184 282,152";
  return (
    <g>
      <polygon points={outline} fill="#ded8cc" stroke="var(--ivory)" strokeWidth="1.6" />
      {[
        [288, 108, 298, 136],
        [352, 108, 342, 136],
        [380, 136, 358, 152],
        [380, 200, 358, 184],
        [352, 228, 342, 200],
        [288, 228, 298, 200],
        [260, 200, 282, 184],
        [260, 136, 282, 152],
      ].map(([x1, y1, x2, y2], index) => (
        <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} className="draw-facet" />
      ))}
      {[
        [320, 108, 320, 136],
        [380, 168, 358, 168],
        [320, 228, 320, 200],
        [260, 168, 282, 168],
      ].map(([x1, y1, x2, y2], index) => (
        <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} className="draw-facet" opacity="0.7" />
      ))}
      <polygon points={table} fill="#f2eee5" stroke="var(--ivory)" strokeWidth="1.2" />
      <path d="M298 136h44 M298 200h44 M282 152v32 M358 152v32" className="draw-contour" opacity="0.55" />
      <path d="M300 138l18 30 22 -30" className="draw-engrave" />
      <HMeasure x1={260} x2={380} y={84} label="6.5 MM / 0.82 CT" />
      <Leader x1={358} y1={152} x2={470} y2={132} label="TABLE / 57 FACETS" />
      <text className="draw-label" x="320" y="252" textAnchor="middle">G / VS1 — TRACED</text>
    </g>
  );
}

const layerRenderers = [BandLayer, ProngLayer, GalleryLayer, StoneLayer];

/**
 * progress 0..1 builds the setting in four moves. Layers are absolutely
 * stacked in one frame; an unfinished layer is fully transparent with no
 * pointer events, and each new layer resolves in a short fade.
 */
export function RingStudy({ progress, reduced }: { progress: number; reduced: boolean }) {
  const id = useId().replace(/:/g, "");
  const cues = [0.08, 0.34, 0.6, 0.84];

  return (
    <svg className="ring-study" viewBox="0 0 640 440" role="img" aria-label="Technical drawing of a solitaire ring: a forged band, four tapered prongs, an open gallery and a fifty-seven facet stone, built in four layers as the page scrolls.">
      <Dots id={`ring-dots-${id}`} />
      <rect width="640" height="440" fill={`url(#ring-dots-${id})`} />
      <Reg x={26} y={26} />
      <Reg x={614} y={26} />
      <Reg x={26} y={414} />
      <Reg x={614} y={414} />
      <text className="draw-label" x="34" y="54">FIG. 02 — SETTING / SCALE 2:1</text>
      <text className="draw-label" x="606" y="54" textAnchor="end">AUREL / LONDON</text>
      <path className="draw-center" d="M320 70V410 M120 300H520" opacity="0.5" />
      <path d="M40 300h52 M548 300h52" className="draw-line" opacity="0.5" />

      {layerRenderers.map((Layer, index) => {
        const local = reduced ? 1 : clamp01((progress - cues[index] + 0.06) / 0.16);
        const style: CSSProperties = {
          opacity: local,
          transform: `translate3d(0, ${(1 - local) * 12}px, 0)`,
          pointerEvents: "none",
        };
        return (
          <g key={index} style={style} className="ring-study__layer">
            <Layer />
          </g>
        );
      })}

      <text className="draw-label" x="34" y="404">LAYER 0{progress < 0.25 ? 1 : progress < 0.5 ? 2 : progress < 0.75 ? 3 : 4} / 04</text>
      <text className="draw-label" x="606" y="404" textAnchor="end">FOUR MOVES / ONE STONE</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Stone plates — three cuts drawn with their real facet geometry       */
/* ------------------------------------------------------------------ */

function BrilliantFacet() {
  const girdle = "160,72 208,72 244,108 244,156 208,192 160,192 112,192 76,156 76,108 112,72";
  const table = "136,104 184,104 208,128 208,148 184,172 136,172 112,148 112,128";
  return (
    <g>
      <polygon points={girdle} className="stone-fill" />
      <polygon points="160,80 202,80 236,110 236,154 202,184 160,184 118,184 84,154 84,110 118,80" fill="none" className="draw-contour" />
      {[
        [160, 72, 160, 104],
        [208, 72, 184, 104],
        [244, 108, 208, 128],
        [244, 156, 208, 148],
        [208, 192, 184, 172],
        [160, 192, 160, 172],
        [112, 192, 136, 172],
        [76, 156, 112, 148],
        [76, 108, 112, 128],
        [112, 72, 136, 104],
      ].map(([x1, y1, x2, y2], index) => (
        <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} className="draw-facet" />
      ))}
      {[
        [118, 80, 136, 104],
        [202, 80, 184, 104],
        [236, 110, 208, 128],
        [236, 154, 208, 148],
        [202, 184, 184, 172],
        [118, 184, 136, 172],
        [84, 154, 112, 148],
        [84, 110, 112, 128],
      ].map(([x1, y1, x2, y2], index) => (
        <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} className="draw-facet" opacity="0.7" />
      ))}
      <polygon points={table} className="stone-table" />
      <path d="M136 104h48 M136 172h48 M112 128v20 M208 128v20" className="draw-contour" opacity="0.75" />
      <path d="M136 106l24 34 22 -34 M140 170l20 -30 22 30" className="draw-engrave" />
      <HMeasure x1={76} x2={244} y={218} label="Ø 6.50 MM" />
      <text className="draw-label" x="160" y="252" textAnchor="middle">57 FACETS / BRILLIANT</text>
    </g>
  );
}

function EmeraldFacet() {
  const outer = "110,66 210,66 236,92 236,170 210,196 110,196 84,170 84,92";
  return (
    <g>
      <polygon points={outer} className="stone-fill" />
      {[0, 1, 2, 3].map((index) => {
        const inset = index * 9;
        return (
          <polygon
            key={index}
            points={`${110 + inset},${66 + inset} ${210 - inset},${66 + inset} ${236 - inset},${92 + inset} ${236 - inset},${170 - inset} ${210 - inset},${196 - inset} ${110 + inset},${196 - inset} ${84 + inset},${170 - inset} ${84 + inset},${92 + inset}`}
            fill="none"
            className={index === 3 ? "draw-facet" : "draw-contour"}
            opacity={index === 3 ? 1 : 0.85}
          />
        );
      })}
      <polygon points="147,103 173,103 182,112 182,150 173,159 147,159 138,150 138,112" className="stone-table" />
      {[118, 130, 142, 178, 190, 202].map((x) => (
        <path key={x} d={`M${x} 68v20 M${x} 174v20`} className="draw-hatch" />
      ))}
      <path d="M86 130h18 M216 130h18" className="draw-facet" />
      <HMeasure x1={84} x2={236} y={218} label="9.20 × 6.40 MM" />
      <text className="draw-label" x="160" y="252" textAnchor="middle">STEP CUT / EMERALD</text>
    </g>
  );
}

function PearFacet() {
  const outline = "M160 56 C184 78 208 108 222 140 C234 170 220 196 196 206 C180 214 166 216 160 216 C154 216 140 214 124 206 C100 196 86 170 98 140 C112 108 136 78 160 56Z";
  return (
    <g>
      <path d={outline} className="stone-fill" />
      <path d="M160 72 C180 92 200 118 210 144 C220 168 208 188 190 196 C178 202 168 204 160 204 C152 204 142 202 130 196 C112 188 100 168 110 144 C120 118 140 92 160 72Z" className="draw-contour" />
      <path d="M160 104 C174 120 188 140 194 158 C200 176 190 188 178 194 C172 198 166 200 160 200 C154 200 148 198 142 194 C130 188 120 176 126 158 C132 140 146 120 160 104Z" className="stone-table" />
      {[
        [160, 56, 160, 104],
        [136, 78, 142, 120],
        [184, 78, 178, 120],
        [112, 108, 126, 140],
        [208, 108, 194, 140],
        [98, 140, 126, 158],
        [222, 140, 194, 158],
        [104, 184, 130, 196],
        [216, 184, 190, 196],
        [160, 216, 160, 200],
      ].map(([x1, y1, x2, y2], index) => (
        <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} className="draw-facet" />
      ))}
      <path d="M142 122l18 36 18 -36 M142 186l18 -34 18 34" className="draw-engrave" />
      <HMeasure x1={98} x2={222} y={236} label="7.10 × 5.60 MM" />
      <text className="draw-label" x="160" y="264" textAnchor="middle">PEAR / ONE PROTECTING CLAW</text>
    </g>
  );
}

/** Light-path diagram used alongside the stone section heading. */
export function FacetLight() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="facet-light" viewBox="0 0 420 260" role="img" aria-label="Optical diagram of a brilliant cut: parallel light rays enter the table, reflect inside the pavilion and return to the eye.">
      <Dots id={`light-dots-${id}`} />
      <rect width="420" height="260" fill={`url(#light-dots-${id})`} />
      <Reg x={18} y={18} />
      <Reg x={402} y={18} />
      <Reg x={18} y={242} />
      <Reg x={402} y={242} />
      <text className="draw-label" x="26" y="44">FIG. 03 — LIGHT RETURN / BRILLIANT</text>
      <text className="draw-label" x="394" y="44" textAnchor="end">SECTION A—A</text>

      {[0, 1, 2, 3].map((index) => {
        const y = 70 + index * 15;
        return (
          <g key={index}>
            <path d={`M34 ${y}H150`} className="draw-ray" />
            <path d={`M148 ${y - 3}l8 3-8 3z`} className="draw-measure-fill" />
          </g>
        );
      })}

      <path d="M150 60h120l62 56-62 84H150l-62 -84Z" fill="none" stroke="var(--ivory)" strokeWidth="1.5" />
      <path d="M150 60v140 M270 60v140 M88 116h244" className="draw-contour" />
      <path d="M150 60l-62 56 M270 60l62 56 M150 200l-62 -84 M270 200l62 -84" className="draw-facet" />
      <path d="M210 116v84 M150 116l60 -56 60 56 M150 116l60 84 60 -84" className="draw-facet" opacity="0.6" />

      {[0, 1, 2, 3].map((index) => {
        const y = 70 + index * 15;
        return (
          <g key={index}>
            <path d={`M${172 + index * 22} ${y + 20}l${86 - index * 14} ${70 + index * 4}`} className="draw-ray" opacity="0.8" />
            <path d={`M${258 - index * 14} ${90 + index * 24}l${-72 + index * 10} ${58 + index * 2}`} className="draw-ray" opacity="0.8" />
          </g>
        );
      })}

      <path d="M210 200v28 M204 224l6 6 6 -6" className="draw-ray" />
      <text className="draw-label" x="210" y="226" textAnchor="middle">RETURN / 0.82 CT</text>
      <Leader x1={104} y1={78} x2={96} y2={132} label="INCIDENT" anchor="end" />
      <Leader x1={258} y1={158} x2={210} y2={178} label="TOTAL REFLECTION" anchor="end" />
      <HMeasure x1={88} x2={332} y={236} below label="57 FACETS / CROWN 16° / PAVILION 41°" />
    </svg>
  );
}

const cuts = {
  brilliant: BrilliantFacet,
  emerald: EmeraldFacet,
  pear: PearFacet,
} as const;

export function StoneDrawing({ cut, carat, grade }: { cut: keyof typeof cuts; carat: string; grade: string }) {
  const id = useId().replace(/:/g, "");
  const Cut = cuts[cut];
  return (
    <svg className="stone-study" viewBox="0 0 320 300" role="img" aria-label={`Measured drawing of a ${cut} cut stone, ${carat}, graded ${grade}, with facet geometry and dimensions.`}>
      <Dots id={`stone-dots-${id}`} />
      <rect width="320" height="300" fill={`url(#stone-dots-${id})`} />
      <Reg x={18} y={18} />
      <Reg x={302} y={18} />
      <Reg x={18} y={282} />
      <Reg x={302} y={282} />
      <text className="draw-label" x="26" y="42">{carat} / {grade}</text>
      <path className="draw-center" d="M160 50V270 M40 132H280" opacity="0.35" />
      <Cut />
      <path d="M24 132h40 M256 132h40" className="draw-line" opacity="0.5" />
    </svg>
  );
}
