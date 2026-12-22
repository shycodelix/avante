"use client";

import { ImageReveal } from "@motion-commons/motion";

const plates = [
  {
    index: "02",
    label: "THE POURER",
    title: "A lip that cuts clean.",
    copy:
      "Thrown in one piece with a narrow neck and a pulled spout. The ash glaze stops short of the foot, so the clay stays visible where the hand held it.",
    meta: ["FORM 02", "ASH GLAZE", "Ø 110 MM"],
    art: "pourer" as const,
  },
  {
    index: "05",
    label: "THE BOWL",
    title: "Weight in the base.",
    copy:
      "A wide bowl with a deliberately heavy base. The wall thins as it rises, then turns at the rim; iron in the slip darkens wherever the glaze pools.",
    meta: ["FORM 05", "IRON SLIP", "Ø 180 MM"],
    art: "bowl" as const,
  },
  {
    index: "09",
    label: "THE CUP",
    title: "The last form, kept.",
    copy:
      "The ninth form is the one we keep coming back to. Straight wall, thin lip, a foot you can feel. Made in batches of about forty and numbered underneath.",
    meta: ["FORM 09", "SLIP GLAZE", "Ø 90 MM"],
    art: "cup" as const,
  },
];

/** Potter's profile: pourer with spout, glaze stop, and dimension callouts. */
function PourerSpec() {
  return (
    <svg className="spec-draw" viewBox="0 0 280 320" aria-hidden="true">
      <g className="spec-draw__grid">
        <line x1="40" y1="20" x2="40" y2="300" />
        <line x1="20" y1="280" x2="260" y2="280" />
      </g>
      {/* outer profile */}
      <path
        className="spec-draw__profile"
        d="M118 48
           C128 48, 148 52, 152 68
           L156 110
           C160 128, 168 148, 172 170
           C178 198, 176 230, 168 248
           L160 268
           L120 268
           L112 248
           C104 230, 102 198, 108 170
           C112 148, 120 128, 124 110
           L128 68
           C132 52, 108 48, 118 48 Z"
      />
      {/* inner wall / glaze pool */}
      <path
        className="spec-draw__glaze"
        d="M130 78 L134 118 C138 140, 146 162, 150 188
           C154 210, 152 232, 148 248
           L132 248
           C128 232, 126 210, 130 188
           C134 162, 126 140, 130 118 Z"
      />
      {/* spout */}
      <path className="spec-draw__rim" d="M152 62 L178 48 L174 72 L156 78 Z" />
      {/* foot ring */}
      <ellipse className="spec-draw__foot" cx="140" cy="268" rx="28" ry="6" />
      <line className="spec-draw__glaze-stop" x1="112" y1="232" x2="168" y2="232" />
      <text className="spec-draw__label" x="174" y="236">
        GLAZE STOP
      </text>
      {/* dimensions */}
      <line className="spec-draw__dim" x1="188" y1="48" x2="188" y2="268" />
      <line className="spec-draw__dim" x1="182" y1="48" x2="194" y2="48" />
      <line className="spec-draw__dim" x1="182" y1="268" x2="194" y2="268" />
      <text className="spec-draw__label" x="200" y="164" transform="rotate(90 200 164)">
        H 210
      </text>
      <line className="spec-draw__dim" x1="112" y1="292" x2="168" y2="292" />
      <text className="spec-draw__label" x="140" y="308" textAnchor="middle">
        Ø 110
      </text>
      <text className="spec-draw__stamp" x="24" y="36">
        FORM 02 · PROFILE
      </text>
    </svg>
  );
}

/** Wide bowl in section with wall thickness and rim turn. */
function BowlSpec() {
  return (
    <svg className="spec-draw" viewBox="0 0 280 320" aria-hidden="true">
      <g className="spec-draw__grid">
        <line x1="40" y1="20" x2="40" y2="300" />
        <line x1="20" y1="280" x2="260" y2="280" />
      </g>
      <path
        className="spec-draw__profile"
        d="M48 92
           C70 78, 110 70, 140 70
           C170 70, 210 78, 232 92
           L224 108
           C204 96, 174 90, 140 90
           C106 90, 76 96, 56 108 Z"
      />
      <path
        className="spec-draw__profile"
        d="M56 108
           C72 150, 84 190, 96 230
           L112 250
           L168 250
           L184 230
           C196 190, 208 150, 224 108
           L216 118
           C200 156, 190 192, 178 226
           L168 240
           L112 240
           L102 226
           C90 192, 80 156, 64 118 Z"
      />
      <path
        className="spec-draw__glaze"
        d="M72 120 C90 160, 100 200, 110 228 L170 228 C180 200, 190 160, 208 120
           C190 110, 160 104, 140 104 C120 104, 90 110, 72 120 Z"
      />
      <ellipse className="spec-draw__foot" cx="140" cy="250" rx="36" ry="7" />
      <line className="spec-draw__dim" x1="48" y1="70" x2="232" y2="70" />
      <line className="spec-draw__dim" x1="48" y1="64" x2="48" y2="76" />
      <line className="spec-draw__dim" x1="232" y1="64" x2="232" y2="76" />
      <text className="spec-draw__label" x="140" y="58" textAnchor="middle">
        Ø 180
      </text>
      <line className="spec-draw__dim" x1="248" y1="92" x2="248" y2="250" />
      <text className="spec-draw__label" x="258" y="178" transform="rotate(90 258 178)">
        H 95
      </text>
      <text className="spec-draw__label" x="140" y="272" textAnchor="middle">
        HEAVY FOOT
      </text>
      <text className="spec-draw__stamp" x="24" y="36">
        FORM 05 · SECTION
      </text>
    </svg>
  );
}

/** Straight-wall cup with thin lip and numbered foot. */
function CupSpec() {
  return (
    <svg className="spec-draw" viewBox="0 0 280 320" aria-hidden="true">
      <g className="spec-draw__grid">
        <line x1="40" y1="20" x2="40" y2="300" />
        <line x1="20" y1="280" x2="260" y2="280" />
      </g>
      <path
        className="spec-draw__profile"
        d="M100 56 H180
           L186 68 V210
           C186 228, 178 242, 164 248
           H116
           C102 242, 94 228, 94 210
           V68 Z"
      />
      <path
        className="spec-draw__glaze"
        d="M110 78 H170 V200
           C170 214, 164 224, 154 228
           H126
           C116 224, 110 214, 110 200 Z"
      />
      {/* thin lip */}
      <ellipse className="spec-draw__rim" cx="140" cy="56" rx="44" ry="7" />
      <ellipse className="spec-draw__rim spec-draw__rim--inner" cx="140" cy="56" rx="36" ry="4" />
      {/* foot */}
      <rect className="spec-draw__foot-block" x="118" y="248" width="44" height="12" />
      <text className="spec-draw__stamp" x="140" y="258" textAnchor="middle">
        09
      </text>
      <line className="spec-draw__dim" x1="94" y1="56" x2="186" y2="56" />
      <text className="spec-draw__label" x="140" y="48" textAnchor="middle">
        Ø 90
      </text>
      <line className="spec-draw__dim" x1="206" y1="56" x2="206" y2="260" />
      <line className="spec-draw__dim" x1="200" y1="56" x2="212" y2="56" />
      <line className="spec-draw__dim" x1="200" y1="260" x2="212" y2="260" />
      <text className="spec-draw__label" x="218" y="164" transform="rotate(90 218 164)">
        H 118
      </text>
      <text className="spec-draw__label" x="140" y="288" textAnchor="middle">
        THIN LIP · NUMBERED FOOT
      </text>
      <text className="spec-draw__stamp" x="24" y="36">
        FORM 09 · PROFILE
      </text>
    </svg>
  );
}

const artMap = {
  pourer: PourerSpec,
  bowl: BowlSpec,
  cup: CupSpec,
};

/** Three vessel plates drawn as potter's spec sheets inside ImageReveal. */
export function VesselPlates() {
  return (
    <div className="plates">
      {plates.map((plate, index) => {
        const direction: "up" | "right" = index === 1 ? "right" : "up";
        const Art = artMap[plate.art];

        return (
          <article className="plate" key={plate.index}>
            <ImageReveal
              className="plate__reveal"
              direction={direction}
              duration={900}
              delay={index * 90}
            >
              <div className={`plate__card plate__card--${plate.art}`}>
                <div className="plate__top">
                  <span>
                    {plate.index} / {plate.label}
                  </span>
                  <span>CLAY / 09</span>
                </div>

                <div className="plate__art" aria-hidden="true">
                  <Art />
                </div>

                <div className="plate__meta">
                  {plate.meta.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            </ImageReveal>

            <h3 className="plate__title">{plate.title}</h3>
            <p className="plate__copy">{plate.copy}</p>
          </article>
        );
      })}
    </div>
  );
}
