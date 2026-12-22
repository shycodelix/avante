/**
 * Original technical drawings for MERIDIAN / 01.
 *
 * Every line here is generated from geometry in this file: no images, no traced
 * artwork, no borrowed illustrations. Flat solids, rules and repeated strokes
 * only — no gradients, glow or shadows.
 */

type Pt = { x: number; y: number };

function polar(cx: number, cy: number, r: number, deg: number): Pt {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function pt(p: Pt) {
  return `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
}

/** A toothed outline, drawn as one closed path. */
function gearPath(cx: number, cy: number, outer: number, root: number, teeth: number) {
  const step = 360 / teeth;
  const commands: string[] = [`M ${pt(polar(cx, cy, root, step * 0.08))}`];
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    commands.push(`L ${pt(polar(cx, cy, outer, a + step * 0.34))}`);
    commands.push(`L ${pt(polar(cx, cy, outer, a + step * 0.62))}`);
    commands.push(`L ${pt(polar(cx, cy, root, a + step * 0.88))}`);
    commands.push(`L ${pt(polar(cx, cy, root, a + step * 1.08))}`);
  }
  return `${commands.join(" ")} Z`;
}

function radialLines(
  cx: number,
  cy: number,
  from: number,
  to: number,
  count: number,
  className: string,
) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i * 360) / count;
    return (
      <line
        key={i}
        className={className}
        x1={polar(cx, cy, from, a).x}
        y1={polar(cx, cy, from, a).y}
        x2={polar(cx, cy, to, a).x}
        y2={polar(cx, cy, to, a).y}
      />
    );
  });
}

/** A flat spiral, approximated with short straight segments. */
function spiralPath(cx: number, cy: number, start: number, end: number, turns: number) {
  const segments = 120;
  const points: string[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const r = start + (end - start) * t;
    const a = t * turns * 360;
    points.push(`${i === 0 ? "M" : "L"} ${pt(polar(cx, cy, r, a))}`);
  }
  return points.join(" ");
}

const rotationStyle = (deg: number) => ({
  transform: `rotate(${deg}deg)`,
  transformBox: "view-box" as const,
  transformOrigin: "50% 50%",
});

function Gear({
  cx,
  cy,
  outer,
  root,
  teeth,
  spokes = 4,
  rotate = 0,
  jewel = false,
}: {
  cx: number;
  cy: number;
  outer: number;
  root: number;
  teeth: number;
  spokes?: number;
  rotate?: number;
  jewel?: boolean;
}) {
  return (
    <g transform={`rotate(${rotate} ${cx} ${cy})`}>
      <path className="ill-line" d={gearPath(cx, cy, outer, root, teeth)} fill="none" />
      <circle className="ill-fine" cx={cx} cy={cy} r={root * 0.55} />
      {radialLines(cx, cy, root * 0.18, root * 0.52, spokes, "ill-fine")}
      <circle className={jewel ? "ill-accent-solid" : "ill-solid-bright"} cx={cx} cy={cy} r={3.5} />
      <circle className="ill-fine" cx={cx} cy={cy} r={6} />
    </g>
  );
}

/* 01 — Dial, front ------------------------------------------------------- */

export function DialFront() {
  const indices = Array.from({ length: 12 }, (_, i) => i);
  return (
    <svg
      className="ill ill--dial"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Technical drawing of the MERIDIAN dial: applied indices, date window and three hands"
    >
      <circle className="ill-fine" cx="200" cy="200" r="190" />
      {radialLines(200, 200, 181, 189, 60, "ill-fine")}
      <circle className="ill-line" cx="200" cy="200" r="179" />
      <circle className="ill-fine" cx="200" cy="200" r="170" />
      <circle className="ill-fine" cx="200" cy="200" r="152" />
      <circle className="ill-fine" cx="200" cy="200" r="138" />
      <g>
        {indices.map((i) => (
          <g key={i} style={rotationStyle(i * 30)}>
            <rect
              className={i % 3 === 0 ? "ill-accent-solid" : "ill-solid-bright"}
              x={i % 3 === 0 ? 196.5 : 198.5}
              y="56"
              width={i % 3 === 0 ? 7 : 3}
              height={i % 3 === 0 ? 22 : 14}
            />
          </g>
        ))}
      </g>
      <text className="ill-type" x="200" y="146" textAnchor="middle">
        MERIDIAN
      </text>
      <text className="ill-type-small" x="200" y="161" textAnchor="middle">
        GENÈVE · AUTOMATIC
      </text>
      <rect className="ill-accent-line" x="296" y="190" width="30" height="20" fill="none" />
      <text className="ill-type" x="311" y="204" textAnchor="middle">
        01
      </text>
      <text className="ill-type-small" x="200" y="286" textAnchor="middle">
        CALIBRE M39 · 25 JEWELS
      </text>
      <g style={rotationStyle(-42)}>
        <rect className="ill-solid-bright" x="197" y="150" width="6" height="52" />
      </g>
      <g style={rotationStyle(58)}>
        <rect className="ill-solid-bright" x="198.5" y="112" width="3" height="90" />
      </g>
      <g style={rotationStyle(142)}>
        <rect className="ill-accent-solid" x="199.4" y="96" width="1.4" height="106" />
      </g>
      <circle className="ill-accent-solid" cx="200" cy="200" r="6" />
      <circle className="ill-line" cx="200" cy="200" r="10" fill="none" />
      <line className="ill-dim" x1="10" y1="372" x2="390" y2="372" />
      <line className="ill-dim" x1="10" y1="366" x2="10" y2="378" />
      <line className="ill-dim" x1="390" y1="366" x2="390" y2="378" />
      <text className="ill-type" x="200" y="366" textAnchor="middle">
        39.0 MM
      </text>
    </svg>
  );
}

/* 02 — Caseback, exhibition --------------------------------------------- */

export function DialBack() {
  return (
    <svg
      className="ill ill--dial"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Technical drawing of the exhibition caseback with barrel, balance, bridges and rotor"
    >
      <circle className="ill-fine" cx="200" cy="200" r="190" />
      {radialLines(200, 200, 181, 189, 72, "ill-fine")}
      <circle className="ill-line" cx="200" cy="200" r="179" fill="none" />
      <circle className="ill-fine" cx="200" cy="200" r="168" />
      <circle className="ill-fine" cx="200" cy="200" r="148" />

      {/* rotor arc — outline only */}
      <path
        className="ill-accent-line"
        d="M 66 200 A 134 134 0 0 1 334 200"
        fill="none"
      />
      <path
        className="ill-fine"
        d="M 100 200 A 100 100 0 0 0 300 200"
        fill="none"
      />
      <line className="ill-fine" x1="66" y1="200" x2="100" y2="200" />
      <line className="ill-fine" x1="300" y1="200" x2="334" y2="200" />

      {/* upper bridge — fine outline + Côtes lines */}
      <path className="ill-line" d="M 104 112 L 292 96 L 306 142 L 118 160 Z" fill="none" />
      <line className="ill-fine" x1="126" y1="126" x2="290" y2="112" />
      <line className="ill-fine" x1="130" y1="140" x2="296" y2="126" />
      <line className="ill-fine" x1="122" y1="150" x2="300" y2="136" />

      {/* lower bridge */}
      <path className="ill-line" d="M 108 246 L 292 232 L 282 276 L 120 288 Z" fill="none" />
      <line className="ill-fine" x1="128" y1="260" x2="282" y2="248" />
      <line className="ill-fine" x1="124" y1="272" x2="276" y2="260" />

      {/* barrel */}
      <circle className="ill-line" cx="166" cy="190" r="46" fill="none" />
      <circle className="ill-fine" cx="166" cy="190" r="38" />
      <path className="ill-fine" d={spiralPath(166, 190, 8, 34, 3.5)} fill="none" />
      <circle className="ill-solid-bright" cx="166" cy="190" r="5" />
      {radialLines(166, 190, 40, 46, 24, "ill-accent-fine")}

      {/* balance */}
      <circle className="ill-line-strong" cx="266" cy="230" r="42" fill="none" />
      <circle className="ill-fine" cx="266" cy="230" r="35" />
      <line className="ill-line" x1="224" y1="230" x2="308" y2="230" />
      <line className="ill-line" x1="266" y1="188" x2="266" y2="272" />
      <circle className="ill-accent-solid" cx="266" cy="230" r="4" />
      <path className="ill-fine" d={spiralPath(266, 230, 4, 24, 3)} fill="none" />

      {/* pallet fork and jewels */}
      <path className="ill-line" d="M 214 186 L 238 198 L 230 220 L 244 238" fill="none" />
      <circle className="ill-accent-solid" cx="214" cy="186" r="3.5" />
      <circle className="ill-accent-solid" cx="244" cy="238" r="3.5" />
      <circle className="ill-accent-solid" cx="124" cy="136" r="3.5" />
      <circle className="ill-accent-solid" cx="286" cy="258" r="3.5" />

      <text className="ill-type-small" x="200" y="334" textAnchor="middle">
        M39 · 28800 VPH · 25 JEWELS
      </text>
      <text className="ill-type-small" x="200" y="350" textAnchor="middle">
        NUMBERED 001–250
      </text>
    </svg>
  );
}

/* 03 — Case, side elevation --------------------------------------------- */

export function CaseProfile() {
  return (
    <svg
      className="ill ill--case"
      viewBox="0 0 400 280"
      role="img"
      aria-label="Side elevation of the 39 millimetre steel case with lugs, crown and dimension lines"
    >
      <line className="ill-fine" x1="32" y1="228" x2="368" y2="228" />
      {/* case band — outlined, brushed with fine strokes */}
      <rect className="ill-line" x="86" y="108" width="228" height="62" fill="none" />
      {Array.from({ length: 24 }, (_, i) => (
        <line
          key={i}
          className="ill-fine"
          x1={92 + i * 9.4}
          y1="112"
          x2={92 + i * 9.4}
          y2="166"
        />
      ))}
      <rect className="ill-line-strong" x="86" y="96" width="228" height="16" fill="none" />
      <rect className="ill-fine" x="96" y="88" width="208" height="8" fill="none" />
      <path className="ill-line" d="M 104 108 L 126 70 L 148 70 L 138 108 Z" fill="none" />
      <path className="ill-line" d="M 252 108 L 274 70 L 296 70 L 286 108 Z" fill="none" />
      <path className="ill-line" d="M 104 170 L 126 208 L 148 208 L 138 170 Z" fill="none" />
      <path className="ill-line" d="M 252 170 L 274 208 L 296 208 L 286 170 Z" fill="none" />
      <rect className="ill-accent-line" x="314" y="118" width="28" height="34" fill="none" />
      {Array.from({ length: 6 }, (_, i) => (
        <line
          key={i}
          className="ill-accent-fine"
          x1={318 + i * 4.5}
          y1="122"
          x2={318 + i * 4.5}
          y2="148"
        />
      ))}
      <line className="ill-accent-line" x1="86" y1="176" x2="314" y2="176" />
      <text className="ill-type-small" x="200" y="190" textAnchor="middle">
        FLAT GASKET · SCREW-DOWN CROWN
      </text>

      <line className="ill-dim" x1="86" y1="246" x2="314" y2="246" />
      <line className="ill-dim" x1="86" y1="240" x2="86" y2="252" />
      <line className="ill-dim" x1="314" y1="240" x2="314" y2="252" />
      <text className="ill-type" x="200" y="242" textAnchor="middle">
        39.0 MM
      </text>
      <line className="ill-dim" x1="360" y1="96" x2="360" y2="170" />
      <line className="ill-dim" x1="354" y1="96" x2="366" y2="96" />
      <line className="ill-dim" x1="354" y1="170" x2="366" y2="170" />
      <text className="ill-type" x="364" y="136">
        11.2
      </text>
      <text className="ill-type-small" x="364" y="152">
        MM
      </text>
    </svg>
  );
}

/* 04 — Movement studies -------------------------------------------------- */

/** Escapement / wheel-train study: centre → third → fourth → escape → balance. */
export function EscapementArt({ rotate = 0 }: { rotate?: number }) {
  return (
    <svg
      className="ill ill--movement"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Calibre study: wheel train, escape wheel, pallet fork, balance and hairspring"
    >
      {/* plate outline */}
      <circle className="ill-fine" cx="200" cy="200" r="176" />
      <circle className="ill-fine" cx="200" cy="200" r="168" />
      {radialLines(200, 200, 168, 174, 60, "ill-accent-fine")}

      {/* train bridge — fine outline, not a grey slab */}
      <path
        className="ill-line"
        d="M 78 118 L 248 96 L 262 148 L 236 210 L 118 228 L 72 176 Z"
        fill="none"
      />
      <line className="ill-fine" x1="92" y1="136" x2="240" y2="116" />
      <line className="ill-fine" x1="88" y1="152" x2="244" y2="132" />
      <line className="ill-fine" x1="96" y1="168" x2="236" y2="152" />
      <line className="ill-fine" x1="108" y1="188" x2="228" y2="174" />
      <line className="ill-fine" x1="118" y1="208" x2="220" y2="196" />

      {/* balance cock */}
      <path
        className="ill-line"
        d="M 236 198 L 318 188 L 332 248 L 248 268 Z"
        fill="none"
      />
      <line className="ill-fine" x1="250" y1="214" x2="316" y2="204" />
      <line className="ill-fine" x1="252" y1="232" x2="318" y2="222" />
      <line className="ill-fine" x1="248" y1="250" x2="310" y2="240" />

      {/* centre wheel */}
      <Gear cx={148} cy={168} outer={52} root={44} teeth={28} spokes={6} rotate={rotate * 0.15} jewel />
      {/* third wheel */}
      <Gear cx={198} cy={148} outer={28} root={22} teeth={18} spokes={4} rotate={-rotate * 0.4} jewel />
      {/* fourth wheel */}
      <Gear cx={228} cy={178} outer={22} root={17} teeth={14} spokes={4} rotate={rotate * 0.8} jewel />
      {/* escape wheel */}
      <g transform={`rotate(${rotate} 248 212)`}>
        <path className="ill-line-strong" d={gearPath(248, 212, 26, 20, 15)} fill="none" />
        <circle className="ill-fine" cx="248" cy="212" r={12} />
        {radialLines(248, 212, 5, 18, 5, "ill-fine")}
        <circle className="ill-accent-solid" cx="248" cy="212" r="3.5" />
      </g>

      {/* pallet fork */}
      <path
        className="ill-line-strong"
        d="M 268 228 L 286 242 L 278 262 L 298 278"
        fill="none"
      />
      <circle className="ill-accent-solid" cx="268" cy="228" r="3" />
      <circle className="ill-accent-solid" cx="298" cy="278" r="3" />

      {/* balance + hairspring */}
      <circle className="ill-line-strong" cx="292" cy="298" r="48" fill="none" />
      <circle className="ill-fine" cx="292" cy="298" r="40" />
      <circle className="ill-fine" cx="292" cy="298" r="32" />
      <line className="ill-line" x1="244" y1="298" x2="340" y2="298" />
      <line className="ill-line" x1="292" y1="250" x2="292" y2="346" />
      <path className="ill-fine" d={spiralPath(292, 298, 4, 28, 4)} fill="none" />
      <circle className="ill-accent-solid" cx="292" cy="298" r="4.5" />

      {/* jewels on bridge */}
      <circle className="ill-accent-solid" cx="96" cy="140" r="3.5" />
      <circle className="ill-accent-solid" cx="236" cy="118" r="3.5" />
      <circle className="ill-accent-solid" cx="320" cy="220" r="3.5" />

      <text className="ill-type" x="36" y="368">
        28,800 VPH / 4 HZ
      </text>
      <text className="ill-type-small" x="36" y="384">
        WHEEL TRAIN · SWISS LEVER · FREE-SPRUNG
      </text>
    </svg>
  );
}

export function BarrelArt({ rotate = 0 }: { rotate?: number }) {
  return (
    <svg
      className="ill ill--movement"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Barrel study: toothed drum, coiled mainspring, arbor and ratchet"
    >
      <circle className="ill-fine" cx="200" cy="200" r="176" />
      <circle className="ill-fine" cx="200" cy="200" r="168" />

      {/* barrel bridge outline */}
      <path
        className="ill-line"
        d="M 70 150 L 330 138 L 338 230 L 78 246 Z"
        fill="none"
      />
      <line className="ill-fine" x1="86" y1="168" x2="322" y2="156" />
      <line className="ill-fine" x1="84" y1="186" x2="324" y2="174" />
      <line className="ill-fine" x1="82" y1="206" x2="326" y2="194" />
      <line className="ill-fine" x1="86" y1="226" x2="320" y2="214" />

      <g style={rotationStyle(rotate)}>
        <path className="ill-line-strong" d={gearPath(200, 200, 118, 104, 48)} fill="none" />
        {radialLines(200, 200, 88, 104, 48, "ill-fine")}
      </g>
      <circle className="ill-line" cx="200" cy="200" r="88" fill="none" />
      <circle className="ill-fine" cx="200" cy="200" r="78" />
      <path className="ill-line" d={spiralPath(200, 200, 14, 74, 5.5)} fill="none" />
      <path className="ill-accent-line" d={spiralPath(200, 200, 20, 70, 4.2)} fill="none" />
      <circle className="ill-solid-bright" cx="200" cy="200" r="10" />
      <circle className="ill-line" cx="200" cy="200" r="16" fill="none" />
      <circle className="ill-fine" cx="200" cy="200" r="22" />

      {/* ratchet wheel */}
      <g style={rotationStyle(-rotate * 0.5)}>
        <path className="ill-line" d={gearPath(200, 118, 28, 22, 20)} fill="none" />
        <circle className="ill-accent-solid" cx="200" cy="118" r="3.5" />
      </g>
      <line className="ill-fine" x1="200" y1="140" x2="200" y2="178" />

      {/* click */}
      <path className="ill-accent-line" d="M 232 108 L 248 96 L 252 112" fill="none" />
      <circle className="ill-accent-solid" cx="248" cy="104" r="3" />

      <text className="ill-type" x="36" y="368">
        72 HOURS / SINGLE BARREL
      </text>
      <text className="ill-type-small" x="36" y="384">
        21,600 MM MAINSPRING · BI-DIRECTIONAL WIND
      </text>
    </svg>
  );
}

export function CaseArt({ rotate = 0 }: { rotate?: number }) {
  return (
    <svg
      className="ill ill--movement"
      viewBox="0 0 400 400"
      role="img"
      aria-label="Case study: lugs, bezel, crown and oscillating rotor"
    >
      <path className="ill-line" d="M 116 92 L 158 54 L 184 62 L 154 106 Z" fill="none" />
      <path className="ill-line" d="M 284 92 L 242 54 L 216 62 L 246 106 Z" fill="none" />
      <path className="ill-line" d="M 116 308 L 158 346 L 184 338 L 154 294 Z" fill="none" />
      <path className="ill-line" d="M 284 308 L 242 346 L 216 338 L 246 294 Z" fill="none" />

      <circle className="ill-fine" cx="200" cy="200" r="122" />
      {radialLines(200, 200, 116, 122, 72, "ill-fine")}
      <circle className="ill-line-strong" cx="200" cy="200" r="116" fill="none" />
      <circle className="ill-fine" cx="200" cy="200" r="102" />
      <circle className="ill-fine" cx="200" cy="200" r="92" />

      {/* rotor — outline arc */}
      <g style={rotationStyle(rotate)}>
        <path
          className="ill-accent-line"
          d="M 82 200 A 118 118 0 0 1 318 200"
          fill="none"
        />
        <path
          className="ill-fine"
          d="M 118 200 A 82 82 0 0 0 282 200"
          fill="none"
        />
        <line className="ill-fine" x1="82" y1="200" x2="118" y2="200" />
        <line className="ill-fine" x1="282" y1="200" x2="318" y2="200" />
        <text className="ill-type-small" x="200" y="168" textAnchor="middle">
          OSCILLATING WEIGHT
        </text>
      </g>

      <rect className="ill-accent-line" x="316" y="186" width="26" height="28" fill="none" />
      {Array.from({ length: 5 }, (_, i) => (
        <line
          key={i}
          className="ill-accent-fine"
          x1={320 + i * 4.5}
          y1="190"
          x2={320 + i * 4.5}
          y2="210"
        />
      ))}
      <line className="ill-fine" x1="200" y1="108" x2="200" y2="292" />
      <line className="ill-fine" x1="108" y1="200" x2="292" y2="200" />
      <circle className="ill-accent-solid" cx="200" cy="200" r="4" />

      <text className="ill-type" x="36" y="368">
        316L STEEL · 100 M
      </text>
      <text className="ill-type-small" x="36" y="384">
        BRUSHED IN ONE DIRECTION · SCREW-DOWN CROWN
      </text>
    </svg>
  );
}

/* 05 — Counter dial ------------------------------------------------------ */

export function CounterDial({ value }: { value: number }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  return (
    <svg className="ill ill--counter" viewBox="0 0 140 140" aria-hidden="true">
      <circle className="ill-fine" cx="70" cy="70" r={r} />
      {radialLines(70, 70, 58, 64, 40, "ill-fine")}
      <circle
        className="ill-accent-line"
        cx="70"
        cy="70"
        r={r}
        fill="none"
        strokeDasharray={`${(value / 100) * circumference} ${circumference}`}
        style={rotationStyle(-90)}
      />
      <line
        className="ill-accent-line"
        x1="70"
        y1="70"
        x2={polar(70, 70, 46, value * 3.6).x}
        y2={polar(70, 70, 46, value * 3.6).y}
      />
      <circle className="ill-accent-solid" cx="70" cy="70" r="3" />
    </svg>
  );
}
