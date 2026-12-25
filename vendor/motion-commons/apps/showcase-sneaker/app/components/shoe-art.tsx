import type { CSSProperties } from "react";

type ArtProps = { className?: string; style?: CSSProperties };

const topEyelets = [
  [306, 126],
  [332, 132],
  [358, 138],
  [384, 144],
  [410, 150],
  [436, 156],
];
const bottomEyelets = [
  [296, 156],
  [322, 162],
  [348, 168],
  [374, 174],
  [400, 180],
  [426, 186],
];

type ShoeView = "lateral" | "threeQuarter" | "toe" | "heel" | "medial";

/** Detailed shoe drawings for the turntable — distinct art per quarter. */
export function ShoeDrawing({
  back = false,
  view,
}: { back?: boolean; view?: ShoeView } & ArtProps) {
  if (back || view === "heel") return <HeelDrawing />;
  if (view === "toe") return <ToeDrawing />;
  if (view === "threeQuarter") return <ThreeQuarterDrawing />;
  if (view === "medial") return <MedialDrawing />;

  return (
    <svg
      className="sh-art"
      viewBox="0 0 720 300"
      role="img"
      aria-label="Technical side drawing of the GW/01 Field Runner with stitched ripstop panels, six eyelets, cross laces, heel tab and 42-lug outsole"
    >
      {/* Outsole and lugs */}
      <path d="M44 214 Q28 232 46 248 L92 258 L620 258 Q676 258 686 240 Q692 226 674 214 Z" className="sh-art-fill" />
      <path d="M44 214 Q28 232 46 248 L92 258 L620 258 Q676 258 686 240 Q692 226 674 214 Z" className="sh-art-line" />
      {Array.from({ length: 21 }, (_, i) => (
        <rect key={i} x={58 + i * 29} y="248" width="15" height="10" className="sh-art-lug" />
      ))}
      <path d="M46 216 Q200 232 360 220 Q540 208 674 216" className="sh-art-accent-line" />
      <path d="M56 236 Q360 250 674 232" className="sh-art-dash" />

      {/* Upper panels */}
      <path
        d="M56 214 C56 164 84 138 132 128 L214 116 C248 112 272 90 316 84 L404 84 C446 84 472 104 494 126 C548 134 596 166 638 200 L672 214 Z"
        className="sh-art-fill"
      />
      <path
        d="M56 214 C56 164 84 138 132 128 L214 116 C248 112 272 90 316 84 L404 84 C446 84 472 104 494 126 C548 134 596 166 638 200 L672 214 Z"
        className="sh-art-line-strong"
      />
      <path d="M56 214 C56 164 84 138 132 128 L182 122 C150 150 140 184 142 214 Z" className="sh-art-panel" />
      <path d="M56 214 C56 164 84 138 132 128 L182 122 C150 150 140 184 142 214 Z" className="sh-art-line" />
      <path d="M560 140 C608 158 638 184 672 214 L608 216 C592 184 578 160 560 140 Z" className="sh-art-panel" />
      <path d="M560 140 C608 158 638 184 672 214 L608 216 C592 184 578 160 560 140 Z" className="sh-art-line" />
      <path d="M316 84 L404 84 C446 84 472 104 494 126 L436 132 C410 108 372 96 336 100 Z" className="sh-art-canvas" />
      <path d="M292 96 L362 88 L382 138 L300 146 Z" className="sh-art-fill" />
      <path d="M292 96 L362 88 L382 138 L300 146 Z" className="sh-art-line" />
      <path d="M212 116 Q248 118 268 152" className="sh-art-dash" />
      <path d="M494 126 Q524 148 542 190" className="sh-art-dash" />
      <path d="M144 214 Q138 172 166 140" className="sh-art-dash" />

      {/* Ripstop swatch panel */}
      <rect x="452" y="140" width="96" height="50" className="sh-art-panel" />
      <rect x="452" y="140" width="96" height="50" className="sh-art-line" />
      {Array.from({ length: 5 }, (_, i) => (
        <line key={`a${i}`} x1={454 + i * 12} y1="190" x2={478 + i * 12} y2="140" className="sh-art-fine" />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <line key={`b${i}`} x1={454 + i * 12} y1="140" x2={478 + i * 12} y2="190" className="sh-art-fine" />
      ))}

      {/* Eyestay, eyelets and cross laces */}
      <path d="M296 112 L444 142 L428 192 L286 162 Z" className="sh-art-canvas" />
      {topEyelets.map(([x, y], i) => (
        <circle key={`t${i}`} cx={x} cy={y} r="4.5" className="sh-art-eyelet" />
      ))}
      {bottomEyelets.map(([x, y], i) => (
        <circle key={`b${i}`} cx={x} cy={y} r="4.5" className="sh-art-eyelet" />
      ))}
      {topEyelets.slice(0, 5).map(([x, y], i) => {
        const [bx, by] = bottomEyelets[i + 1];
        const [tx2, ty2] = topEyelets[i + 1];
        const [bx0, by0] = bottomEyelets[i];
        return (
          <g key={`l${i}`}>
            <line x1={x} y1={y} x2={bx} y2={by} className="sh-art-lace" />
            <line x1={bx0} y1={by0} x2={tx2} y2={ty2} className="sh-art-lace" />
          </g>
        );
      })}
      <path d="M306 126 Q280 104 296 96 Q314 100 306 126" className="sh-art-lace" />
      <path d="M306 126 Q330 100 344 112 Q330 122 306 126" className="sh-art-lace" />

      {/* Mark, heel tab and callouts */}
      <path d="M416 172 L520 160" className="sh-art-accent-line" />
      <text x="468" y="156" textAnchor="middle" className="sh-art-label-accent">
        GW/01
      </text>
      <rect x="600" y="106" width="30" height="22" className="sh-art-accent-fill" />
      <text x="615" y="122" textAnchor="middle" className="sh-art-label-invert">
        001
      </text>
      <line x1="56" y1="34" x2="674" y2="34" className="sh-art-fine" />
      <path d="M63 29 L56 34 L63 39 M667 29 L674 34 L667 39" className="sh-art-fine" />
      <text x="365" y="26" textAnchor="middle" className="sh-art-label">
        280 MM / US 9
      </text>
      <line x1="702" y1="84" x2="702" y2="258" className="sh-art-fine" />
      <path d="M697 91 L702 82 L707 91 M697 251 L702 260 L707 251" className="sh-art-fine" />
      <text x="702" y="176" textAnchor="middle" className="sh-art-label-accent" transform="rotate(-90 702 176)">
        112 MM
      </text>
      <text x="365" y="286" textAnchor="middle" className="sh-art-label">
        42 LUGS / 4 MM / VULCANIZED
      </text>
    </svg>
  );
}

function ToeDrawing() {
  return (
    <svg
      className="sh-art"
      viewBox="0 0 720 300"
      role="img"
      aria-label="Technical toe-on drawing of the GW/01 showing the doubled toe cap, vamp seams and forefoot lugs"
    >
      <path d="M180 248 Q360 268 540 248" className="sh-art-fine" />
      <path
        d="M220 220 C200 200 210 120 300 90 C360 70 420 90 500 120 C530 160 540 210 500 230 C420 250 300 250 220 220 Z"
        className="sh-art-fill"
      />
      <path
        d="M220 220 C200 200 210 120 300 90 C360 70 420 90 500 120 C530 160 540 210 500 230 C420 250 300 250 220 220 Z"
        className="sh-art-line-strong"
      />
      <path d="M260 200 C300 150 420 150 460 200" className="sh-art-dash" />
      <path d="M280 130 C340 108 400 108 440 130" className="sh-art-accent-line" />
      <rect x="310" y="148" width="100" height="48" className="sh-art-panel" />
      <rect x="310" y="148" width="100" height="48" className="sh-art-line" />
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={318 + i * 20} y1="196" x2={338 + i * 20} y2="148" className="sh-art-fine" />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={250 + i * 24} y="248" width="14" height="10" className="sh-art-lug" />
      ))}
      <text x="360" y="80" textAnchor="middle" className="sh-art-label-accent">
        TOE / 024°
      </text>
      <text x="360" y="286" textAnchor="middle" className="sh-art-label">
        DOUBLED TOE CAP · FOREFOOT LUGS
      </text>
    </svg>
  );
}

function ThreeQuarterDrawing() {
  return (
    <svg
      className="sh-art"
      viewBox="0 0 720 300"
      role="img"
      aria-label="Three-quarter front drawing of the GW/01 with foreshortened toe box and visible medial eyestay"
    >
      <path d="M80 230 Q360 260 640 220" className="sh-art-fine" />
      <path
        d="M90 220 C90 160 140 120 220 100 L360 70 C440 58 520 90 580 140 L640 210 L600 230 C480 250 260 250 120 230 Z"
        className="sh-art-fill"
      />
      <path
        d="M90 220 C90 160 140 120 220 100 L360 70 C440 58 520 90 580 140 L640 210 L600 230 C480 250 260 250 120 230 Z"
        className="sh-art-line-strong"
      />
      <path d="M220 100 L200 220 M360 70 L340 230 M520 90 L500 220" className="sh-art-dash" />
      <path d="M280 96 L420 110 L400 170 L270 156 Z" className="sh-art-canvas" />
      <path d="M280 96 L420 110 L400 170 L270 156 Z" className="sh-art-line" />
      {[300, 330, 360, 390].map((x, i) => (
        <circle key={x} cx={x} cy={118 + i * 4} r="4" className="sh-art-eyelet" />
      ))}
      <path d="M560 130 C600 160 630 190 640 210 L590 220 C580 180 570 150 560 130 Z" className="sh-art-panel" />
      <text x="360" y="48" textAnchor="middle" className="sh-art-label-accent">
        FRONT 3/4 · 045°
      </text>
      <text x="360" y="286" textAnchor="middle" className="sh-art-label">
        TOE BOX FORESHORTENED · EYESTAY OPEN
      </text>
    </svg>
  );
}

function MedialDrawing() {
  return (
    <svg
      className="sh-art"
      viewBox="0 0 720 300"
      role="img"
      aria-label="Medial inside drawing of the GW/01 with mirrored panels and inside lace line"
    >
      <path d="M676 214 Q660 232 674 248 L628 258 L100 258 Q44 258 34 240 Q28 226 46 214 Z" className="sh-art-fill" />
      <path d="M676 214 Q660 232 674 248 L628 258 L100 258 Q44 258 34 240 Q28 226 46 214 Z" className="sh-art-line" />
      {Array.from({ length: 21 }, (_, i) => (
        <rect key={i} x={647 - i * 29} y="248" width="15" height="10" className="sh-art-lug" />
      ))}
      <path
        d="M664 214 C664 164 636 138 588 128 L506 116 C472 112 448 90 404 84 L316 84 C274 84 248 104 226 126 C172 134 124 166 82 200 L48 214 Z"
        className="sh-art-fill"
      />
      <path
        d="M664 214 C664 164 636 138 588 128 L506 116 C472 112 448 90 404 84 L316 84 C274 84 248 104 226 126 C172 134 124 166 82 200 L48 214 Z"
        className="sh-art-line-strong"
      />
      <path d="M424 112 L276 142 L292 192 L434 162 Z" className="sh-art-canvas" />
      {[414, 388, 362, 336, 310, 284].map((x, i) => (
        <circle key={x} cx={x} cy={126 + i * 6} r="4.5" className="sh-art-eyelet" />
      ))}
      <path d="M160 140 C112 158 82 184 48 214 L112 216 C128 184 142 160 160 140 Z" className="sh-art-panel" />
      <text x="360" y="40" textAnchor="middle" className="sh-art-label-accent">
        MEDIAL / INSIDE · 135°
      </text>
      <text x="360" y="286" textAnchor="middle" className="sh-art-label">
        MIRROR LATERAL · INSIDE LACE LINE
      </text>
    </svg>
  );
}

function HeelDrawing() {
  return (
    <svg
      className="sh-art"
      viewBox="0 0 720 300"
      role="img"
      aria-label="Technical rear drawing of the GW/01 with numbered heel tab, heel counter seams and vulcanized outsole"
    >
      {/* Ground plane + outsole wrap */}
      <path d="M140 248 Q360 268 580 248" className="sh-art-fine" />
      <path d="M168 210 C150 224 148 238 162 248 Q360 272 558 248 C572 238 570 224 552 210 Z" className="sh-art-fill" />
      <path d="M168 210 C150 224 148 238 162 248 Q360 272 558 248 C572 238 570 224 552 210 Z" className="sh-art-line" />
      {Array.from({ length: 15 }, (_, i) => (
        <path
          key={i}
          d={`M${190 + i * 24} 248 Q${198 + i * 24} 258 ${206 + i * 24} 248`}
          className="sh-art-lug"
        />
      ))}
      <path d="M176 214 Q360 236 544 214" className="sh-art-accent-line" />

      {/* Heel counter shell */}
      <path
        d="M204 214 C196 168 208 108 248 78 C292 48 428 48 472 78 C512 108 524 168 516 214 C470 236 250 236 204 214 Z"
        className="sh-art-fill"
      />
      <path
        d="M204 214 C196 168 208 108 248 78 C292 48 428 48 472 78 C512 108 524 168 516 214 C470 236 250 236 204 214 Z"
        className="sh-art-line-strong"
      />

      {/* Collar + pull tab */}
      <path d="M262 70 C318 48 402 48 458 70 L446 96 C400 78 320 78 274 96 Z" className="sh-art-canvas" />
      <path d="M262 70 C318 48 402 48 458 70 L446 96 C400 78 320 78 274 96 Z" className="sh-art-line" />
      <rect x="342" y="28" width="36" height="52" rx="4" className="sh-art-accent-fill" />
      <path d="M348 34 H372 M348 44 H372 M348 54 H372" className="sh-art-fine" />
      <text x="360" y="64" textAnchor="middle" className="sh-art-label-invert">
        001
      </text>

      {/* Side panels + Achilles stitch */}
      <path d="M214 120 C228 96 248 86 270 92 L258 210 C236 214 218 190 214 120 Z" className="sh-art-panel" />
      <path d="M506 120 C492 96 472 86 450 92 L462 210 C484 214 502 190 506 120 Z" className="sh-art-panel" />
      <path d="M214 120 C228 96 248 86 270 92 L258 210 C236 214 218 190 214 120 Z" className="sh-art-line" />
      <path d="M506 120 C492 96 472 86 450 92 L462 210 C484 214 502 190 506 120 Z" className="sh-art-line" />
      <path d="M360 88 V210" className="sh-art-dash" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={`M348 ${100 + i * 16} H372`} className="sh-art-fine" />
      ))}

      {/* Heel foxing + brand */}
      <path d="M248 168 Q360 188 472 168" className="sh-art-accent-line" />
      <path d="M268 148 Q360 166 452 148" className="sh-art-dash" />
      <text x="360" y="142" textAnchor="middle" className="sh-art-label-accent">
        GW/01
      </text>
      <text x="360" y="198" textAnchor="middle" className="sh-art-label">
        PAIR 001 — 300 / BATCH 03
      </text>

      {/* Dimension callouts */}
      <line x1="120" y1="78" x2="120" y2="248" className="sh-art-fine" />
      <path d="M115 84 L120 76 L125 84 M115 242 L120 250 L125 242" className="sh-art-fine" />
      <text x="108" y="168" textAnchor="middle" className="sh-art-label" transform="rotate(-90 108 168)">
        112 MM
      </text>
      <line x1="180" y1="276" x2="540" y2="276" className="sh-art-fine" />
      <text x="360" y="292" textAnchor="middle" className="sh-art-label">
        HEEL / REAR · 225°
      </text>
    </svg>
  );
}

/** November 2026 release calendar with the three key dates called out. */
export function DropCalendar() {
  const days = Array.from({ length: 35 }, (_, i) => i + 1);
  const marked: Record<number, string> = {
    7: "REQUESTS / 07.11",
    14: "DROP / 10:00 PT",
    21: "PUBLIC / 21.11",
  };

  return (
    <svg className="sh-calendar" viewBox="0 0 900 440" role="img" aria-label="November 2026 release calendar marking requests on 7 November, the drop on 14 November and the public list on 21 November">
      <text x="48" y="44" className="sh-art-label-accent">
        NOVEMBER / 2026
      </text>
      <line x1="48" y1="56" x2="852" y2="56" className="sh-art-line" />
      {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
        <text key={i} x={80 + i * 84} y="82" textAnchor="middle" className="sh-art-label">
          {d}
        </text>
      ))}
      {days.map((day, i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const x = 60 + col * 84;
        const y = 96 + row * 52;
        const isMarked = Boolean(marked[day]);
        return (
          <g key={day}>
            <rect x={x} y={y} width="68" height="42" className={isMarked ? "sh-art-accent-fill" : "sh-art-cell"} />
            <rect x={x} y={y} width="68" height="42" className="sh-art-line" />
            <text x={x + 34} y={y + 27} textAnchor="middle" className={isMarked ? "sh-art-label-invert" : "sh-art-label"}>
              {String(day).padStart(2, "0")}
            </text>
          </g>
        );
      })}
      {[7, 14, 21].map((day, i) => (
        <g key={`c${day}`}>
          <line x1="640" y1={96 + Math.floor((day - 1) / 7) * 52 + 21} x2="756" y2={180 + i * 52} className="sh-art-accent-line" />
          <text x="766" y={184 + i * 52} className="sh-art-label-accent">
            {marked[day]}
          </text>
        </g>
      ))}
      <text x="48" y="422" className="sh-art-label">
        RUN OF 300 / NO RESTOCK
      </text>
    </svg>
  );
}

/** Registration grid replacing the old ghost wordmark: rules, arcs and angle ticks. */
export function ConstructionGrid({ className, style }: ArtProps) {
  return (
    <svg
      className={["sh-grid", className].filter(Boolean).join(" ")}
      style={style}
      viewBox="0 0 900 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="700" className="sh-grid-line" />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 100} x2="900" y2={i * 100} className="sh-grid-line" />
      ))}
      {[110, 180, 250].map((r) => (
        <circle key={r} cx="450" cy="350" r={r} className="sh-grid-ring" />
      ))}
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        return (
          <line
            key={i}
            x1={450 + Math.cos(a) * 250}
            y1={350 + Math.sin(a) * 250}
            x2={450 + Math.cos(a) * (i % 3 === 0 ? 272 : 262)}
            y2={350 + Math.sin(a) * (i % 3 === 0 ? 272 : 262)}
            className="sh-grid-tick"
          />
        );
      })}
      <line x1="450" y1="40" x2="450" y2="660" className="sh-grid-line" />
      <line x1="120" y1="350" x2="780" y2="350" className="sh-grid-line" />
      <text x="460" y="62" className="sh-art-label">
        024°
      </text>
      <text x="700" y="340" className="sh-art-label">
        090°
      </text>
    </svg>
  );
}
