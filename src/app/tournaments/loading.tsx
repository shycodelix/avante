import { RouteSkeleton } from "@/components/route-skeleton";

/** Tournament lists come from more than one provider and can take a moment. */
export default function Loading() {
  return <RouteSkeleton label="Tournaments" kind="tournaments" />;
}
