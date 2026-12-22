import { Reveal } from "@motion-commons/motion";

type CareKind = "light" | "water" | "soil" | "repot";

const cards: { number: string; title: string; copy: string; kind: CareKind; note: string }[] = [
  {
    number: "01",
    title: "Light",
    copy: "Bright, indirect, a hand-width back from the glass. Turn the pot a quarter each Sunday.",
    kind: "light",
    note: "15 CM BACK",
  },
  {
    number: "02",
    title: "Water",
    copy: "Finger to the second knuckle. Weekly in summer, every ten days in winter, never on a schedule.",
    kind: "water",
    note: "2ND KNUCKLE",
  },
  {
    number: "03",
    title: "Soil",
    copy: "Free-draining mix with a third perlite. The saucer is emptied twenty minutes after watering.",
    kind: "soil",
    note: "1 / 3 PERLITE",
  },
  {
    number: "04",
    title: "Repot",
    copy: "Every spring, one pot size up. Roots circling the drain hole are the signal, not the calendar.",
    kind: "repot",
    note: "+1 POT SIZE",
  },
];

function CareIcon({ kind }: { kind: CareKind }) {
  return (
    <svg className="care__icon" viewBox="0 0 140 96" aria-hidden="true" focusable="false">
      <rect className="care__frame" x="1" y="1" width="138" height="94" />
      {kind === "light" && (
        <>
          <rect className="care__shape" x="26" y="12" width="64" height="62" />
          <path className="care__shape" d="M58 12 V74 M26 43 H90" />
          <path className="care__accent" d="M104 18 A22 22 0 0 1 104 62" fill="none" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path className="care__hair" key={i} d={`M110 ${24 + i * 9} H124`} />
          ))}
          <path className="care__hair" d="M58 84 H118 M58 80 V88 M118 80 V88" />
        </>
      )}
      {kind === "water" && (
        <>
          <path className="care__shape" d="M26 34 H70 L80 46 V70 H26 Z" />
          <path className="care__accent" d="M70 40 L96 28 L100 34 L80 52" fill="none" />
          <path className="care__shape" d="M26 34 V28 H58 V34" />
          {[0, 1, 2].map((i) => (
            <path className="care__accent-fill" key={i} d={`M${90 + i * 7} ${46 + i * 6} l3 6 -3 5 -3 -5 Z`} />
          ))}
          <path className="care__hair" d="M16 78 H124 M22 74 V82 M118 74 V82" />
          <path className="care__hair" d="M32 68 H74" />
        </>
      )}
      {kind === "soil" && (
        <>
          <rect className="care__shape" x="24" y="20" width="92" height="52" />
          {[0, 1, 2].map((i) => (
            <path className="care__hair" key={i} d={`M24 ${37 + i * 12} H116`} />
          ))}
          {Array.from({ length: 28 }, (_, i) => (
            <circle
              className="care__dot"
              key={i}
              cx={30 + (i % 7) * 13}
              cy={28 + Math.floor(i / 7) * 18}
              r="1.6"
            />
          ))}
          <path className="care__accent" d="M24 56 H116" />
          <path className="care__hair" d="M24 84 H116 M24 80 V88 M116 80 V88" />
        </>
      )}
      {kind === "repot" && (
        <>
          <path className="care__shape" d="M16 36 H56 L50 74 H22 Z" />
          <path className="care__shape" d="M84 26 H128 L121 74 H91 Z" />
          <path className="care__shape" d="M12 32 H60 M80 22 H132" />
          <path className="care__hair" d="M36 36 Q30 50 38 68 M36 36 Q45 52 38 68" fill="none" />
          <path className="care__accent" d="M104 26 Q96 44 104 70 M104 26 Q114 46 104 70" fill="none" />
          <path className="care__hair" d="M60 84 H128 M60 80 V88 M128 80 V88" />
        </>
      )}
    </svg>
  );
}

export function CareCards() {
  return (
    <section className="care" id="care">
      <div className="care__head">
        <span className="eyebrow">05 / The care card</span>
        <Reveal as="h2" variant="up">
          Four lines you keep.
        </Reveal>
      </div>
      <div className="care__grid">
        {cards.map(({ number, title, copy, kind, note }, index) => (
          <Reveal as="article" className="care__card" variant="up" delay={index * 80} key={number}>
            <span className="care__index">{number} / 04</span>
            <CareIcon kind={kind} />
            <h3>{title}</h3>
            <p>{copy}</p>
            <span className="care__note">{note}</span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
