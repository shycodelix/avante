import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { TerrainPin } from "./components/terrain-pin";
import { Plates } from "./components/plates";
import { KitIcon, type KitGroup } from "./components/gear-art";

const KIT: ReadonlyArray<{
  id: string;
  piece: string;
  group: KitGroup;
  mass: string;
}> = [
  { id: "01", piece: "40 L pack", group: "Carry", mass: "1,280 g" },
  { id: "02", piece: "Rain cover", group: "Carry", mass: "180 g" },
  { id: "03", piece: "Shelter, two-person", group: "Shelter", mass: "1,420 g" },
  { id: "04", piece: "Stake set ×8", group: "Shelter", mass: "96 g" },
  { id: "05", piece: "Sleeping bag", group: "Sleep", mass: "940 g" },
  { id: "06", piece: "Insulated mat", group: "Sleep", mass: "480 g" },
  { id: "07", piece: "Cook kit", group: "Camp", mass: "310 g" },
  { id: "08", piece: "Water filter", group: "Camp", mass: "120 g" },
  { id: "09", piece: "Headlamp", group: "Camp", mass: "78 g" },
  { id: "10", piece: "Dry bag, 8 L", group: "Carry", mass: "65 g" },
  { id: "11", piece: "Repair roll", group: "Care", mass: "84 g" },
  { id: "12", piece: "Stuff sacks ×3", group: "Carry", mass: "72 g" },
];

const SPECIFICATION = [
  { label: "Pack", value: "40 L · 1,280 g · framed back, load transferred to the hips" },
  { label: "Shelter", value: "Two-person · 1,420 g · pitch in under four minutes" },
  { label: "Rating", value: "3-season · -2°C comfort · 210D ripstop fly" },
  { label: "Kit weight", value: "5.1 kg for all twelve pieces, sacks included" },
  { label: "Repair", value: "Free parts for life · panels, zips, buckles and cord" },
  { label: "Edition", value: "Edition 01 · one colour · no seasonal reissues" },
] as const;

export default function Page() {
  return (
    <main>
      <Hero />
      <TerrainPin />
      <Plates />

      <section className="kit" id="kit">
        <div className="kit__head">
          <p className="eyebrow">04 / 05 — The full list</p>
          <Reveal variant="clip">
            <h2>
              TWELVE PIECES.
              <br />
              NO SPARES.
            </h2>
          </Reveal>
          <p className="kit__intro">
            The kit is a list, not a catalogue. Each item earns its place by
            doing more than one job, and every item can be opened, cleaned, and
            fixed with the roll in piece 11.
          </p>
        </div>

        <ol className="kit__list">
          {KIT.map((item) => (
            <li key={item.id}>
              <span className="kit__num">{item.id}</span>
              <KitIcon group={item.group} className="kit__icon" />
              <span className="kit__piece">{item.piece}</span>
              <span className="kit__group">{item.group}</span>
              <span className="kit__mass">{item.mass}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="spec" id="specification">
        <div className="spec__head">
          <p className="eyebrow">05 / 05 — Details &amp; repair programme</p>
          <Reveal variant="clip">
            <h2>
              KEEP IT
              <br />
              IN USE.
            </h2>
          </Reveal>
          <p className="spec__intro">
            FIELD / 12 makes one kit for three seasons. The repair programme is
            not a warranty add-on: it is the reason the kit exists. Panels,
            zips, buckles, and cord are posted free for as long as you own the
            gear, with instructions for doing the work yourself.
          </p>
        </div>

        <div className="spec__grid">
          <table className="spec-table">
            <tbody>
              {SPECIFICATION.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="spec__notes">
            <h3>Repair programme</h3>
            <p>
              Send a photograph of the damage and the part goes out in the
              post. No forms, no proof of purchase, no return shipping. The
              repair roll includes the needle, thread, patches, and a spare
              buckle for the jobs you can finish at camp.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>Kit price</dt>
                <dd>1,180 EUR</dd>
              </div>
              <div>
                <dt>Free parts</dt>
                <dd>For life</dd>
              </div>
              <div>
                <dt>Dispatch</dt>
                <dd>Within 2 working days</dd>
              </div>
            </dl>
          </div>
        </div>

        <span className="cta cta--end" role="link" aria-disabled="true" data-demo-cta>
          Order the twelve-piece kit — 1,180 EUR <span aria-hidden="true">↗</span>
        </span><span className="demo-note">Demo — not bookable</span>

        <footer className="foot">
          <span>FIELD / 12 — Edition 01</span>
          <span>12 pieces · 40 L · 3-season · repairable</span>
          <span className="foot__credit">
            Original vector artwork —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
            · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
