import { Hero } from "./components/hero";
import { ProcessChapter } from "./components/process-chapter";
import { Collection } from "./components/collection";
import { Details } from "./components/details";

export default function Page() {
  return (
    <main id="top">
      <Hero />
      <ProcessChapter />
      <Collection />
      <Details />
    </main>
  );
}
