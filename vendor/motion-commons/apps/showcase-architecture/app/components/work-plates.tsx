"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";

const plates = [
  {
    number: "01",
    title: "East elevation",
    meta: "1:200 / CLOTH HALL",
    caption: "South bay, intact brick piers. New roof lights sit behind the parapet.",
    kind: "elevation",
  },
  {
    number: "02",
    title: "Daylight study",
    meta: "09:00—17:00 / BASIN 7",
    caption: "Measured 14 March: direct light reaches the workfloor from 10:20 to 14:40.",
    kind: "daylight",
  },
  {
    number: "03",
    title: "Existing fabric",
    meta: "SURVEY / TIN WORKS",
    caption: "Load-bearing fabric marked in amber; everything else is later infill.",
    kind: "survey",
  },
] as const;

/* Original measured drawings — geometry, hatching, dimensions and labels only. */
function ElevationDrawing() {
  const courses = Array.from({ length: 11 }, (_, i) => 62 + i * 15);
  return (
    <svg viewBox="0 0 340 260" aria-hidden="true">
      <rect x="0" y="0" width="340" height="260" fill="var(--ink)" />
      <rect x="1" y="1" width="338" height="258" fill="none" stroke="var(--concrete)" strokeWidth="1.2" />
      <path d="M22 214H318" stroke="var(--concrete)" strokeWidth="1.3" />
      <g stroke="var(--concrete)" strokeWidth="0.7" opacity="0.45">
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d={`M${26 + i * 13} 214l-8 8`} />
        ))}
      </g>
      {[30, 146, 262].map((x) => (
        <g key={x}>
          <rect x={x} y="52" width="42" height="162" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="1.4" />
          <g stroke="var(--concrete)" strokeWidth="0.65" opacity="0.55">
            {courses.map((y) => (
              <path key={y} d={`M${x} ${y}h42`} />
            ))}
          </g>
        </g>
      ))}
      {[80, 196].map((x) => (
        <g key={x}>
          <path d={`M${x} 214V132a26 26 0 0 1 52 0v82Z`} fill="var(--ink)" stroke="var(--concrete)" strokeWidth="1.4" />
          <path d={`M${x + 26} 106V214`} stroke="var(--concrete)" strokeWidth="0.8" opacity="0.65" />
          <path d={`M${x} 168H${x + 52}`} stroke="var(--concrete)" strokeWidth="0.8" opacity="0.65" />
          <path d={`M${x - 3} 214H${x + 55}`} stroke="var(--amber)" strokeWidth="1.5" />
        </g>
      ))}
      <path d="M18 52H322" stroke="var(--concrete)" strokeWidth="1.6" />
      <g stroke="var(--amber)" strokeWidth="1.2" fill="none">
        <path d="M104 52l14 -16h32l-14 16z" />
        <path d="M220 52l14 -16h32l-14 16z" />
      </g>
      <g stroke="var(--concrete)" strokeWidth="0.9">
        <path d="M30 238V244M304 238V244M30 241H304" />
        <path d="M30 241l6 -3v6zM304 241l-6 -3v6z" fill="var(--concrete)" />
      </g>
      <text x="167" y="238" textAnchor="middle" fill="var(--amber)" fontSize="11" fontFamily="var(--font-mono)">
        18.40 M / 1:200
      </text>
      <text x="14" y="22" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.9">
        EAST ELEVATION — SOUTH BAY
      </text>
    </svg>
  );
}

function DaylightDrawing() {
  const hours = [20, 28, 42, 60, 78, 90, 84, 66, 44, 26];
  return (
    <svg viewBox="0 0 340 260" aria-hidden="true">
      <rect x="0" y="0" width="340" height="260" fill="var(--ink)" />
      <rect x="1" y="1" width="338" height="258" fill="none" stroke="var(--concrete)" strokeWidth="1.2" />
      <path d="M32 168V96H308V168" fill="none" stroke="var(--concrete)" strokeWidth="1.4" />
      <path d="M32 168H308" stroke="var(--concrete)" strokeWidth="1.6" />
      <path d="M32 176H308" stroke="var(--concrete)" strokeWidth="0.8" opacity="0.65" />
      <g fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="1.2">
        <rect x="62" y="108" width="46" height="46" />
        <rect x="147" y="108" width="46" height="46" />
        <rect x="232" y="108" width="46" height="46" />
      </g>
      <g stroke="var(--concrete)" strokeWidth="0.7" opacity="0.45">
        <path d="M62 120H108M62 132H108M62 144H108" />
        <path d="M147 120H193M147 132H193M147 144H193" />
        <path d="M232 120H278M232 132H278M232 144H278" />
      </g>
      <path d="M40 92Q170 18 300 92" fill="none" stroke="var(--concrete)" strokeWidth="1" opacity="0.7" />
      <circle cx="170" cy="46" r="11" fill="var(--amber)" />
      <g stroke="var(--amber)" strokeWidth="1.2" opacity="0.95">
        <path d="M170 60L170 108" />
        <path d="M170 60L85 108" />
        <path d="M170 60L255 108" />
      </g>
      <text x="170" y="30" textAnchor="middle" fill="var(--amber)" fontSize="11" fontFamily="var(--font-mono)">
        12:40
      </text>
      <g>
        {hours.map((h, i) => (
          <rect
            key={i}
            x={44 + i * 25}
            y={244 - h * 0.42}
            width="17"
            height={h * 0.42}
            fill={i === 5 ? "var(--amber)" : "var(--ink-2)"}
            stroke="var(--concrete)"
            strokeWidth="0.8"
          />
        ))}
        <path d="M40 244H312" stroke="var(--concrete)" strokeWidth="1.1" />
      </g>
      <g fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.9">
        <text x="14" y="22">SECTION BB — DAYLIGHT</text>
        <text x="40" y="256">09</text>
        <text x="166" y="256">13</text>
        <text x="294" y="256">17</text>
      </g>
      <text x="248" y="30" fill="var(--amber)" fontSize="11" fontFamily="var(--font-mono)">
        10:20—14:40
      </text>
    </svg>
  );
}

function FabricDrawing() {
  return (
    <svg viewBox="0 0 340 260" aria-hidden="true">
      <rect x="0" y="0" width="340" height="260" fill="var(--ink)" />
      <rect x="1" y="1" width="338" height="258" fill="none" stroke="var(--concrete)" strokeWidth="1.2" />
      <g stroke="var(--concrete)" strokeWidth="0.55" opacity="0.22">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={`v${i}`} d={`M${28 + i * 38} 20V242`} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <path key={`h${i}`} d={`M20 ${32 + i * 38}H320`} />
        ))}
      </g>
      <g>
        <rect x="42" y="42" width="256" height="176" fill="var(--ink-2)" stroke="var(--amber)" strokeWidth="1.6" />
        <path d="M130 42V218M226 42V218M42 130H298" stroke="var(--amber)" strokeWidth="1.6" />
        <g stroke="var(--amber)" strokeWidth="0.7" opacity="0.55">
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i}>
              <path d={`M${44 + i * 23} 42l-10 10`} />
              <path d={`M${44 + i * 23} 208l-10 10`} />
            </g>
          ))}
        </g>
      </g>
      <g stroke="var(--concrete)" strokeWidth="1.1" opacity="0.85" fill="none">
        <path d="M130 84H226V130H130Z" />
        <path d="M42 130H86V218H42Z" />
        <path d="M242 42H298V96H242Z" />
      </g>
      <g fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.9">
        <text x="14" y="20">GROUND FLOOR / SURVEY</text>
        <text x="160" y="110" textAnchor="middle">
          A
        </text>
        <text x="64" y="180" textAnchor="middle">
          B
        </text>
        <text x="268" y="74" textAnchor="middle">
          C
        </text>
      </g>
      <g transform="translate(276 232)" stroke="var(--concrete)" strokeWidth="0.9" fill="none">
        <circle r="10" />
        <path d="M0 -7L3 5L0 2L-3 5Z" fill="var(--amber)" stroke="none" />
        <text
          x="0"
          y="-13"
          textAnchor="middle"
          fill="var(--concrete)"
          fontSize="11"
          fontFamily="var(--font-mono)"
          stroke="none"
        >
          N
        </text>
      </g>
      <g fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)">
        <rect x="28" y="226" width="10" height="8" fill="var(--amber)" />
        <text x="43" y="233" opacity="0.9">
          KEPT
        </text>
        <rect x="86" y="226" width="10" height="8" fill="none" stroke="var(--concrete)" strokeWidth="0.9" />
        <text x="101" y="233" opacity="0.9">
          INFILL
        </text>
      </g>
    </svg>
  );
}

function Drawing({ kind }: { kind: (typeof plates)[number]["kind"] }) {
  if (kind === "elevation") return <ElevationDrawing />;
  if (kind === "daylight") return <DaylightDrawing />;
  return <FabricDrawing />;
}

/** Fine registration grid; kept behind the drawing at very low contrast. */
function SheetGrid() {
  return (
    <svg viewBox="0 0 340 260" aria-hidden="true">
      <g stroke="var(--concrete)" strokeWidth="0.6">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={`x${i}`} d={`M${i * 30} 0V260`} />
        ))}
        {Array.from({ length: 10 }, (_, i) => (
          <path key={`y${i}`} d={`M0 ${i * 29}H340`} />
        ))}
      </g>
    </svg>
  );
}

export function WorkPlates() {
  return (
    <div className="plates__grid">
      {plates.map((plate) => (
        <article className="plate" key={plate.number}>
          <div className="plate__head">
            <span>PLATE {plate.number}</span>
            <span>{plate.meta}</span>
          </div>

          <ImageReveal direction="up" className="plate__image" duration={1000}>
            <div className="plate__paper">
              <Parallax distance={36} axis="y" className="plate__ghost">
                <SheetGrid />
              </Parallax>
              <div className="draw">
                <Drawing kind={plate.kind} />
              </div>
            </div>
          </ImageReveal>

          <div className="plate__foot">
            <h3>{plate.title}</h3>
            <p>{plate.caption}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
