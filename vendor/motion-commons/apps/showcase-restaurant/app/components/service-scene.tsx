"use client";

import { PinnedSection, clamp, lerp } from "@motion-commons/motion";
import { ClockArt, CourseArt } from "./art";

const courses = [
  {
    id: "01",
    kind: "oyster",
    label: "OYSTER",
    note: "Cold / first",
    copy:
      "Oyster and green apple. Bright, cold, and quick — the first plate after the room is seated.",
  },
  {
    id: "02",
    kind: "beet",
    label: "BEET",
    note: "Cold / second",
    copy:
      "Beetroot with horseradish and a thin sheet of cultured cream. Earth and heat without the fire.",
  },
  {
    id: "03",
    kind: "bread",
    label: "BREAD",
    note: "Cold / third",
    copy:
      "Seaweed butter on sourdough. The last cold course before the pass turns to the fire.",
  },
  {
    id: "04",
    kind: "duck",
    label: "DUCK",
    note: "Heat / first",
    copy:
      "Aged duck with turnip and black garlic. The first plate from the fire arrives without announcement.",
  },
  {
    id: "05",
    kind: "fish",
    label: "TURBOT",
    note: "Heat / second",
    copy:
      "Turbot in brown butter. Bone-out at the pass, finished with lemon pith and fried capers.",
  },
  {
    id: "06",
    kind: "celeriac",
    label: "CELERIAC",
    note: "Heat / third",
    copy:
      "Celeriac roasted in hay, finished with brown butter and cracked hazelnut. The quiet middle of service.",
  },
  {
    id: "07",
    kind: "leek",
    label: "LEEK",
    note: "Heat / fourth",
    copy:
      "Charred leek, smoked butter, and pickled mustard seed. A bridge between the fire and the cheese.",
  },
  {
    id: "08",
    kind: "cheese",
    label: "CHEESE",
    note: "Heat / fifth",
    copy:
      "Aged cheese and quince. One cut per table, left to temper while the dessert is plated.",
  },
  {
    id: "09",
    kind: "cherry",
    label: "CHERRY",
    note: "The last course",
    copy:
      "Buckwheat, cultured cream, sour cherry. Nothing follows it but the door and the night air.",
  },
];

const TOTAL = courses.length;

/** One service, held in place while nine course plates replace one another. */
export function ServiceScene() {
  return (
    <PinnedSection className="service" stageClassName="service__stage" length="220vh">
      {(progress) => {
        const p = clamp(progress);
        const active = Math.min(TOTAL - 1, Math.floor(p * TOTAL));
        const course = courses[active];
        const local = p * TOTAL - active;
        // Hard handoff: outgoing note reaches 0 before the next fades in.
        const noteOpacity =
          local < 0.12 ? local / 0.12 : local > 0.88 ? (1 - local) / 0.12 : 1;

        return (
          <div className="service__frame">
            <div className="service__top">
              <span className="eyebrow">TABLE / NINE — SERVICE 19:00</span>
              <span className="service__counter">
                {String(Math.round(p * 100)).padStart(3, "0")}
              </span>
            </div>

            <div className="service__board">
              {courses.map((item, index) => (
                <div
                  key={item.id}
                  className="dish"
                  data-active={index === active ? "true" : "false"}
                  aria-hidden={index !== active}
                >
                  <CourseArt kind={item.kind} className="dish__svg" />
                </div>
              ))}

              <div className="service__clock" aria-hidden="true">
                <ClockArt progress={p} className="service__clock-svg" />
                <span className="service__clock-label">
                  COURSE {course.id} / 09
                </span>
              </div>

              <span className="service__stamp">SEASONAL / WRITTEN TUESDAY</span>
            </div>

            <div className="service__bottom">
              <div
                className="service__note"
                key={course.id}
                style={{ opacity: noteOpacity }}
              >
                <span className="eyebrow">
                  {course.id} / {course.note}
                </span>
                <p>{course.copy}</p>
              </div>
              <div className="service__chapters" aria-label="Course progress">
                {courses.map((item, index) => (
                  <span
                    key={item.id}
                    className={
                      index === active ? "service__chapter is-active" : "service__chapter"
                    }
                  >
                    {item.id} {item.label}
                  </span>
                ))}
              </div>
              <div className="service__progress" aria-hidden="true">
                <span style={{ width: `${lerp(0, 100, p)}%` }} />
              </div>
            </div>
          </div>
        );
      }}
    </PinnedSection>
  );
}
