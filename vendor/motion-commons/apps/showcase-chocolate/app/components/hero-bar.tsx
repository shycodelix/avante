/**
 * Original vector drawing: a wrapped 70% bar, scored into twelve pieces.
 * Geometry, lettering, registration marks and dimension lines are drawn here;
 * no images, icons or external assets are used.
 */
export function HeroBar() {
  const pieces = Array.from({ length: 12 }, (_, index) => ({
    x: 48 + (index % 4) * 41,
    y: 92 + Math.floor(index / 4) * 41,
    filled: index === 6,
  }));

  return (
    <svg
      className="hero-bar"
      viewBox="0 0 260 340"
      role="img"
      aria-label="Drawing of a wrapped CACAO 70 chocolate bar, scored into twelve pieces"
    >
      <g className="hero-bar__wrap">
        <path className="hero-bar__paper" d="M30 26 H230 V310 H30 Z" />
        <path className="hero-bar__fold" d="M30 26 L46 42 H214 L230 26" />
        <path className="hero-bar__fold" d="M30 310 L46 294 H214 L230 310" />
        <path className="hero-bar__crease" d="M30 42 H230 M30 294 H230" />
      </g>

      <g className="hero-bar__table">
        {pieces.map((piece, index) => (
          <g key={index}>
            <rect
              className={`hero-bar__piece${piece.filled ? " is-filled" : ""}`}
              x={piece.x}
              y={piece.y}
              width={41}
              height={41}
            />
            <path
              className="hero-bar__score"
              d={`M${piece.x + 4} ${piece.y + 37} L${piece.x + 37} ${piece.y + 4}`}
            />
            <rect
              className="hero-bar__emboss"
              x={piece.x + 12}
              y={piece.y + 12}
              width={17}
              height={17}
            />
          </g>
        ))}
      </g>

      <g className="hero-bar__band">
        <rect className="hero-bar__band-fill" x={30} y={48} width={200} height={34} />
        <text className="hero-bar__band-type" x={48} y={70}>
          CACAO / 70
        </text>
        <text className="hero-bar__band-meta" x={212} y={70} textAnchor="end">
          70 %
        </text>
      </g>

      <g className="hero-bar__type">
        <text className="hero-bar__caption" x={48} y={248}>
          HUILA · COLOMBIA
        </text>
        <text className="hero-bar__caption" x={48} y={262}>
          NINE DAY CONCHE / 12 BARS
        </text>
        <text className="hero-bar__weight" x={212} y={262} textAnchor="end">
          70 g
        </text>
      </g>

      <g className="hero-bar__rules">
        <path d="M48 24 V14 H84 M176 14 H212 V24" />
        <path d="M48 312 V322 H84 M176 322 H212 V312" />
        <path d="M20 92 H14 V128 M20 215 H14 V251" />
        <path d="M240 92 H246 V128 M240 215 H246 V251" />
        <text className="hero-bar__dim" x={14} y={174} transform="rotate(-90 14 174)">
          4 × 3 / 12 PCS
        </text>
        <text className="hero-bar__dim" x={246} y={174} transform="rotate(90 246 174)">
          70 % MASS
        </text>
      </g>

      <g className="hero-bar__marks" aria-hidden="true">
        <path d="M36 36 h10 M41 31 v10 M224 36 h-10 M219 31 v10" />
        <path d="M36 300 h10 M41 295 v10 M224 300 h-10 M219 295 v10" />
      </g>
    </svg>
  );
}
