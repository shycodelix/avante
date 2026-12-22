/**
 * Original SVG drawings for SPOKE. Everything here is hand-authored vector
 * geometry: tyres, rims, spokes, frame tubes, chainring teeth, chain, cassette,
 * derailleur, brake rotors, and dimension lines. No images or borrowed assets.
 */

const ASPECT = 2.6;

/** Kept as a helper for clip-path based details that still use CSS geometry. */
export function tubePolygon(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness = 2,
): string {
  const u1 = x1 * ASPECT;
  const v1 = y1;
  const u2 = x2 * ASPECT;
  const v2 = y2;
  const dx = u2 - u1;
  const dy = v2 - v1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = (-dy / length) * (thickness / 2);
  const ny = (dx / length) * (thickness / 2);
  const points: Array<[number, number]> = [
    [u1 + nx, v1 + ny],
    [u2 + nx, v2 + ny],
    [u2 - nx, v2 - ny],
    [u1 - nx, v1 - ny],
  ];

  return `polygon(${points
    .map(([u, v]) => `${(u / ASPECT).toFixed(3)}% ${v.toFixed(3)}%`)
    .join(", ")})`;
}

const WHEEL_SPOKES = Array.from({ length: 24 }, (_, index) => index * 15);

/** A complete 700c wheel: knobby tread, double rim, 24 spokes, hub and valve. */
export function Wheel({
  rotation = 0,
  className,
}: {
  rotation?: number;
  className?: string;
}) {
  return (
    <svg
      className={["wheel", className].filter(Boolean).join(" ")}
      viewBox="-120 -120 240 240"
      role="img"
      aria-label="700c wheel with 24 spokes, rim, hub and valve"
    >
      <circle className="wheel__tread" r="113" />
      <circle className="wheel__tire" r="107" />
      <circle className="wheel__rim" r="93" />
      <circle className="wheel__rim-inner" r="88" />
      <circle className="wheel__rotor" r="54" />
      {/* SVG rotate() without a centre turns around the wheel hub at (0, 0). */}
      <g className="wheel__spokes" transform={`rotate(${rotation})`}>
        {WHEEL_SPOKES.map((angle) => {
          const radians = (angle * Math.PI) / 180;
          const x = Math.cos(radians);
          const y = Math.sin(radians);
          return (
            <g key={angle}>
              <line x1={x * 18} y1={y * 18} x2={x * 90} y2={y * 90} />
              <circle className="wheel__nipple" cx={x * 90} cy={y * 90} r="2" />
            </g>
          );
        })}
        <rect className="wheel__valve" x="-3" y="-110" width="6" height="13" />
      </g>
      <circle className="wheel__hub" r="16" />
      <circle className="wheel__hub-core" r="6" />
    </svg>
  );
}

const CHAINRING_TEETH = Array.from({ length: 26 }, (_, index) => index * (360 / 26));
const TEETH = Array.from({ length: 11 }, (_, index) => 11 + index * 3);

/** Full side elevation: aligned 700c wheels, slender tubes, joints and fork. */
export function BikeSide({ className }: { className?: string }) {
  const rear = { x: 190, y: 300 };
  const front = { x: 810, y: 300 };
  const bb = { x: 420, y: 300 };
  const seat = { x: 340, y: 148 };
  const head = { x: 690, y: 168 };

  return (
    <svg
      className={["bike", className].filter(Boolean).join(" ")}
      viewBox="0 0 1000 430"
      role="img"
      aria-label="SPOKE 6061 aluminium bicycle in side profile with drivetrain and dimensions"
    >
      <g className="bike-svg__grid" aria-hidden="true">
        <line x1="40" y1="300" x2="960" y2="300" />
        <line x1={rear.x} y1="40" x2={rear.x} y2="410" />
        <line x1={front.x} y1="40" x2={front.x} y2="410" />
        <line x1={bb.x} y1="40" x2={bb.x} y2="410" />
      </g>

      {/* rolling stock — matched hubs on the same centreline */}
      {[rear, front].map((hub, index) => (
        <g className="bike-svg__wheel" key={index} transform={`translate(${hub.x} ${hub.y})`}>
          <circle className="bike-svg__tire-fill" r="108" />
          <circle className="bike-svg__tire-hole" r="94" />
          <circle className="bike-svg__rim" r="90" />
          <circle className="bike-svg__rim-inner" r="84" />
          <circle className="bike-svg__rotor" r="48" />
          <circle className="bike-svg__hub" r="12" />
          {WHEEL_SPOKES.slice(0, 16).map((angle) => {
            const r = (angle * Math.PI) / 180;
            return (
              <line
                key={angle}
                x1={Math.cos(r) * 14}
                y1={Math.sin(r) * 14}
                x2={Math.cos(r) * 86}
                y2={Math.sin(r) * 86}
              />
            );
          })}
        </g>
      ))}

      {/* main triangle + fork — slender filled tubes with joint clusters */}
      <g className="bike-svg__tubes">
        {/* chainstay */}
        <polygon className="bike-svg__tube-fill" points={`${rear.x},${bb.y - 4} ${bb.x},${bb.y - 4} ${bb.x},${bb.y + 4} ${rear.x},${bb.y + 4}`} />
        {/* seat tube */}
        <polygon className="bike-svg__tube-fill" points="336,152 424,296 416,304 328,160" />
        {/* down tube */}
        <polygon className="bike-svg__tube-fill" points="414,296 686,172 694,180 422,304" />
        {/* top tube */}
        <polygon className="bike-svg__tube-fill" points="348,148 686,164 686,172 348,156" />
        {/* seat stay */}
        <polygon className="bike-svg__tube-fill" points={`${rear.x + 8},292 348,156 354,162 ${rear.x + 14},298`} />
        {/* head tube */}
        <polygon className="bike-svg__tube-fill bike-svg__tube-fill--head" points="678,156 702,210 692,216 668,162" />
        {/* fork blades */}
        <polygon className="bike-svg__tube-fill bike-svg__tube-fill--fork" points="698,214 808,292 804,300 690,222" />
        <polygon className="bike-svg__tube-fill bike-svg__tube-fill--fork" points="702,220 812,296 808,304 694,228" />
        {/* seat post + stem */}
        <polygon className="bike-svg__tube-fill bike-svg__tube-fill--thin" points="338,152 332,118 342,116 348,150" />
        <polygon className="bike-svg__tube-fill bike-svg__tube-fill--thin" points="688,168 652,136 660,130 696,162" />
        <path
          className="bike-svg__bar"
          d="M652 136 C 628 130, 610 140, 608 156 C 606 174, 620 188, 634 192"
        />
        {/* TIG joints */}
        <circle className="bike-svg__joint" cx={seat.x} cy={seat.y} r="7" />
        <circle className="bike-svg__joint" cx={bb.x} cy={bb.y} r="9" />
        <circle className="bike-svg__joint" cx={head.x} cy={head.y} r="7" />
        <circle className="bike-svg__joint" cx={rear.x} cy={rear.y} r="6" />
        <circle className="bike-svg__joint" cx={front.x} cy={front.y} r="6" />
      </g>

      <polygon className="bike-svg__saddle" points="292,112 386,110 370,122 310,124" />
      <rect className="bike-svg__boss" x="548" y="250" width="7" height="7" />
      <rect className="bike-svg__boss" x="570" y="240" width="7" height="7" />

      <g className="bike-svg__drive">
        <circle className="bike-svg__chainring" cx={bb.x} cy={bb.y} r="38" />
        {CHAINRING_TEETH.map((angle) => {
          const r = (angle * Math.PI) / 180;
          return (
            <line
              key={angle}
              x1={bb.x + Math.cos(r) * 38}
              y1={bb.y + Math.sin(r) * 38}
              x2={bb.x + Math.cos(r) * 44}
              y2={bb.y + Math.sin(r) * 44}
            />
          );
        })}
        <circle className="bike-svg__crank-center" cx={bb.x} cy={bb.y} r="9" />
        <line className="bike-svg__crank" x1={bb.x} y1={bb.y} x2="460" y2="348" />
        <rect className="bike-svg__pedal" x="448" y="346" width="36" height="8" />
        <line className="bike-svg__chain" x1={rear.x} y1="284" x2={bb.x} y2="262" />
        <line className="bike-svg__chain" x1={rear.x} y1="316" x2={bb.x} y2="338" />
        <circle className="bike-svg__cog" cx={rear.x} cy={rear.y} r="18" />
        <circle className="bike-svg__cog-inner" cx={rear.x} cy={rear.y} r="10" />
        <path
          className="bike-svg__derailleur"
          d="M210 316 L238 326 L250 350 M220 328 L246 336 M250 350 L276 358"
        />
        <circle className="bike-svg__jockey" cx="250" cy="350" r="10" />
        <circle className="bike-svg__jockey" cx="276" cy="358" r="10" />
        <circle className="bike-svg__jockey-core" cx="250" cy="350" r="2.5" />
        <circle className="bike-svg__jockey-core" cx="276" cy="358" r="2.5" />
      </g>

      <g className="bike-svg__brakes">
        <rect x={rear.x - 28} y="236" width="22" height="12" />
        <rect x={front.x + 8} y="236" width="22" height="12" />
        <line x1={rear.x - 17} y1="248" x2={rear.x} y2={rear.y} />
        <line x1={front.x + 19} y1="248" x2={front.x} y2={front.y} />
      </g>

      <g className="bike-svg__measure" aria-hidden="true">
        <line x1={rear.x} y1="392" x2={front.x} y2="392" />
        <line x1={rear.x} y1="384" x2={rear.x} y2="400" />
        <line x1={front.x} y1="384" x2={front.x} y2="400" />
        <line x1={bb.x} y1="386" x2={bb.x} y2="398" />
      </g>
      <text className="bike-svg__label" x="500" y="385" textAnchor="middle">
        1,012 MM WHEELBASE
      </text>
      <text className="bike-svg__label" x="460" y="140">
        6061-T6
      </text>
      <text className="bike-svg__label bike-svg__label--accent" x="444" y="417">
        SPOKE / 01
      </text>
      <text className="bike-svg__label" x="735" y="406" textAnchor="end">
        700C × 32 MM
      </text>
    </svg>
  );
}

/** Compact geometry sheet used in the specification section. */
export function GeometrySheet() {
  return (
    <svg
      className="geometry-sheet"
      viewBox="0 0 600 360"
      role="img"
      aria-label="Frame geometry sheet with head angle, seat angle and wheelbase dimensions"
    >
      <g className="geometry-sheet__grid" aria-hidden="true">
        {Array.from({ length: 11 }, (_, index) => (
          <line key={`v${index}`} x1={index * 60} y1="20" x2={index * 60} y2="340" />
        ))}
        {Array.from({ length: 7 }, (_, index) => (
          <line key={`h${index}`} x1="20" y1={20 + index * 53} x2="580" y2={20 + index * 53} />
        ))}
      </g>
      <line className="geometry-sheet__tube" x1="90" y1="300" x2="250" y2="80" />
      <line className="geometry-sheet__tube" x1="250" y1="80" x2="430" y2="105" />
      <line className="geometry-sheet__tube" x1="250" y1="80" x2="270" y2="300" />
      <line className="geometry-sheet__tube" x1="430" y1="105" x2="460" y2="175" />
      <line className="geometry-sheet__tube" x1="460" y1="175" x2="540" y2="300" />
      <line className="geometry-sheet__tube-thin" x1="90" y1="300" x2="270" y2="300" />
      <circle className="geometry-sheet__node" cx="250" cy="80" r="7" />
      <circle className="geometry-sheet__node" cx="430" cy="105" r="7" />
      <circle className="geometry-sheet__node" cx="270" cy="300" r="7" />
      <circle className="geometry-sheet__node" cx="90" cy="300" r="7" />
      <circle className="geometry-sheet__hub" cx="540" cy="300" r="16" />
      <path className="geometry-sheet__angle" d="M400 105 A 40 40 0 0 1 431 140" />
      <text className="geometry-sheet__label geometry-sheet__label--accent" x="400" y="92">
        72.5°
      </text>
      <text className="geometry-sheet__label" x="286" y="120">
        73.5°
      </text>
      <g className="geometry-sheet__measure" aria-hidden="true">
        <line x1="90" y1="332" x2="540" y2="332" />
        <line x1="90" y1="324" x2="90" y2="340" />
        <line x1="540" y1="324" x2="540" y2="340" />
        <line x1="270" y1="326" x2="270" y2="338" />
      </g>
      <text className="geometry-sheet__label" x="315" y="327" textAnchor="middle">
        1,012 MM
      </text>
      <text className="geometry-sheet__caption" x="20" y="28">
        FIG. 05 — SIZE 54 / ALL DIMENSIONS IN MILLIMETRES
      </text>
    </svg>
  );
}
