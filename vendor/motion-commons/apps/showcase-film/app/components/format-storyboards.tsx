/** One distinct storyboard frame per format — documentary / narrative / branded. */

type FormatArtProps = { art: "doc" | "narrative" | "branded" };

export function FormatStoryboard({ art }: FormatArtProps) {
  if (art === "doc") {
    return (
      <svg
        className="frame-art-svg"
        viewBox="0 0 480 190"
        role="img"
        aria-label="Documentary storyboard: interview subject beside a window, boom just out of frame"
      >
        <rect width="480" height="190" fill="#0a0a0a" />
        <rect
          x="6"
          y="6"
          width="468"
          height="178"
          fill="none"
          stroke="rgba(243,239,229,0.4)"
          strokeWidth="1"
        />

        {/* Tall window with four panes — observational light source */}
        <rect x="18" y="20" width="120" height="140" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <line x1="78" y1="20" x2="78" y2="160" stroke="#f3efe5" strokeWidth="1.5" />
        <line x1="18" y1="66" x2="138" y2="66" stroke="#f3efe5" strokeWidth="1.5" />
        <line x1="18" y1="112" x2="138" y2="112" stroke="rgba(243,239,229,0.55)" strokeWidth="1" />
        {/* Curtain edge */}
        <path
          d="M138 20 C148 40, 148 80, 138 100"
          fill="none"
          stroke="rgba(243,239,229,0.45)"
          strokeWidth="1.5"
        />

        {/* Soft key from window — open hatch, not a filled block */}
        <path
          d="M138 28 L210 160"
          stroke="rgba(226,58,43,0.55)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <path
          d="M138 28 L246 160"
          stroke="rgba(226,58,43,0.3)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Seated interview subject — three-quarter, facing window */}
        <circle cx="268" cy="62" r="18" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <path
          d="M248 82 C248 100, 244 118, 240 148"
          fill="none"
          stroke="#f3efe5"
          strokeWidth="2"
        />
        <path
          d="M288 82 C292 104, 296 122, 300 148"
          fill="none"
          stroke="#f3efe5"
          strokeWidth="2"
        />
        <path
          d="M240 148 H300 V168 H240 Z"
          fill="none"
          stroke="#f3efe5"
          strokeWidth="1.5"
        />
        {/* Hands folded */}
        <ellipse cx="270" cy="118" rx="16" ry="6" fill="none" stroke="#f3efe5" strokeWidth="1.5" />

        {/* Boom pole entering from top-right, mic above subject */}
        <line x1="320" y1="18" x2="400" y2="42" stroke="#e23a2b" strokeWidth="2.5" />
        <line x1="320" y1="18" x2="292" y2="48" stroke="#e23a2b" strokeWidth="2" />
        <rect
          x="280"
          y="44"
          width="22"
          height="10"
          rx="2"
          fill="none"
          stroke="#e23a2b"
          strokeWidth="1.75"
        />
        <circle cx="291" cy="49" r="2.5" fill="none" stroke="#e23a2b" strokeWidth="1.5" />

        {/* Continuity slate */}
        <rect
          x="368"
          y="118"
          width="90"
          height="48"
          fill="none"
          stroke="rgba(243,239,229,0.6)"
          strokeWidth="1.25"
        />
        <line x1="368" y1="134" x2="458" y2="134" stroke="rgba(243,239,229,0.4)" strokeWidth="1" />
        <text className="frame-art-svg__label" x="376" y="128">
          SC 04 · TK 01
        </text>
        <text className="frame-art-svg__label" x="376" y="148">
          INT. DAY
        </text>
        <text className="frame-art-svg__label" x="376" y="160">
          BOOM IN
        </text>

        <text className="frame-art-svg__label" x="18" y="182">
          DOC / OBSERVATION · WINDOW LIGHT
        </text>
      </svg>
    );
  }

  if (art === "narrative") {
    return (
      <svg
        className="frame-art-svg"
        viewBox="0 0 480 190"
        role="img"
        aria-label="Narrative storyboard: two figures in a 2.39:1 corridor frame with a practical lamp"
      >
        <rect width="480" height="190" fill="#0a0a0a" />

        {/* Hard 2.39:1 letterbox — unique to narrative */}
        <rect x="0" y="0" width="480" height="36" fill="#000" />
        <rect x="0" y="154" width="480" height="36" fill="#000" />
        <rect
          x="8"
          y="36"
          width="464"
          height="118"
          fill="none"
          stroke="#f3efe5"
          strokeWidth="1.5"
        />

        {/* Deep corridor vanishing point */}
        <path
          d="M40 154 L190 52 L290 52 L440 154"
          fill="none"
          stroke="rgba(243,239,229,0.55)"
          strokeWidth="1.5"
        />
        <line x1="190" y1="52" x2="190" y2="154" stroke="rgba(243,239,229,0.4)" strokeWidth="1.25" />
        <line x1="290" y1="52" x2="290" y2="154" stroke="rgba(243,239,229,0.4)" strokeWidth="1.25" />
        {/* Floor tiles */}
        <line x1="80" y1="120" x2="400" y2="120" stroke="rgba(243,239,229,0.22)" strokeWidth="1" />
        <line x1="110" y1="100" x2="370" y2="100" stroke="rgba(243,239,229,0.18)" strokeWidth="1" />
        <line x1="140" y1="80" x2="340" y2="80" stroke="rgba(243,239,229,0.14)" strokeWidth="1" />

        {/* Practical hanging lamp at vanishing point */}
        <line x1="240" y1="36" x2="240" y2="70" stroke="#f3efe5" strokeWidth="1.75" />
        <circle cx="240" cy="78" r="9" fill="none" stroke="#e23a2b" strokeWidth="2" />
        <circle cx="240" cy="78" r="14" fill="none" stroke="rgba(226,58,43,0.4)" strokeWidth="1" />
        {/* Light rays — line only */}
        <line x1="240" y1="92" x2="210" y2="130" stroke="rgba(226,58,43,0.35)" strokeWidth="1" />
        <line x1="240" y1="92" x2="270" y2="130" stroke="rgba(226,58,43,0.35)" strokeWidth="1" />

        {/* Figure A — left, mid-shot, facing right */}
        <circle cx="130" cy="98" r="12" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <path d="M118 112 V154 H142 V112 Z" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <line x1="142" y1="122" x2="168" y2="118" stroke="#f3efe5" strokeWidth="1.5" />

        {/* Figure B — right, turned toward A */}
        <circle cx="340" cy="94" r="12" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <path d="M328 108 V154 H352 V108 Z" fill="none" stroke="#f3efe5" strokeWidth="2" />
        <line x1="328" y1="118" x2="300" y2="114" stroke="#f3efe5" strokeWidth="1.5" />

        {/* Eyeline mark between them */}
        <line
          x1="150"
          y1="98"
          x2="320"
          y2="94"
          stroke="rgba(226,58,43,0.5)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        <text className="frame-art-svg__label" x="16" y="24">
          NARRATIVE / 35MM · 2.39:1
        </text>
        <text className="frame-art-svg__label" x="360" y="172">
          HOLD ON LOOK
        </text>
        <text className="frame-art-svg__label" x="16" y="172">
          CORRIDOR · PRACTICAL
        </text>
      </svg>
    );
  }

  return (
    <svg
      className="frame-art-svg"
      viewBox="0 0 480 190"
      role="img"
      aria-label="Branded storyboard: product on a table with a 24-frame timing strip"
    >
      <rect width="480" height="190" fill="#0a0a0a" />
      <rect
        x="6"
        y="6"
        width="468"
        height="178"
        fill="none"
        stroke="rgba(243,239,229,0.4)"
        strokeWidth="1"
      />

      {/* Overhead table-top camera mark */}
      <circle cx="240" cy="28" r="8" fill="none" stroke="#e23a2b" strokeWidth="1.75" />
      <line x1="240" y1="36" x2="240" y2="52" stroke="#e23a2b" strokeWidth="1.5" />
      <text className="frame-art-svg__label" x="252" y="32">
        CAM TOP
      </text>

      {/* Table plane — perspective diamond */}
      <path
        d="M60 130 L200 100 L420 130 L240 158 Z"
        fill="none"
        stroke="#f3efe5"
        strokeWidth="2"
      />
      <path
        d="M200 100 L240 158"
        stroke="rgba(243,239,229,0.3)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Product bottle — tall cylinder with neck, line only */}
      <path
        d="M214 58 H266 V118 Q240 128 214 118 Z"
        fill="none"
        stroke="#f3efe5"
        strokeWidth="2"
      />
      <ellipse cx="240" cy="58" rx="26" ry="6" fill="none" stroke="#f3efe5" strokeWidth="1.75" />
      <ellipse cx="240" cy="118" rx="26" ry="6" fill="none" stroke="#f3efe5" strokeWidth="1.5" />
      {/* Neck + cap */}
      <rect x="230" y="42" width="20" height="16" fill="none" stroke="#f3efe5" strokeWidth="1.5" />
      <rect x="226" y="34" width="28" height="10" rx="2" fill="none" stroke="#e23a2b" strokeWidth="1.75" />
      {/* Label panel on bottle */}
      <rect
        x="222"
        y="72"
        width="36"
        height="28"
        fill="none"
        stroke="rgba(243,239,229,0.7)"
        strokeWidth="1.25"
      />
      <text className="frame-art-svg__label" x="228" y="90">
        24
      </text>

      {/* Soft key from right — angle marks, not a filled wedge */}
      <path d="M360 48 L300 90" stroke="rgba(226,58,43,0.7)" strokeWidth="1.75" />
      <path d="M360 48 L320 100" stroke="rgba(226,58,43,0.35)" strokeWidth="1" />
      <circle cx="360" cy="48" r="5" fill="none" stroke="#e23a2b" strokeWidth="1.5" />
      <text className="frame-art-svg__label" x="368" y="52">
        KEY
      </text>

      {/* 24-frame timing strip — unique branded device */}
      <line x1="40" y1="172" x2="440" y2="172" stroke="rgba(243,239,229,0.45)" strokeWidth="1" />
      {Array.from({ length: 24 }, (_, i) => (
        <line
          key={i}
          x1={40 + i * (400 / 23)}
          y1={i % 6 === 0 ? 158 : 166}
          x2={40 + i * (400 / 23)}
          y2={172}
          stroke={i % 6 === 0 ? "#e23a2b" : "rgba(243,239,229,0.55)"}
          strokeWidth="1.5"
        />
      ))}
      <text className="frame-art-svg__label" x="40" y="184">
        BRANDED / 24 FPS · HOLD 18F
      </text>
      <text className="frame-art-svg__label" x="340" y="184">
        TABLE TOP
      </text>
    </svg>
  );
}
