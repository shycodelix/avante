import { Reveal } from "@motion-commons/motion";

const notes = [
  { day: "THU", title: "Trays arrive", detail: "Four nurseries, thirty miles out." },
  { day: "FRI", title: "Potted by hand", detail: "Seven leaves, one pot, one card." },
  { day: "TUE", title: "One round out", detail: "Six miles, 09:00 to 13:00." },
] as const;

function NoteArt({ index }: { index: number }) {
  return (
    <svg className="note__art" viewBox="0 0 200 120" aria-hidden="true" focusable="false">
      <rect className="note__frame" x="1" y="1" width="198" height="118" />
      {index === 0 && (
        <>
          <path className="note__shape" d="M34 46 H166 V96 H34 Z" />
          <path className="note__shape" d="M34 46 L48 28 H152 L166 46" />
          <path className="note__hair" d="M34 60 H166 M34 76 H166 M76 46 V96 M124 46 V96" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path className="note__accent" key={i} d={`M${52 + i * 20} 44 v-12 q0 -8 8 -10 q8 2 8 10 v12`} fill="none" />
          ))}
          <path className="note__hair" d="M22 106 H178 M22 102 V110 M178 102 V110" />
        </>
      )}
      {index === 1 && (
        <>
          <path className="note__hair" d="M22 92 H178" />
          <path className="note__shape" d="M62 92 H138 L130 50 H70 Z" />
          <path className="note__shape" d="M66 46 H134" />
          <path className="note__accent" d="M100 46 V18 M100 30 Q78 24 74 8 M100 30 Q122 24 126 8 M100 22 Q88 14 88 4 M100 22 Q112 14 112 4" fill="none" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path className="note__hair" key={i} d={`M${34 + i * 33} 92 V${70 + (i % 2) * 8}`} />
          ))}
          <path className="note__hair" d="M22 106 H178 M22 102 V110 M178 102 V110" />
        </>
      )}
      {index === 2 && (
        <>
          <path className="note__shape" d="M28 42 H128 V88 H28 Z" />
          <path className="note__shape" d="M128 54 H154 L172 74 V88 H128 Z" />
          <circle className="note__accent-fill" cx="58" cy="90" r="10" />
          <circle className="note__accent-fill" cx="146" cy="90" r="10" />
          <path className="note__hair" d="M28 58 H128 M76 42 V88" />
          <path className="note__accent" d="M20 32 H180" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path className="note__hair" key={i} d={`M${34 + i * 22} 22 V32`} />
          ))}
          <path className="note__hair" d="M20 106 H180 M20 102 V110 M180 102 V110" />
        </>
      )}
    </svg>
  );
}

/** The three hand-offs between nursery, bench and doorstep, drawn as plate marks. */
export function FieldNotes() {
  return (
    <section className="notes" aria-label="From nursery to doorstep">
      <div className="notes__head">
        <span className="eyebrow">04 / Between the nursery and the room</span>
        <Reveal as="h2" variant="up">
          Three hand-offs, all in one week.
        </Reveal>
      </div>
      <div className="notes__grid">
        {notes.map((note, index) => (
          <Reveal as="article" className="note" variant="up" delay={index * 90} key={note.day}>
            <span className="note__day">{note.day}</span>
            <NoteArt index={index} />
            <h3>{note.title}</h3>
            <p>{note.detail}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
