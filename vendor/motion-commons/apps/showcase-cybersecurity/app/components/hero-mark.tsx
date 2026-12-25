/**
 * Original vector art: a technical shield/radar plate used above the fold.
 * Drawn from circles, rules, ticks and a filled shield — no images or gradients.
 */
export function HeroMark({ className }: { className?: string }) {
  const ticks = Array.from({ length: 36 }, (_, index) => index);

  return (
    <figure
      className={["hero-mark", className].filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      <svg viewBox="0 0 520 520" focusable="false" role="presentation">
        <defs>
          <pattern
            id="hm-dots"
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.5" cy="1.5" r="1" className="hm-dot" />
          </pattern>
        </defs>

        <rect className="hm-field" x="0" y="0" width="520" height="520" />
        <rect className="hm-grid" x="14" y="14" width="492" height="492" />
        <rect className="hm-texture" x="14" y="14" width="492" height="492" />

        <path className="hm-bracket" d="M14 54 V14 H54" />
        <path className="hm-bracket" d="M466 14 H506 V54" />
        <path className="hm-bracket" d="M506 466 V506 H466" />
        <path className="hm-bracket" d="M54 506 H14 V466" />

        <circle className="hm-ring" cx="260" cy="260" r="236" />
        <circle className="hm-ring hm-ring--dashed" cx="260" cy="260" r="188" />
        <circle className="hm-ring" cx="260" cy="260" r="140" />
        <circle className="hm-ring hm-ring--accent" cx="260" cy="260" r="92" />

        <line className="hm-axis" x1="24" y1="260" x2="496" y2="260" />
        <line className="hm-axis" x1="260" y1="24" x2="260" y2="496" />

        {ticks.map((index) => (
          <line
            key={index}
            className={`hm-tick${index % 9 === 0 ? " hm-tick--major" : ""}`}
            x1="260"
            y1="24"
            x2="260"
            y2={index % 9 === 0 ? 52 : 40}
            transform={`rotate(${index * 10} 260 260)`}
          />
        ))}

        <g className="hm-sweep-group">
          <line className="hm-sweep" x1="260" y1="260" x2="260" y2="26" />
          <circle className="hm-sweep-node" cx="260" cy="26" r="5" />
        </g>

        <path
          className="hm-shield"
          d="M260 138 L354 178 L354 276 C354 330 314 368 260 394 C206 368 166 330 166 276 L166 178 Z"
        />
        <path
          className="hm-shield hm-shield--inner"
          d="M260 154 L340 189 L340 275 C340 318 306 352 260 376 C214 352 180 318 180 275 L180 189 Z"
        />
        <circle className="hm-keyhole" cx="260" cy="246" r="10" />
        <path
          className="hm-keyhole"
          d="M254.5 252 L265.5 252 L269 286 L251 286 Z"
        />

        <circle className="hm-node" cx="260" cy="24" r="5" />
        <circle className="hm-node" cx="496" cy="260" r="5" />
        <circle className="hm-node" cx="260" cy="496" r="5" />
        <circle className="hm-node" cx="24" cy="260" r="5" />

        <text className="hm-label" x="24" y="42">
          N / 000
        </text>
        <text className="hm-label" x="496" y="42" textAnchor="end">
          E / 090
        </text>
        <text className="hm-label" x="24" y="500">
          S / 180
        </text>
        <text className="hm-label" x="496" y="500" textAnchor="end">
          W / 270
        </text>
        <text
          className="hm-label hm-label--accent"
          x="260"
          y="112"
          textAnchor="middle"
        >
          LOCK / ACTIVE
        </text>
      </svg>

      <figcaption className="hero-mark__caption">
        <span>FIG. 01 — THREAT PERIMETER</span>
        <span>3 LAYERS / 24 SECTORS</span>
      </figcaption>
    </figure>
  );
}
