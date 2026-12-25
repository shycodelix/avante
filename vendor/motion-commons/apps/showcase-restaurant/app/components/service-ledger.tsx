"use client";

import { Reveal, clamp, useScrollProgress } from "@motion-commons/motion";

const stats = [
  { value: "09", name: "Courses" },
  { value: "42", name: "Seats" },
  { value: "19:00", name: "First seating" },
  { value: "21:30", name: "Second seating" },
];

const service = [
  { days: "TUE—SAT", time: "19:00", detail: "Nine courses · about 110 minutes", note: "Arrive by 18:45" },
  { days: "TUE—SAT", time: "21:30", detail: "Nine courses · about 110 minutes", note: "Last door at 21:15" },
  { days: "SUN—MON", time: "CLOSED", detail: "Kitchen rest and market day", note: "—" },
  { days: "MENU", time: "TUESDAY", detail: "Rewritten after the market; no substitutions", note: "12 tables / one counter" },
];

export function ServiceLedger() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const p = clamp(progress);

  return (
    <section className="ledger" id="service" ref={ref}>
      <div className="ledger__head">
        <span className="eyebrow">03 / Service</span>
        <h2>
          The hours
          <br />
          are exact.
        </h2>
        <p>Four figures, four lines of service. Everything else about the menu is allowed to move.</p>
      </div>

      <div className="ledger__body">
        <div className="ledger__rail" aria-hidden="true">
          <span className="ledger__rail-fill" style={{ height: `${p * 100}%` }} />
          <span className="ledger__rail-tick" style={{ top: `${p * 100}%` }} />
        </div>

        <div className="ledger__content">
          <div className="ledger__stats">
            {stats.map((stat, index) => (
              <Reveal as="div" className="stat" key={stat.name} variant="up" delay={index * 70}>
                <span className="stat__value">{stat.value}</span>
                <span className="stat__name">{stat.name}</span>
              </Reveal>
            ))}
          </div>

          <div className="ledger__list">
            {service.map((line, index) => (
              <Reveal as="div" className="sitting" key={line.time + line.days} variant="left" delay={index * 60}>
                <span className="sitting__days">{line.days}</span>
                <span className="sitting__time">{line.time}</span>
                <span className="sitting__detail">{line.detail}</span>
                <span className="sitting__note">{line.note}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
