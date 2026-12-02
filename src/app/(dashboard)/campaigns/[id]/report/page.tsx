import { Suspense } from "react";

import { ReportView } from "@/components/reports/report-view";

export default async function CampaignReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={null}>
      <ReportView campaignId={id} />
    </Suspense>
  );
}
