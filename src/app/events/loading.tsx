import { RouteSkeleton } from "@/components/route-skeleton";

/** The calendar reads its records before the month groups can be drawn. */
export default function Loading() {
  return <RouteSkeleton label="Events" kind="events" />;
}
