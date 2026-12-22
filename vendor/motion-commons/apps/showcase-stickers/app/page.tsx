import { Masthead } from "./components/masthead";
import { PackChapter } from "./components/pack-chapter";
import { SheetPlates } from "./components/sheet-plates";
import { Details } from "./components/details";

export default function Page() {
  return (
    <main id="top">
      <Masthead />
      <PackChapter />
      <SheetPlates />
      <Details />
    </main>
  );
}
