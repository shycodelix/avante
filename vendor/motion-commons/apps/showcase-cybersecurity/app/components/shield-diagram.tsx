import type { CSSProperties } from "react";

/**
 * Three unique layer diagrams for the pinned shield sequence:
 * 0 perimeter = network ring, 1 identity = credential graph, 2 response = timeline.
 */
export function ShieldDiagram({
  step,
  style,
}: {
  step: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      className="shield-diagram"
      viewBox="0 0 520 520"
      data-step={step}
      style={style}
      focusable="false"
      role="presentation"
      aria-hidden="true"
    >
      {step === 0 ? <PerimeterDiagram /> : null}
      {step === 1 ? <IdentityDiagram /> : null}
      {step === 2 ? <ResponseDiagram /> : null}
    </svg>
  );
}

function PerimeterDiagram() {
  const nodes = [
    { x: 260, y: 70, label: "DNS" },
    { x: 420, y: 160, label: "WAF" },
    { x: 420, y: 360, label: "APP" },
    { x: 260, y: 450, label: "EGRESS" },
    { x: 100, y: 360, label: "VPN" },
    { x: 100, y: 160, label: "IDP" },
  ] as const;

  return (
    <g className="sd-perimeter">
      <circle className="sd-ring" cx="260" cy="260" r="200" />
      <circle className="sd-ring sd-ring--dashed sd-ring--live" cx="260" cy="260" r="140" />
      <circle className="sd-ring" cx="260" cy="260" r="64" />
      {nodes.map((node, index) => {
        const next = nodes[(index + 1) % nodes.length];
        return (
          <g key={node.label}>
            <line
              className="sd-axis"
              x1={node.x}
              y1={node.y}
              x2={next.x}
              y2={next.y}
            />
            <circle className="sd-node sd-node--hot" cx={node.x} cy={node.y} r="7" />
            <text className="sd-label sd-label--hot" x={node.x} y={node.y - 14} textAnchor="middle">
              {node.label}
            </text>
          </g>
        );
      })}
      <text className="sd-mono" x="260" y="268" textAnchor="middle">
        01
      </text>
      <text className="sd-label" x="24" y="36">
        01 / NETWORK RING
      </text>
      <text className="sd-label sd-label--right" x="496" y="500" textAnchor="end">
        EDGE · DNS · WAF · EGRESS
      </text>
    </g>
  );
}

function IdentityDiagram() {
  const people = [
    { x: 160, y: 140, label: "USER" },
    { x: 360, y: 140, label: "DEVICE" },
    { x: 160, y: 360, label: "ROLE" },
    { x: 360, y: 360, label: "SESSION" },
  ] as const;

  return (
    <g className="sd-identity">
      <line className="sd-axis" x1="40" y1="260" x2="480" y2="260" />
      <line className="sd-axis" x1="260" y1="40" x2="260" y2="480" />
      {people.map((node) => (
        <g key={node.label}>
          <line className="sd-ring sd-ring--live" x1="260" y1="260" x2={node.x} y2={node.y} />
          <rect
            className="sd-card"
            x={node.x - 42}
            y={node.y - 22}
            width="84"
            height="44"
            rx="2"
          />
          <text className="sd-label sd-label--hot" x={node.x} y={node.y + 5} textAnchor="middle">
            {node.label}
          </text>
        </g>
      ))}
      <circle className="sd-node sd-node--hot" cx="260" cy="260" r="18" />
      <text className="sd-mono" x="260" y="266" textAnchor="middle">
        ID
      </text>
      <path
        className="sd-sweep"
        d="M210 210 L260 180 L310 210 L290 260 L310 310 L260 340 L210 310 L230 260 Z"
        fill="none"
      />
      <text className="sd-label" x="24" y="36">
        02 / IDENTITY GRAPH
      </text>
      <text className="sd-label sd-label--right" x="496" y="500" textAnchor="end">
        SSO · MFA · DEVICE · ROLE
      </text>
    </g>
  );
}

function ResponseDiagram() {
  const marks = [
    { x: 80, label: "ALERT", t: "0s" },
    { x: 190, label: "TRIAGE", t: "90s" },
    { x: 300, label: "CONTAIN", t: "12m" },
    { x: 410, label: "VERIFY", t: "1h" },
  ] as const;

  return (
    <g className="sd-response">
      <line className="sd-ring sd-ring--live" x1="60" y1="260" x2="460" y2="260" />
      {marks.map((mark, index) => (
        <g key={mark.label}>
          <line className="sd-tick sd-tick--hot" x1={mark.x} y1="236" x2={mark.x} y2="284" />
          <circle className="sd-node sd-node--hot" cx={mark.x} cy="260" r="8" />
          <text className="sd-label sd-label--hot" x={mark.x} y="210" textAnchor="middle">
            {mark.label}
          </text>
          <text className="sd-mono" x={mark.x} y="318" textAnchor="middle">
            {mark.t}
          </text>
          {index < marks.length - 1 ? (
            <path
              className="sd-sweep"
              d={`M${mark.x + 14} 248 L${marks[index + 1].x - 14} 248`}
              strokeDasharray="4 4"
            />
          ) : null}
        </g>
      ))}
      <rect className="sd-card" x="150" y="360" width="220" height="56" rx="2" />
      <text className="sd-label" x="260" y="384" textAnchor="middle">
        NAMED ANALYST · RECORDED
      </text>
      <text className="sd-label sd-label--hot" x="260" y="404" textAnchor="middle">
        HAND-BACK CLEAN
      </text>
      <text className="sd-label" x="24" y="36">
        03 / RESPONSE TIMELINE
      </text>
      <text className="sd-label sd-label--right" x="496" y="500" textAnchor="end">
        SOC · TRIAGE · CONTAIN · VERIFY
      </text>
    </g>
  );
}
