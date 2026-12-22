/** Original technical drawings for VOLT / 01. White chalk line art, lime accent. */

type ArtProps = { className?: string };

function Wheel({
  cx,
  cy,
  r = 46,
  className = "draw-wheel",
}: {
  cx: number;
  cy: number;
  r?: number;
  className?: string;
}) {
  const rim = r * 0.62;
  const hub = r * 0.18;
  return (
    <g className={className}>
      <circle cx={cx} cy={cy} r={r} className="draw-tyre" />
      <circle cx={cx} cy={cy} r={rim} className="draw-rim" />
      <circle cx={cx} cy={cy} r={rim * 0.72} className="draw-rim rotor" />
      {[0, 45, 90, 135].map((deg) => {
        const a = (deg * Math.PI) / 180;
        const x1 = cx + Math.cos(a) * hub * 1.4;
        const y1 = cy + Math.sin(a) * hub * 1.4;
        const x2 = cx + Math.cos(a) * rim * 0.85;
        const y2 = cy + Math.sin(a) * rim * 0.85;
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            className="draw-tread"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={hub} className="draw-hub" />
    </g>
  );
}

/** Convincing side elevation: body, glass, arches, rims, lime belt. */
export function CarSide({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 920 360"
      role="img"
      aria-label="Side elevation of VOLT / 01: long wheelbase grand tourer with dual motors"
    >
      {/* Ground + dimension */}
      <line x1="40" y1="318" x2="880" y2="318" className="draw-rule" />
      <g className="draw-dim">
        <line x1="118" y1="338" x2="802" y2="338" />
        <polygon points="118,338 128,333 128,343" className="draw-dim__arrow" />
        <polygon points="802,338 792,333 792,343" className="draw-dim__arrow" />
        <text x="460" y="354" textAnchor="middle">
          4,892 MM
        </text>
      </g>

      {/* Shadow plate under body */}
      <ellipse cx="460" cy="308" rx="340" ry="10" fill="var(--rule)" opacity="0.55" />

      {/* Rear bumper / diffuser */}
      <path
        d="M118 248 L96 248 L88 262 L92 278 L118 278 Z"
        className="draw-body"
      />
      <path d="M96 262 L118 262" className="draw-detail" />

      {/* Main body silhouette */}
      <path
        d="M118 248
           C160 248 178 236 210 220
           L268 168
           C292 148 318 138 360 134
           L520 128
           C580 126 620 132 668 152
           L742 196
           C768 212 792 226 820 232
           L848 236
           C862 238 872 246 874 258
           L876 278
           L802 278
           C792 248 768 228 740 228
           C712 228 688 248 678 278
           L262 278
           C252 248 228 228 200 228
           C172 228 148 248 138 278
           L118 278 Z"
        className="draw-body"
      />

      {/* Belt / character line — lime accent */}
      <path
        d="M210 220 C280 200 360 188 460 184 C560 180 640 188 742 210"
        className="draw-accent-stroke"
      />

      {/* Greenhouse / glass */}
      <path
        d="M278 170
           L360 138
           L518 132
           C560 132 596 140 630 156
           L688 188
           L678 198
           C640 178 590 168 518 166
           L372 172
           L292 196 Z"
        className="draw-glass"
      />
      <path d="M420 134 L412 198" className="draw-detail" />
      <path d="M518 132 L512 198" className="draw-detail" />

      {/* Door cut + handle */}
      <path d="M372 172 L364 248" className="draw-detail" />
      <path d="M512 168 L506 248" className="draw-detail" />
      <rect x="478" y="208" width="22" height="5" rx="1" className="draw-accent-fill" />

      {/* Nose / headlamp */}
      <path
        d="M820 232 L848 236 L850 252 L828 250 Z"
        className="draw-accent-fill"
        opacity="0.85"
      />
      <path d="M832 238 L846 242" className="draw-detail" />

      {/* Sill */}
      <path d="M148 278 L678 278" className="draw-detail" />

      {/* Wheel arches (cutouts implied by wheels sitting proud) */}
      <path
        d="M138 278 C148 248 172 228 200 228 C228 228 252 248 262 278"
        className="draw-body"
      />
      <path
        d="M678 278 C688 248 712 228 740 228 C768 228 792 248 802 278"
        className="draw-body"
      />

      <Wheel cx={200} cy={278} r={48} />
      <Wheel cx={740} cy={278} r={48} />

      {/* Mirror */}
      <path d="M356 168 L338 158 L348 152 L366 164 Z" className="draw-body" />

      {/* Charge port mark — rear left */}
      <circle cx="148" cy="232" r="5" className="draw-accent-fill-dot" />
      <g className="draw-leader">
        <line x1="148" y1="226" x2="148" y2="198" />
        <circle cx="148" cy="198" r="3" />
        <text x="158" y="202">
          CHARGE
        </text>
      </g>
    </svg>
  );
}

/** Front elevation — continuous light bar face. */
export function CarFront({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 480 300"
      role="img"
      aria-label="Front elevation of VOLT / 01 with continuous light bar"
    >
      <line x1="40" y1="268" x2="440" y2="268" className="draw-rule" />

      {/* Body */}
      <path
        d="M70 200
           L90 120
           C110 78 160 58 240 58
           C320 58 370 78 390 120
           L410 200
           L390 220
           L90 220 Z"
        className="draw-body"
      />

      {/* Windscreen */}
      <path
        d="M118 128
           C150 92 190 78 240 78
           C290 78 330 92 362 128
           L348 168
           C320 148 280 140 240 140
           C200 140 160 148 132 168 Z"
        className="draw-glass"
      />

      {/* Continuous light bar — lime */}
      <rect x="96" y="188" width="288" height="10" rx="2" className="draw-accent-fill" />
      <rect x="108" y="202" width="48" height="6" className="draw-detail" />
      <rect x="324" y="202" width="48" height="6" className="draw-detail" />

      {/* Lower intake */}
      <path d="M150 220 L180 248 L300 248 L330 220 Z" className="draw-body" />
      <path d="M190 232 L290 232" className="draw-detail" />

      {/* Plate */}
      <rect x="210" y="226" width="60" height="18" className="draw-plate" />
      <text x="240" y="239" textAnchor="middle" className="draw-big-label">
        01
      </text>

      {/* Wheels foreshortened */}
      <ellipse cx="118" cy="248" rx="28" ry="22" className="draw-tyre" />
      <ellipse cx="118" cy="248" rx="14" ry="11" className="draw-rim rotor" />
      <ellipse cx="362" cy="248" rx="28" ry="22" className="draw-tyre" />
      <ellipse cx="362" cy="248" rx="14" ry="11" className="draw-rim rotor" />
    </svg>
  );
}

/** Cabin — single display, thin wheel. */
export function CarInterior({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 520 320"
      role="img"
      aria-label="Cabin of VOLT / 01 with single display and steering wheel"
    >
      {/* Cabin walls */}
      <path
        d="M40 280 L60 80 L460 80 L480 280 Z"
        className="draw-body"
      />
      <path d="M80 100 L440 100 L455 250 L65 250 Z" className="draw-glass" />

      {/* Dash */}
      <path
        d="M90 170 L430 170 L440 210 L80 210 Z"
        className="draw-body"
      />

      {/* Single display */}
      <rect x="160" y="128" width="200" height="48" rx="4" className="draw-screen" />
      <line x1="180" y1="148" x2="300" y2="148" className="draw-accent-stroke" />
      <line x1="180" y1="158" x2="260" y2="158" className="draw-detail" />
      <text x="340" y="158" className="draw-text">
        37 dB
      </text>

      {/* Steering wheel */}
      <g transform="translate(260 240)">
        <circle r="42" className="draw-rim" />
        <circle r="28" className="draw-rim" />
        <circle r="8" className="draw-hub" />
        <line x1="-28" y1="0" x2="28" y2="0" className="draw-detail" />
        <line x1="0" y1="-8" x2="0" y2="-28" className="draw-detail" />
        <rect x="-6" y="8" width="12" height="36" className="draw-body" />
      </g>

      {/* Seat hint */}
      <path d="M70 250 L90 210 L130 210 L120 250 Z" className="draw-detail" />
      <path d="M400 250 L390 210 L430 210 L450 250 Z" className="draw-detail" />
    </svg>
  );
}

/** Dual-motor cutaway for the torque chapter. */
export function MotorDiagram({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 640 400"
      role="img"
      aria-label="Dual motor diagram: front and rear motors with torque path to both axles"
    >
      {/* Car outline ghost */}
      <path
        d="M80 210 C110 160 160 140 220 130 L380 120 C460 118 520 140 560 180 L580 220 L560 250 L80 250 Z"
        className="draw-rule"
      />

      {/* Battery floor */}
      <rect x="160" y="210" width="320" height="28" className="draw-cell" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <line
          key={i}
          x1={180 + i * 36}
          y1="210"
          x2={180 + i * 36}
          y2="238"
          className="draw-cell"
        />
      ))}

      {/* Front motor */}
      <g transform="translate(150 180)">
        <circle r="36" className="draw-body" />
        <circle r="22" className="draw-rim rotor" />
        <path
          d="M-10 -18 Q0 -28 10 -18 Q18 -8 10 4 Q0 14 -10 4 Q-18 -8 -10 -18"
          className="draw-winding"
        />
        <circle r="6" className="draw-hub" />
      </g>
      <text x="150" y="290" textAnchor="middle" className="draw-big-label">
        FRONT
      </text>
      <text x="150" y="312" textAnchor="middle" className="draw-text">
        240 HP
      </text>

      {/* Rear motor */}
      <g transform="translate(490 180)">
        <circle r="36" className="draw-body" />
        <circle r="22" className="draw-rim rotor" />
        <path
          d="M-10 -18 Q0 -28 10 -18 Q18 -8 10 4 Q0 14 -10 4 Q-18 -8 -10 -18"
          className="draw-winding"
        />
        <circle r="6" className="draw-hub" />
      </g>
      <text x="490" y="290" textAnchor="middle" className="draw-big-label">
        REAR
      </text>
      <text x="490" y="312" textAnchor="middle" className="draw-text">
        240 HP
      </text>

      {/* Torque path */}
      <path
        d="M186 180 L454 180"
        className="draw-accent-stroke"
        strokeDasharray="8 6"
      />
      <polygon points="454,180 442,174 442,186" className="draw-accent-fill" />
      <text x="320" y="168" textAnchor="middle" className="draw-text">
        TORQUE VECTORING
      </text>

      {/* Axle ticks */}
      <line x1="110" y1="250" x2="190" y2="250" className="draw-detail" />
      <line x1="450" y1="250" x2="530" y2="250" className="draw-detail" />
      <circle cx="120" cy="250" r="10" className="draw-rim" />
      <circle cx="180" cy="250" r="10" className="draw-rim" />
      <circle cx="460" cy="250" r="10" className="draw-rim" />
      <circle cx="520" cy="250" r="10" className="draw-rim" />
    </svg>
  );
}

/** Battery pack / cell map for the range chapter. */
export function BatteryDiagram({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 640 400"
      role="img"
      aria-label="92 kWh battery pack diagram with cell modules and cooling channels"
    >
      <rect x="80" y="80" width="480" height="240" className="draw-body" />
      <text x="100" y="68" className="draw-big-label">
        92 kWh · 800 V
      </text>

      {/* Cell modules */}
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 8 }, (_, col) => {
          const hot = row === 1 && (col === 3 || col === 4);
          return (
            <rect
              key={`${row}-${col}`}
              x={100 + col * 54}
              y={108 + row * 48}
              width="46"
              height="38"
              className={hot ? "draw-cell draw-cell--hot" : "draw-cell"}
            />
          );
        }),
      )}

      {/* Cooling channels */}
      {[0, 1, 2, 3, 4].map((i) => (
        <line
          key={i}
          x1="96"
          y1={100 + i * 48}
          x2="524"
          y2={100 + i * 48}
          className="draw-cooling"
        />
      ))}

      {/* Bus bars */}
      <rect x="100" y="300" width="440" height="8" className="draw-accent-fill" />
      <text x="320" y="340" textAnchor="middle" className="draw-text">
        COOLING CHANNELS · CELL BALANCE REPORT SHIPPED WITH EACH CAR
      </text>

      <g className="draw-leader">
        <line x1="316" y1="146" x2="316" y2="60" />
        <circle cx="316" cy="146" r="4" />
        <text x="326" y="56">
          MODULE 04
        </text>
      </g>
    </svg>
  );
}

/** Night road scene — road, dashed centre, light beam, cabin quiet. */
export function NightRoad({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 640 400"
      role="img"
      aria-label="Night road scene with headlight beam and quiet cabin callout"
    >
      {/* Horizon */}
      <line x1="40" y1="160" x2="600" y2="160" className="draw-rule" />

      {/* Stars */}
      {[
        [80, 48],
        [140, 72],
        [220, 40],
        [310, 64],
        [400, 36],
        [480, 70],
        [560, 50],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 2 : 1.4} className="draw-star" />
      ))}

      {/* Road vanishing */}
      <path d="M220 160 L40 360 L600 360 L420 160 Z" className="draw-body" />
      <path
        d="M320 168 L300 360"
        className="draw-accent-stroke"
        strokeDasharray="14 12"
      />

      {/* Car from rear-three-quarter, small */}
      <g transform="translate(280 220) scale(0.55)">
        <path
          d="M40 80 L70 40 L200 36 L280 70 L300 100 L40 100 Z"
          className="draw-body"
        />
        <rect x="90" y="48" width="100" height="28" className="draw-glass" />
        <rect x="70" y="88" width="160" height="6" className="draw-accent-fill" />
        <circle cx="90" cy="100" r="16" className="draw-tyre" />
        <circle cx="240" cy="100" r="16" className="draw-tyre" />
      </g>

      {/* Headlight beam */}
      <path d="M420 248 L600 200 L600 300 Z" className="draw-beam" />
      <circle cx="418" cy="248" r="5" className="draw-accent-fill-dot" />

      <text x="48" y="380" className="draw-text">
        37 dB AT 100 KM/H — TYRE · AIR · LIGHT
      </text>
    </svg>
  );
}

/** Top-view plan used as persistent stage backdrop / story ghost. */
export function PlanDrawing({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 900 320"
      role="img"
      aria-label="Top-view plan of VOLT / 01 with wheelbase and motors marked"
    >
      {/* Outer body */}
      <path
        d="M60 160
           C80 100 140 70 220 60
           L680 60
           C760 70 820 100 840 160
           C820 220 760 250 680 260
           L220 260
           C140 250 80 220 60 160 Z"
        className="draw-body"
      />

      {/* Cabin glass */}
      <path
        d="M260 90 L620 90 L640 160 L620 230 L260 230 L240 160 Z"
        className="draw-glass"
      />

      {/* Motors */}
      <circle cx="180" cy="160" r="28" className="draw-rim rotor" />
      <circle cx="720" cy="160" r="28" className="draw-rim rotor" />
      <text x="180" y="164" textAnchor="middle" className="draw-text">
        M
      </text>
      <text x="720" y="164" textAnchor="middle" className="draw-text">
        M
      </text>

      {/* Battery pack */}
      <rect x="300" y="130" width="300" height="60" className="draw-cell" />
      {[0, 1, 2, 3, 4].map((i) => (
        <line
          key={i}
          x1={340 + i * 50}
          y1="130"
          x2={340 + i * 50}
          y2="190"
          className="draw-cell"
        />
      ))}

      {/* Wheels */}
      <rect x="140" y="48" width="70" height="18" className="draw-tyre" />
      <rect x="140" y="254" width="70" height="18" className="draw-tyre" />
      <rect x="690" y="48" width="70" height="18" className="draw-tyre" />
      <rect x="690" y="254" width="70" height="18" className="draw-tyre" />

      {/* Wheelbase dimension */}
      <g className="draw-dim">
        <line x1="175" y1="290" x2="725" y2="290" />
        <polygon points="175,290 185,285 185,295" className="draw-dim__arrow" />
        <polygon points="725,290 715,285 715,295" className="draw-dim__arrow" />
        <text x="450" y="312" textAnchor="middle">
          WHEELBASE 2,950 MM
        </text>
      </g>

      <line x1="450" y1="60" x2="450" y2="260" className="draw-detail" strokeDasharray="6 6" />
    </svg>
  );
}

/** Horizontal telemetry strip under scrubbed figures. */
export function TelemetryStrip({ className }: ArtProps) {
  return (
    <svg
      className={`art-svg ${className ?? ""}`.trim()}
      viewBox="0 0 1000 80"
      preserveAspectRatio="none"
      role="img"
      aria-hidden="true"
    >
      <line x1="0" y1="40" x2="1000" y2="40" className="draw-rule" />
      {Array.from({ length: 21 }, (_, i) => {
        const x = i * 50;
        const major = i % 5 === 0;
        return (
          <line
            key={i}
            x1={x}
            y1={major ? 18 : 28}
            x2={x}
            y2={major ? 62 : 52}
            className={major ? "draw-tick draw-tick--major" : "draw-tick"}
          />
        );
      })}
      <text x="8" y="14" className="draw-text">
        0
      </text>
      <text x="960" y="14" className="draw-text">
        260
      </text>
    </svg>
  );
}
