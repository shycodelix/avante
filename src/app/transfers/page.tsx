import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { getTransferCounts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Transfers & signings",
  description:
    "No transfer feed is currently connected. The transfers desk shows no entries until a verified data source is available.",
};

export const revalidate = 120;

export default async function TransfersPage() {
  const counts = await getTransferCounts();

  return (
    <>
      <PageHeader
        label="Transfers"
        title={
          <>
            Only the moves
            <br />
            we can verify.
          </>
        }
        description="No connected provider currently supplies transfer or roster-change data, so this desk does not publish placeholder entries."
        meta={[
          { label: "Confirmed", value: String(counts.confirmed) },
          { label: "Reports", value: String(counts.report) },
          { label: "Rumours", value: String(counts.rumour) },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        <div className="border border-bone/15 bg-ink-2 p-8">
          <h2 className="display-lg">No transfer data available.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-bone/55">
            Matches, tournaments and Dota 2 statistics are shown only when their
            connected providers return data. No transfer feed is connected yet;
            no editorial moves or roster snapshots are shown.
          </p>
        </div>
      </div>
    </>
  );
}
