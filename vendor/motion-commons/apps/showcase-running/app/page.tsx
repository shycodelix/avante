import { Reveal, TextReveal } from "@motion-commons/motion";
import { RouteScrub } from "./components/route-scrub";
import { MileMarkers } from "./components/mile-markers";
import { RouteDiagram } from "./components/route-diagram";
import { RunPlates } from "./components/run-plates";
import { WeekPlan } from "./components/week-plan";

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="TEMPO home">
            TEMPO
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">City running club · London</span>
            <span className="eyebrow">Tue · Thu · Sat · 06:30</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">01 / The club</span>
          <span className="eyebrow">Three groups · One clock</span>
        </div>

        <TextReveal
          as="h1"
          className="hero__title"
          text="RUN BEFORE THE CITY WAKES."
          split="words"
          mode="inView"
          stagger={90}
          duration={850}
        />

        <div className="hero__lower">
          <div className="hero__lead-block">
            <p className="hero__lead">
              TEMPO meets at the east gate at 06:30. Three groups, one
              12-week plan, 400 members who keep showing up. No kit check, no
              pace pressure, no meeting before the run.
            </p>
            <div className="hero__actions">
              <a className="button" href="#route">
                Follow the route <span aria-hidden="true">↓</span>
              </a>
              <a
                className="text-link"
                href="mailto:hello@tempo.club?subject=TEMPO%2006%3A30"
              >
                Find your group <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="track-figure">
            <RouteDiagram />
            <div className="track-figure__caption">Route plate / 10 km / start 06:30</div>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / follow the line</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="ticker shell" aria-label="Club facts">
        <span>03 GROUPS</span>
        <span>06:30 STARTS</span>
        <span>12-WEEK PLAN</span>
        <span>400 MEMBERS</span>
      </div>

      <RouteScrub />
      <MileMarkers />
      <WeekPlan />
      <RunPlates />

      <section className="details shell" id="details">
        <div className="details__head">
          <div>
            <span className="eyebrow">06 / Particulars</span>
            <Reveal as="h2" className="section-title" variant="up">
              Come back next week.
            </Reveal>
          </div>
          <p className="details__note">
            The plan repeats every twelve weeks. Join on any Tuesday, tell the
            lead your pace, and you will be placed in a group that waits at
            every corner.
          </p>
        </div>

        <table className="details__table">
          <tbody>
            <tr>
              <th scope="row">Groups</th>
              <td>
                03 — Easy 5 km at 06:30/km, Tempo 8 km at 04:45/km, Long 14 km
                at 05:45/km
              </td>
            </tr>
            <tr>
              <th scope="row">Starts</th>
              <td>06:30, Tuesday / Thursday / Saturday · headcount at 06:15</td>
            </tr>
            <tr>
              <th scope="row">Plan</th>
              <td>
                12 weeks in four blocks of three: base, hills, threshold,
                taper
              </td>
            </tr>
            <tr>
              <th scope="row">Members</th>
              <td>400 on the list · six volunteer leads · one route per day</td>
            </tr>
            <tr>
              <th scope="row">Meeting point</th>
              <td>East gate, Battersea Park, SW11 · under the red sign</td>
            </tr>
            <tr>
              <th scope="row">Cost</th>
              <td>Nothing. Bring water if it is warm.</td>
            </tr>
          </tbody>
        </table>

        <div className="details__foot">
          <a
            className="button button--accent"
            href="mailto:hello@tempo.club?subject=TEMPO%2006%3A30"
          >
            Join the 06:30 <span aria-hidden="true">↗</span>
          </a>
          <span className="eyebrow">East gate · 06:15 · No fee</span>
        </div>
      </section>

      <footer className="site-footer shell">
        <span>TEMPO · London running club</span>
        <span className="footer__credit">
          Original vector drawings —{" "}
          <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>
          {" · "}
          <a href="https://github.com/ramezhany/motion-commons">GitHub</a>
          {" · "}
          <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
        </span>
        <span>Same time tomorrow.</span>
      </footer>
    </main>
  );
}
