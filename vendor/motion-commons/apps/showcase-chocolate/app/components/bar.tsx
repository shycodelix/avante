type BarProps = {
  className?: string;
};

/** Original vector drawing: a 70% bar scored into twelve pieces, with embossing. */
export function Bar({ className }: BarProps) {
  const pieces = Array.from({ length: 12 }, (_, index) => ({
    x: 6 + (index % 4) * 57,
    y: 6 + Math.floor(index / 4) * 55,
    filled: index === 6,
  }));

  return (
    <svg
      className={["bar", className].filter(Boolean).join(" ")}
      viewBox="0 0 240 180"
      role="img"
      aria-label="Drawing of a chocolate bar divided into twelve scored pieces"
    >
      {pieces.map((piece, index) => (
        <g key={index}>
          <rect
            className={`bar__piece${piece.filled ? " is-filled" : ""}`}
            x={piece.x}
            y={piece.y}
            width={53}
            height={51}
          />
          <path
            className="bar__score"
            d={`M${piece.x + 5} ${piece.y + 46} L${piece.x + 48} ${piece.y + 5}`}
          />
          <rect
            className="bar__emboss"
            x={piece.x + 18}
            y={piece.y + 17}
            width={17}
            height={17}
          />
        </g>
      ))}
      <rect className="bar__outline" x="2" y="2" width="236" height="176" />
      <text className="bar__type" x="18" y="171">
        70 % / HUILA
      </text>
      <text className="bar__type" x="222" y="171" textAnchor="end">
        12 PCS
      </text>
      <path className="bar__marks" d="M10 10 h12 M16 4 v12 M230 10 h-12 M224 4 v12" />
    </svg>
  );
}
