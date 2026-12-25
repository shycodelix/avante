/** Rigid mailer, sticker sheet and numbered card — drawn from scratch in SVG. */
export function MailerArt() {
  return (
    <div className="mailer-art" aria-hidden="true">
      <svg viewBox="0 0 520 340" focusable="false">
        <g className="ma-rule">
          <path d="M18 18h22M18 18v22M502 18h-22M502 18v22M18 322h22M18 322v-22M502 322h-22M502 322v-22" />
          <path d="M34 300h452M34 40h452" strokeDasharray="2 8" />
        </g>

        <g transform="rotate(-4 260 170)">
          <rect className="ma-mailer" x="64" y="46" width="392" height="244" rx="3" />
          <path className="ma-line" d="M64 76h392M64 260h392" />
          <path className="ma-dash" d="M82 96v150M438 96v150" />

          <g className="ma-sheet">
            <rect x="112" y="96" width="216" height="150" rx="2" />
            <path className="ma-dash" d="M120 104h200v134H120Z" />
            {Array.from({ length: 10 }, (_, i) => (
              <g key={i} transform={`translate(${134 + (i % 5) * 40} ${116 + Math.floor(i / 5) * 62})`}>
                <circle className="ma-sticker" cx="14" cy="20" r="15" />
                {i % 3 === 0 && <path className="ma-detail" d="M6 20q8-12 16 0M4 12l-4-6M24 12l4-6" />}
                {i % 3 === 1 && <path className="ma-detail" d="M8 16h3M17 16h3M9 25q5 4 10 0" />}
                {i % 3 === 2 && <path className="ma-detail" d="M6 22q8-10 16 0M14 10v6" />}
              </g>
            ))}
          </g>

          <g className="ma-card">
            <rect x="348" y="104" width="82" height="132" />
            <path className="ma-line" d="M348 128h82M348 210h82" />
            <text className="ma-num" x="389" y="160" textAnchor="middle">
              011
            </text>
            <text className="ma-small" x="389" y="188" textAnchor="middle">
              OF 500
            </text>
            <text className="ma-small" x="389" y="226" textAnchor="middle">
              LEEDS
            </text>
          </g>
        </g>

        <g className="ma-rule">
          <path d="M64 316h392M64 310v12M456 310v12" />
          <text className="ma-small" x="260" y="334" textAnchor="middle">
            105 × 148 MM / DIE-CUT EDGE
          </text>
        </g>
      </svg>
      <span className="mailer-art__caption">PACKED FLAT / ONE CARD PER ENVELOPE</span>
    </div>
  );
}
