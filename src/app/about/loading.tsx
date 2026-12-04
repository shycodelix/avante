import { RouteSkeleton } from "@/components/route-skeleton";

/** The portfolio is static content, but the segment still streams. */
export default function Loading() {
  return <RouteSkeleton label="About & portfolio" kind="about" />;
}
