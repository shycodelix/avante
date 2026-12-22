import { Reveal } from "@motion-commons/motion";

const modes = [
  { no: "01", name: "Backpack", note: "Two straps, load split across the back." },
  { no: "02", name: "Shoulder", note: "One strap, worn high and close." },
  { no: "03", name: "Hand", note: "Handle only, for short hops." },
  { no: "04", name: "Cross-body", note: "Diagonal strap, hands free." },
];

function ModeFigure({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 120 140" aria-hidden="true" focusable="false">
      <path className="cm-dim" d="M8 130h104M8 124v12M112 124v12" />

      {/* shoulders, head and legs stay the same; the strap and pack move */}
      <circle className="cm-line" cx="60" cy="24" r="11" />
      <path className="cm-line" d="M48 42q12-8 24 0M44 46l-10 52M76 46l10 52M56 98l-8 32M64 98l8 32" />

      {kind === 0 && (
        <>
          <rect className="cm-pack" x="36" y="48" width="48" height="46" rx="4" />
          <path className="cm-accent" d="M44 48v46M76 48v46" />
          <path className="cm-line" d="M36 62h48" />
        </>
      )}

      {kind === 1 && (
        <>
          <path className="cm-accent" d="M74 40 40 66" />
          <rect className="cm-pack" x="18" y="64" width="40" height="40" rx="4" />
          <path className="cm-line" d="M18 78h40" />
        </>
      )}

      {kind === 2 && (
        <>
          <path className="cm-accent" d="M86 62V42h-8" />
          <rect className="cm-pack" x="64" y="62" width="42" height="42" rx="4" />
          <path className="cm-line" d="M64 78h42" />
          <path className="cm-line" d="M86 62h16" />
        </>
      )}

      {kind === 3 && (
        <>
          <path className="cm-accent" d="M46 40 88 88" />
          <rect className="cm-pack" x="76" y="86" width="36" height="38" rx="4" />
          <path className="cm-line" d="M76 100h36" />
        </>
      )}
    </svg>
  );
}

/** Four ways to carry the pack — one diagram per mode. */
export function CarryModes() {
  return (
    <section className="modes shell" id="modes" aria-label="Four carry modes">
      <div className="modes__head">
        <span className="eyebrow">03 / The carry modes</span>
        <Reveal as="h2" className="section-title" variant="up">
          Four ways. One bag.
        </Reveal>
        <p className="modes__note">
          The strap anchors move with the load. Switch modes without unpacking: the
          panel stays flat and the contents stay where you put them.
        </p>
      </div>
      <div className="modes__grid">
        {modes.map((mode, index) => (
          <article className="mode" key={mode.no}>
            <ModeFigure kind={index} />
            <div className="mode__text">
              <span className="mode__no">{mode.no} / 04</span>
              <h3>{mode.name}</h3>
              <p>{mode.note}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
