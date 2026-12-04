import { RouteSkeleton } from "@/components/route-skeleton";

/** Standings arrive from PandaScore behind a cache window. */
export default function Loading() {
  return <RouteSkeleton label="Leagues & standings" kind="leagues" />;
}
