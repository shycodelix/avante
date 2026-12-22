const checkpoints = [
  { label: "PARK GATE", x: 64, y: 292, anchor: "start" as const, labelX: 28 },
  { label: "CANAL TURN", x: 168, y: 292, anchor: "middle" as const, labelX: 168 },
  { label: "FOOTBRIDGE", x: 168, y: 158, anchor: "middle" as const, labelX: 168 },
  { label: "EAST GATE", x: 392, y: 158, anchor: "end" as const, labelX: 452 },
] as const;

/** A measured route plate: grid, three lanes, four checkpoints and a scale bar. */
export function RouteDiagram() {
  return (
    <svg
      className="route-diagram"
      viewBox="0 0 480 360"
      role="img"
      aria-label="Route diagram: park gate to canal turn, footbridge, east gate — ten kilometres"
    >
      <rect className="rd-frame" x="1" y="1" width="478" height="358" />

      <g className="rd-grid">
        {[72, 144, 216, 288].map((y) => (
          <path key={y} d={`M28 ${y} H452`} />
        ))}
        {[104, 180, 256, 332, 408].map((x) => (
          <path key={x} d={`M${x} 40 V320`} />
        ))}
      </g>

      <g className="rd-ticks">
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} d={`M${40 + i * 20} 330 V${i % 5 === 0 ? 340 : 335}`} />
        ))}
      </g>

      <path className="rd-route" d="M64 292 H168 V158 H392" />
      <path className="rd-route-ghost" d="M64 238 H300 V104 H400" />

      {checkpoints.map((point, index) => (
        <g key={point.label}>
          <circle className="rd-stop" cx={point.x} cy={point.y} r="7" />
          <circle className="rd-stop-core" cx={point.x} cy={point.y} r="2.5" />
          <text
            className="rd-label"
            x={point.labelX}
            y={point.y - 18}
            textAnchor={point.anchor}
          >
            {point.label}
          </text>
          <text className="rd-km" x={point.x} y={point.y + 26} textAnchor="middle">
            0{index + 1}
          </text>
        </g>
      ))}

      <g className="rd-groups">
        <text x="36" y="268">01 / EASY 5 KM</text>
        <text x="36" y="214">02 / TEMPO 8 KM</text>
        <text x="36" y="134">03 / LONG 14 KM</text>
      </g>

      <path className="rd-start" d="M52 274 V310 M52 274 L66 282 L52 290" />
      <path className="rd-finish" d="M404 140 V176 M404 140 H418 V176 H404" />

      <path className="rd-dimension" d="M64 348 H392 M64 344 V352 M392 344 V352" />
      <text className="rd-dimension-text" x="228" y="356" textAnchor="middle">
        10 KM / EAST GATE 06:30
      </text>
    </svg>
  );
}
