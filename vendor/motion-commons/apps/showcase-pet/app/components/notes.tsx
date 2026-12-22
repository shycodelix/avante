"use client";

import { Reveal } from "@motion-commons/motion";
import { FieldNotes, FieldNotesStack } from "./artwork";

export function Notes() {
  return (
    <section className="notes" id="field-notes" aria-label="Field notes">
      <div className="wrap">
        <div className="notes__head">
          <span className="eyebrow">Notes from the field test</span>
          <p>
            Four small observations from the morning route. Each one changes a drawing before it
            changes a catalogue page.
          </p>
        </div>
        <Reveal className="notes__frame">
          <FieldNotes className="notes__svg notes__svg--wide" />
          <FieldNotesStack className="notes__svg notes__svg--stack" />
        </Reveal>
      </div>
    </section>
  );
}
