/**
 * Three original technical plates for the desk section. Each drawing is built
 * from filled vectors, rules and labels: endpoints feeding a queue, a correlation
 * matrix reduced to a ranked list, and a containment timeline.
 */
export function PlateArt({ kind }: { kind: "ingest" | "decide" | "move" }) {
  if (kind === "ingest") {
    return (
      <svg
        className="plate-art__svg"
        viewBox="0 0 360 200"
        aria-hidden="true"
        focusable="false"
        role="presentation"
      >
        <rect className="pa-ground" x="0" y="0" width="360" height="200" />
        {[0, 1, 2, 3].map((index) => (
          <g key={index}>
            <rect className="pa-block" x="18" y={18 + index * 44} width="62" height="30" />
            <circle className="pa-fill" cx="30" cy={33 + index * 44} r="4" />
            <rect className="pa-fill" x="42" y={27 + index * 44} width="26" height="4" />
            <rect className="pa-fill-soft" x="42" y={35 + index * 44} width="18" height="3" />
            <polygon
              className="pa-fill"
              points={`80,${33 + index * 44} 112,${29 + index * 44} 112,${37 + index * 44}`}
            />
          </g>
        ))}
        <rect className="pa-block" x="108" y="14" width="16" height="172" />
        {[0, 1, 2, 3].map((index) => (
          <circle key={index} className="pa-fill" cx="116" cy={33 + index * 44} r="4" />
        ))}
        {[0, 1, 2].map((index) => (
          <path
            key={index}
            className="pa-arrow"
            d={`M124 ${33 + index * 22} C160 ${33 + index * 22} 176 ${70 + index * 20} 208 ${70 + index * 20}`}
          />
        ))}
        {[0, 1, 2].map((index) => (
          <g key={index}>
            <rect className="pa-block" x="212" y={54 + index * 34} width="92" height="26" />
            <rect
              className={index === 0 ? "pa-fill" : "pa-fill-soft"}
              x="220"
              y={62 + index * 34}
              width={index === 0 ? 64 : index === 1 ? 48 : 32}
              height="10"
            />
          </g>
        ))}
        <polygon className="pa-fill" points="304,96 336,90 336,102" />
        <text className="pa-label" x="18" y="12">
          EDGE
        </text>
        <text className="pa-label" x="108" y="12">
          COLLECTOR
        </text>
        <text className="pa-label pa-label--accent" x="212" y="196">
          QUEUE / NORMALISED
        </text>
      </svg>
    );
  }

  if (kind === "decide") {
    const cells = Array.from({ length: 36 }, (_, index) => index);
    return (
      <svg
        className="plate-art__svg"
        viewBox="0 0 360 200"
        aria-hidden="true"
        focusable="false"
        role="presentation"
      >
        <rect className="pa-ground" x="0" y="0" width="360" height="200" />
        {cells.map((index) => {
          const col = index % 6;
          const row = Math.floor(index / 6);
          const hot = (index * 7) % 11 < 3;
          return (
            <rect
              key={index}
              className={hot ? "pa-cell pa-cell--hot" : "pa-cell"}
              x={18 + col * 22}
              y={24 + row * 22}
              width="18"
              height="18"
            />
          );
        })}
        <polygon className="pa-fill" points="154,90 196,84 196,96" />
        <text className="pa-label" x="18" y="16">
          CORRELATE / 6 × 6
        </text>
        {[0, 1, 2].map((index) => (
          <g key={index}>
            <text className="pa-label" x="206" y={44 + index * 48}>
              {String(index + 1).padStart(2, "0")}
            </text>
            <rect className="pa-track" x="232" y={34 + index * 48} width="110" height="12" />
            <rect
              className={index === 0 ? "pa-bar pa-bar--hot" : "pa-bar"}
              x="232"
              y={34 + index * 48}
              width={index === 0 ? 110 : index === 1 ? 74 : 46}
              height="12"
            />
          </g>
        ))}
        <text className="pa-label pa-label--accent" x="206" y="196">
          RANK / OWN
        </text>
      </svg>
    );
  }

  return (
    <svg
      className="plate-art__svg"
      viewBox="0 0 360 200"
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <rect className="pa-ground" x="0" y="0" width="360" height="200" />
      <rect className="pa-fill-soft" x="24" y="102" width="312" height="4" />
      {[0, 1, 2].map((index) => {
        const x = 74 + index * 116;
        return (
          <g key={index}>
            <circle
              className={index === 0 ? "pa-step pa-step--hot" : "pa-step"}
              cx={x}
              cy="104"
              r="13"
            />
            <circle className="pa-fill" cx={x} cy="104" r="5" />
            <rect className="pa-block" x={x - 46} y="34" width="92" height="26" />
            <text className="pa-label pa-label--accent" x={x} y="51" textAnchor="middle">
              {["CONTAIN", "VERIFY", "RELEASE"][index]}
            </text>
            {[0, 1, 2].map((tick) => (
              <g key={tick}>
                <rect
                  className="pa-fill"
                  x={x - 34}
                  y={143 + tick * 14}
                  width="8"
                  height="3"
                />
                <rect
                  className={tick === 0 ? "pa-fill" : "pa-fill-soft"}
                  x={x - 22}
                  y={143 + tick * 14}
                  width={tick === 0 ? 56 : tick === 1 ? 42 : 28}
                  height="3"
                />
              </g>
            ))}
            {index < 2 ? (
              <polygon
                className="pa-fill"
                points={`${x + 16},104 ${x + 98},98 ${x + 98},110`}
              />
            ) : null}
          </g>
        );
      })}
      <circle className="pa-ring" cx="306" cy="104" r="26" />
      <path className="pa-arrow" d="M306 104 V88 M306 104 L316 112" />
      <text className="pa-label" x="24" y="22">
        90 SECOND CHAIN
      </text>
      <text className="pa-label pa-label--accent" x="336" y="196" textAnchor="end">
        WRITTEN TO YOUR SYSTEM
      </text>
    </svg>
  );
}
