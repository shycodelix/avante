/** A drawn run-out detail that closes the sleeve section before the catalogue. */
export function MatrixBand() {
  return (
    <section className="matrix" aria-label="Run-out groove and matrix detail">
      <div className="shell matrix__inner">
        <div className="matrix__copy">
          <span className="eyebrow">05 / The run-out</span>
          <h2>Every matrix is retired.</h2>
          <p>
            The last inch of each side carries a hand-stamped matrix and the
            plant code. When a run of 500 is gone, the stamp is never cut
            again. Eighteen sides, eighteen matrices.
          </p>
        </div>
        <svg
          className="matrix__svg"
          viewBox="0 0 520 260"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Run-out groove detail: concentric grooves, a hand-stamped matrix and a spindle hole"
        >
          <g fill="none" stroke="var(--paper)" strokeOpacity="0.3">
            {Array.from({ length: 9 }, (_, i) => (
              <circle key={`groove-${i}`} cx="150" cy="130" r={38 + i * 13} strokeWidth="0.9" />
            ))}
          </g>
          <path d="M150 130 L470 44" fill="none" stroke="var(--accent)" strokeWidth="1.4" />
          <circle cx="150" cy="130" r="9" fill="var(--paper)" />
          <circle cx="150" cy="130" r="3" fill="var(--canvas)" />
          <g stroke="var(--paper)" strokeWidth="1" fill="none">
            <path d="M470 58 h26 M483 45 v26" />
            <line x1="300" y1="84" x2="446" y2="84" strokeOpacity="0.6" />
            <line x1="300" y1="118" x2="446" y2="118" strokeOpacity="0.6" />
            <line x1="300" y1="152" x2="446" y2="152" strokeOpacity="0.6" />
          </g>
          <text x="300" y="78" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="2" fill="var(--accent)">
            SA—018 / A
          </text>
          <text x="300" y="112" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="2" fill="var(--paper)">
            LAKESHORE / CHICAGO
          </text>
          <text x="300" y="146" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="2" fill="var(--paper)" fillOpacity="0.7">
            500 / NO REPRESS
          </text>
          <g stroke="var(--accent)" strokeWidth="1.2" fill="none">
            <line x1="40" y1="236" x2="480" y2="236" />
            <line x1="40" y1="231" x2="40" y2="241" />
            <line x1="480" y1="231" x2="480" y2="241" />
          </g>
          <text x="40" y="228" fontSize="9" fontFamily="var(--font-mono)" letterSpacing="2" fill="var(--paper)" fillOpacity="0.6">
            RUN-OUT / 1.2 M detail
          </text>
        </svg>
      </div>
    </section>
  );
}
