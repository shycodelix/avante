/** Section drawings for the three compartments — fine blueprint line art, no flat fills. */
export function BayDiagram({ kind }: { kind: number }) {
  return (
    <div className="bay-diagram" aria-hidden="true">
      {kind === 0 && (
        /* Main bay — clamshell exploded: organiser left, suspended sleeve right */
        <svg viewBox="0 0 320 156" focusable="false">
          <path className="bd-dash" d="M8 18h304M8 112h304" />
          <path className="bd-line" d="M24 24h272v80H24Z" />
          <path className="bd-dash" d="M160 24v80" />

          <path className="bd-line" d="M36 34h108v60H36Z" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              className="bd-line"
              d={`M44 ${42 + i * 8.5}h92`}
              strokeWidth="1.2"
            />
          ))}
          <path className="bd-accent-line" d="M44 42v48M90 42v48" />
          <rect className="bd-label-bg" x="28" y="6" width="124" height="14" />
          <text className="bd-text" x="90" y="17" textAnchor="middle">
            ORGANISER / 6 SLOTS
          </text>

          <path className="bd-line" d="M176 38h108v52H176Z" />
          <path className="bd-line" d="M184 46h92v30H184Z" />
          {Array.from({ length: 8 }, (_, i) => (
            <path className="bd-hatch" key={i} d={`M${190 + i * 10} 72l8-22`} />
          ))}
          <path className="bd-accent-line" d="M186 38v-8M274 38v-8M186 30h88" />
          <path className="bd-accent-line" d="M176 98h108M176 92v12M284 92v12" />
          <rect className="bd-label-bg" x="172" y="6" width="116" height="14" />
          <text className="bd-text bd-text--accent" x="230" y="17" textAnchor="middle">
            LAPTOP SLEEVE
          </text>
          <rect className="bd-label-bg" x="182" y="80" width="96" height="12" />
          <text className="bd-text" x="230" y="90" textAnchor="middle">
            18 MM CLEAR
          </text>

          <path className="bd-dim" d="M24 122h272M24 116v12M296 116v12" />
          <text className="bd-text" x="160" y="144" textAnchor="middle">
            MAIN / 16 L / SLEEVE + ORGANISER
          </text>
        </svg>
      )}

      {kind === 1 && (
        /* Laptop bay — full-bleed 1:1 scale strip (distinct composition) */
        <svg className="bay-diagram--strip" viewBox="0 0 320 156" focusable="false">
          <path className="bd-dash" d="M4 62h312" />
          <path className="bd-line" d="M16 30h288v62H16Z" />
          <path className="bd-line" d="M28 40h264v34H28Z" />
          {Array.from({ length: 14 }, (_, i) => (
            <path className="bd-hatch" key={i} d={`M${36 + i * 18} 70l12-24`} />
          ))}
          <path className="bd-accent-line" d="M28 40h264" />
          <path className="bd-accent-line" d="M28 74h264" />
          <path className="bd-accent-line" d="M16 100h288M16 94v12M304 94v12" />
          <path className="bd-dim" d="M8 30v62M4 30h8M4 92h8" />
          <rect className="bd-label-bg" x="36" y="6" width="248" height="14" />
          <text className="bd-text bd-text--accent" x="160" y="17" textAnchor="middle">
            1:1 SLEEVE STRIP · 16-INCH · DUAL ZIP
          </text>
          <rect className="bd-label-bg" x="36" y="122" width="248" height="14" />
          <text className="bd-text" x="160" y="133" textAnchor="middle">
            18 MM SUSPENSION / LAPTOP NEVER TOUCHES BASE
          </text>
        </svg>
      )}

      {kind === 2 && (
        /* Pocket — tool board with key loop, coin sleeve, pen slots */
        <svg viewBox="0 0 320 156" focusable="false">
          <path className="bd-dash" d="M8 18h304M8 118h304" />
          <path className="bd-line" d="M40 26h240v68H40Z" />
          <path className="bd-dash" d="M40 38h240" />

          {Array.from({ length: 6 }, (_, i) => (
            <g key={i}>
              <path className="bd-line" d={`M${56 + i * 36} 46v40`} />
              <path className="bd-line" d={`M${64 + i * 36} 50v32`} />
            </g>
          ))}

          <circle className="bd-accent-line" cx="74" cy="64" r="10" />
          <path className="bd-accent-line" d="M74 74v14" />
          <rect className="bd-label-bg" x="58" y="122" width="32" height="14" />
          <text className="bd-text" x="74" y="133" textAnchor="middle">
            KEY
          </text>

          <circle className="bd-line" cx="160" cy="64" r="12" />
          <circle className="bd-accent-line" cx="160" cy="64" r="7" />
          <rect className="bd-label-bg" x="140" y="122" width="40" height="14" />
          <text className="bd-text" x="160" y="133" textAnchor="middle">
            COIN
          </text>

          <path className="bd-accent-line" d="M230 50h10v32h-10Z" />
          <path className="bd-accent-line" d="M230 50h10l-5-8Z" />
          <rect className="bd-label-bg" x="220" y="122" width="30" height="14" />
          <text className="bd-text" x="235" y="133" textAnchor="middle">
            PEN
          </text>

          <rect className="bd-label-bg" x="40" y="6" width="240" height="14" />
          <text className="bd-text" x="160" y="17" textAnchor="middle">
            POCKET / 2 L / TOOL BOARD
          </text>
        </svg>
      )}
    </div>
  );
}
