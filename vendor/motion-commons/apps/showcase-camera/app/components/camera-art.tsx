/**
 * Original vector drawings for LENS / 35. Magnesium body, prism, lens mount,
 * eight-leaf iris and measurement marks are drawn from scratch with SVG.
 * No external images or borrowed artwork.
 */

const RIBS = [0, 1, 2, 3, 4, 5, 6];
const DIAL_TICKS = Array.from({ length: 16 }, (_, index) => index * 22.5);
const FOCUS_TICKS = Array.from({ length: 32 }, (_, index) => index * 11.25);

export function CameraBody() {
  return (
    <svg
      className="cam"
      viewBox="0 0 640 480"
      role="img"
      aria-label="LENS 35 rangefinder body with prism, dial, grip, mount and lens"
    >
      <g className="cam__measure" aria-hidden="true">
        <line x1="80" y1="448" x2="550" y2="448" />
        <line x1="80" y1="440" x2="80" y2="456" />
        <line x1="550" y1="440" x2="550" y2="456" />
        <line x1="345" y1="442" x2="345" y2="454" />
      </g>
      <text className="cam__dimension" x="315" y="442" textAnchor="middle">
        138 MM / 620 G
      </text>

      <rect className="cam__shell" x="80" y="140" width="470" height="270" rx="16" />
      <rect className="cam__top" x="110" y="104" width="380" height="56" rx="6" />
      <rect className="cam__lug" x="72" y="152" width="20" height="34" rx="4" />
      <rect className="cam__lug" x="538" y="152" width="20" height="34" rx="4" />
      <rect className="cam__hotshoe" x="268" y="44" width="84" height="20" rx="3" />
      <polygon className="cam__prism" points="244,104 332,104 352,52 224,52" />

      <path className="cam__grip" d="M80 196 H152 V410 H100 Q80 410 80 390 Z" />
      {RIBS.map((rib) => (
        <line className="cam__rib" key={rib} x1="98" y1={230 + rib * 23} x2="140" y2={230 + rib * 23} />
      ))}

      <g className="cam__dial" transform="translate(522 134)">
        <circle r="34" />
        <circle r="24" className="cam__dial-inner" />
        {DIAL_TICKS.map((angle) => {
          const r = (angle * Math.PI) / 180;
          return (
            <line
              key={angle}
              x1={Math.cos(r) * 27}
              y1={Math.sin(r) * 27}
              x2={Math.cos(r) * 34}
              y2={Math.sin(r) * 34}
            />
          );
        })}
        <line className="cam__dial-pointer" x1="0" y1="-8" x2="0" y2="-30" />
      </g>
      <circle className="cam__button" cx="452" cy="132" r="13" />
      <rect className="cam__eyepiece" x="550" y="176" width="42" height="38" rx="3" />

      <circle className="cam__mount" cx="345" cy="286" r="94" />
      <g className="cam__barrel" transform="translate(345 286)">
        <circle r="82" />
        <circle className="cam__ring" r="70" />
        <circle className="cam__ring" r="56" />
        {FOCUS_TICKS.map((angle) => {
          const r = (angle * Math.PI) / 180;
          return (
            <line
              key={angle}
              className={angle % 90 === 0 ? "cam__focus-tick cam__focus-tick--major" : "cam__focus-tick"}
              x1={Math.cos(r) * 74}
              y1={Math.sin(r) * 74}
              x2={Math.cos(r) * 82}
              y2={Math.sin(r) * 82}
            />
          );
        })}
        <circle className="cam__glass-one" r="44" />
        <circle className="cam__glass-two" r="27" />
        <circle className="cam__glass-three" r="10" />
      </g>

      <text className="cam__stamp" x="164" y="174">
        LENS / 35
      </text>
      <text className="cam__serial" x="164" y="396">
        NO. 035 — 24 MP
      </text>
    </svg>
  );
}

/** One blade of the eight-leaf iris, drawn as a straight-edged wedge. */
function bladePoints(index: number, inner: number, twist: number): string {
  const first = index * 45 + twist;
  const second = first + 56;
  const point = (radius: number, degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return `${(220 + radius * Math.cos(radians)).toFixed(2)},${(
      220 +
      radius * Math.sin(radians)
    ).toFixed(2)}`;
  };
  return [
    point(inner, first),
    point(inner, second),
    point(208, second),
    point(208, first),
  ].join(" ");
}

export function IrisArt({
  opening,
  twist,
}: {
  /** Aperture radius in SVG units: 172 at f/1.4, 24 at f/16. */
  opening: number;
  twist: number;
}) {
  return (
    <svg
      className="iris"
      viewBox="0 0 440 440"
      role="img"
      aria-label="Eight-blade iris closing as the aperture stops down"
    >
      <g className="iris__ticks" aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => (
          <line
            key={index}
            x1="220"
            y1="-4"
            x2="220"
            y2="8"
            transform={`rotate(${index * 15} 220 220)`}
          />
        ))}
      </g>
      <circle className="iris__ring" cx="220" cy="220" r="206" />
      <circle className="iris__rim" cx="220" cy="220" r="198" />
      <circle className="iris__well" cx="220" cy="220" r="190" />
      <line className="iris__reticle" x1="30" y1="220" x2="410" y2="220" />
      <line className="iris__reticle" x1="220" y1="30" x2="220" y2="410" />
      {Array.from({ length: 8 }, (_, blade) => (
        <polygon
          key={blade}
          className={blade % 2 === 0 ? "iris__blade iris__blade--light" : "iris__blade iris__blade--dark"}
          points={bladePoints(blade, opening, twist)}
        />
      ))}
      <circle className="iris__center" cx="220" cy="220" r="6" />
    </svg>
  );
}
