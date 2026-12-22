import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";

/** The floor as a working plan: eight bays, a clockwise route, doors and scale. */
function FloorPlan() {
  const bays = [
    { x: 24, y: 44, no: "01", gear: "sled" },
    { x: 172, y: 44, no: "02", gear: "bar" },
    { x: 24, y: 116, no: "03", gear: "bell" },
    { x: 172, y: 116, no: "04", gear: "row" },
    { x: 24, y: 188, no: "05", gear: "rim" },
    { x: 172, y: 188, no: "06", gear: "box" },
    { x: 24, y: 260, no: "07", gear: "carry" },
    { x: 172, y: 260, no: "08", gear: "finish" },
  ];
  const route = "M96 76 H220 V148 H96 V220 H220 V292";

  return (
    <svg className="floor-svg" viewBox="0 0 320 340" role="img" aria-label="Floor plan with eight numbered bays and a clockwise route">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="12" y="24" width="296" height="292" strokeWidth="2" />
        {bays.map((bay) => (
          <g key={bay.no}>
            <rect x={bay.x} y={bay.y} width="124" height="64" className="soft" />
            <path d={`M${bay.x + 48} ${bay.y + 64}a10 10 0 0 0 20 0`} className="soft" />
            <circle cx={bay.x + 18} cy={bay.y + 18} r="7" />
            <path d={`M${bay.x + 15} ${bay.y + 18}h6M${bay.x + 18} ${bay.y + 15}v6`} className="soft" />
          </g>
        ))}
        <path d={route} className="hot-line" strokeWidth="2" strokeLinejoin="round" />
        <path d="M220 292l-8-5v10z" className="hot-fill" stroke="none" />
        <path d="M296 24v24M290 32l6-8 6 8" />
        <path d="M12 328h296M12 322v12M308 322v12" />
        <path d="M12 316h296" className="faint" strokeDasharray="3 5" />
      </g>
      <g fill="currentColor" fontFamily="var(--font-mono), monospace" fontSize="11" letterSpacing="0.6">
        <text x="12" y="16">PLAN / 8 BAYS / ONE PASS</text>
        <text x="308" y="16" textAnchor="end">1:100</text>
        {bays.map((bay) => (
          <text key={bay.no} x={bay.x + 36} y={bay.y + 24}>{bay.no}</text>
        ))}
        <text x="296" y="20" textAnchor="middle">N</text>
        <text x="12" y="338">0</text>
        <text x="308" y="338" textAnchor="end">20 M</text>
      </g>
    </svg>
  );
}

/** Six coaches, drawn as badges on a shift chart rather than initials in boxes. */
function CrewChart() {
  const coaches = [
    { initials: "MO", role: "FLOOR", shift: 0 },
    { initials: "JR", role: "FLOOR", shift: 1 },
    { initials: "TB", role: "SLED", shift: 2 },
    { initials: "LF", role: "BAR", shift: 3 },
    { initials: "AM", role: "KETTLE", shift: 4 },
    { initials: "DP", role: "ROW", shift: 5 },
  ];

  return (
    <svg className="floor-svg" viewBox="0 0 320 340" role="img" aria-label="Six coach badges on a session shift chart">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="12" y="18" width="296" height="250" />
        {coaches.map((coach, index) => {
          const x = 22 + (index % 2) * 146;
          const y = 28 + Math.floor(index / 2) * 80;
          return (
            <g key={coach.initials}>
              <rect x={x} y={y} width="136" height="70" className="soft" />
              <circle cx={x + 28} cy={y + 26} r="10" />
              <path d={`M${x + 12} ${y + 58}q4-18 16-18t16 18`} />
              <path d={`M${x + 60} ${y + 22}h64M${x + 60} ${y + 36}h52M${x + 60} ${y + 58}h64`} className="soft" />
              <path d={`M${x + 60} ${y + 64}h${20 + coach.shift * 7}`} className="hot-line" strokeWidth="2" />
            </g>
          );
        })}
        <path d="M12 288h296M12 298h296M12 308h296" className="faint" />
        {Array.from({ length: 10 }, (_, index) => (
          <path key={index} d={`M${20 + index * 30} 288v20`} className="soft" />
        ))}
      </g>
      <g fill="currentColor" fontFamily="var(--font-mono), monospace" fontSize="11" letterSpacing="0.6">
        <text x="12" y="12">STAFF / 06 ON THE FLOOR</text>
        <text x="308" y="12" textAnchor="end">1 COACH / 2 PEOPLE</text>
        {coaches.map((coach, index) => (
          <text key={coach.initials} x={22 + (index % 2) * 146 + 60} y={28 + Math.floor(index / 2) * 80 + 20}>
            {coach.initials} / {coach.role}
          </text>
        ))}
        <text x="12" y="304">07:00</text>
        <text x="308" y="304" textAnchor="end">19:30</text>
        <text x="12" y="330" opacity="0.75">SHIFT CHART / 45-MINUTE SLOTS</text>
      </g>
    </svg>
  );
}

/** A stopwatch dial: 45 ticks, three phases, hand stopped at the hard finish. */
function ClockDial() {
  const ticks = 45;
  const cx = 160;
  const cy = 150;
  const radius = 104;

  return (
    <svg className="floor-svg" viewBox="0 0 320 340" role="img" aria-label="Stopwatch dial with forty-five ticks and three session phases">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <circle cx={cx} cy={cy} r={radius} strokeWidth="2" />
        <circle cx={cx} cy={cy} r="78" className="soft" />
        {Array.from({ length: ticks }, (_, index) => {
          const angle = (index / ticks) * Math.PI * 2;
          const x1 = cx + Math.sin(angle) * radius;
          const y1 = cy - Math.cos(angle) * radius;
          const inner = index % 5 === 0 ? 82 : 92;
          const x2 = cx + Math.sin(angle) * inner;
          const y2 = cy - Math.cos(angle) * inner;
          return (
            <path
              key={index}
              d={`M${x1} ${y1}L${x2} ${y2}`}
              strokeWidth={index % 5 === 0 ? 2 : 1}
              className={index % 5 === 0 ? "hot-line" : ""}
            />
          );
        })}
        <path d={`M${cx} ${cy}L${cx + Math.sin((45 / 45) * Math.PI * 2) * 96} ${cy - Math.cos((45 / 45) * Math.PI * 2) * 96}`} strokeWidth="3" className="hot-line" />
        <circle cx={cx} cy={cy} r="5" className="hot-fill" stroke="none" />
        <path d="M142 32h36M160 32V20" />
        <path d="M12 284h296M12 294h296" className="soft" />
      </g>
      <g fill="currentColor" fontFamily="var(--font-mono), monospace" fontSize="11" letterSpacing="0.6">
        <text x={cx} y="82" textAnchor="middle">00 / 10 WARM-UP</text>
        <text x={cx} y="222" textAnchor="middle">10 / 35 WORK</text>
        <text x={cx + 96} y={cy + 4} textAnchor="end">45</text>
        <text x="12" y="310">HARD STOP / NO EXTENSIONS</text>
        <text x="308" y="310" textAnchor="end">45:00</text>
      </g>
    </svg>
  );
}

export function FloorPlates() {
  return (
    <section className="floor" id="room">
      <div className="shell">
        <div className="floor__head">
          <span className="eyebrow">04 / The room</span>
          <Reveal as="h2" className="section-title" variant="up">
            A room with eight jobs.
          </Reveal>
          <p>
            Twelve people, six coaches, one clock. The floor is marked in eight
            bays; each bay has one job and one weight. Nothing is parked in the
            middle of the room.
          </p>
        </div>

        <div className="floor__stage">
          <Parallax className="floor__ghost" distance={200} axis="y" reverse>
            <span aria-hidden="true">01</span>
          </Parallax>

          <div className="floor__grid">
            <ImageReveal className="floor__wrap" direction="up" duration={900}>
              <article className="floor-plate floor-plate--map">
                <span className="floor-plate__cat">PLAN / 08 BAYS</span>
                <div className="floor-plate__art">
                  <FloorPlan />
                </div>
                <div className="floor-plate__text">
                  <span className="floor-plate__title">The floor</span>
                  <span className="floor-plate__sub">One pass, clockwise</span>
                </div>
              </article>
            </ImageReveal>

            <ImageReveal
              className="floor__wrap"
              direction="right"
              delay={120}
              duration={900}
            >
              <article className="floor-plate floor-plate--crew">
                <span className="floor-plate__cat">STAFF / 06 COACHES</span>
                <div className="floor-plate__art">
                  <CrewChart />
                </div>
                <div className="floor-plate__text">
                  <span className="floor-plate__title">The crew</span>
                  <span className="floor-plate__sub">One coach per two people</span>
                </div>
              </article>
            </ImageReveal>

            <ImageReveal
              className="floor__wrap"
              direction="up"
              delay={240}
              duration={900}
            >
              <article className="floor-plate floor-plate--clock">
                <span className="floor-plate__cat">LENGTH / 45 MINUTES</span>
                <div className="floor-plate__art">
                  <ClockDial />
                </div>
                <div className="floor-plate__text">
                  <span className="floor-plate__title">The clock</span>
                  <span className="floor-plate__sub">No extensions</span>
                </div>
              </article>
            </ImageReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
