import { Reveal } from "@motion-commons/motion";
import { Hero } from "./components/hero";
import { Rooms } from "./components/rooms";
import { Plates } from "./components/plates";
import { Signal } from "./components/signal";
import { HubDiagram } from "./components/art";

const SPECIFICATION = [
  { label: "Devices", value: "12: bridge, 4 lamps, 3 sensors, 2 locks, stat, plug" },
  { label: "Scenes", value: "03: morning, evening, away" },
  { label: "Control", value: "Local hub, no account and no cloud dependency" },
  { label: "Mesh", value: "Thread at 2.4 GHz, battery and mains nodes" },
  { label: "Fallback", value: "Each device keeps its last scene if the hub is off" },
  { label: "Access", value: "Phone, wall switch, or the device itself" },
];

export default function Page() {
  return (
    <main>
      <Hero />
      <div id="scenes">
        <Rooms />
      </div>
      <Plates />
      <Signal />

      <section className="spec" id="spec">
        <div className="spec__head">
          <p className="eyebrow">05 / Specification</p>
          <Reveal variant="clip">
            <h2>
              TWELVE DEVICES.
              <br />
              THREE HOURS.
            </h2>
          </Reveal>
          <p className="spec__intro">
            HABITAT is a small system with a short list. One hub, twelve
            devices, three scenes. The house runs on local control, and the
            wiring stays out of the conversation.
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
            <HubDiagram />
            <h3>Installed, then forgotten</h3>
            <p>
              The bridge is wired once in the study. Every other device joins
              the Thread mesh at 2.4 GHz and keeps a copy of its scene, so a
              lamp still dims on schedule when the network is quiet.
            </p>
            <dl className="spec__facts">
              <div>
                <dt>In the box</dt>
                <dd>Bridge, thermostat, 4 lamps, 3 sensors, 2 locks, plug</dd>
              </div>
              <div>
                <dt>Power</dt>
                <dd>Mains for lamps and locks; batteries rated for 24 months</dd>
              </div>
              <div>
                <dt>Series</dt>
                <dd>System 01 — one house, one mesh</dd>
              </div>
            </dl>
          </div>
        </div>

        <a className="cta cta--end" href="mailto:hello@habitat.home">
          Specify HABITAT <span aria-hidden="true">↗</span>
        </a>

        <footer className="foot">
          <span>HABITAT — System 01 · Morning. Evening. Away.</span>
          <span className="foot__credit">
            Original art and copy —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">
              Motion Commons index
            </a>{" "}
            · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
            · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
