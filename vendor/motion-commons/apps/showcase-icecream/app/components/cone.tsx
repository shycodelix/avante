/**
 * Original vector waffle cone. Lattice of diagonal rules clipped to the cone;
 * every line is drawn geometry, not an image or gradient.
 */
export function Cone({
  className,
  clipId = "cone-clip",
}: {
  className?: string;
  clipId?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={["cone", className].filter(Boolean).join(" ")}
    >
      <svg viewBox="0 0 200 220" focusable="false" role="presentation">
        <defs>
          <clipPath id={clipId}>
            <path d="M22 34 H178 L100 212 Z" />
          </clipPath>
        </defs>
        <path className="cone__body" d="M22 34 H178 L100 212 Z" fill="#e0c48a" />
        <g clipPath={`url(#${clipId})`}>
          {Array.from({ length: 11 }, (_, index) => (
            <line
              key={`a${index}`}
              className="cone__line"
              x1={-40 + index * 26}
              y1="20"
              x2={60 + index * 26}
              y2="220"
            />
          ))}
          {Array.from({ length: 11 }, (_, index) => (
            <line
              key={`b${index}`}
              className="cone__line"
              x1={240 - index * 26}
              y1="20"
              x2={140 - index * 26}
              y2="220"
            />
          ))}
        </g>
        <ellipse
          className="cone__rim"
          cx="100"
          cy="34"
          rx="78"
          ry="11"
          fill="#d4b574"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        <path
          className="cone__edge"
          d="M22 34 H178 L100 212 Z"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {[0, 1, 2, 3].map((index) => (
          <circle
            key={index}
            className="cone__dot"
            cx={48 + index * 34}
            cy={62 + (index % 2) * 14}
            r="2.2"
            fill="var(--ink)"
            opacity="0.35"
          />
        ))}
      </svg>
    </span>
  );
}
