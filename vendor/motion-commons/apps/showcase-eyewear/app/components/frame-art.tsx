"use client";

import { useId } from "react";

/**
 * FRAME / 02 — original vector drawings.
 *
 * Every drawing is built from scratch in SVG with clean, consistent stroke
 * weights: lens ellipses, a constructed bridge, hinged temples and measured
 * dimensions. No borrowed art, icons, photographs or image assets.
 */

function HDim({
  x1,
  x2,
  y,
  label,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
}) {
  return (
    <g className="draw-dim">
      <path d={`M${x1} ${y - 6}v12 M${x2} ${y - 6}v12 M${x1} ${y}H${x2}`} />
      <path d={`M${x1} ${y}l9 -4v8z M${x2} ${y}l-9 -4v8z`} className="draw-dim__arrow" />
      <text x={(x1 + x2) / 2} y={y - 12} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function VDim({
  x,
  y1,
  y2,
  label,
}: {
  x: number;
  y1: number;
  y2: number;
  label: string;
}) {
  const mid = (y1 + y2) / 2;
  return (
    <g className="draw-dim">
      <path d={`M${x - 6} ${y1}h12 M${x - 6} ${y2}h12 M${x} ${y1}V${y2}`} />
      <path d={`M${x} ${y1}l-4 9h8z M${x} ${y2}l-4 -9h8z`} className="draw-dim__arrow" />
      <text
        x={x + 14}
        y={mid}
        textAnchor="middle"
        transform={`rotate(90 ${x + 14} ${mid})`}
      >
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
      <circle cx={x1} cy={y1} r="2.4" />
      <text x={x2 + (anchor === "end" ? -6 : 6)} y={y2 + 4} textAnchor={anchor}>
        {label}
      </text>
    </g>
  );
}

function Reg({ x, y }: { x: number; y: number }) {
  return (
    <g className="draw-reg">
      <circle cx={x} cy={y} r="5" />
      <path d={`M${x - 11} ${y}h6 M${x + 5} ${y}h6 M${x} ${y - 11}v6 M${x} ${y + 5}v6`} />
    </g>
  );
}

function GridPattern({ id }: { id: string }) {
  return (
    <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse">
      <path d="M22 0H0V22" fill="none" stroke="var(--art-rule)" strokeWidth="1" />
      <circle cx="0" cy="0" r="1" fill="var(--art-rule)" />
    </pattern>
  );
}

function Hinge({ x, y }: { x: number; y: number }) {
  return (
    <g className="draw-hinge">
      <rect x={x} y={y - 15} width="20" height="30" rx="2" />
      <circle cx={x + 10} cy={y - 6} r="3" />
      <circle cx={x + 10} cy={y + 6} r="3" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* 01 — Front elevation                                                */
/* ------------------------------------------------------------------ */

export function FrameFront() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className="art-svg"
      viewBox="0 0 800 320"
      role="img"
      aria-label="Front elevation of FRAME 02: two 42 mm lens ellipses, a constructed bridge and hinged temples"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="800" height="320" fill={`url(#grid-${uid})`} opacity="0.5" />

      {/* Lens rims: identical ellipses, identical stroke weight. */}
      {[210, 590].map((cx) => (
        <g key={cx}>
          <ellipse className="draw-rim" cx={cx} cy={150} rx="140" ry="92" />
          <ellipse className="draw-glass-edge" cx={cx} cy={150} rx="126" ry="78" />
        </g>
      ))}

      {/* Bridge, saddle and nose pads. */}
      <path className="draw-rim" d="M350 122 C376 96 424 96 450 122" />
      <path className="draw-detail" d="M352 170 C378 188 422 188 448 170" />
      <path className="draw-detail" d="M366 196 l-8 18 M434 196 l8 18" />

      {/* Hinges and temples with a cobalt core segment. */}
      <Hinge x={60} y={150} />
      <Hinge x={720} y={150} />
      <path className="draw-rim" d="M60 150 L14 136 M740 150 L786 136" />
      <path className="draw-accent-stroke" d="M14 136 L44 144 M786 136 L756 144" />

      <HDim x1={70} x2={350} y={282} label="42 MM LENS" />
      <HDim x1={350} x2={450} y={308} label="18 MM" />
      <VDim x={772} y1={58} y2={242} label="42 MM" />
      <Reg x={32} y={32} />
      <Reg x={768} y={32} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 02 — Three-quarter view (its own drawing, not a rotated front)      */
/* ------------------------------------------------------------------ */

export function FrameThreeQuarter() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className="art-svg"
      viewBox="0 0 800 320"
      role="img"
      aria-label="Three-quarter view of FRAME 02: near lens, receding far rim and both temples"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="800" height="320" fill={`url(#grid-${uid})`} opacity="0.5" />

      {/* Far rim, partly hidden behind the bridge. */}
      <path
        className="draw-rim"
        d="M512 72 C592 72 636 108 636 152 C636 198 592 232 512 232"
      />
      <path className="draw-hidden" d="M512 232 C470 230 452 210 444 186" />

      {/* Near lens. */}
      <ellipse className="draw-rim" cx="290" cy="156" rx="140" ry="92" />
      <ellipse className="draw-glass-edge" cx="290" cy="156" rx="126" ry="78" />

      {/* Bridge in perspective and near-side hinge. */}
      <path className="draw-rim" d="M430 126 C456 102 486 102 512 124" />
      <path className="draw-detail" d="M432 172 C458 190 486 190 510 170" />
      <Hinge x={148} y={156} />
      <path className="draw-rim" d="M148 156 L34 124" />
      <path className="draw-accent-stroke" d="M34 124 L74 138" />

      {/* Far temple receding into the drawing. */}
      <Hinge x={636} y={150} />
      <path className="draw-rim" d="M656 150 L780 118" />
      <path className="draw-accent-stroke" d="M780 118 L746 126" />

      <Leader x1={290} y1={64} x2={212} y2={34} label="NEAR RIM / 9 MM" />
      <HDim x1={150} x2={430} y={286} label="FRONT WIDTH 148 MM" />
      <Reg x={32} y={32} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 03 — Profile (edge-on construction)                                 */
/* ------------------------------------------------------------------ */

export function FrameProfile() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className="art-svg"
      viewBox="0 0 800 320"
      role="img"
      aria-label="Profile view of FRAME 02: edge-on lens, hinge with pin and a 145 mm temple with an ear curve"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="800" height="320" fill={`url(#grid-${uid})`} opacity="0.5" />

      {/* Larger profile fills the board: edge-on lens, hinge, long temple. */}
      <ellipse className="draw-rim" cx="180" cy="148" rx="38" ry="110" />
      <ellipse className="draw-glass-edge" cx="180" cy="148" rx="14" ry="94" />

      <path className="draw-rim" d="M218 88 C258 78 290 92 308 118" />
      <Hinge x={218} y={144} />

      <path className="draw-rim" d="M238 144 C380 150 540 158 690 172 C740 178 772 204 776 240" />
      <path className="draw-core" d="M258 152 C400 158 550 166 690 180" />
      <path className="draw-accent-stroke" d="M748 204 l22 14" />

      <path className="draw-detail" d="M152 250 l-18 28 24 5" />

      <HDim x1={238} x2={776} y={292} label="145 MM TEMPLE" />
      <Leader x1={228} y1={144} x2={320} y2={48} label="HINGE / BRASS PIN" />
      <Reg x={32} y={32} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 04 — Acetate block study (chapter 01)                               */
/* ------------------------------------------------------------------ */

export function AcetateStudy() {
  const uid = useId().replace(/:/g, "");
  const hatch = Array.from({ length: 18 }, (_, i) => 116 + i * 20);
  return (
    <svg
      className="art-svg study-svg"
      viewBox="0 0 600 420"
      role="img"
      aria-label="Acetate block cross-section with mill path, tumbled edges and a 9 mm dimension"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="600" height="420" fill={`url(#grid-${uid})`} opacity="0.45" />

      <rect className="draw-body" x="96" y="126" width="408" height="140" rx="4" />
      <rect className="draw-detail" x="112" y="142" width="376" height="108" rx="2" />
      <path className="draw-hidden" d="M112 142 H488 M112 250 H488" />
      <g className="draw-hatch">
        {hatch.map((x) => (
          <path key={x} d={`M${x} 146 l-16 104`} />
        ))}
      </g>

      {/* Mill path and tumbled corner radii. */}
      <path className="draw-accent-stroke" d="M96 126 h408 v140 h-408 z" />
      <path className="draw-detail" d="M96 166 q26 -40 66 -40 M504 166 q-26 -40 -66 -40
                                         M96 226 q26 40 66 40 M504 226 q-26 40 -66 40" />

      <VDim x={548} y1={126} y2={266} label="9 MM" />
      <Leader x1={162} y1={126} x2={128} y2={72} label="CUT ON TWO AXES" anchor="end" />
      <Leader x1={420} y1={266} x2={486} y2={330} label="TUMBLED 48 H" />
      <Leader x1={300} y1={196} x2={300} y2={330} label="FLAT POLISH" />

      {/* Ruler along the foot. */}
      <path className="draw-rule" d="M60 366 H540" />
      {Array.from({ length: 25 }, (_, i) => (
        <path
          key={i}
          className={i % 5 === 0 ? "draw-tick draw-tick--major" : "draw-tick"}
          d={`M${60 + i * 20} ${i % 5 === 0 ? 354 : 360} v${i % 5 === 0 ? 24 : 12}`}
        />
      ))}
      <Reg x={34} y={34} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 05 — Lens base-curve study (chapter 02)                             */
/* ------------------------------------------------------------------ */

export function LensStudy() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className="art-svg study-svg"
      viewBox="0 0 600 420"
      role="img"
      aria-label="Lens cross-section with base curve 6, optical centre and a 42 mm width dimension"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="600" height="420" fill={`url(#grid-${uid})`} opacity="0.45" />

      {/* Lens section: outer and inner curves, consistent stroke. */}
      <path className="draw-body" d="M110 278 Q300 84 490 278" />
      <path className="draw-detail" d="M126 278 Q300 108 474 278" />
      <path className="draw-detail" d="M110 278 H490" />

      {/* Centre thickness and optical centre. */}
      <VDim x={300} y1={116} y2={134} label="CENTRE" />
      <g className="draw-crosshair">
        <circle cx="300" cy="180" r="12" />
        <path d="M300 160v40 M280 180h40" />
      </g>
      <path className="draw-accent-stroke" d="M300 180 V278" />

      <HDim x1={110} x2={490} y={334} label="42 MM LENS WIDTH" />
      <Leader x1={196} y1={158} x2={96} y2={68} label="BASE CURVE 6" anchor="end" />
      <Leader x1={300} y1={180} x2={438} y2={72} label="OPTICAL CENTRE" />
      <text className="draw-big-label" x="300" y="390" textAnchor="middle">
        24 MM ABOVE LOWER RIM
      </text>
      <Reg x={34} y={34} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 06 — Fit study (chapter 03)                                         */
/* ------------------------------------------------------------------ */

export function FitStudy() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className="art-svg study-svg"
      viewBox="0 0 600 420"
      role="img"
      aria-label="Top view of the frame showing 145 mm temples, wrap and two adjustment points"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="600" height="420" fill={`url(#grid-${uid})`} opacity="0.45" />

      {/* Top view of two rims. */}
      <rect className="draw-rim-rect" x="96" y="132" width="150" height="36" rx="18" />
      <rect className="draw-rim-rect" x="354" y="132" width="150" height="36" rx="18" />
      <path className="draw-rim" d="M246 140 C276 126 324 126 354 140" />

      {/* Temples wrapping back. */}
      <Hinge x={96} y={144} />
      <Hinge x={484} y={144} />
      <path className="draw-rim" d="M96 150 C56 154 32 180 34 226" />
      <path className="draw-rim" d="M504 150 C544 154 568 180 566 226" />
      <path className="draw-core" d="M94 156 C62 162 42 186 42 224" />
      <path className="draw-core" d="M506 156 C538 162 558 186 558 224" />

      {/* Adjustment points. */}
      {[52, 548].map((x) => (
        <g key={x} className="draw-adjust">
          <circle cx={x} cy="204" r="8" />
          <circle cx={x} cy="204" r="2.5" className="draw-accent-fill-dot" />
          <circle cx={x} cy="226" r="8" />
          <circle cx={x} cy="226" r="2.5" className="draw-accent-fill-dot" />
        </g>
      ))}

      <HDim x1={34} x2={566} y={330} label="145 MM TEMPLE / 22 G TOTAL" />
      <Leader x1={300} y1={130} x2={300} y2={72} label="18 MM BRIDGE" />
      <Reg x={34} y={34} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 07 — Temple plates                                                  */
/* ------------------------------------------------------------------ */

export function TempleOuter() {
  const uid = useId().replace(/:/g, "");
  const grain = Array.from({ length: 22 }, (_, i) => 150 + i * 14);
  return (
    <svg
      className="art-svg temple-svg"
      viewBox="0 0 600 320"
      role="img"
      aria-label="Outer face of the temple: hinge with brass pin, acetate body and cobalt end piece"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="600" height="320" fill={`url(#grid-${uid})`} opacity="0.45" />

      <Hinge x={40} y={150} />
      <path
        className="draw-body"
        d="M60 132 C180 128 340 132 470 140 C510 143 536 156 548 176 L548 190
           C520 178 470 168 420 166 C300 160 160 166 60 168 Z"
      />
      <g className="draw-hatch">
        {grain.map((x) => (
          <path key={x} d={`M${x} 140 l-8 24`} />
        ))}
      </g>
      <path className="draw-accent-stroke" d="M498 150 C520 156 538 166 548 182" />
      <path className="draw-detail" d="M92 148 H460" />
      <HDim x1={40} x2={548} y={252} label="145 MM" />
      <Leader x1={50} y1={150} x2={124} y2={72} label="BRASS PIN" />
      <Reg x={28} y={28} />
    </svg>
  );
}

export function TempleInside() {
  const uid = useId().replace(/:/g, "");
  const ridges = Array.from({ length: 16 }, (_, i) => 150 + i * 20);
  return (
    <svg
      className="art-svg temple-svg"
      viewBox="0 0 600 320"
      role="img"
      aria-label="Inside face of the temple: steel core, wire and two adjustment points"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="600" height="320" fill={`url(#grid-${uid})`} opacity="0.45" />

      <path
        className="draw-body"
        d="M50 136 C180 132 340 136 470 144 C508 147 534 160 546 180 L546 192
           C518 180 468 170 418 168 C300 162 160 168 50 170 Z"
      />
      <path className="draw-core" d="M64 148 C190 144 344 148 470 156 C506 159 530 170 540 184" />
      <path className="draw-detail" d="M68 166 C190 162 342 166 466 174" />
      <g className="draw-hatch">
        {ridges.map((x) => (
          <path key={x} d={`M${x} 158 l-6 8`} />
        ))}
      </g>
      {[180, 340].map((x, i) => (
        <g key={x} className="draw-adjust">
          <circle cx={x} cy={166} r="8" />
          <circle cx={x} cy={166} r="2.5" className="draw-accent-fill-dot" />
          <text x={x} y={206} textAnchor="middle">
            {`ADJUST ${i + 1}`}
          </text>
        </g>
      ))}
      <HDim x1={50} x2={546} y={252} label="STEEL CORE / TWO POINTS" />
      <Reg x={28} y={28} />
    </svg>
  );
}

export function TempleTip() {
  const uid = useId().replace(/:/g, "");
  const grip = Array.from({ length: 12 }, (_, i) => 300 + i * 18);
  return (
    <svg
      className="art-svg temple-svg"
      viewBox="0 0 600 320"
      role="img"
      aria-label="Temple tip with flat end, retention notch and ear curve"
    >
      <defs>
        <GridPattern id={`grid-${uid}`} />
      </defs>
      <rect width="600" height="320" fill={`url(#grid-${uid})`} opacity="0.45" />

      <path
        className="draw-body"
        d="M54 136 C200 132 340 138 452 150 C500 156 532 172 540 200
           L540 218 C508 192 466 180 418 176 C300 166 170 170 54 170 Z"
      />
      <path className="draw-detail" d="M70 152 C210 148 344 154 452 166" />
      <g className="draw-hatch">
        {grip.map((x) => (
          <path key={x} d={`M${x} 168 l-9 10`} />
        ))}
      </g>
      {/* Retention notch and flat end. */}
      <path className="draw-accent-stroke" d="M470 174 l-6 24 12 -2 6 -24" />
      <path className="draw-detail" d="M540 200 v18 M522 210 h18" />
      <HDim x1={54} x2={540} y={256} label="FLAT END / 22 G COMPLETE" />
      <Leader x1={476} y1={186} x2={508} y2={86} label="EAR NOTCH" />
      <Reg x={28} y={28} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 08 — Parallax plan drawing                                          */
/* ------------------------------------------------------------------ */


