/** Front elevation of the pack, drawn from scratch as a blueprint in SVG. */
export function PackBlueprint() {
  return (
    <div className="pack-blueprint" aria-hidden="true">
      <svg viewBox="0 0 420 520" focusable="false">
        <g className="bp-frame">
          <path d="M14 14h24M14 14v24M406 14h-24M406 14v24M14 506h24M14 506v-24M406 506h-24M406 506v-24" />
          <path d="M14 482h392" strokeDasharray="2 7" />
        </g>
        <text className="bp-text" x="22" y="42">
          CARRY / 04 — ELEVATION
        </text>
        <text className="bp-text bp-text--right" x="374" y="42">
          SCALE 1:4
        </text>

        {/* shoulder straps behind the body */}
        <path className="bp-dash" d="M150 96c-32 18-44 108-18 196M270 96c32 18 44 108 18 196" />

        {/* handle */}
        <path className="bp-line" d="M176 74c4-22 20-34 34-34s30 12 34 34" />
        <path className="bp-dash" d="M182 74h56" />

        {/* main shell */}
        <path
          className="bp-fill"
          d="M128 92h164c20 0 34 16 34 36v270c0 26-18 44-44 44H138c-26 0-44-18-44-44V128c0-20 14-36 34-36Z"
        />
        <path
          className="bp-line"
          d="M128 92h164c20 0 34 16 34 36v270c0 26-18 44-44 44H138c-26 0-44-18-44-44V128c0-20 14-36 34-36Z"
        />

        {/* gusset and panel seams */}
        <path className="bp-line" d="M118 130v270M302 130v270M138 150h144v268H138Z" />
        <path className="bp-dash" d="M138 158h144M138 404h144" />

        {/* hatch texture on the main panel */}
        {Array.from({ length: 13 }, (_, i) => (
          <path className="bp-hatch" key={i} d={`M${146 + i * 10} 396l${Math.min(18, 280 - (146 + i * 10))} -18`} />
        ))}

        {/* lid and zipper */}
        <path className="bp-accent-fill" d="M128 92h164l14 18H114Z" />
        <path className="bp-line" d="M114 110h192" />
        {Array.from({ length: 24 }, (_, i) => (
          <path className="bp-teeth" key={i} d={`M${118 + i * 8} 110v6`} />
        ))}
        <path className="bp-accent" d="M300 110h16" />
        <circle className="bp-accent-dot" cx="316" cy="113" r="5" />

        {/* front pocket with organiser slots */}
        <path className="bp-line" d="M154 278h112v112H154Z" />
        <path className="bp-dash" d="M154 290h112" />
        {Array.from({ length: 6 }, (_, i) => (
          <path className="bp-slot" key={i} d={`M${162 + i * 17} 302v72`} />
        ))}
        <path className="bp-accent" d="M248 302v30" />
        <circle className="bp-accent-dot" cx="248" cy="338" r="5" />
        <text className="bp-text bp-text--small" x="210" y="386" textAnchor="middle">
          ORGANISER / 2 L
        </text>

        {/* compression straps and buckles */}
        <path className="bp-line" d="M138 200h144M138 240h144" />
        <rect className="bp-buckle" x="186" y="192" width="22" height="16" />
        <rect className="bp-buckle" x="212" y="232" width="22" height="16" />
        <path className="bp-accent" d="M197 192v16M223 232v16" />

        {/* base feet */}
        <path className="bp-accent-fill" d="M140 442h22v10h-22ZM258 442h22v10h-22Z" />

        {/* dimension lines */}
        <g className="bp-dim">
          <path d="M84 92v350M78 92h12M78 442h12" />
          <path d="M94 92h20M94 442h20" strokeDasharray="3 5" />
          <text className="bp-text" x="76" y="272" textAnchor="middle" transform="rotate(-90 76 272)">
            46 CM
          </text>
          <path d="M94 474h232M94 468v12M326 468v12" />
          <text className="bp-text" x="210" y="496" textAnchor="middle">
            30 CM
          </text>
          <path d="M356 128l40-26M350 128l6-6M396 102l-6-6" />
          <text className="bp-text" x="398" y="88" textAnchor="end">
            16 CM
          </text>
        </g>

        <text className="bp-text bp-text--small" x="22" y="462">
          1680 D SHELL
        </text>
        <text className="bp-text bp-text--small" x="398" y="462" textAnchor="end">
          04 MODES
        </text>
      </svg>
      <span className="pack-blueprint__caption">ELEVATION / 04 · 46 × 30 × 16 CM</span>
    </div>
  );
}
