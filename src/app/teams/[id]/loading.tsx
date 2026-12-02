import { RouteSkeleton } from "@/components/route-skeleton";

/** Provider teams and scraped VLR pages both fetch over the network. */
export default function Loading() {
  return <RouteSkeleton label="Team" kind="team" />;
}
