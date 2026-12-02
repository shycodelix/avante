import { RouteSkeleton } from "@/components/route-skeleton";

/** The board reads several providers; the skeleton paints while they answer. */
export default function Loading() {
  return <RouteSkeleton label="Matches" kind="matches" />;
}
