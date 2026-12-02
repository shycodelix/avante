import { RouteSkeleton } from "@/components/route-skeleton";

/** OpenDota and PandaScore answer on their own pace; the skeleton holds the page. */
export default function Loading() {
  return <RouteSkeleton label="Stats" kind="stats" />;
}
