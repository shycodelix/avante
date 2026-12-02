import { RouteSkeleton } from "@/components/route-skeleton";

/** The directory waits for the provider board before it can build its groups. */
export default function Loading() {
  return <RouteSkeleton label="Teams" kind="teams" />;
}
