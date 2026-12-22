"use client";

import { Reveal, clamp, useScrollProgress } from "@motion-commons/motion";

const stats = [
  { value: "14", name: "Addresses" },
  { value: "2026", name: "Completions" },
  { value: "112", name: "Average m²" },
  { value: "2.9", name: "Clear height, m" },
];

const addresses = [
  { place: "Kade 14", city: "Rotterdam", homes: "12 homes", date: "Q2 2026" },
  { place: "Vrijhaven 8", city: "Amsterdam", homes: "9 homes", date: "Q3 2026" },
  { place: "Schoolstraat 31", city: "Utrecht", homes: "14 homes", date: "Q4 2026" },
  { place: "Bell Lane 6", city: "London", homes: "7 homes", date: "Q1 2026" },
];

export function ScrollLedger() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const p = clamp(progress);

  return (
    <section className="ledger" id="particulars" ref={ref}>
      <div className="ledger__head">
        <span className="eyebrow">03 / Particulars</span>
        <h2>
          The numbers
          <br />
          stay put.
        </h2>
        <p>Four figures we sign off on, followed by four addresses currently on site.</p>
      </div>

      <div className="ledger__body">
        <div className="ledger__rail" aria-hidden="true">
          <span className="ledger__rail-fill" style={{ height: `${p * 100}%` }} />
          <span className="ledger__rail-tick" style={{ top: `${p * 100}%` }} />
        </div>

        <div className="ledger__content">
          <div className="ledger__stats">
            {stats.map((stat, index) => (
              <Reveal
                as="div"
                className="stat"
                key={stat.name}
                variant="up"
                delay={index * 70}
              >
                <span className="stat__value">{stat.value}</span>
                <span className="stat__name">{stat.name}</span>
              </Reveal>
            ))}
          </div>

          <div className="ledger__list">
            {addresses.map((address, index) => (
              <Reveal as="div" className="address" key={address.place} variant="left" delay={index * 60}>
                <span className="address__number">0{index + 1}</span>
                <span className="address__place">{address.place}</span>
                <span className="address__city">{address.city}</span>
                <span className="address__homes">{address.homes}</span>
                <span className="address__date">{address.date}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
