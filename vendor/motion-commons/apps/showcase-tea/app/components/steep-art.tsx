/** Original SVG studies for the leaf, the water and the cup. */
const CURLS = [
  "M120 86c-12-16 12-22 0-40-9-13 6-22 0-34",
  "M150 92c-12-14 10-22 0-38-8-12 5-20 0-30",
  "M180 84c-11-15 11-21 0-38-8-12 5-20 0-30",
];

const SPECKLES = [
  [74, 58],
  [98, 112],
  [310, 88],
  [338, 168],
  [62, 210],
  [348, 236],
  [118, 268],
  [286, 54],
];

export function LeafArt() {
  const leaves = [
    { x: 150, y: 74, r: -34, tone: "ink" as const },
    { x: 268, y: 104, r: 28, tone: "ink" as const },
    { x: 156, y: 140, r: -22, tone: "amber" as const },
    { x: 272, y: 178, r: 26, tone: "green" as const },
    { x: 160, y: 222, r: -18, tone: "ink" as const },
  ];

  return (
    <div className="steep-art" aria-hidden="true">
      <svg viewBox="0 0 420 320" focusable="false">
        <path className="sa-dim" d="M56 40v240h308" />
        <path className="sa-dim" d="M56 40h18M56 280h18M364 280v-18" />
        <text className="sa-label" x="66" y="34">
          FIRST FLUSH / SORTED TWICE
        </text>
        <text className="sa-label" x="364" y="306" textAnchor="end">
          06 DAYS FROM GARDEN TO TIN
        </text>

        {SPECKLES.map(([x, y], i) => (
          <circle key={i} className="sa-speckle" cx={x} cy={y} r={i % 2 === 0 ? 2.2 : 1.4} />
        ))}

        <path className="sa-stem" d="M210 32c-14 66 12 124-4 190-8 34-4 58 4 78" />
        {leaves.map((leaf, index) => (
          <g key={index} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r})`}>
            <path
              className={
                leaf.tone === "green"
                  ? "sa-leaf sa-leaf--green"
                  : leaf.tone === "amber"
                    ? "sa-leaf sa-leaf--amber"
                    : "sa-leaf"
              }
              d="M0 0C34-28 96-24 128 0 96 26 34 28 0 0Z"
            />
            <path className="sa-vein" d="M2 0h120" />
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={i}
                className="sa-vein sa-vein--fine"
                d={`M${22 + i * 16} 0l-9 ${i % 2 === 0 ? -11 : 11}`}
              />
            ))}
          </g>
        ))}
        <g transform="translate(244 246) rotate(-12)">
          <path className="sa-leaf sa-leaf--green" d="M0 0C20-18 56-16 74 0 56 18 20 18 0 0Z" />
          <path className="sa-vein" d="M2 0h68" />
        </g>
        <text className="sa-label" x="30" y="160">
          12 LOTS
        </text>
      </svg>
      <span className="art__caption">PICKED BY HAND / SORTED TWICE</span>
    </div>
  );
}

export function WaterArt() {
  return (
    <div className="steep-art" aria-hidden="true">
      <svg viewBox="0 0 420 320" focusable="false">
        <path className="sa-dim" d="M58 286h304M58 278v16M362 278v16" />
        <text className="sa-label" x="210" y="310" textAnchor="middle">
          BOIL / REST FOUR MINUTES / POUR BY WEIGHT
        </text>

        {CURLS.map((d, i) => (
          <path
            className={i === 1 ? "sa-steam sa-steam--soft" : "sa-steam"}
            d={d}
            key={i}
            transform={`translate(${38 + i * 26} -6)`}
          />
        ))}
        <path
          className="sa-steam sa-steam--soft"
          d="M210 70c-8-12 8-18 0-30-6-10 4-16 0-24"
        />

        <path className="sa-line" d="M132 88h156l-12 172c-2 22-18 32-42 32h-48c-24 0-40-10-42-32Z" />
        <path className="sa-water" d="M137 176h144l-7 84c-2 18-16 26-38 26h-54c-22 0-36-8-38-26Z" />
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} className="sa-water-hatch" d={`M${144 + i * 15} 252l14-22`} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <circle key={i} className="sa-speckle" cx={152 + i * 22} cy={198 + (i % 2) * 10} r="2" />
        ))}
        <path className="sa-line" d="M126 88h168M160 88V62h100v26M286 112c34-16 52 8 44 34-6 20-24 28-46 24" />
        <path className="sa-line" d="M262 64V42h36v22" />

        <g transform="translate(350 96)">
          <rect className="sa-gauge" x="0" y="0" width="22" height="128" />
          <rect className="sa-gauge-fill" x="3" y="46" width="16" height="79" />
          {Array.from({ length: 7 }, (_, i) => (
            <path className="sa-gauge-tick" key={i} d={`M0 ${18 + i * 16}h${i % 2 === 0 ? 10 : 6}`} />
          ))}
          <text className="sa-label" x="11" y="-12" textAnchor="middle">
            80
          </text>
        </g>
      </svg>
      <span className="art__caption">BOILED / RESTED FOUR MINUTES</span>
    </div>
  );
}

export function CupArt() {
  return (
    <div className="steep-art" aria-hidden="true">
      <svg viewBox="0 0 420 320" focusable="false">
        <path className="sa-dim" d="M92 60h236M92 54v12M328 54v12" />
        <text className="sa-label" x="210" y="46" textAnchor="middle">
          LID OFF / WHOLE LOT POURED
        </text>

        {CURLS.map((d, i) => (
          <path
            className={i % 2 === 0 ? "sa-steam" : "sa-steam sa-steam--soft"}
            d={d}
            key={i}
            transform={`translate(${128 + i * 46} -22)`}
          />
        ))}
        <path className="sa-steam" d="M240 78c-10-14 10-20 0-34-7-11 5-18 0-26" />

        <path className="sa-line" d="M116 142h188c0 66-38 112-94 112s-94-46-94-112Z" />
        <path className="sa-tea" d="M124 142h172c-2 18-6 28-12 36H136c-6-8-10-18-12-36Z" />
        <ellipse className="sa-line" cx="210" cy="142" rx="94" ry="13" />
        <path className="sa-line" d="M304 160c40-8 54 42 4 56" />
        <path className="sa-saucer" d="M96 262c22 16 206 16 228 0-22-14-206-14-228 0Z" />
        <path className="sa-dim" d="M96 284h228M96 278v12M324 278v12" />
        <text className="sa-label" x="210" y="306" textAnchor="middle">
          03:00 / INCLUDING THE LEAF
        </text>
        <g transform="translate(184 130) rotate(-18)">
          <path className="sa-leaf sa-leaf--green" d="M0 0C12-9 32-8 42 0 32 9 12 9 0 0Z" />
          <path className="sa-vein" d="M2 0h38" />
        </g>
        <g transform="translate(228 148) rotate(22)">
          <path className="sa-leaf sa-leaf--amber" d="M0 0C10-8 26-7 34 0 26 8 10 8 0 0Z" />
          <path className="sa-vein" d="M2 0h30" />
        </g>
      </svg>
      <span className="art__caption">POUR EVERYTHING / 03:00</span>
    </div>
  );
}

/** A small engraved seal used in the hero and the closing band. */
export function SealArt() {
  return (
    <svg className="seal-art" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle className="sa-seal-ring" cx="60" cy="60" r="55" />
      <circle className="sa-seal-ring" cx="60" cy="60" r="47" />
      <path className="sa-seal-leaf" d="M60 84c-20-18-22-40-4-52 20 12 22 34 4 52Z" />
      <path className="sa-seal-vein" d="M60 80V36" />
      <path className="sa-seal-vein" d="m60 48 9-7M60 60l-9-7M60 70l9-7" />
      <text className="sa-seal-text" x="60" y="26" textAnchor="middle">
        12 LOTS
      </text>
      <text className="sa-seal-text" x="60" y="105" textAnchor="middle">
        EDINBURGH
      </text>
    </svg>
  );
}
