import { Cone } from "./cone";
import { Scoop } from "./scoop";

/** Hero cone cluster: three flavoured scoops on a waffle cone, composed so it never overlaps copy. */
export function HeroCone({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={["hero-cone", className].filter(Boolean).join(" ")}
    >
      <Scoop flavour="pistachio" className="hero-cone__scoop hero-cone__scoop--back" />
      <Scoop flavour="milk" className="hero-cone__scoop hero-cone__scoop--mid" />
      <Scoop flavour="raspberry" className="hero-cone__scoop hero-cone__scoop--front" />
      <Cone className="hero-cone__waffle" clipId="hero-cone-clip" />
    </div>
  );
}
