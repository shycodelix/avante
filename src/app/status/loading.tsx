import { RouteSkeleton } from "@/components/route-skeleton";

/** `/status` probes every feed and account it can reach before it answers. */
export default function Loading() {
  return <RouteSkeleton label="Status" kind="status" />;
}
