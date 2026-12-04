import { RouteSkeleton } from "@/components/route-skeleton";

/** The newsroom reads the desk file and the CMS before it can draw the lead. */
export default function Loading() {
  return <RouteSkeleton label="Newsroom" kind="news" />;
}
